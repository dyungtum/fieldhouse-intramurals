"""Headless court unit. The authenticated HTTP bridge is loopback-only."""
import hmac
import json
import os
import sqlite3
import threading
import time
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import cv2
import numpy as np
import psutil

from autocal import NotFound, dark, elsewhere, focus, lane_parts, steady, CIRCLE, RIM
from capture import open_pair, SIZE
from detect import Motion, Detector, rim_hint, digits
from geometry import Camera, initial, layout, board, intrinsics, solve
from network import Joiner, Network
from solo import Court, Solo, SecondView
from tracking import Tracks, Shots, locate, live_sample

cv2.setNumThreads(1)
DEFAULT = dict(length=84, width=50, rim=5.25, ft=19, lane=12, height=10,
               arc=19.75, corner=19.75, diameter=.77)


def align_pair(found, best):
    """Express both poses relative to one rim, even if the two floor fits disagree."""
    if len(found)!=2:
        return None
    height = found[best]['court']['height']
    for f in found.values():
        f['view']['position'][2] += height-f['court']['height']
        f['court']['height'] = height
    if any(f['lens']!='measured' or f['rim']<.55 for f in found.values()):
        return None
    delta = np.subtract(found[0]['view']['position'], found[1]['view']['position'])
    baseline = float(np.linalg.norm(delta))*304.8
    if 75<baseline<210 and abs(delta[2])<.15 and abs(delta[0])<.15:
        return round(baseline, 1)


def companion_frame(frames, stamp):
    return next((f for f in reversed(frames) if abs(stamp-f[0])<=.002), None)


def pair_frames(available, previous, now):
    """Wait for the next exposure when the latest pair straddles a frame boundary."""
    fresh = {i: [f for f in seq if f[0] > previous[i] and now-f[0] < .25]
             for i, seq in available.items()}
    if fresh.get(0) and fresh.get(1):
        pairs = [(a, b) for a in fresh[0] for b in fresh[1] if abs(a[0]-b[0]) <= .018]
        if pairs:
            a, b = max(pairs, key=lambda p: (min(p[0][0], p[1][0]), -abs(p[0][0]-p[1][0])))
            return {0: a, 1: b}
    # Age of the oldest unprocessed observation indicates how long we waited.
    # Looking only at the newest age would also starve a surviving single camera.
    return {i: seq[-1] for i, seq in fresh.items() if seq and now-seq[0][0] > .068
            and not fresh.get(1-i)}


class Storage:
    def __init__(self, path):
        self.path = path
        with self.db() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS queue(id TEXT PRIMARY KEY, data TEXT);
                CREATE TABLE IF NOT EXISTS profiles(name TEXT PRIMARY KEY, data TEXT);
                CREATE TABLE IF NOT EXISTS preferences(name TEXT PRIMARY KEY, value TEXT);
            """)

    @contextmanager
    def db(self):
        with closing(sqlite3.connect(self.path, timeout=5)) as connection:
            with connection:
                yield connection

    def enqueue(self, event):
        with self.db() as db:
            db.execute('INSERT OR IGNORE INTO queue VALUES (?,?)', (event['id'], json.dumps(event)))

    def sync(self, ack):
        with self.db() as db:
            if ack:
                db.executemany('DELETE FROM queue WHERE id=?', [(uid,) for uid in ack])
            return [json.loads(row[0]) for row in db.execute('SELECT data FROM queue ORDER BY rowid LIMIT 25')]

    def profile(self, name=None, data=None):
        with self.db() as db:
            if name:
                if data:
                    db.execute('INSERT OR REPLACE INTO profiles VALUES (?,?)', (name, json.dumps(data)))
                if not db.execute('SELECT 1 FROM profiles WHERE name=?', (name,)).fetchone():
                    raise ValueError('Profile not found.')
                db.execute("INSERT OR REPLACE INTO preferences VALUES ('active',?)", (name,))
            row = db.execute("SELECT data FROM profiles JOIN preferences ON profiles.name=value WHERE preferences.name='active'").fetchone()
            return json.loads(row[0]) if row else None

    def note(self, name, value=None):
        with self.db() as db:
            if value is not None:
                db.execute('INSERT OR REPLACE INTO preferences VALUES (?,?)', (name, value))
            row = db.execute('SELECT value FROM preferences WHERE name=?', (name,)).fetchone()
            return row[0] if row else None

    def remove(self, name):
        with self.db() as db:
            if db.execute("SELECT 1 FROM preferences WHERE name='active' AND value=?", (name,)).fetchone():
                raise ValueError('This profile is in use. Load another profile before deleting it.')
            if not db.execute('DELETE FROM profiles WHERE name=?', (name,)).rowcount:
                raise ValueError('Profile not found.')


def straighten(side=900, focal=700):
    """A flat 65 degree view through the middle of the wide lens. QR readers expect straight edges."""
    lens = initial(0, SIZE)
    flat = np.array([[focal, 0, side/2], [0, focal, side/2], [0, 0, 1]], float)
    return cv2.fisheye.initUndistortRectifyMap(np.array(lens['K']), np.array(lens['D']), np.eye(3), flat,
                                               (side, side), cv2.CV_16SC2)


def setup_codes(reader, flat, image):
    """Read a Fieldhouse setup QR code. Returns the codes and whether any QR code was visible."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    seen = False
    for view in (cv2.remap(gray, *flat, cv2.INTER_CUBIC), gray):
        found, texts, _, _ = reader.detectAndDecodeMulti(view)
        seen = seen or bool(found)
        codes = {t for t in texts or () if len(t)==18 and t.startswith('FH') and t.isalnum()}
        if codes:
            return codes, True
    return set(), seen


def wifi_codes(reader, views, image):
    """Read Wi-Fi QR codes. They hold more than a setup code, so the second view is closer and sharper."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    for sharp, view in enumerate(views):
        flat = cv2.remap(gray, *view, cv2.INTER_CUBIC)
        if sharp:
            flat = cv2.addWeighted(flat, 3, cv2.GaussianBlur(flat, (0, 0), 3), -2, 0)
        codes = [t for t in reader.detectAndDecodeMulti(flat)[1] or () if t.startswith('WIFI:')]
        if codes:
            return codes
    return []


class Worker:
    def __init__(self, storage, sensors):
        self.store, self.sensors = storage, sensors
        self.cfg = dict(mode='stop')
        self.live = (0, {})
        self.samples = [[], []]
        self.profile = storage.profile()
        self.errors = deque(maxlen=12)
        self.latency = deque(maxlen=180)
        self.skew = deque(maxlen=180)
        self.counts = [deque(maxlen=240) for _ in range(2)]
        self.inferences = deque(maxlen=90)
        self.layers, self.neural = {}, {}
        self.last_sync = self.benchmark_until = 0
        self.started = time.monotonic()
        self.lock = threading.Lock()
        self.scanning = threading.Lock()
        self.qr, self.flat = cv2.QRCodeDetector(), straighten()
        self.detector = Detector(os.environ['VISION_MODEL']) if os.getenv('VISION_MODEL') else None
        self.ocr = ThreadPoolExecutor(max_workers=1,thread_name_prefix='jersey')
        self.reading = None
        self.read_times = deque(maxlen=90)
        self.joiner = None
        # The empty court, kept in memory only. It learns one picture every two seconds while nobody plays.
        self.idle = [deque(maxlen=15) for _ in range(2)]
        self.rooms = [None, None]
        self.focus = [None, None]
        self.solo = None
        self.lining = dict(state='none')
        if storage.note('infrared'):
            for s in sensors:
                s.infrared = True
        for target in (self.process, self.players, self.wifi, self.watch):
            threading.Thread(target=self.guard, args=(target,), daemon=True).start()

    def guard(self, target):
        while True:
            try:
                target()
            except Exception as exc:
                self.errors.append(str(exc)[:180])
                time.sleep(1)

    def ids(self):
        return [s.identifier for s in self.sensors]

    def ready(self):
        p = self.profile
        return bool(p and p['ids']==self.ids() and all(v['size']==list(SIZE) for v in p['views'])
                    and any(not v.get('off') for v in p['views']))

    def eye(self):
        """The primary close-up camera. None for a pair lined up by hand."""
        return self.profile.get('solo') if self.ready() else None

    def watch(self):
        """Between games: learn the empty court, read the focus and fix the color of a lens that sees infrared."""
        pink = 0
        while True:
            time.sleep(2)
            if self.active() or self.lining['state']=='working':
                continue
            tints = []
            for i, s in enumerate(self.sensors):
                if not s.frames or not s.status()['online']:
                    continue
                image = s.frames[-1][1]
                self.idle[i].append(image)
                if self.rooms[i]:
                    self.rooms[i].changed(image, s.frames[-1][0])
                elif len(self.idle[i])>5:
                    self.rooms[i] = Court(steady(list(self.idle[i])))
                self.focus[i] = focus(image)
                b, g, r = image[::8, ::8].reshape(-1, 3).mean(0)
                # A dark room looks pink through any lens.
                if b+g+r>150:
                    tints.append(2*g/(b+r))
            pink = pink+1 if tints and max(tints)<.88 else 0
            if pink>=3 and self.sensors and not any(s.infrared for s in self.sensors):
                self.store.note('infrared', '1')
                for s in self.sensors:
                    s.tint(True)
                for q in self.idle:
                    q.clear()
                self.rooms = [None, None]

    def active(self):
        return self.cfg['mode'] in ('shadow', 'review', 'auto')

    def can_post(self):
        return bool(self.ready() and self.profile.get('approved') and
                    all(s.status()['online'] for s in self.sensors) and
                    all(s.synchronized or not s.role for s in self.sensors) and
                    all(v.get('lensError', 99)<2 and v['error']<4 for v in self.profile['views']))

    def players(self):
        prev = [0, 0]
        while True:
            time.sleep(.01)
            if not self.detector or not (self.active() or time.monotonic()<self.benchmark_until):
                continue
            for i, cam in enumerate(self.sensors):
                if not cam.frames or self.eye() not in (None, i):
                    continue
                t, image = cam.frames[-1]
                if t-prev[i] < .12:
                    continue
                prev[i] = t
                rotation = self.profile['views'][i]['rotation'][2] if self.ready() else 0
                people, balls = self.detector.objects(image, rotation)
                self.inferences.append(time.monotonic())
                self.neural[i] = (t, people, balls)

    def read_jersey(self, tracks, visible, cfg, stamp):
        # At most one in flight. An old result cannot follow a recycled ID
        # across a camera reset, assignment change or track replacement.
        if self.reading:
            job, player, team, started = self.reading
            if not job.done():
                return
            self.reading = None
            # One unreadable crop must not restart the loop and drop a shot in flight.
            error = job.exception()
            if error:
                self.errors.append(('Number reading: '+str(error))[:180])
                return
            number = job.result()
            self.read_times.append(stamp)
            if stamp-started < .65:
                tracks.identify(player,team,number,cfg)
        if self.read_times and stamp-self.read_times[-1]<.09:
            return
        pool = []
        for p in visible:
            track = tracks.tracks.get(p['track'])
            crop = p.get('crop')
            if not track or not track['team'] or crop is None or min(crop.shape[:2])<16:
                continue
            due = track.get('last_read',-10)+(2.5 if track['jersey'] else .24)
            if stamp>=due:
                pool.append((due,-crop.size,track,crop))
        if pool:
            _,_,player,crop = min(pool,key=lambda item:item[:2])
            player['last_read'] = stamp
            self.reading = (self.ocr.submit(digits,crop),player,player['team'],stamp)

    def process(self):
        previous = [0., 0.]
        identity = None
        while True:
            time.sleep(.003)
            now = time.monotonic()
            # A hung CSI request cannot always be cancelled in libcamera. Reopen in a fresh process.
            if (now-self.started > 25 and len(self.sensors)==2 and any(
                    not s.frames or now-s.frames[-1][0]>12 for s in self.sensors)
                    or len(self.sensors)<2 and now-self.started > 120):
                os._exit(75)
            cfg, profile = self.cfg, self.profile
            ready = self.ready()
            key = (cfg.get('epoch'), cfg['mode'], id(profile))
            if key != identity:
                tracks, motion, consumed = Tracks(), [Motion(), Motion()], [0, 0]
                alone = self.eye()
                cameras = [Camera(p) for p in profile['views']] if ready and alone is None else []
                solo = self.start_solo(alone) if ready and alone is not None and cfg['mode']!='stop' else None
                self.solo = solo
                shots = Shots(profile['court']) if ready else None
                self.layers, self.neural = {}, {}
                identity = key
                previous = [now, now]
            active = cfg['mode'] in ('auto','review','shadow')
            if not active and now >= self.benchmark_until:
                continue
            if active and solo:
                try:
                    previous[alone] = self.follow(solo, alone, previous[alone], consumed, cfg)
                except Exception as exc:
                    # Start this game's tracking over instead of leaving the evening without a counter.
                    self.errors.append(('Tracking: '+str(exc))[:180])
                    identity = None
                continue
            available = {i: list(cam.frames) for i, cam in enumerate(self.sensors) if cam.frames}
            frames = pair_frames(available, previous, now)
            if not frames:
                continue
            if len(frames)==2:
                gap = abs(frames[0][0]-frames[1][0])
                self.skew.append(gap*1000)
            stamp = max(v[0] for v in frames.values())
            balls = {}
            candidates = []
            for i, (t, image) in frames.items():
                previous[i] = t
                self.counts[i].append(t)
                at, people, neural = self.neural.get(i, (0, [], []))
                if t-at > .45:
                    people, neural = [], []
                if ready and active and at > consumed[i]:
                    consumed[i] = at
                    visible = []
                    for person in people:
                        pos = cameras[i].floor(person['foot'])
                        if pos is not None and 0<=pos[0]<=profile['court']['length'] and 0<=pos[1]<=profile['court']['width']:
                            person['pos'] = pos
                            visible.append(person)
                    tracks.update(stamp, visible, cfg)
                    candidates.extend(visible)
                balls[i] = motion[i].balls(image, neural if t-at < .12 else [])
                overlay = [(xy, radius, f'Ball {score:.0%}') for xy, radius, score in balls[i]]
                for person in people:
                    track = tracks.tracks.get(person.get('track'), {})
                    label = f"T{track.get('id','?')} {track.get('team') or ''} #{track.get('jersey') or '?'} {person['confidence']:.0%}"
                    overlay.append((person['center'], 10, label))
                self.layers[i] = (stamp, overlay)
            if ready and active:
                self.read_jersey(tracks,candidates,cfg,stamp)
                prior = shots.path[-1][1] if shots.path and stamp-shots.path[-1][0]<.15 else None
                observation = locate(cameras, balls, profile['court']['diameter'], prior)
                synchronized = len(frames)==2 and gap<=.002 and all(s.synchronized or not s.role for s in self.sensors)
                validated = synchronized and self.can_post()
                self.live = stamp, live_sample(stamp, observation if synchronized else None, tracks, profile['court'], cfg)
                if observation:
                    age = time.monotonic()-stamp
                    event = shots.observe(stamp, *observation, tracks, cfg,
                                          int((time.time()-age)*1000), validated, synchronized)
                    if event:
                        self.keep(event)
            self.latency.append((time.monotonic()-stamp)*1000)

    def room(self, i):
        if not self.rooms[i]:
            shots = list(self.idle[i]) or [f for _, f in list(self.sensors[i].frames)]
            if not shots:
                raise ValueError('No live signal.')
            self.rooms[i] = Court(steady(shots))
        return self.rooms[i]

    def start_solo(self, i):
        p = self.profile
        tracker = Solo(Camera(p['views'][i]), p['court'], self.room(i))
        j = 1-i
        if p.get('paired') and self.sensors[j].frames:
            tracker.second = SecondView(Camera(p['views'][j]), p['court'], self.room(j))
        return tracker

    def follow(self, solo, i, previous, consumed, cfg):
        """Every frame counts this close to the rim, so work through all of them in order."""
        fresh = [f for f in list(self.sensors[i].frames) if f[0]>previous]
        other = []
        if solo.second and all(s.synchronized for s in self.sensors):
            other = list(self.sensors[1-i].frames)
            # Allow one frame interval for the other sensor, without stalling on dropout.
            if fresh and time.monotonic()-fresh[-1][0]<.034 and (not other or other[-1][0]<fresh[-1][0]-.002):
                fresh.pop()
        for t, image in fresh:
            at, people, found = self.neural.get(i, (0, [], []))
            self.turn = (getattr(self, 'turn', 0)+1) % 4
            new = at>consumed[i] or not self.detector and self.turn==0
            if at>consumed[i]:
                consumed[i] = at
            wall = int((time.time()-(time.monotonic()-t))*1000)
            held = [dict(uv=c, r=r) for c, r, score in found if score>.3] if new else ()
            companion = companion_frame(other, t)
            if companion is not None:
                stamp, companion = companion
                self.counts[1-i].append(stamp)
                self.skew.append(abs(stamp-t)*1000)
            events = solo.step(t, image, people if new else None, cfg, wall, held, companion)
            self.counts[i].append(t)
            self.live = t, solo.live(t, cfg)
            self.layers[i] = t, [(uv, r, 'Ball' if on else '') for uv, r, on in solo.overlay]
            for event in events:
                self.keep(event)
            self.latency.append((time.monotonic()-t)*1000)
            previous = t
        return previous

    def keep(self, event):
        # Keep the same UUID on temporary SQLite contention or storage outages.
        while True:
            try:
                return self.store.enqueue(event)
            except sqlite3.OperationalError as exc:
                self.errors.append(str(exc)[:180])
                time.sleep(1)

    def frame(self, i, overlay):
        if i >= len(self.sensors) or not self.sensors[i].frames or not self.sensors[i].status()['online']:
            raise ValueError('No live signal.')
        t, image = self.sensors[i].frames[-1]
        if overlay:
            image = image.copy()
            at, items = self.layers.get(i, (0, []))
            if self.ready() and not self.profile['views'][i].get('off'):
                view, court = self.profile['views'][i], self.profile['court']
                points = Camera(view).project([[court['rim']+.75*np.cos(a), court['width']/2+.75*np.sin(a),
                                                court['height']] for a in np.linspace(0, 2*np.pi, 48)])
                cv2.polylines(image, [points.astype(np.int32)], True, (53, 96, 255), 2)
            if t-at < .4:
                for xy, radius, label in items:
                    pt = tuple(map(int, xy))
                    cv2.circle(image, pt, int(radius), (53, 96, 255), 2)
                    cv2.putText(image, label, pt, cv2.FONT_HERSHEY_SIMPLEX, .58, (255, 255, 255), 2)
        return image

    def wifi(self):
        """While the unit has no network, look for a Wi-Fi code. Frames stay in memory."""
        reader, views = cv2.QRCodeDetector(), (straighten(), straighten(1200, 1400))

        def look():
            return {text for s in self.sensors if s.frames and s.status()['online']
                    for text in wifi_codes(reader, views, s.frames[-1][1])}
        while True:
            try:
                self.joiner = self.joiner or Joiner(Network(), look)
                wait = self.joiner.step()
            except Exception:
                # No NetworkManager here, or it is restarting. The cameras do not depend on it.
                wait = 20
            time.sleep(wait)

    def scan(self):
        """Only used while nobody owns this unit. Frames stay in memory and are never returned."""
        if self.active():
            raise ValueError('Stop tracking first.')
        online = [s for s in self.sensors if s.frames and s.status()['online']]
        codes, seen = set(), False
        if self.scanning.acquire(blocking=False):
            try:
                for sensor in online:
                    found, visible = setup_codes(self.qr, self.flat, sensor.frames[-1][1])
                    codes |= found
                    seen = seen or visible
            finally:
                self.scanning.release()
        return dict(codes=sorted(codes), seen=seen, online=len(online))

    def line_up(self, court):
        """Use one rim frame of reference, with the best view leading the count."""
        views, found = [dict(initial(i, SIZE), off='missing') for i in range(2)], {}
        # Wait for the lights instead of failing. It carries on by itself once they are on.
        until = time.monotonic()+300
        while self.unlit():
            if time.monotonic()>until:
                raise NotFound('It’s too dark to see the hoop. Turn the lights on, then try again.')
            self.lining['step'] = 'Too dark to see. Turn the lights on'
            time.sleep(1)
            if not self.unlit():
                # The camera takes a moment to adjust.
                self.lining['step'] = 'Looking through the cameras'
                time.sleep(3)
        for i, s in enumerate(self.sensors):
            try:
                shots = []
                until = time.monotonic()+20
                while len(shots)<15 and time.monotonic()<until:
                    if s.frames and s.status()['online']:
                        shots.append(s.frames[-1][1])
                    self.lining['step'] = 'Looking through the cameras'
                    time.sleep(.2)
                if len(shots)<5:
                    raise NotFound('No picture from this camera.')
                image = steady(shots)
                self.focus[i] = focus(image)
                if self.focus[i]<18:
                    views[i]['off'] = 'blurry'
                    continue
                found[i] = elsewhere(image, court, lambda text: self.lining.update(step=text))
                views[i] = found[i]['view']
            except NotFound as exc:
                views[i]['off'] = 'unseen'
                self.lining['why'] = str(exc)
        if not found:
            blurry = len(self.sensors) and all(v['off']=='blurry' for v in views[:len(self.sensors)])
            raise NotFound('Both cameras are out of focus.' if blurry else self.lining.get('why') or 'The cameras could not find the hoop.')
        best = max(found, key=lambda i: found[i]['rim']+.2*found[i]['lines'])
        court = found[best]['court']
        # The other camera measured the same hoop. Its floor is the same floor.
        baseline = align_pair(found, best)
        profile = dict(name='Lined up by itself', court=court, views=views, ids=self.ids(), solo=best, approved=False,
                       baseline=baseline, paired=baseline is not None,
                       coverage=[[0]*2499 if v.get('off') else Camera(v).coverage(court) for v in views],
                       found={k: v for k, v in found[best].items() if k not in ('view', 'court')})
        self.profile = self.store.profile(profile['name'], profile)
        return self.lined()

    def unlit(self):
        views = [s.frames[-1][1] for s in self.sensors if s.frames and s.status()['online']]
        return bool(views) and all(map(dark, views))

    def lined(self):
        """What the cameras found, as lines to draw over the picture."""
        p, i = self.profile, self.eye()
        if i is None:
            return None
        cam, court = Camera(p['views'][i]), p['court']
        mid = court['width']/2

        def draw(points):
            uv = cam.project(points)
            return [[round(float(x), 1), round(float(y), 1)] if x>-900 else None for x, y in uv]
        lines = {'rim': [draw([[court['rim']+RIM*np.cos(a), mid+RIM*np.sin(a), court['height']] for a in [*CIRCLE[::2], 0]])]}
        found = p.get('found') or {}
        if found.get('lines'):
            for name, curves in lane_parts(court['lane'], court['ft']-court['rim'], court['arc'] if found.get('arc') else None, court['corner']).items():
                lines[name] = [draw(np.column_stack([c[:, 0]+court['rim'], c[:, 1]+mid, np.zeros(len(c))])[::3]) for c in curves]
        return dict(camera=i, draw=lines, court=court, paired=bool(p.get('paired')), **found,
                    others=[v.get('off') for j, v in enumerate(p['views']) if j!=i])

    def calibration(self, body):
        action, i = body['action'], body.get('i', 0)
        if action=='progress':
            return self.lining
        if self.active():
            raise ValueError('Pause the game first.')
        if action=='auto':
            if self.lining['state']!='working':
                self.lining = dict(state='working', step='Looking through the cameras')

                def run():
                    try:
                        self.lining = dict(state='done', result=self.line_up(dict(DEFAULT)))
                    except NotFound as exc:
                        self.lining = dict(state='failed', error=str(exc))
                    except Exception as exc:
                        self.errors.append(str(exc)[:180])
                        self.lining = dict(state='failed', error='Something went wrong while lining up. Try again.')
                threading.Thread(target=run, daemon=True).start()
            return self.lining
        if action=='height':
            if self.eye() is None:
                raise ValueError('Line up the cameras first.')
            height = float(body['height'])
            if not 6<=height<=11:
                raise ValueError('Enter a rim height between 6 and 11 feet.')
            p = json.loads(json.dumps(self.profile))
            for v in p['views']:
                if not v.get('off'):
                    v['position'][2] += height-p['court']['height']
            p['court']['height'] = height
            p['found']['height'] = 'entered'
            self.profile = self.store.profile(p['name'], p)
            return self.lined()
        if action=='sample':
            self.samples[i].append(board(self.frame(i, False)))
            self.samples[i] = self.samples[i][-40:]
            return {'count': len(self.samples[i])}
        if action=='clear':
            self.samples[i] = []
            return {'count': 0}
        if action=='hint':
            return {'point': rim_hint(self.frame(i, False))}
        if action=='lens':
            return intrinsics(self.samples[i], body['view'])
        if action=='pose':
            return solve(body['view'], body['court'], i)
        name = str(body.get('name', '')).strip()[:60]
        if action=='load' and name:
            self.profile = self.store.profile(name)
            return self.profile
        if action=='delete':
            self.store.remove(name)
            return {'ok': True}
        court = body['court']
        views = [{k: x for k, x in v.items() if k not in ('off', 'auto', 'score', 'focus')} for v in body['views']]
        if len(views)!=2 or len(self.sensors)!=2 or any(v['size']!=list(SIZE) for v in views):
            raise ValueError('Both cameras must match the operating resolution.')
        if not .55<=court['diameter']<=.85:
            raise ValueError('Check ball diameter in feet.')
        result = [solve(v, court, j) for j, v in enumerate(views)]
        cams = [Camera(v) for v in result]
        separation = np.linalg.norm(cams[0].center-cams[1].center)*304.8
        profile = dict(name=name, court=court, views=result, ids=self.ids(),
                       baseline=round(float(separation), 1),
                       approved=bool(body.get('approved') is True and 75<separation<210),
                       coverage=[cam.coverage(court) for cam in cams])
        if action=='save' and name:
            self.profile = self.store.profile(name, profile)
        elif action!='preview':
            raise ValueError('Name the profile first.')
        return profile

    def status(self):
        def rate(q):
            stamps = list(q)
            if len(stamps)<2 or time.monotonic()-stamps[-1]>1:
                return 0
            return round((len(stamps)-1)/(stamps[-1]-stamps[0]), 1)

        temp = Path('/sys/class/thermal/thermal_zone0/temp')
        with self.store.db() as db:
            profiles = [r[0] for r in db.execute('SELECT name FROM profiles')]
            pending = db.execute('SELECT COUNT(*) FROM queue').fetchone()[0]
        tracker = self.solo
        return dict(cameras=[dict(s.status(), processing=rate(self.counts[i]), focus=self.focus[i]) for i, s in enumerate(self.sensors)],
                    lined=self.lined(), lining=self.lining['state'], dark=self.unlit(),
                    matchedSamples=tracker.second.matches if tracker and tracker.second else 0,
                    cpu=getattr(self, 'cpu', None), memory=psutil.virtual_memory().percent,
                    temperature=float(temp.read_text())/1000 if temp.exists() else None,
                    network=[k for k, v in psutil.net_if_stats().items() if v.isup and k!='lo'],
                    wifi=self.joiner.name if self.joiner else None,
                    latency=round(float(np.median(list(self.latency))), 1) if self.latency else None,
                    skew=round(float(np.median(list(self.skew))), 2) if self.skew else None,
                    model=bool(self.detector), inferences=rate(self.inferences), errors=list(self.errors),
                    jerseyReads=rate(self.read_times),
                    pending=pending, profiles=profiles, ready=self.ready(), canPost=self.can_post(),
                    version=os.getenv('VISION_VERSION', 'dev'),
                    sync=time.monotonic()-self.last_sync<3, samples=list(map(len, self.samples)),
                    profile=self.profile or dict(views=[initial(i, SIZE) for i in range(2)], court=DEFAULT),
                    marks=layout(DEFAULT), benchmarking=time.monotonic()<self.benchmark_until)

    def handle(self, route, body):
        if route=='sync':
            cpu = psutil.cpu_times()
            total = sum(cpu[:8])
            if hasattr(self, 'last_total') and total>self.last_total:
                self.cpu = round(100*(1-(cpu.idle-self.last_idle)/(total-self.last_total)), 1)
            self.last_total, self.last_idle = total, cpu.idle
            self.last_sync = time.monotonic()
            self.cfg = body['config']
            return self.store.sync(body['ack'])
        if route=='telemetry':
            stamp, sample = self.live
            return sample if self.active() and time.monotonic()-stamp < .35 else {}
        if route=='lineup':
            return self.solo.lineup(time.monotonic()) if self.solo and self.active() else []
        if route=='frame':
            return cv2.imencode('.jpg', self.frame(body['i'], body.get('overlay')), [cv2.IMWRITE_JPEG_QUALITY, 78])[1].tobytes()
        if route=='status':
            return self.status()
        if route=='scan':
            return self.scan()
        if route=='shown':
            return {'proofs': self.joiner.shown() if self.joiner else []}
        if route=='calibrate':
            with self.lock:
                return self.calibration(body)
        if route=='benchmark':
            self.benchmark_until = time.monotonic()+60
            return {'ok': True}
        if route=='restart':
            threading.Timer(.5, os._exit, args=(75,)).start()
            return {'ok': True}
        raise ValueError('Unknown action.')


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if not hmac.compare_digest(self.headers.get('Authorization', ''), 'Bearer '+token):
            return self.send_error(403)
        try:
            size = int(self.headers['Content-Length'])
            if not 0 <= size <= 2_000_000:
                return self.send_error(413)
            result = worker.handle(self.path[1:], json.loads(self.rfile.read(size)))
            data = result if isinstance(result, bytes) else json.dumps(result, allow_nan=False).encode()
            self.send_response(200)
        except Exception as exc:
            data = json.dumps({'error': str(exc)[:180]}).encode()
            self.send_response(400)
        self.send_header('Content-Length', str(len(data)))
        try:
            self.end_headers()
            self.wfile.write(data)
        except ConnectionError:
            pass  # The page was closed or stopped waiting.


class Service(ThreadingHTTPServer):
    # Several phones and the scoreboard can all ask in the same instant.
    request_queue_size = 64


if __name__=='__main__':
    token = os.environ['VISION_TOKEN']
    if len(token)<32:
        raise ValueError('Set VISION_TOKEN')
    worker = Worker(Storage(os.environ['VISION_DB']), open_pair())
    Service(('127.0.0.1', int(os.getenv('VISION_PORT', 8791))), Handler).serve_forever()

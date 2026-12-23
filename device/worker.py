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

from capture import open_pair, SIZE
from detect import Motion, Detector, rim_hint, digits
from geometry import Camera, initial, layout, board, intrinsics, solve
from network import Joiner, Network
from tracking import Tracks, Shots, locate, live_sample

cv2.setNumThreads(1)
DEFAULT = dict(length=84, width=50, rim=5.25, ft=19, lane=12, height=10,
               arc=19.75, corner=19.75, diameter=.77)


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
        for target in (self.process, self.players, self.wifi):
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
        return bool(p and p['ids']==self.ids() and all(v['size']==list(SIZE) for v in p['views']))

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
                if not cam.frames:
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
                cameras = [Camera(p) for p in profile['views']] if ready else []
                shots = Shots(profile['court']) if ready else None
                self.layers, self.neural = {}, {}
                identity = key
                previous = [now, now]
            active = cfg['mode'] in ('auto','review','shadow')
            if not active and now >= self.benchmark_until:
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
                        # Keep the same UUID on temporary SQLite contention or storage outages.
                        while True:
                            try:
                                self.store.enqueue(event)
                                break
                            except sqlite3.OperationalError as exc:
                                self.errors.append(str(exc)[:180])
                                time.sleep(1)
            self.latency.append((time.monotonic()-stamp)*1000)

    def frame(self, i, overlay):
        if i >= len(self.sensors) or not self.sensors[i].frames or not self.sensors[i].status()['online']:
            raise ValueError('No live signal.')
        t, image = self.sensors[i].frames[-1]
        if overlay:
            image = image.copy()
            at, items = self.layers.get(i, (0, []))
            if self.ready():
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

    def calibration(self, body):
        action, i = body['action'], body.get('i', 0)
        if self.active():
            raise ValueError('Pause the game first.')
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
        views = body['views']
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
        return dict(cameras=[dict(s.status(), processing=rate(self.counts[i])) for i, s in enumerate(self.sensors)],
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
        self.end_headers()
        self.wfile.write(data)


if __name__=='__main__':
    token = os.environ['VISION_TOKEN']
    if len(token)<32:
        raise ValueError('Set VISION_TOKEN')
    worker = Worker(Storage(os.environ['VISION_DB']), open_pair())
    ThreadingHTTPServer(('127.0.0.1', int(os.getenv('VISION_PORT', 8791))), Handler).serve_forever()

"""Local practice fixture. No camera access, no production tokens or profiles."""
import math
import os
import sys
import tempfile
import threading
from types import SimpleNamespace
import time
from pathlib import Path
from http.server import ThreadingHTTPServer

import numpy as np
import cv2

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'device'))
import worker
from geometry import Camera, initial, layout, solve
from detect import Motion
from tracking import Shots, Tracks, locate, live_sample

COURT = worker.DEFAULT
SIZE = worker.SIZE
CASES = {
    'three': (27, 0), 'two': (15, 0), 'miss': (18, 1.45),
    'stripe': (19, 0), 'boundary': (25, 0), 'unassigned': (15, 0),
    'pass': (18, 0), 'blocked': (15, 0), 'single': (15, 0),
    'high': (27, 0), 'rebound': (10, 0), 'front': (18, 0),
    'left': (12, -1), 'right': (12, 1), 'back': (18, 0)
}


def profile(i):
    sign = 1-2*i
    lens = initial(i, SIZE)
    lens['D'] = [-.021, .003, -.0006, .00002]
    lens['K'][0][2] += sign*4
    lens['K'][1][2] -= i*6
    true = Camera(dict(lens, position=[3.78, 25+sign*.223, 12.52],
                       rotation=[sign*29+i*1.2, 52+i*2.1, sign*28.7]))
    for key, xyz in layout(COURT).items():
        uv = true.project([xyz])[0]
        if np.all(uv >= 0) and np.all(uv < SIZE):
            lens['marks'][key] = uv.tolist()
    fitted = solve(lens, COURT, i)
    assert fitted['error'] < .1
    return true, Camera(fitted), fitted


def background(cam):
    image = np.full((720,960,3), (40,22,12), dtype=np.uint8)

    def polygon(pts, color, thickness=3):
        uv = cam.project(pts)
        visible = (uv[:, 0] > -999)
        for group in np.split(uv, np.where(visible[1:]!=visible[:-1])[0]+1):
            if len(group)>1 and group[0,0]>-999:
                cv2.polylines(image,[np.rint(group).astype(np.int32)],False,color,thickness,cv2.LINE_AA)

    def line(x,y,a,b,color=(179,156,139),thickness=2):
        polygon(np.linspace([x,y,0],[a,b,0],140),color,thickness)
    for x in range(43):
        line(x,0,x,50,(63,41,26),1)
    for y in (0,50,19,31):
        line(0,y,42 if y in (0,50) else 19,y)
    line(0,0,0,50)
    line(42,0,42,50)
    line(19,19,19,31)
    for x,r,z,angle in [(19,6,0,np.pi),(5.25,19.75,0,np.pi/2),(5.25,.75,10,np.pi)]:
        polygon([[x+r*np.cos(a),25+r*np.sin(a),z] for a in np.linspace(-angle,angle,180)],
                (244,241,238) if z else (179,156,139), 5 if z else 2)
    return image


class Court:
    def __init__(self):
        self.true, self.fitted, self.profiles = zip(*(profile(i) for i in range(2)))
        self.scenes = [background(cam) for cam in self.true]
        self.images = self.scenes
        self.last = {}
        self.live = (0,{})

    def play(self, case, cfg, realtime=False, debug=False, phase=0, record=None, capture=None, turn=0):
        start, offset = CASES[case]
        # Shoot the same play from another angle around the rim, in radians.
        def around(x, y):
            dx, dy = x-COURT['rim'], y-COURT['width']/2
            return (COURT['rim']+dx*math.cos(turn)-dy*math.sin(turn),
                    COURT['width']/2+dx*math.sin(turn)+dy*math.cos(turn))
        team = cfg['team'] if cfg['team'] in ('home','away') else 'home'
        jersey = None if case=='unassigned' else (cfg['rosters'][team] or [None])[0]
        color = np.array(list(bytes.fromhex(cfg['colors'][team][1:])))
        tracks, shots, motion = Tracks(), Shots(COURT), [Motion(),Motion()]
        events = []
        counts = [0,0]
        paired = 0
        frames = 36 if start>=25 else 30
        if case=='high':
            frames = 48
        begin=time.monotonic()
        bounce = case in ('front','left','right','back')
        end = frames+(27 if bounce else 10)
        lateral = offset*12 if bounce else 0
        for j in range(-6,end):
            t = j/30
            u = max(0,j/frames)
            z = 6+4*u+16.087*(frames/30)**2*u*(1-u)
            # The net slows the horizontal component after the ball clears the ring.
            travel = u if offset or u <= 1 else 1+.04*(1-math.exp(-(u-1)/.04))
            xyz = np.array([start+(5.25-start)*travel, 25+offset*u, z])
            if bounce:
                u = max(0,(j-phase)/frames)
                radial = np.array([0,offset,0]) if offset else np.array([1,0,0])
                normal = .84*radial+np.array([0,0,math.sqrt(1-.84**2)])
                # The inner face of the back rim deflects the ball toward midcourt.
                ring = shots.center+(-.75 if case=='back' else .75)*radial
                hit = ring+(.03+COURT['diameter']/2)*normal
                origin = np.array([start,25+lateral,6])
                velocity = hit-origin-np.array([0,0,16.087])
                if u>1:
                    velocity -= 1.72*np.dot(velocity,normal)*normal
                xyz = hit+velocity*(u-1)-np.array([0,0,16.087*(u-1)**2])
            if case=='pass':
                xyz[2] = 5.5+u*(1-u)*3
            if case=='rebound':
                xyz = np.array([5.25,25,8.4+1.4*math.sin(math.pi*u)])
            xyz = np.array([*around(*xyz[:2]), xyz[2]])
            stand = around(start, 25+lateral)
            balls, images = {}, []
            for i, cam in enumerate(self.true):
                image = self.scenes[i].copy()
                # Mock only the neural person / OCR observations, in raw image pixels.
                foot = cam.project([[*stand,0]])[0]
                chest = cam.project([[*stand,4]])[0]
                if np.all(foot>=0) and np.all(foot<SIZE):
                    cv2.line(image, tuple(foot.astype(int)), tuple(chest.astype(int)), tuple(color[::-1].tolist()), 22)
                    cv2.putText(image,jersey or '?',tuple(chest.astype(int)),cv2.FONT_HERSHEY_SIMPLEX,.8,(255,255,255),2)
                    if j%4==0:
                        pos = self.fitted[i].floor(foot)
                        tracks.update(t,[dict(pos=pos,color=color,confidence=.95,jersey=jersey)],cfg)
                hidden = (case=='blocked' and .76<u<1.25) or (case=='single' and i==1 and u>.65)
                if not hidden:
                    xy = cam.project([xyz])[0]
                    r = .5*COURT['diameter']*cam.K[0,0]/np.linalg.norm(cam.center-xyz)
                    cv2.circle(image,tuple(np.rint(xy*16).astype(int)),round(16*r),(34,94,232),-1,cv2.LINE_AA,4)
                balls[i] = motion[i].balls(image, [])
                counts[i] += bool(balls[i])
                images.append(image)
            self.images=images
            if capture is not None:
                capture.append(images)
            prior = shots.path[-1][1] if shots.path and t-shots.path[-1][0]<.15 else None
            obs = locate(self.fitted,balls,COURT['diameter'],prior)
            self.live = time.monotonic(), live_sample(t,obs,tracks,COURT,cfg)
            if record is not None and self.live[1]['ball']:
                record.append([round(1000*t),*self.live[1]['ball']])
            if obs:
                paired += obs[2]
                event=shots.observe(t,*obs,tracks,cfg,int(time.time()*1000),True)
                if event:
                    events.append(event)
            if debug:
                print(j,xyz.round(2),obs[0].round(2) if obs else '-',round(obs[1],2) if obs else '',bool(shots.release),shots.above)
            if realtime:
                time.sleep(max(0,begin+(j+7)/30-time.monotonic()))
        self.last = dict(frames=end+6,ballFrames=counts,stereo=paired,case=case)
        return events


class PracticeUnit:
    def __init__(self, root):
        self.store = worker.Storage(Path(root)/'trial.sqlite')
        self.court = Court()
        self.lock = threading.Lock()
        self.dropped = set()
        self.latest = None
        self.sensors = [SimpleNamespace(identifier='virtual-'+str(i)) for i in range(2)]
        self.profiles = [dict(p, lensError=0) for p in self.court.profiles]
        self.profile = worker.Worker.calibration(self, dict(action='save',name='Simulation',
            approved=True, court=COURT, views=self.profiles))

    def active(self):
        return False

    def ids(self):
        return [cam.identifier for cam in self.sensors]

    def handle(self, route, body):
        if route=='calibrate' and body.get('action') in ('preview','save','load','delete','pose'):
            return worker.Worker.calibration(self,body)
        if route=='sync':
            ack = [key for key in body['ack'] if key in self.dropped]
            self.dropped.update(body['ack'])
            return self.store.sync(ack)
        if route=='telemetry':
            stamp, sample = self.court.live
            return sample if time.monotonic()-stamp < .35 else {}
        if route=='frame':
            return cv2.imencode('.jpg', self.court.images[body['i']])[1].tobytes()
        if route=='status':
            with self.store.db() as db:
                names=[r[0] for r in db.execute('SELECT name FROM profiles')]
            return dict(ready=True,canPost=bool(self.profile.get('approved')),profile=self.profile,profiles=names,cases=list(CASES),
                        marks=layout(COURT),samples=[0,0],cameras=[dict(online=True, fps=30,
                        processing=30,synchronized=True) for _ in range(2)],network=['Loopback'],
                        version='Simulation',sync=True,latency=None,skew=None,temperature=None,
                        cpu=None,memory=None,model=False,errors=[],pending=len(self.store.sync([])))
        if route=='run' and self.lock.acquire(blocking=False):
            try:
                case, cfg = body['case'], body['config']
                if case=='retry' and self.latest:
                    self.store.enqueue(self.latest)
                    return dict(case=case,events=[self.latest])
                if case not in CASES:
                    raise ValueError('Choose a practice play first.')
                events = self.court.play(case,cfg,realtime=True)
                for event in events:
                    self.latest = event
                    self.store.enqueue(event)
                return dict(self.court.last, events=events)
            finally:
                self.lock.release()
        raise ValueError('This control is unavailable during practice.')


def serve():
    worker.token = os.environ['TRIAL_TOKEN']
    with tempfile.TemporaryDirectory() as root:
        worker.worker = PracticeUnit(root)
        with ThreadingHTTPServer(('127.0.0.1',0),worker.Handler) as server:
            print(server.server_port,flush=True)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            sys.stdin.read()
            server.shutdown()


if __name__=='__main__' and sys.argv[1:]==['--serve']:
    serve()
elif __name__=='__main__':
    court = Court()
    for case in sys.argv[1:] or CASES:
        cfg=dict(epoch='trial',revision=0,team='home',basket='right',freeThrow=case=='stripe',
                 colors={'home':'#2262e9','away':'#db334d'},rosters={'home':['12'],'away':['8']})
        events=court.play(case,cfg,debug='DEBUG' in os.environ)
        actual = [(e['made'],e['points'],e['jersey'],e['verified']) for e in events]
        expected = {'three':[(True,3,'12',True)],'two':[(True,2,'12',True)],'miss':[(False,2,'12',True)],
                    'stripe':[(True,1,'12',True)],'boundary':[(True,None,'12',False)],
                    'unassigned':[(True,2,None,True)], 'high':[(True,None,None,False)],
                    'pass':[], 'blocked':[], 'rebound':[]}
        print(case,court.last['ballFrames'],court.last['stereo'],actual,[e['sector'] for e in events])
        if case in ('front','left','right','back'):
            # Side-angle exit can be low quality. Keep the shot in review then.
            expected[case]=[(False,2,'12',events[0]['confidence']>=.9)]
            assert events and events[0]['sector']==case
        else:
            assert all(not e['sector'] for e in events)
        if case=='single':
            assert len(actual)==1 and not actual[0][-1]
        else:
            assert actual==expected[case], (case,actual)

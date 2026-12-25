"""A simulated home gym for the real camera service.

Two made-up cameras behind a hoop, one of them out of focus. The real worker lines itself up on
the drawn picture, follows drawn players and calls simulated shots. Everything here is drawn:
it tests the software, and says nothing about accuracy on a real court.
"""
import json
import math
import os
import sys
import tempfile
import threading
import time as real
from collections import deque
from http.server import ThreadingHTTPServer
from pathlib import Path

os.environ['VISION_VERSION'] = 'Simulation'
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'device'))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cv2
import numpy as np

import worker
from hoop_sim import Scene, flight, gym

class Clock:
    """Runs everything slower on a busy computer, so the drawn cameras still deliver every frame."""
    speed = float(os.getenv('HOME_SPEED', 1))
    time = staticmethod(real.time)

    def monotonic(self):
        return real.monotonic()*self.speed

    def sleep(self, seconds):
        real.sleep(seconds/self.speed)


time = worker.time = Clock()
SHIRTS = dict(red=(60, 50, 190), blue=(170, 90, 40), black=(38, 36, 36), white=(215, 215, 210), green=(70, 140, 60), yellow=(60, 190, 215))


class Sensor:
    def __init__(self, i):
        self.identifier, self.index, self.role = 'simulated-'+str(i), i, None
        self.synchronized, self.infrared = True, False
        self.frames, self.stamps, self.count = deque(maxlen=20), deque(maxlen=90), 0

    def add(self, t, image):
        self.frames.append((t, image))
        self.stamps.append(t)
        self.count += 1

    def tint(self, infrared):
        self.infrared = infrared

    def status(self):
        s = list(self.stamps)
        on = bool(s) and time.monotonic()-s[-1]<1
        return dict(id=self.identifier, fps=round((len(s)-1)/(s[-1]-s[0]), 1) if on and s[-1]>s[0] else 0, count=self.count, online=on,
                    error='', age=time.monotonic()-s[-1] if s else None, synchronized=on, exposure=8000, gain=2.)


class Gym:
    """Draws the room thirty times a second and moves the people in it."""
    def __init__(self, sensors=None, seed=4, height=10.):
        self.rng = np.random.default_rng(seed)
        image, self.view, self.court = gym(np.random.default_rng(seed), dict(height=height))
        self.scene, self.sensors = Scene(image, self.view, self.court), sensors
        self.blurry = cv2.GaussianBlur(image, (0, 0), 14)
        self.glow = np.clip(self.rng.normal((34, 18, 30), 3, image.shape), 0, 255).astype(np.uint8)
        self.hoop = self.scene.hoop
        self.people, self.ball, self.shirts, self.lights = {}, None, SHIRTS, True
        self.lock, self.last = threading.Lock(), 0
        self.now = time.monotonic
        if sensors:
            threading.Thread(target=self.run, daemon=True).start()

    def spot(self, feet, degrees):
        """A place on the floor: how far from the rim, and how far around. Zero is straight ahead."""
        a = math.radians(degrees)
        return self.hoop[:2]+feet*np.array([math.cos(a), math.sin(a)])

    def handle(self, body):
        if 'shoot' in body:
            return self.shoot(**body['shoot'])
        with self.lock:
            self.lights = body.get('lights', self.lights)
            if 'people' in body:
                self.people = {}
                for p in body['people']:
                    at = self.spot(p['feet'], p['degrees'])
                    self.people[p['id']] = dict(at=at.copy(), to=at, shirt=SHIRTS[p['shirt']])
                self.ball = None
        return dict(ok=True)

    def shoot(self, by, made, feet=None, degrees=None, rebound=None):
        """One shot from where they stand. The ball is thrown until physics gives the asked result."""
        me = self.people[by]
        if feet is not None:
            me['at'] = me['to'] = self.spot(feet, degrees)
        while True:
            path, went = flight(self.rng, self.court, me['at']+self.rng.normal(0, .15, 2), miss=not made)
            near = np.linalg.norm(path[:, 1:]-self.hoop, axis=1)
            if went==made and near.min()<1.1:
                break
        caught = path[-1, 0]
        if rebound:
            low = np.flatnonzero((path[:, 0]>path[near.argmin(), 0]+.35) & (path[:, 3]<7))
            caught = float(path[low[0], 0])
        with self.lock:
            begin = self.now()+.9
            if rebound:
                # Whoever gets it moves in while the ball is up, so they are there when it comes down.
                r, there = self.people[rebound], path[low[0], 1:3]+[.7, .3]
                r['go'] = begin+.15, there
                far = np.linalg.norm(r['at']-there)
                if rebound!=by and far>11*caught:
                    r['to'] = there+(r['at']-there)*11*caught/far
            self.ball = dict(path=path, begin=begin, by=by, caught=caught, rebound=rebound)
        return dict(ok=True, seconds=round((.9+caught)/time.speed, 2), spot=[round(float(x), 1) for x in me['at']])

    def where(self, t):
        """The ball at a moment: in someone's hands or in the air."""
        b = self.ball
        if not b:
            return None
        t -= b['begin']
        if t<0:
            return np.array([*(self.people[b['by']]['at']+[-.9, 0]), 4.+2.8*max(0, 1+t/.35)])
        if t<b['caught']:
            return np.array([np.interp(t, b['path'][:, 0], b['path'][:, i]) for i in (1, 2, 3)])
        if b['rebound'] and t<b['caught']+2:
            return np.array([*(self.people[b['rebound']]['at']+[-.8, -.2]), 4.])
        return None

    def picture(self, t):
        with self.lock:
            for p in self.people.values():
                if 'go' in p and t>p['go'][0]:
                    p['to'] = p.pop('go')[1]
                step = p['to']-p['at']
                far = np.linalg.norm(step)
                if far>.02:
                    p['at'] = p['at']+step*min(1, 14*(t-self.last)/far)
            moments = [x for x in (self.where(t+a) for a in np.linspace(-.004, .004, 5)) if x is not None]
            people = [(p['at'].copy(), p['shirt']) for p in sorted(self.people.values(), key=lambda p: -p['at'][0])]
            self.last = t
        return self.scene.frame(moments, people=people, noise=self.rng)

    def run(self):
        self.last, n = time.monotonic(), 0
        while True:
            time.sleep(max(0, self.last+1/30-time.monotonic()))
            t = time.monotonic()
            # With the lights off a camera shows only its own glow.
            self.sensors[1].add(t, self.picture(t) if self.lights else self.glow)
            if n%6==0:
                self.sensors[0].add(t, self.blurry if self.lights else self.glow)
            n += 1


class Home(worker.Worker):
    def handle(self, route, body):
        return self.gym.handle(body) if route=='sim' else super().handle(route, body)


if __name__=='__main__':
    worker.token = os.environ['TRIAL_TOKEN']
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as root:
        sensors = [Sensor(0), Sensor(1)]
        gymnasium = Gym(sensors, height=float(os.getenv('HOME_RIM', 10)))
        worker.worker = Home(worker.Storage(Path(root)/'home.sqlite'), sensors)
        worker.worker.gym = gymnasium
        with ThreadingHTTPServer(('127.0.0.1', 0), worker.Handler) as server:
            print(server.server_port, flush=True)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            sys.stdin.read()
            server.shutdown()

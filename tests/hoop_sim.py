"""Throws physically simulated shots at a hoop and draws them into a camera picture.

The ball bounces off a real-sized rim, glass and floor, and the net slows it down, so
the simulation decides by itself whether a shot goes in. Used to test the shot detector.
Simulated results are not a measure of accuracy on a real court.
"""
import math
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'device'))
from geometry import Camera

G = 32.174
BALL = .39


def flight(rng, court, spot=None, miss=None, dt=1/960, seconds=3.6):
    """One shot. Returns samples at 960 Hz as (t, x, y, z), and whether it went in."""
    hoop = np.array([court['rim'], court['width']/2, court['height']])
    if spot is None:
        away, turn = rng.uniform(3, 21), rng.uniform(-1.25, 1.25)
        spot = hoop[:2]+away*np.array([math.cos(turn), math.sin(turn)])
    p = np.array([*spot, rng.uniform(6.6, 8.2)])
    aim = hoop+np.array([*rng.normal(0, .16 if not miss else .5, 2), 0])
    away = np.linalg.norm(aim[:2]-p[:2])
    rise = math.radians(rng.uniform(46, 58) if away>5 else rng.uniform(58, 70))
    dz = aim[2]-p[2]
    speed = math.sqrt(G*away**2/(2*math.cos(rise)**2*(away*math.tan(rise)-dz)))
    ahead = (aim[:2]-p[:2])/away
    v = np.array([*(ahead*speed*math.cos(rise)), speed*math.sin(rise)])
    path, made, t, touched = [], False, 0, 0
    while t<seconds:
        path.append((t, *p))
        v[2] -= G*dt
        q = p+v*dt
        flat = q[:2]-hoop[:2]
        r = np.linalg.norm(flat)
        # The rim is a thin ring.
        near = np.array([*(hoop[:2]+flat/max(r, 1e-6)*.776), hoop[2]])
        gap = q-near
        d = np.linalg.norm(gap)
        if d<BALL+.026 and v@gap<0:
            n = gap/d
            v = v-1.62*(v@n)*n
            q = near+n*(BALL+.027)
            touched += 1
        # The glass, 15 inches behind the middle of the rim.
        face = hoop[0]-1.25
        if q[0]-BALL<face and p[0]-BALL>=face-.05 and abs(q[1]-hoop[1])<3 and hoop[2]-1<q[2]<hoop[2]+2.5 and v[0]<0:
            v[0] *= -.7
            q[0] = face+BALL
        if q[2]<BALL and v[2]<0:
            v[2] *= -.72
            v[:2] *= .85
            q[2] = BALL
        below = hoop[2]-q[2]
        if p[2]>=hoop[2]>q[2] and r<.75-.2 and v[2]<0:
            made = True
        # The net narrows and drags the ball toward its middle.
        if made and 0<below<1.5:
            v[2] += max(0, -v[2]-9)*7*dt
            v[:2] -= v[:2]*9*dt
            q[:2] -= flat*3*dt
            reach = .36-.12*below
            if r>reach:
                q[:2] = hoop[:2]+flat/r*(reach+(r-reach)*.9)
        p = q
        t += dt
    return np.array(path), made


class Scene:
    def __init__(self, image, view, court):
        self.image, self.cam, self.court = image, Camera(view), court
        self.hoop = np.array([court['rim'], court['width']/2, court['height']])
        h, w = image.shape[:2]
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(np.float32)
        inside = np.zeros((h, w), np.uint8)
        cv2.fillPoly(inside, [self.circle(.75, 0)], 255)
        band = np.zeros((h, w), np.uint8)
        cv2.fillPoly(band, [self.circle(.86, 0)], 255)
        cv2.fillPoly(band, [self.circle(.73, 0)], 0)
        # Thin dark strings against the floor are the net. It hangs in front of a ball that dropped below it.
        strings = (cv2.medianBlur(image, 21).astype(np.float32).mean(2)-gray>9).astype(np.uint8)*255
        self.front = cv2.GaussianBlur((band | (strings & inside)), (0, 0), .8).astype(np.float32)[..., None]/255
        y, x = np.nonzero(self.front[..., 0])
        self.box = x.min(), y.min(), x.max()+1, y.max()+1

    def circle(self, r, z):
        a = np.linspace(0, 2*np.pi, 90)
        return np.rint(self.cam.project(np.column_stack([self.hoop[0]+r*np.cos(a), self.hoop[1]+r*np.sin(a),
                                                          np.full(90, self.hoop[2]+z)]))).astype(np.int32)

    def outline(self, p, r=BALL):
        ray = p-self.cam.center
        d = np.linalg.norm(ray)
        ray /= d
        if d<=r*1.02 or ray@self.cam.R[2]<.12:
            return None
        u = np.cross(ray, [0, 0, 1.])
        u /= np.linalg.norm(u)
        v, half = np.cross(ray, u), math.asin(r/d)
        a = np.linspace(0, 2*np.pi, 48, endpoint=False)[:, None]
        return self.cam.project(self.cam.center+5*(math.cos(half)*ray+math.sin(half)*(np.cos(a)*u+np.sin(a)*v)))

    def person(self, image, spot, color, tall=6.):
        """A rough standing figure: legs, shirt and head."""
        for low, high, wide, shade in ((0, 3, .42, (70, 60, 62)), (2.9, 5, .72, color), (5.05, tall, .36, (120, 135, 175))):
            pts = [self.outline(np.array([*spot, z]), wide) for z in np.linspace(low+wide*.5, high-wide*.5, 5)]
            pts = [p for p in pts if p is not None]
            if pts:
                cv2.fillConvexPoly(image, cv2.convexHull(np.concatenate(pts).astype(np.float32)).astype(np.int32), shade, cv2.LINE_AA)

    def frame(self, points, color=(92, 108, 186), people=(), noise=None, light=1.):
        """Draw the ball at a few moments of one exposure, behind the net when it is below the rim."""
        image = self.image.copy()
        if people:
            drawn = self.image.copy()
            for spot, shirt in people:
                self.person(drawn, spot, shirt)
            image = drawn
            # The net and rim hang in front of people. Nothing else does.
            x0, y0, x1, y1 = self.box
            part = self.front[y0:y1, x0:x1]
            image[y0:y1, x0:x1] = drawn[y0:y1, x0:x1]*(1-part)+self.image[y0:y1, x0:x1]*part
        if points is not None and len(points):
            edges = [e for e in map(self.outline, points) if e is not None]
            if edges:
                every = np.concatenate(edges)
                h, w = image.shape[:2]
                x0, y0 = np.clip(np.floor(every.min(0)).astype(int)-2, 0, [w, h])
                x1, y1 = np.clip(np.ceil(every.max(0)).astype(int)+3, 0, [w, h])
                if x1>x0 and y1>y0:
                    cover = np.zeros((y1-y0, x1-x0, 1), np.float32)
                    shade = np.zeros((y1-y0, x1-x0, 3), np.float32)
                    y, x = np.mgrid[y0:y1, x0:x1].astype(np.float32)
                    for edge in edges:
                        one = np.zeros((y1-y0, x1-x0), np.uint8)
                        cv2.fillPoly(one, [np.rint((edge-[x0, y0])*16).astype(np.int32)], 255, cv2.LINE_AA, 4)
                        one = one.astype(np.float32)[..., None]/255/len(points)
                        mid, r = edge.mean(0), np.linalg.norm(edge-edge.mean(0), axis=1).mean()
                        lit = 1.12-.42*np.clip(np.hypot(x-mid[0]+.3*r, y-mid[1]+.3*r)/max(r, 1), 0, 1.6)
                        cover += one
                        shade += one*lit[..., None]*np.array(color, np.float32)
                    box = np.s_[y0:y1, x0:x1]
                    drawn = image[box]*(1-cover)+shade
                    if np.mean([p[2] for p in points])<self.hoop[2]:
                        drawn = drawn*(1-self.front[box])+self.image[box]*self.front[box]
                    image[box] = np.clip(drawn, 0, 255)
        if light!=1:
            image = cv2.convertScaleAbs(image, alpha=light)
        return image if noise is None else cv2.add(image, self.grain(noise), dtype=cv2.CV_8U)

    def grain(self, rng):
        if not hasattr(self, 'grains'):
            self.grains = [np.rint(cv2.resize(rng.normal(0, 3, (360, 480, 3)).astype(np.float32), (960, 720))).astype(np.int16) for _ in range(6)]
        return self.grains[rng.integers(6)]

    def film(self, path, rng, fps=30, **look):
        """Frames as (t, image, middle of the ball)."""
        start = rng.uniform(0, 1/fps)
        for t in np.arange(start, path[-1, 0], 1/fps):
            open_for = [np.array([np.interp(t+a, path[:, 0], path[:, i]) for i in (1, 2, 3)]) for a in np.linspace(-.004, .004, 5)]
            yield t, self.frame(open_for, noise=rng, **look), open_for[2]


def gym(rng=None, court=None, mount=(1.34, -.18, .91), turned=(-32., 53.5, 28.5), lens=(472., -.047, 459., 358.),
        room=(27., 25.), lines=True, floor=(82, 66, 122), paint=(188, 206, 180), rim=(118, 104, 168), arc=True):
    """Draw a made-up home gym seen from behind its glass. Returns the picture and the true camera view."""
    court = dict(dict(length=84, width=50, rim=5.25, ft=19, lane=12, height=10, arc=19.75, corner=19.75, diameter=.77), **(court or {}))
    f, k, cx, cy = lens
    view = dict(size=[960, 720], K=[[f, 0, cx], [0, f, cy], [0, 0, 1]], D=[k, 0., 0., 0.], rotation=list(turned),
                position=[court['rim']-mount[0], court['width']/2+mount[1], court['height']+mount[2]])
    cam = Camera(view)
    big = 1440, 1080
    u, v = np.meshgrid((np.arange(big[0])+.5)/1.5-.5, (np.arange(big[1])+.5)/1.5-.5)
    rays = cam.rays(np.column_stack([u.ravel(), v.ravel()]))
    here, mid = cam.center, court['width']/2
    wide, deep = room
    walls = [(0, court['rim']+deep, 1), (0, -3., -1), (1, mid+wide/2, 1), (1, mid-wide/2, -1), (2, 0., -1), (2, court['height']+7, 1)]
    far = np.full(len(rays), np.inf)
    hit = np.zeros(len(rays), int)
    for i, (axis, at, side) in enumerate(walls):
        with np.errstate(all='ignore'):
            d = (at-here[axis])/rays[:, axis]
        d[(rays[:, axis]*side<=1e-6) | (d<=0)] = np.inf
        near = d<far
        far[near], hit[near] = d[near], i
    p = here+rays*np.minimum(far, 200)[:, None]
    color = np.zeros((len(rays), 3), np.float32)
    shades = [(176, 180, 178), (150, 150, 150), (168, 174, 172), (158, 160, 160), floor, (190, 192, 190)]
    for i, c in enumerate(shades):
        color[hit==i] = c
    x, y, z = p.T
    wall = hit<4
    along = np.where(hit<2, y-mid, x)
    color[wall & (z<.45)] = (34, 30, 28)
    color[wall & (np.abs(z-court['height']-2)<.45)] = (130, 96, 182)
    for middle, i, w, h, c in ((-4, 0, 1.6, 7, (140, 142, 146)), (13, 2, 3, 7.5, (66, 60, 58)), (9, 3, 1.5, 7, (120, 124, 130)), (21, 3, 1.5, 7, (120, 124, 130))):
        door = (hit==i) & (np.abs(along-middle)<w) & (z<h)
        color[door] = c
        color[door & (np.abs(along-middle)<w-.3) & (z<h-.3)] = np.array(c)*.8
    ground = hit==4
    if lines:
        a, b = x-court['rim'], y-mid
        ft, half = court['ft']-court['rim'], court['lane']/2
        color[ground & (np.abs(b)<half) & (a<ft)] = paint
        white = np.zeros(len(x), bool)
        r = np.hypot(a-ft, b)
        white |= (np.abs(r-6)<.09) & (a>ft)
        for mark in (1.75, 2.9, 5.9, 8.9):
            white |= (np.abs(np.abs(b)-half-.35)<.35) & (np.abs(a-mark)<.09)
        if arc and court['arc']:
            white |= (np.abs(np.hypot(a, b)-court['arc'])<.1) & (a>0)
        color[ground & white] = (205, 215, 208)
    # Light falls off away from the middle of the room.
    away = np.linalg.norm(p-[court['rim']+9, mid, 10], axis=1)
    color *= np.clip(1.12-.018*away, .5, 1.1)[:, None]
    image = cv2.resize(color.reshape(big[1], big[0], 3), (960, 720), interpolation=cv2.INTER_AREA)
    image = np.clip(image, 0, 255).astype(np.uint8)

    def stroke(points, shade, width):
        uv = cam.project(points)
        for a, b in zip(uv[:-1], uv[1:]):
            if min(a[0], b[0])>-900 and np.linalg.norm(a-b)<300:
                cv2.line(image, tuple(np.rint(a*8).astype(int)), tuple(np.rint(b*8).astype(int)), shade, width, cv2.LINE_AA, 3)
    hoop = np.array([court['rim'], mid, court['height']])
    a = np.linspace(0, 2*np.pi, 13)[:-1]
    levels = np.linspace(0, 1.45, 6)
    for i, low in enumerate(levels[:-1]):
        r0, r1 = .76-.3*(low/1.45)**.6, .76-.3*(levels[i+1]/1.45)**.6
        for j, t in enumerate(a):
            for s in (-1, 1):
                q = t+(i%2)*.26
                stroke(hoop+np.array([[r0*math.cos(q), r0*math.sin(q), -low], [r1*math.cos(q+s*.26), r1*math.sin(q+s*.26), -levels[i+1]]]), (128, 122, 116), 2)
    # The rim is a tube, so draw its near side for thickness, then the plate that holds it.
    t = np.linspace(0, 2*np.pi, 160)
    plate = np.array([[-1.2, -.35, -.05], [-.76, -.3, -.03], [-.76, .3, -.03], [-1.2, .35, -.05]])+hoop
    uv = cam.project(plate)
    if uv.min()>-900:
        cv2.fillPoly(image, [np.rint(uv).astype(np.int32)], tuple(int(c*.9) for c in rim), cv2.LINE_AA)
    for r, z, shade in ((.79, -.05, .72), (.8, -.03, .8), (.776, 0, 1.), (.77, .012, 1.05)):
        ring = np.column_stack([hoop[0]+r*np.cos(t), hoop[1]+r*np.sin(t), np.full(160, hoop[2]+z)])
        near = np.linalg.norm(ring-here, axis=1)
        for j in range(159):
            stroke(ring[j:j+2], tuple(int(min(255, c*shade)) for c in rim), max(2, round(.052*f/near[j])))
    # The frame along the bottom of the glass.
    frame = np.array([[-1.25, y, z] for y, z in ((-3, -1), (3, -1), (3, -1.3), (-3, -1.3))])+hoop
    edge = np.concatenate([np.linspace(frame[i], frame[(i+1) % 4], 30) for i in range(4)])
    uv = cam.project(edge)
    uv = uv[uv[:, 0]>-900]
    if len(uv)>20:
        cv2.fillPoly(image, [np.rint(uv).astype(np.int32)], (62, 34, 18), cv2.LINE_AA)
    if rng is not None:
        image = np.clip(image+rng.normal(0, 1, image.shape), 0, 255).astype(np.uint8)
    return image, view, court

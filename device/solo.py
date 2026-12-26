"""Follow shots with one camera that sits right behind the hoop.

The camera does not move, so anything that differs from the empty court is a ball or a person.
A ball has a known size, so how big it looks says how far away it is. This close to the rim
that is accurate to about an inch. A make is only called when the ball was seen inside the net,
on its way down. Color is not used to find the ball: some lenses let infrared light in, which
turns an orange ball pink.

Lengths are in feet. Nothing here looks at faces, and no picture is kept.
"""
import math
from collections import deque
from uuid import uuid4

import cv2
import numpy as np
from scipy.optimize import linear_sum_assignment

from geometry import value_and_spot
from tracking import position

HALF = (480, 360)
# How sure to be before naming someone. A blank costs one tap. A wrong name spoils two people's stats.
GAP, SURE, MORE, LIKE, CLEAR = .8, .35, 3., .5, .2
QUIET, REACH, APART = .4, 2., 1.


def most(image):
    """The largest of the three color channels at every pixel."""
    b, g, r = cv2.split(image)
    return cv2.max(cv2.max(b, g), r)


class Court:
    """What the empty court looks like, at half size. It keeps learning from game to game."""
    def __init__(self, image):
        self.empty = cv2.resize(image, HALF, interpolation=cv2.INTER_AREA).astype(np.float32)
        self.still = np.zeros(HALF[::-1], np.float32)
        self.last = None
        self.gain, self.count, self.seen, self.dark = 1., 0, None, 0

    def changed(self, image, t):
        small = cv2.resize(image, HALF, interpolation=cv2.INTER_AREA)
        # The camera brightens and darkens by itself. Compare like with like.
        now, then = small[::8, ::8].mean(2), self.empty[::8, ::8].mean(2)
        bright = then>25
        if bright.any():
            self.gain = float(np.clip(np.median(now[bright]/then[bright]), .4, 2.5))
        off = cv2.absdiff(small, cv2.convertScaleAbs(self.empty, alpha=self.gain))
        mask = cv2.compare(most(off), 15, cv2.CMP_GT)//255
        self.count += 1
        # Someone switched the lights. Nothing in the old picture helps any more.
        self.dark = self.dark+1 if mask.mean()>.7 else 0
        if self.dark>12:
            self.__init__(image)
            return np.zeros_like(mask), small
        # Light drifts slowly. A chair someone moved, or a floor someone stood on, is part of the court after half a minute.
        if self.count%3==0 or self.seen is not None and t-self.seen>.5:
            gap = min(3., t-self.seen) if self.seen is not None else 0.
            self.seen = t
            level = cv2.addWeighted(small, 1/self.gain, small, 0, 0, dtype=cv2.CV_32F)
            cv2.accumulateWeighted(level, self.empty, .03, 1-mask)
            if self.last is not None:
                moving = cv2.dilate(cv2.compare(most(cv2.absdiff(small, self.last)), 7, cv2.CMP_GT), np.ones((5, 5), np.uint8))
                self.still = cv2.add(self.still, gap)
                self.still[(mask==0) | (moving>0)] = 0
                settled = self.still>30
                if settled.any():
                    self.empty[settled] = level[settled]
                    self.still[settled] = 0
            self.last = small
        return mask, small


def circle(points):
    """Least squares circle through points."""
    a = np.column_stack([points*2, np.ones(len(points))])
    x, y, c = np.linalg.lstsq(a, (points**2).sum(1), rcond=None)[0]
    return np.array([x, y]), math.sqrt(max(c+x*x+y*y, 0))


class Balls:
    """Round things that are not part of the empty court, with their place in the room."""
    def __init__(self, cam, court):
        self.cam, self.r = cam, court['diameter']/2
        self.hoop = np.array([court['rim'], court['width']/2, court['height']])
        a = np.linspace(0, 2*np.pi, 90)

        def ring(r):
            return np.rint(cam.project(np.column_stack([self.hoop[0]+r*np.cos(a), self.hoop[1]+r*np.sin(a),
                                                        np.full(90, self.hoop[2])]))/2).astype(np.int32)
        self.rim = np.zeros(HALF[::-1], np.uint8)
        cv2.fillPoly(self.rim, [ring(.87)], 1)
        cv2.fillPoly(self.rim, [ring(.72)], 0)

    def place(self, center, radius):
        """Where a ball is, from where it appears and how big it looks."""
        a = np.linspace(0, 2*np.pi, 8, endpoint=False)
        edge = center+radius*np.column_stack([np.cos(a), np.sin(a)])
        rays = self.cam.rays(np.vstack([center, edge])*2)
        wide = float(np.mean(np.arccos(np.clip(rays[1:]@rays[0], -1, 1))))
        return self.cam.center+rays[0]*self.r/math.sin(max(wide, .008))

    def nearby(self, mask):
        # Backboard vibration moves the whole net and every high-contrast edge.
        # Remove thin shapes before joining gaps across the face of a close ball.
        thick = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((11, 11), np.uint8))
        if cv2.countNonZero(thick)<280:
            return []
        whole = cv2.morphologyEx(thick, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
        return [b for b in self.circles(whole, 20, 150) if np.linalg.norm(b['xyz']-self.hoop)<4]

    def find(self, mask):
        # On a steady hoop the stationary rim itself can cut the ball in two.
        # Keep fine detail unless thin moving edges cover much of the frame.
        clean = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        if cv2.countNonZero(mask)-cv2.countNonZero(clean)<1200:
            whole = mask | (self.rim & cv2.dilate(mask, np.ones((9, 9), np.uint8)))
            whole = cv2.morphologyEx(whole, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
            whole = cv2.morphologyEx(whole, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            return self.circles(whole, 2.4, 150), whole
        whole = cv2.morphologyEx(clean, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        return self.nearby(mask)+self.circles(whole, 2.4, 20), whole

    def circles(self, whole, low, high):
        _, labels, stats, _ = cv2.connectedComponentsWithStats(whole)
        found = []
        w, h = HALF
        for i in np.flatnonzero(stats[1:, 4]>=max(16, .7*low*low))+1:
            x, y, bw, bh, area = stats[i]
            if max(bw, bh)>min(.8*w, 5*high) or min(bw, bh)<.75*low:
                continue
            if high<=20 and (max(bw, bh)>1.8*min(bw, bh) or area<.5*bw*bh):
                continue
            part = (labels[y:y+bh, x:x+bw]==i).astype(np.uint8)
            outline = max(cv2.findContours(part, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0]+[x, y]
            cut = (outline[:, 0]<2) | (outline[:, 1]<2) | (outline[:, 0]>w-3) | (outline[:, 1]>h-3)
            choices = []
            if not cut.any():
                c, r = cv2.minEnclosingCircle(outline.astype(np.float32))
                choices.append((np.array(c), r))
            free = outline[~cut].astype(float)
            if len(free)>=12 and (high>20 or cut.any() or area>100):
                c, r = circle(free)
                for _ in range(2):
                    near = np.abs(np.hypot(*(free-c).T)-r)<max(1.5, .08*r)
                    if near.sum()<10:
                        break
                    c, r = circle(free[near])
                choices.append((c, r))
            if not cut.any() and area>250:
                # A ball touching something else is still the widest round part of the shape.
                deep = cv2.distanceTransform(cv2.copyMakeBorder(part, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)
                _, r, _, at = cv2.minMaxLoc(deep)
                choices.append((np.array(at, float)+[x-1, y-1], r))
            best = None
            for c, r in choices:
                if not low<=r<=high:
                    continue
                gap = np.abs(np.hypot(*(free-c).T)-r) if len(free) else np.array([9.])
                # How much of the circle's edge the outline follows, how full it is, and what sticks out.
                turn = np.degrees(np.arctan2(*(free[gap<max(1.6, .11*r)]-c).T[::-1])).astype(int)//12
                around = len(np.unique(turn))/30
                if around<.18:
                    continue
                x0, y0 = max(0, int(c[0]-r)), max(0, int(c[1]-r))
                x1, y1 = min(w, int(c[0]+r)+1), min(h, int(c[1]+r)+1)
                disc = (np.arange(x0, x1)-c[0])**2+(np.arange(y0, y1)[:, None]-c[1])**2<=r*r
                pixels = disc.sum()
                seen = pixels/(math.pi*r*r)
                full = float(whole[y0:y1, x0:x1][disc].mean()) if pixels else 0
                extra = max(0, area-pixels*full)/(math.pi*r*r)
                if seen<.3 or full<.72 or around<.42*min(1, seen+.15):
                    continue
                quality = .45*around/max(seen, .5)+.35*full+.2*max(0, 1-extra)
                if best is None or quality>best[2]:
                    best = c, r, quality, extra, seen
            if best and best[2]>.62:
                c, r, quality, extra, seen = best
                xyz = self.place(c, r)
                if -8<xyz[0]<70 and -.6<xyz[2]<26:
                    found.append(dict(uv=c*2, r=r*2, xyz=xyz, quality=float(min(quality, 1)), alone=extra<.5, whole=seen>.93, far=r<4))
        return found


TONE = np.array([.45, 1.15, 1.15])  # Brightness counts less, because light falls off across a room.
BODY = np.arange(1.1, 5.5, .3)


def gather(colors, weights, most=3):
    """The few colors that cover most of something: [(color, share)], largest first."""
    out, total = [], weights.sum()
    scaled = colors*TONE
    while len(out)<most and len(colors) and weights.sum()>.1*total:
        near = ((scaled[:, None]-scaled[None])**2).sum(2)<15**2
        mine = near[(near@weights).argmax()]
        share = weights[mine].sum()/total
        if share<.1:
            break
        out.append((np.average(colors[mine], 0, weights[mine]), float(share)))
        colors, weights, scaled = colors[~mine], weights[~mine], scaled[~mine]
    return out


def wear(small, mask, cam, spot):
    """The main colors someone wears, from the part of the picture they cover. Which height is the shirt and which the
    shorts shifts with distance and with who stands in front, so only the colors count, with the middle of the body first."""
    line = cam.project(np.column_stack([np.tile(spot, (len(BODY), 1)), BODY]))/2
    line = line[np.isfinite(line).all(1) & (line.min(1)>-400)]
    if len(line)<3:
        return None
    along = np.gradient(line, axis=0)
    tall = np.linalg.norm(along, axis=1, keepdims=True)
    across = np.column_stack([-along[:, 1], along[:, 0]])/np.maximum(tall, 1e-6)
    points = (line[:, None]+across[:, None]*np.linspace(-.5, .5, 5)[None, :, None]*tall[:, None]/.3).reshape(-1, 2)
    value = np.repeat(1-.5*np.abs(np.linspace(-1, 1, len(line))-.1), 5)
    x, y = np.rint(points).astype(int).T
    on = (x>=0) & (y>=0) & (x<HALF[0]) & (y<HALF[1])
    on[on] = mask[y[on], x[on]]>0
    if on.sum()<12:
        return None
    lab = cv2.cvtColor(small[y[on], x[on]][None], cv2.COLOR_BGR2LAB)[0].astype(float)
    return gather(lab, value[on])


def pool(worn):
    """Several looks at one person, put together."""
    worn = [p for one in worn if one for p in one]
    return gather(np.array([c for c, _ in worn]), np.array([s for _, s in worn])) if worn else None


def alike(worn, look):
    """How much of what someone wears matches a player's shirt and shorts, from 0 to 1."""
    if not worn or not look:
        return None
    total = most = 0
    for color, part in zip(look, (.68, .32)):
        if color is None:
            continue
        near = sum(s*math.exp(-(np.linalg.norm((c-np.array(color))*TONE)/20)**2) for c, s in worn)
        total, most = total+part*min(1, near/(.4 if part>.5 else .2)), most+part
    return total/most if most else None


class People:
    """Who is where. Players are told apart by their clothes for this session only."""
    def __init__(self, cam, court):
        self.cam, self.court = cam, court
        self.tracks, self.serial = {}, 0

    def middle(self, uv, height=3.):
        """The spot on the floor under a point about waist high. It holds up however a wide lens tilts someone."""
        ray = self.cam.rays([uv])[0]
        if ray[2]>-.05:
            return None
        return (self.cam.center+ray*(self.cam.center[2]-height)/-ray[2])[:2]

    def find(self, mask, neural, balls):
        """Boxes from the person detector, plus person-sized shapes it missed."""
        spots = []
        for person in neural:
            at = self.middle(person['center'])
            if at is not None:
                spots.append((at, float(person['confidence'])))
        count, labels, stats, centers = cv2.connectedComponentsWithStats(mask)
        for i in range(1, count):
            if stats[i][4]<90:
                continue
            at = self.middle(centers[i]*2)
            if at is None or any(np.linalg.norm(at-s)<3 for s, _ in spots):
                continue
            # A person this far away covers about this much of the picture.
            tall = self.cam.project([[*at, .3], [*at, 5.6]])/2
            if tall.min()<-400:
                continue
            size = np.linalg.norm(tall[1]-tall[0])
            # The ball itself is not a person. A shirt can look round too, but it comes with legs.
            if any(np.linalg.norm(b['uv']/2-centers[i])<b['r']/2 and stats[i][4]<1.4*math.pi*(b['r']/2)**2 for b in balls):
                continue
            if .1*size*size<stats[i][4]<1.6*size*size+400:
                spots.append((at, .5))
        c = self.court
        return [(at, q) for at, q in spots if -2<=at[0]<=c['length'] and -2<=at[1]<=c['width']+2]

    def update(self, t, spots, small, mask, looks):
        self.tracks = {k: v for k, v in self.tracks.items() if t-v['t']<2.5}
        old, costs = list(self.tracks.values()), None
        seen = [dict(at=at, q=q, worn=wear(small, mask, self.cam, at)) for at, q in spots]
        pairs = {}
        if old and seen:
            costs = np.full((len(old), len(seen)), 1e4)
            for i, v in enumerate(old):
                for j, d in enumerate(seen):
                    gap = np.linalg.norm(v['at']+min(t-v['t'], .5)*v['speed']-d['at'])
                    if gap<2.5+12*(t-v['t']):
                        same = alike(d['worn'], [c for c, _ in v['worn'][:2]]) if v['worn'] else None
                        costs[i, j] = gap+2.5*(1-(.5 if same is None else same))
            pairs = {j: old[i] for i, j in zip(*linear_sum_assignment(costs)) if costs[i, j]<1e3}
        for j, d in enumerate(seen):
            v = pairs.get(j)
            if v is None:
                self.serial += 1
                v = self.tracks[self.serial] = dict(id=self.serial, at=d['at'], worn=d['worn'], speed=np.zeros(2), t=t,
                                                    count=0, votes={}, who=None, path=deque(maxlen=60), wear=deque(maxlen=60))
            gap = t-v['t']
            if gap>.05:
                v['speed'] = .5*v['speed']+.5*np.clip((d['at']-v['at'])/gap, -20, 20)
            v['at'], v['t'], v['count'], v['q'] = .35*v['at']+.65*d['at'], t, v['count']+1, d['q']
            v['path'].append((t, v['at'].copy()))
            v['wear'].append((t, d['worn']))
            # Putting several looks together smooths out arms, shade and the ball passing by.
            if v['count']%4==1 or v['count']<5:
                v['worn'] = pool([w for when, w in list(v['wear'])[-15:]]) or v['worn']
        self.name(t, looks)

    def name(self, t, looks):
        """Match tracks to the players someone pointed out. One track per player, or nobody at all."""
        live = [v for v in self.tracks.values() if v['t']==t and v['count']>=2]
        for v in self.tracks.values():
            v['votes'] = {k: n*.985 for k, n in v['votes'].items() if n>.05}
        if live and looks:
            ids = list(looks)
            like = np.array([[alike(v['worn'], looks[k]) or 0 for k in ids] for v in live])
            for i, j in zip(*linear_sum_assignment(-like)):
                others = np.delete(like[i], j)
                if like[i, j]>LIKE and (not len(others) or like[i, j]-others.max()>CLEAR):
                    live[i]['votes'][ids[j]] = live[i]['votes'].get(ids[j], 0)+1
        taken = {}
        for v in sorted(self.tracks.values(), key=lambda v: -max(v['votes'].values(), default=0)):
            best = sorted(v['votes'].items(), key=lambda e: -e[1])
            v['who'] = None
            if best and best[0][1]>=2.5 and (len(best)==1 or best[0][1]>1.8*best[1][1]) and best[0][0] not in taken:
                v['who'] = best[0][0]
                taken[best[0][0]] = v

    def called(self, v, t, looks):
        """Who someone was at one moment, by the clothes seen just then. Two people who cross can trade tracks,
        so the name a track carried before does not count for much."""
        if not looks:
            return None
        worn = pool([w for when, w in v['wear'] if t-1.2<when<t+.3])
        like = {k: alike(worn, look) or 0 for k, look in looks.items()}
        order = sorted(like, key=like.get, reverse=True)
        if like[order[0]]<LIKE or len(order)>1 and like[order[0]]-like[order[1]]<CLEAR:
            return None
        return order[0]

    def at(self, t):
        """Where everyone was at a moment in the last few seconds."""
        out = []
        for v in self.tracks.values():
            if v['count']<2:
                continue
            when, spot = min(v['path'], key=lambda e: abs(e[0]-t))
            if abs(when-t)<.6:
                out.append((v, spot))
        return out


class SecondView:
    """A second observation of the same ball. Only the primary tracker can issue a shot."""
    def __init__(self, camera, court, scene):
        self.camera, self.scene = camera, scene
        self.balls = Balls(camera, court)
        self.matches = 0

    def refine(self, t, image, primary, ball):
        mask, _ = self.scene.changed(image, t)
        candidates = self.balls.nearby(mask)
        if not ball or np.linalg.norm(ball['xyz']-self.balls.hoop)>3:
            # The ball can enter from outside the primary lens. Keep secondary
            # pixels out of the primary player detector and camera overlay.
            close = [b for b in candidates if b['quality']>.72 and np.linalg.norm(b['xyz']-self.balls.hoop)<2.6]
            if len(close)==1:
                return dict(close[0], second=True)
            return ball
        point = self.match(primary, ball, candidates)
        if point is not None:
            ball['xyz'] = point
            ball['paired'] = True
            self.matches += 1
        return ball

    def match(self, primary, ball, candidates):
        # The apparent diameter gives an independent depth check on each ray.
        # Wide lenses and a short baseline make distant intersections unreliable.
        p = ball['xyz']
        a = primary.rays([ball['uv']])[0]
        points = []
        for other in candidates:
            q = other['xyz']
            if other['quality']<.72 or np.linalg.norm(p-q)>.32:
                continue
            b = self.camera.rays([other['uv']])[0]
            if np.linalg.norm(np.cross(a, b))<.08:
                continue
            x, y = np.linalg.lstsq(np.column_stack([a, -b]), self.camera.center-primary.center, rcond=None)[0]
            u, v = primary.center+x*a, self.camera.center+y*b
            if min(x,y)<=0 or np.linalg.norm(u-v)>.08:
                continue
            mid = (u+v)/2
            if max(np.linalg.norm(mid-p), np.linalg.norm(mid-q))<.22:
                points.append((p+q+mid)/3)
        if len(points)==1:
            return points[0]


class Solo:
    """Turns one camera's frames into shots, then says who shot and who got the rebound."""
    def __init__(self, cam, court, empty):
        self.court, self.cam = court, cam
        self.scene = empty if isinstance(empty, Court) else Court(empty)
        self.balls, self.people = Balls(cam, court), People(cam, court)
        self.second = None
        self.hoop = self.balls.hoop
        self.path = deque(maxlen=150)
        self.seen = deque(maxlen=90)
        self.times = deque(maxlen=150)
        self.near = []
        self.quiet = 0
        self.last = -9.
        self.after = None
        self.crowd, self.looks = 0, {}
        self.overlay = []

    def step(self, t, image, neural, cfg, wall_ms, held=(), companion=None):
        """Returns shots and rebounds. `neural` is None when the detector has nothing new. `held` are balls
        it recognized by their looks, which finds one in someone's hands. They never decide a make or a miss."""
        mask, small = self.scene.changed(image, t)
        balls, whole = self.balls.find(mask)
        extra = [dict(uv=np.array(b['uv'], float), r=float(b['r']), xyz=self.balls.place(np.array(b['uv'], float)/2, b['r']/2),
                      quality=.7, alone=False, whole=True, known=True) for b in held]
        if neural is not None:
            self.looks = cfg.get('looks') or {}
            self.crowd = len(self.looks)
            self.people.update(t, self.people.find(whole, neural, balls), small, whole, self.looks)
        self.seen.append((t, balls+extra))
        self.times.append(t)
        # A ball this small in the picture helps to see who let go of it, and nothing else.
        balls = [b for b in balls if not b['far']]
        ball = self.choose(t, balls)
        if self.second is not None and companion is not None:
            ball = self.second.refine(t, companion, self.cam, ball)
        if ball and self.near:
            last = self.near[-1]
            delta, seconds = ball['xyz']-last[4], t-last[0]
            # A knot in a swinging net can look round. A ball cannot jump
            # from above the ring into the bottom of the net in one frame.
            if np.linalg.norm(delta)>45*seconds+.4 or abs(delta[2])>28*seconds+.25:
                ball = None
        if ball:
            self.path.append((t, ball['xyz'], ball['quality'], ball))
        self.overlay = [(b['uv'], b['r'], b is ball) for b in balls]
        shot = self.shot(t, ball, cfg, wall_ms) or self.missed(t, ball, cfg, wall_ms)
        return [e for e in (shot, self.rebound(t, balls+extra)) if e]

    def choose(self, t, balls):
        """The ball is the round thing that moves the way the ball was moving."""
        best = None
        recent = self.path[-1] if self.path and t-self.path[-1][0]<.25 else None
        for b in balls:
            value = b['quality']-(0 if b['alone'] else .15)
            if np.linalg.norm(b['xyz']-self.hoop)<2.2:
                value += .25
            if recent:
                gap = np.linalg.norm(b['xyz'][:2]-recent[1][:2])
                value -= .05*max(0, gap-38*(t-recent[0])-.5)
            # Something round that never moves is not the ball.
            if any(at>t-1 and at<t-.3 and not other.get('second') and np.linalg.norm(b['uv']-other['uv'])<2 for at, _, _, other in self.path):
                value -= .45
            if value>.55 and (best is None or value>best[0]):
                best = value, b
        return best[1] if best else None

    # ---- did it go in? ----
    def shot(self, t, ball, cfg, wall_ms):
        d = ball['xyz']-self.hoop if ball else None
        offset = float(np.linalg.norm(d[:2])) if ball else None
        close = ball is not None and offset<2.3 and d[2]>-2.6
        if close and t>=self.quiet:
            self.near.append((t, offset, float(d[2]), ball['quality'], ball['xyz'], ball['whole']))
        if not self.near:
            return
        first, last = self.near[0][0], self.near[-1][0]
        # A ball that only ever stayed low near the hoop was dribbled or passed.
        high = [n for n in self.near if n[2]>-.35]
        if not high:
            if t-last>.2 or t-first>1.5:
                self.near = []
            return
        # A rim or net strand can hide part of the ball, biasing its apparent
        # depth outwards. Allow that error below the ring only after seeing
        # the centre pass through the opening and continue down without a gap.
        inside = []
        through = None
        for n in self.near:
            if n[1]<.45 and abs(n[2])<.15:
                through = n
            if through and (n[0]-through[0]>.2 or n[2]>through[2]+.1):
                through = None
            if n[1]<(.72 if through else .58) and -1.8<n[2]<-.1:
                inside.append(n)
        # Only falling samples, each lower than the one before, after the ball was at rim height or above.
        run = []
        for n in inside:
            if n[0]>=high[0][0] and (not run or n[2]<run[-1][2]-.02 and n[0]-run[-1][0]<.2):
                run.append(n)
            elif run and n[2]>run[-1][2]+.25:
                run = [n]
        if run:
            # It has to come down through the ring. A ball that drops in front of the rim can swing under it.
            before = [n for n in self.near if n[0]<run[0][0]]
            if before and before[-1][2]>run[0][2]:
                a, b = before[-1], run[0]
                part = np.clip(a[2]/(a[2]-b[2]), 0, 1)
                flat = a[4][:2]+(b[4][:2]-a[4][:2])*part-self.hoop[:2]
                if a[2]<-.3 and a[1]>.62 or np.linalg.norm(flat)>.64:
                    run = []
        under = [n for n in self.near if run and n[0]>run[-1][0] and n[2]<-1.5 and n[1]<1.1]
        # Below the rim and beside it, after it was last above.
        outside = [n for n in self.near if n[1]>.8 and n[2]<-.42 and n[0]>high[-1][0]]
        drop = run[0][2]-run[-1][2] if len(run)>1 else 0
        made, sure = None, .6
        if len(run)>=2 and drop>.3 and not (outside and outside[0][0]<run[0][0]):
            if t-run[-1][0]<.1 and not under and run[-1][2]>-1.2:
                return
            made, sure = True, .97 if len(run)>=3 or under else .93
        elif outside and not run and (len(outside)>1 or t-last>.1):
            made, sure = False, .97
        else:
            # Off the rim and up out of the picture. Give it time to come back down.
            rising = len(self.near)>1 and self.near[-1][2]>-.2 and (self.near[-1][2]-self.near[-2][2])/(last-self.near[-2][0])>1
            if t-last<(1.4 if rising or self.near[-1][2]>.1 else .4) and t-first<4:
                return
            if run:
                # One look inside the net. It counts only when the ball came out underneath.
                made, sure = (True, .9) if under else (None, .6)
            elif high[-1][1]<.62 and any(n[1]<.62 and n[2]<-1.4 and 0<n[0]-high[-1][0]<.35 for n in self.near):
                # Right over the rim, then right under it, and never seen in between.
                made, sure = None, .6
            elif min(n[1] for n in high)<2.1 and (len(self.near)>1 or high[0][1]<1.2):
                made, sure = False, .9
            else:
                self.near = []
                return
        at = run[0][0] if run else min(high, key=lambda n: n[1])[0]
        if made is False and self.blind(high[-1][0], outside[0][0] if outside else high[-1][0]+.4):
            made, sure = None, .6
        return self.report(at, t, made, sure, cfg, wall_ms)

    def blind(self, begin, end):
        """Frames went missing in between, so not seeing the ball in the net proves nothing."""
        inside = [t for t in self.times if begin-.01<=t<=end+.01]
        return any(b-a>.09 for a, b in zip(inside, inside[1:]))

    def missed(self, t, ball, cfg, wall_ms):
        """A ball that went up toward the hoop, left the picture over the rim and came back down beside it.
        The whole net is always in view, so a ball that never showed up in it did not go in."""
        # A rising object and an unrelated low one later are not evidence of
        # a miss. Require the return flight and keep those actual observations.
        if self.near or t-self.quiet<=1.8 or not ball or not ball['alone']:
            return
        down = [p for p in self.path if t-p[0]<.2]
        if self.fell(t, down):
            sure = not self.blind(t-.9, t)
            self.near = [(at, float(np.linalg.norm(v[:2]-self.hoop[:2])), float(v[2]-self.hoop[2]),
                          quality, v, b['whole']) for at, v, quality, b in down]
            return self.report(t-.45, t, False if sure else None, .9 if sure else .6, cfg, wall_ms)

    def fell(self, t, down):
        """The ball dropped into the picture from above the rim, close to the hoop."""
        if len(down)<4 or any(t-p[0]<.6 and p[0]<down[0][0] for p in self.path):
            return False
        if any(np.linalg.norm(b[1]-a[1])>45*(b[0]-a[0])+.4 for a, b in zip(down, down[1:])):
            return False
        when = np.array([p[0] for p in down])-down[0][0]
        a, b = down[0][1], down[-1][1]
        speed = np.polyfit(when, [p[1][2] for p in down], 1)[0]-16.1*when[-1]
        if a[2]<6.8 or speed>-10 or b[2]>a[2] or b[2]+speed**2/64.4<self.hoop[2]+.8:
            return False
        # Where it was when it passed rim height.
        ago = (-speed-math.sqrt(max(0, speed**2-64.4*(self.hoop[2]-b[2]))))/32.2
        side = (b[:2]-a[:2])/when[-1]
        over = b[:2]-side*ago-self.hoop[:2]
        return np.linalg.norm(over)<7 and over[0]>-1.5

    def report(self, at, t, made, sure, cfg, wall_ms):
        close, self.near = self.near, []
        # A ball that bounces on the rim twice is still one miss.
        again, self.last = made is False and t-self.last<1.3, t
        self.quiet = t+.35
        if again:
            return None
        # Times in the track count back from the last place the ball was measured.
        end = close[-1][0] if close else at
        shooter, spot, when = self.shooter(at, self.origin(close))
        points = place = None
        if spot is not None:
            points, place = value_and_spot(spot, self.court, dict(cfg, freeThrow=False))
        if cfg.get('freeThrow'):
            spot, when = [self.court['ft'], self.court['width']/2], None
            points, place = 1, dict(x=round(self.court['ft']*94/self.court['length'], 1), y=25.)
        reasons = [] if made is not None else ['Check rim crossing']
        if not points:
            reasons.append('Check release location')
        event = dict(id=str(uuid4()), epoch=cfg['epoch'], captured=wall_ms-round((t-end)*1000), revision=cfg.get('revision', 0),
                     team='unknown', who=self.people.called(shooter, when, self.looks) if shooter else None, points=points, made=made, jersey=None, spot=place,
                     confidence=round(sure, 3), verified=False, solo=True,
                     trace=not close and None or [[round((n[0]-end)*1000), *position(n[4], self.court, cfg['basket']), round(float(n[4][2]), 2)] for n in close],
                     sector=None, contact=None, basket=cfg['basket'], court=self.court, reason=' · '.join(reasons))
        event['arc'] = self.arc(close, spot, when, end, cfg)
        self.after = dict(id=event['id'], epoch=event['epoch'], t=end, until=end+3, turn=0, captured=event['captured']) if made is False else None
        return event

    def arc(self, close, spot, when, end_at, cfg):
        """The likely flight between the shooter and the first place the ball was measured near the rim. An estimate."""
        first = close[0] if close else None
        if spot is None or first is None or first[2]<-.3:
            return None
        start, end = np.array([*spot, 7.]), first[4]
        away = float(np.linalg.norm(end[:2]-start[:2]))
        if away<2:
            return None
        # The ball only reaches the camera from above, so its fall says how high it went.
        time = min(max(first[0]-when, .45), 1.6) if when else .55+.034*away
        up = (end[2]-start[2]+16.087*time*time)/time
        return [[round((first[0]-end_at-time*(1-u))*1000), *position(start+(end-start)*u, self.court, cfg['basket']),
                 round(float(start[2]+up*time*u-16.087*(time*u)**2), 2)] for u in np.linspace(0, 1, 13)]

    # ---- who shot it? ----
    def beside(self, ball, spot):
        """How far a ball is from the upright line through a person, and how high up on it.
        The direction to a far ball is exact, its distance is not, so distance counts little."""
        ray = ball['xyz']-self.cam.center
        far = np.linalg.norm(ray)
        ray = ray/far
        flat = ray[:2]@ray[:2]
        if flat<.02:
            return 9., 0.
        k = (spot-self.cam.center[:2])@ray[:2]/flat
        at = self.cam.center+ray*k
        return float(np.linalg.norm(at[:2]-spot)+.12*max(0, abs(k-far)-.08*far)), float(at[2])

    def origin(self, close):
        """Where the ball came from, worked back from how it fell toward the rim. None when it was first seen after a bounce."""
        fall = []
        for n in close:
            if fall and (n[2]>fall[-1][2]-.05 or n[0]-fall[-1][0]>.1):
                break
            fall.append(n)
            # From here on it may have touched the rim.
            if math.hypot(n[1]-.75, n[2])<.42:
                break
        if len(fall)<3 or fall[0][2]<.25:
            return None
        t = np.array([n[0] for n in fall])-fall[0][0]
        p = np.array([n[4] for n in fall])
        speed = np.array([np.polyfit(t, p[:, k], 1)[0] for k in (0, 1)])
        drop = np.polyfit(t, p[:, 2]+16.1*t*t, 1)[0]
        flat = float(np.linalg.norm(speed))
        if flat<3 or drop>-4:
            return None
        # Hands let go about seven feet up.
        above = p[0, 2]-7
        time = (-drop+math.sqrt(drop*drop+64.4*above))/32.2 if above>0 else 0
        rise = len(fall)
        return p[0, :2]-self.hoop[:2]-speed*time, 9. if rise>4 else 13.

    def rises(self, begin, end):
        """Every stretch where one ball moved smoothly from frame to frame."""
        live, done = [], []
        for t, balls in self.seen:
            if not begin<t<end:
                continue
            used, going = set(), []
            for c in live:
                before, last = c[-1]
                if t-before>.12:
                    done.append(c)
                    continue
                best, far = None, np.linalg.norm(last['xyz']-self.cam.center)
                for i, b in enumerate(balls):
                    if i in used or b.get('known') or not .6<b['r']/last['r']<1.6:
                        continue
                    step = np.linalg.norm(b['uv']-last['uv'])
                    if len(c)>1:
                        off = np.linalg.norm(b['uv']-last['uv']-(last['uv']-c[-2][1]['uv'])*(t-before)/(before-c[-2][0]))
                        if off>4+.6*step:
                            continue
                    else:
                        # Nobody throws faster than this.
                        off = step
                        if step>45*(t-before)/far*340+4:
                            continue
                    if best is None or off<best[0]:
                        best = off, i, b
                if best:
                    used.add(best[1])
                    c.append((t, best[2]))
                going.append(c)
            live = going+[[(t, b)] for i, b in enumerate(balls) if i not in used and not b.get('known')]
        return [c for c in done+live if len(c)>2]

    def shooter(self, at, origin=None):
        """The person whose hands the ball rose from, at about the right moment before it reached the rim.
        Without that sight of it, how the ball came down can point back at someone standing alone there."""
        best = None
        for c in self.rises(at-2.3, at-.2):
            t, ball = c[0]
            near = sorted(((*self.beside(ball, spot), v['id'], v, spot) for v, spot in self.people.at(t)), key=lambda e: (e[0], e[2]))
            if not near:
                continue
            gap, height, _, v, spot = near[0]
            up = (self.beside(c[-1][1], spot)[1]-height)/(c[-1][0]-t)
            late = t-at+.55+.034*np.linalg.norm(spot-self.hoop[:2])
            alone = len(near)==1 or near[1][0]-gap>1
            if up>8 and gap<GAP and alone and 5<height<9.5 and -.35<late<.45:
                score = len(c)*min(up, 20)*(1.5-gap)
                if best is None or score>best[0]:
                    best = score, v, spot, t
        if best:
            return best[1:]
        # With several players that points at the wrong one as often as the right one.
        if origin and self.crowd<2:
            place, blur = origin
            far, votes = np.linalg.norm(place), []
            when = at-(.55+.034*far)
            for v, spot in self.people.at(when):
                there = spot-self.hoop[:2]
                away = np.linalg.norm(there)
                turn = abs((math.degrees(math.atan2(there[1], there[0])-math.atan2(place[1], place[0]))+180)%360-180)
                votes.append((math.exp(-.5*((turn/blur)**2+((away-far)/(3+.25*away))**2)), v['id'], v, spot))
            votes.sort(key=lambda e: (-e[0], e[1]))
            if votes and votes[0][0]>SURE and (len(votes)==1 or votes[0][0]>MORE*votes[1][0]):
                return votes[0][2], votes[0][3], when
        # Someone shooting alone needs no proof.
        around = self.people.at(at-.95)
        if len(around)==1 and self.crowd<2:
            v, spot = around[0]
            when = at-(.55+.034*np.linalg.norm(spot-self.hoop[:2]))
            return v, min(v['path'], key=lambda e: abs(e[0]-when))[1], when
        return None, None, None

    # ---- who got it back? ----
    def loose(self, c):
        """A stretch where the ball flew or bounced freely. A head is as round as a ball, but it stays on its shoulders."""
        (t0, first), (t1, last) = c[0], c[-1]
        if t1-t0<.09 or np.linalg.norm(last['uv']-first['uv'])<1.2*first['r']:
            return False
        # Shoulders and knees look round too, but they never stand free of everything else.
        if np.mean([b['alone'] for _, b in c])<.6 or np.mean([b['quality'] for _, b in c])<.7:
            return False
        for v, _ in self.people.at((t0+t1)/2):
            on = 0
            for t, ball in c:
                gap, height = self.beside(ball, min(v['path'], key=lambda e: abs(e[0]-t))[1])
                on += gap<1 and 4.9<height<6.9
            if on>.6*len(c):
                return False
        return True

    def rebound(self, t, balls):
        """The loose ball's flight ended in someone's hands. When it ended anywhere else, a person says who got it."""
        a = self.after
        if not a or t-a['t']<.5:
            return
        if t>a['until']:
            self.after = None
            return
        a['turn'] += 1
        if a['turn']%4:
            return
        flights = [c for c in self.rises(a['t']+.08, t+.01) if self.loose(c)]
        if not flights:
            return
        when, ball = max(flights, key=lambda c: c[-1][0])[-1]
        if t-when<QUIET:
            return
        self.after = None
        x, y = ball['uv']
        if x<30 or y<30 or x>930 or y>690:
            return
        near = sorted(((*self.beside(ball, spot), v['id'], v) for v, spot in self.people.at(when+.05)), key=lambda e: (e[0], e[2]))
        if not near or near[0][0]>REACH or not .8<near[0][1]<9.5 or len(near)>1 and near[1][0]-near[0][0]<APART:
            return
        name = self.people.called(near[0][3], when, self.looks)
        if name:
            return dict(id=str(uuid4()), kind='rebound', shot=a['id'], epoch=a['epoch'], who=name,
                        captured=a['captured']+round((when-a['t'])*1000), confidence=.8)

    def live(self, t, cfg):
        """Measured places only, for the court drawing."""
        spot = self.path[-1][1] if self.path and t-self.path[-1][0]<.15 and self.path[-1][2]>.7 else None
        return dict(epoch=cfg['epoch'], ball=[*position(spot, self.court, cfg['basket']), round(float(spot[2]), 2)] if spot is not None else None,
                    players=[dict(id=v['id'], team=None, jersey=None, who=v['who'], xy=position(v['at'], self.court, cfg['basket']),
                                  age=round((t-v['t'])*1000)) for v in self.people.tracks.values() if t-v['t']<.6 and v['count']>=2])

    def lineup(self, t):
        """People in view with the color of their clothes, so someone can say who is who. No pictures."""
        def swatch(lab):
            b, g, r = cv2.cvtColor(np.uint8([[np.clip(lab, 0, 255)]]), cv2.COLOR_LAB2BGR)[0, 0]
            return f'#{r:02x}{g:02x}{b:02x}'
        out = []
        for v in self.people.tracks.values():
            if t-v['t']<1 and v['count']>=3 and v['worn']:
                main = [c for c, _ in v['worn'][:2]]
                out.append(dict(id=v['id'], who=v['who'], xy=position(v['at'], self.court, 'left'), colors=[swatch(c) for c in main],
                                look=[[round(float(x), 1) for x in c] for c in main]+[None]*(2-len(main))))
        return out

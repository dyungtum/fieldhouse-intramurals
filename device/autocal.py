"""Line up a camera by itself, from one still picture of the hoop it is mounted on.

Every hoop has one thing of a known size: the rim, 18 inches across. Straight edges in the
room (walls, doors, court lines) show how the lens bends and which way is up. Painted court
lines, when there are any, give the rim height, the lane and the three-point line. Nothing
is assumed silently: each part says whether it was measured or is a normal value.

Camera frame: x right, y down, z forward. Lengths are in feet.
"""
import json
import math
import subprocess
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

BINS = 12
RIM, TUBE = .75, .802
# The lens on this unit, measured from straight edges on the first mounted one.
LENS = (472., -.047)
ARCS = ((19.75, 19.75), (20.75, 20.75), (22.146, 21.65), (23.75, 22.))
CIRCLE = np.linspace(0, 2*np.pi, 72, endpoint=False)


class NotFound(ValueError):
    pass


# ---- the picture ----
def steady(frames):
    """People move and the hoop does not, so the middle value of many frames is the empty court."""
    return np.median(np.stack(frames), 0).astype(np.uint8)


def focus(image):
    """0 to 100. A sharp edge is much steeper up close than from a distance. A blurred one is not."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(np.float32)

    def steep(sigma):
        g = cv2.GaussianBlur(gray, (0, 0), sigma)
        return float(np.percentile(np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)), 99))
    fine, coarse = steep(1.2), steep(6)
    if fine < 12:
        return 0
    return round(100*float(np.clip((fine/coarse-1.05)/1.6, 0, 1)))


def dark(image):
    """Nobody could play in this. Without light the camera only shows its own noise and glow."""
    gray = cv2.GaussianBlur(cv2.cvtColor(image[::4, ::4], cv2.COLOR_BGR2GRAY), (0, 0), 1.5)
    return bool(gray.mean()<45 and np.percentile(gray, 98)<80)


def edges(image):
    soft = cv2.GaussianBlur(image, (0, 0), 1.3)
    gx, gy = cv2.Sobel(soft, cv2.CV_32F, 1, 0), cv2.Sobel(soft, cv2.CV_32F, 0, 1)
    k = np.argmax(gx**2+gy**2, 2)[..., None]
    gx, gy = np.take_along_axis(gx, k, 2)[..., 0], np.take_along_axis(gy, k, 2)[..., 0]
    found = cv2.Canny(gx.astype(np.int16), gy.astype(np.int16), 16, 40, L2gradient=True) > 0
    return found, np.arctan2(gy, gx)


class Edges:
    """How far each pixel is from an edge that runs in a given direction."""
    def __init__(self, image):
        self.found, self.angle = edges(image)
        turn = np.floor((self.angle % np.pi)/np.pi*BINS).astype(int) % BINS
        self.far = np.stack([np.minimum(cv2.distanceTransform(
            (~(self.found & ((turn==i) | (turn==(i+1) % BINS) | (turn==(i-1) % BINS)))).astype(np.uint8),
            cv2.DIST_L2, 3), 30) for i in range(BINS)])
        self.shape = self.found.shape

    def near(self, uv, closed=True):
        """Distance from each point of a curve to the closest edge running along that curve."""
        h, w = self.shape
        if closed:
            step = np.roll(uv, -1, -2)-np.roll(uv, 1, -2)
        else:
            step = np.gradient(uv, axis=-2)
        turn = np.arctan2(np.nan_to_num(step[..., 1]), np.nan_to_num(step[..., 0]))+np.pi/2
        turn = np.floor((turn % np.pi)/np.pi*BINS).astype(int) % BINS
        ok = np.isfinite(uv).all(-1)
        x, y = (np.rint(np.where(ok, uv[..., i], -1)).astype(int) for i in (0, 1))
        ok &= (x>=0) & (y>=0) & (x<w) & (y<h)
        out = np.full(x.shape, 30., np.float32)
        out[ok] = self.far[turn[ok], y[ok], x[ok]]
        return out, ok


# ---- the lens ----
class Lens:
    def __init__(self, f, k, c):
        self.f, self.k, self.c = float(f), float(k), np.asarray(c, float)

    def project(self, p):
        r = np.hypot(p[..., 0], p[..., 1])
        a = np.arctan2(r, p[..., 2])
        # Past this angle the lens model folds back on itself.
        limit = 1.75 if self.k>=0 else min(1.75, .97*math.sqrt(-1/(3*self.k)))
        d = np.where(a<limit, self.f*a*(1+self.k*a*a), np.nan)/np.maximum(r, 1e-9)
        return np.stack([p[..., 0]*d+self.c[0], p[..., 1]*d+self.c[1]], -1)

    def rays(self, uv):
        q = (np.asarray(uv, float)-self.c)/self.f
        d = np.hypot(q[..., 0], q[..., 1])
        a = d.copy()
        for _ in range(7):
            a = a-(a*(1+self.k*a*a)-d)/np.maximum(1+3*self.k*a*a, .05)
        return np.concatenate([q/np.maximum(d, 1e-9)[..., None]*np.sin(a)[..., None], np.cos(a)[..., None]], -1)

    def straight(self, p):
        """How far these pixels are from being one straight edge, and the plane that edge lies in."""
        rays = self.rays(p)
        normal = np.linalg.svd(rays, full_matrices=False)[2][2]
        return math.sqrt(np.mean((np.arcsin(np.clip(rays@normal, -1, 1))*self.f)**2)), normal


def basis(n):
    a = np.where(np.abs(n[..., :1])<.8, np.array([1., 0, 0]), np.array([0, 1., 0]))
    u = np.cross(n, a)
    u /= np.linalg.norm(u, axis=-1, keepdims=True)
    return u, np.cross(n, u)


# ---- straight edges ----
def runs(edge, shortest=45):
    """Follow edge pixels into ordered curves, then cut them at corners."""
    h, w = edge.shape
    left = edge.found.copy()
    around = [(a, b, math.hypot(a, b)) for r in (1, 2) for a in range(-r, r+1) for b in range(-r, r+1)
              if max(abs(a), abs(b))==r and (r==1 or a%2==0 and b%2==0)]

    def walk(x, y, dx, dy):
        path = []
        while True:
            best = None
            for a, b, l in around:
                i, j = x+a, y+b
                if 0<=i<w and 0<=j<h and left[j, i]:
                    turn = (a*dx+b*dy)/l
                    if turn>.5 and (best is None or turn-.25*l>best[0]):
                        best = turn-.25*l, i, j, a/l, b/l
            if best is None:
                return path
            _, x, y, a, b = best
            left[y, x] = False
            path.append((x, y))
            dx, dy = .8*dx+.2*a, .8*dy+.2*b
            n = math.hypot(dx, dy)
            dx, dy = dx/n, dy/n

    def split(p):
        if len(p)<shortest:
            return []
        t = np.linspace(-1, 1, len(p))
        a = np.vander(t, 4)
        miss = np.hypot(*(p-a@np.linalg.lstsq(a, p, rcond=None)[0]).T)
        if miss.max()<2.6 and math.sqrt(np.mean(miss**2))<.8:
            return [p]
        if len(p)<2*shortest:
            return []
        k = 12
        a, b = p[k:-k]-p[:-2*k], p[2*k:]-p[k:-k]
        turn = np.abs(a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0])/(np.hypot(*a.T)*np.hypot(*b.T))
        j = int(turn.argmax())+k
        return split(p[:j-3])+split(p[j+3:])
    out = []
    for y, x in zip(*np.nonzero(edge.found)):
        if not left[y, x]:
            continue
        left[y, x] = False
        t = edge.angle[y, x]+np.pi/2
        dx, dy = math.cos(t), math.sin(t)
        path = walk(x, y, -dx, -dy)[::-1]+[(x, y)]+walk(x, y, dx, dy)
        if len(path)>=shortest:
            out += split(np.array(path, float))
    return out


def square(lines, lens, tries, seed=0):
    """Best three directions at right angles, scored by the length of edge that agrees with them."""
    size = np.array([min(len(p), 250) for p in lines], float)
    miss, normals = map(np.array, zip(*[lens.straight(p) for p in lines]))
    ok = miss<1.2
    if ok.sum()<6:
        return 0, None, [0, 0, 0]
    m, w = normals[ok], size[ok]*np.exp(-(miss[ok]/.9)**2)
    rng, chance, best = np.random.default_rng(seed), w/w.sum(), (0, None, [0, 0, 0])
    if (chance>0).sum()<3:
        return best
    for _ in range(tries):
        i, j, l = rng.choice(len(m), 3, p=chance, replace=False)
        a = np.cross(m[i], m[j])
        n = np.linalg.norm(a)
        if n<.15:
            continue
        a /= n
        b = np.cross(m[l], a)
        n = np.linalg.norm(b)
        if n<.15:
            continue
        b /= n
        axes = np.stack([a, b, np.cross(a, b)])
        off = np.arcsin(np.clip(np.abs(m@axes.T), 0, 1))
        fit = np.exp(-(off/.021)**2)
        own = [float((w*fit[:, k]*(fit.argmax(1)==k)).sum()) for k in range(3)]
        # Two directions alone are easy to find by accident. The third one has to show up too.
        value = float((w*fit.max(1)).sum())+min(own)
        if value>best[0]:
            best = value, axes, own
    return best


def measure_lens(lines, size):
    """Lens and square directions from straight edges, or None when the view has too few of them."""
    if len(lines)<8:
        return None
    middle = np.array(size)/2
    scale = size[0]/960
    grid = [(f*scale, k) for f in range(400, 561, 20) for k in (-.1, -.05, 0, .05)]
    rough = max(((*square(lines, Lens(f, k, middle), 140), f, k) for f, k in grid), key=lambda r: r[0])
    around = [(rough[3]+a*scale, rough[4]+b) for a in (-10, 0, 10) for b in (-.025, 0, .025)]
    value, axes, own, f, k = max(((*square(lines, Lens(f, k, middle), 400), f, k) for f, k in around), key=lambda r: r[0])
    if axes is None or min(own)<170 or value<1500:
        return None
    first = np.array([f/472, k, 0, 0, 0, 0, 0])
    x = first.copy()

    def unpack(x):
        return Lens(x[0]*472, x[1], middle+x[2:4]*100), cv2.Rodrigues(x[4:7])[0]@axes
    for reach in (2.5, 1.6, 1, .8):
        lens, turned = unpack(x)
        chosen = []
        for p in lines:
            miss, normal = lens.straight(p)
            off = np.abs(np.arcsin(np.clip(turned@normal, -1, 1)))
            j = int(off.argmin())
            if miss<1.6 and off[j]<math.radians(reach):
                chosen.append((p[np.linspace(0, len(p)-1, min(24, len(p)//5)).astype(int)], j, min(len(p), 250)))
        if len(chosen)<6:
            return None

        def residual(x):
            lens, turned = unpack(x)
            parts = []
            for p, j, length in chosen:
                flat = lens.rays(p)@np.stack(basis(turned[j])).T
                normal = np.linalg.svd(flat, full_matrices=False)[2][1]
                parts.append(np.arcsin(np.clip(flat@normal, -1, 1))*lens.f*math.sqrt(length/len(p))/5)
            # A gentle pull toward the center of the sensor and the lens this unit ships with.
            return np.concatenate(parts+[x[2:4]*8, [(x[1]-LENS[1])*4]])
        x = least_squares(residual, x, loss='soft_l1', max_nfev=40).x
    lens, turned = unpack(x)
    if not (330*scale<lens.f<650*scale and abs(x[1])<.2 and np.abs(x[2:4]).max()<.6):
        return None
    return lens, turned, len(chosen)


# ---- the rim ----
def ring(center, up, radius, points=CIRCLE):
    u, v = basis(up)
    return center[..., None, :]+radius*(np.cos(points)[:, None]*u[..., None, :]+np.sin(points)[:, None]*v[..., None, :])


def rim_score(edge, lens, center, up, blur, points=CIRCLE):
    """Share of the rim's two outlines that lie on an edge. Zero for mounts that make no sense."""
    above = -(center*up).sum(-1)
    away = np.linalg.norm(center, axis=-1)
    bad = (above<.3) | (above>4.6) | (above/away<.16)
    inside, outside = (lens.project(ring(center, up, r, points)) for r in (RIM, TUBE))
    a, seen_a = edge.near(inside)
    b, seen_b = edge.near(outside)
    fit = .5*np.exp(-a*a/(2*blur*blur))+.5*np.exp(-b*b/(2*blur*blur))
    seen = (seen_a & seen_b).sum(-1)
    with np.errstate(all='ignore'):
        spread = np.nan_to_num(np.nanmax(inside, -2)-np.nanmin(inside, -2)).min(-1)
    return np.where(bad, 0, fit.sum(-1)/np.maximum(seen, .7*len(points))*np.minimum(1, spread/(.1*edge.shape[1])))


def batches(run, count, size=10000):
    return np.concatenate([run(slice(i, i+size)) for i in range(0, count, size)])


def find_rim(edge, lens, ups, tries, seed=3):
    """Look for the rim everywhere in the picture. `ups` lists the possible up directions, or is None."""
    rng = np.random.default_rng(seed)
    h, w = edge.shape
    d = lens.rays(rng.uniform([.02*w, .02*h], [.98*w, .98*h], (tries, 2)))
    c = d*rng.uniform(1., 5.5, tries)[:, None]
    if ups is None:
        rise, around = np.radians(rng.uniform(12, 80, tries)), rng.uniform(0, 2*np.pi, tries)
        u, v = basis(d)
        n = -d*np.sin(rise)[:, None]+(u*np.cos(around)[:, None]+v*np.sin(around)[:, None])*np.cos(rise)[:, None]
    else:
        n = np.asarray(ups)[rng.integers(0, len(ups), tries)]
    few = CIRCLE[::3]
    s = batches(lambda i: rim_score(edge, lens, c[i], n[i], 6, few), tries)
    top = np.argsort(-s)[:260]
    c, n = c[top], n[top]
    for step in range(13):
        reach = .72**step
        i = np.repeat(np.arange(len(c)), 30)
        c2 = c[i]*(1+rng.normal(0, .1*reach, (len(i), 1)))+rng.normal(0, .14*reach, (len(i), 3))
        # A rim can sag a little. Without any other sign of up it can point anywhere.
        lean = (.16 if ups is None else .012)*reach
        n2 = n[i]+rng.normal(0, lean, (len(i), 3))
        n2 /= np.linalg.norm(n2, axis=1, keepdims=True)
        c, n = np.concatenate([c, c2]), np.concatenate([n, n2])
        s = batches(lambda i: rim_score(edge, lens, c[i], n[i], max(1.8, 6*.87**step)), len(c))
        order, keep = np.argsort(-s), []
        for j in order[:2500]:
            if all(np.linalg.norm(c[j]-c[q])+np.linalg.norm(n[j]-n[q])>.1*reach+.004 for q in keep):
                keep.append(j)
            if len(keep)>=max(24, 110-9*step):
                break
        # Keep different answers alive. The best looking ring is not always the rim.
        for j in order[:2500]:
            if all(np.linalg.norm(c[j]-c[q])+2*np.linalg.norm(n[j]-n[q])>1 for q in keep):
                keep.append(j)
            if len(keep)>=max(32, 130-9*step):
                break
        c, n, s = c[keep], n[keep], s[keep]
    out = []
    for j in np.argsort(-s):
        if all(np.linalg.norm(c[j]-b)+2*np.linalg.norm(n[j]-d)>.5 for _, b, d in out):
            out.append((float(s[j]), c[j], n[j]))
    return out[:6]


# ---- the floor ----
def lane_parts(lane, ft, arc, corner):
    """Court lines as seen from above, measured from the middle of the rim. x points at the court."""
    t = np.linspace
    parts = {'side': [np.column_stack([t(1, ft, 60), np.full(60, s*lane/2)]) for s in (-1, 1)],
             'stripe': [np.column_stack([np.full(40, ft), t(-lane/2, lane/2, 40)])],
             'circle': [np.column_stack([ft+6*np.cos(t(-1.57, 1.57, 50)), 6*np.sin(t(-1.57, 1.57, 50))])]}
    if arc:
        a = t(-1.15, 1.15, 90)
        p = np.column_stack([arc*np.cos(a), arc*np.sin(a)])
        parts['arc'] = [p[np.abs(p[:, 1])<corner-.05]]
    return parts


def floor_scores(edge, lens, pose, parts, blur):
    center, up, ahead, left = pose[:4]
    height, dx, dy, turn = pose[4:]
    out = {}
    for name, curves in parts.items():
        hits = seen = total = 0
        for p in curves:
            x = dx+p[:, 0]*math.cos(turn)-p[:, 1]*math.sin(turn)
            y = dy+p[:, 0]*math.sin(turn)+p[:, 1]*math.cos(turn)
            world = center+x[:, None]*ahead+y[:, None]*left-height*up
            uv = lens.project(np.where(world[:, 2:]>.05, world, np.nan))
            far, ok = edge.near(uv, closed=False)
            hits += float(np.exp(-far[ok]**2/(2*blur*blur)).sum())
            seen += int(ok.sum())
            total += len(p)
        out[name] = hits/seen if seen>.3*total else 0.
    return out


def find_floor(edge, lens, center, up, ahead, left):
    """Rim height, lane and lines, or None when no painted lane is in view."""
    best = None
    for lane in (12, 16, 10):
        parts = lane_parts(lane, 13.75, None, 0)
        for height in np.arange(6.5, 11.01, .125):
            for dy in (-.4, 0, .4):
                for turn in (-.02, 0, .02):
                    s = floor_scores(edge, lens, (center, up, ahead, left, height, 0, dy, turn), parts, 5)
                    value = s['side']+s['stripe']+.6*s['circle']
                    if best is None or value>best[0]:
                        best = value, lane, height, dy, turn
    _, lane, *start = best
    parts = lane_parts(lane, 13.75, None, 0)
    rng, x = np.random.default_rng(1), np.array([start[0], 0, start[1], start[2]])

    def value(x, blur):
        if not 6<=x[0]<=11.5 or np.abs(x[1:3]).max()>1.2 or abs(x[3])>.07:
            return 0
        s = floor_scores(edge, lens, (center, up, ahead, left, *x), parts, blur)
        return s['side']+s['stripe']+.6*s['circle']
    for step in range(16):
        blur = max(1.6, 5*.86**step)
        tries = [x]+[x+rng.normal(0, 1, 4)*[.3, .25, .25, .02]*.8**step for _ in range(70)]
        x = max(tries, key=lambda q: value(q, blur))
    s = floor_scores(edge, lens, (center, up, ahead, left, *x), parts, 2.4)
    if s['side']<.42 or s['stripe']<.42 or s['side']+s['stripe']+.6*s['circle']<1.35:
        return None
    arcs = []
    for arc, corner in ARCS:
        # The painted line is a hand wide and home courts are rarely exact.
        for give in (-.4, -.2, 0, .2, .4):
            fit = floor_scores(edge, lens, (center, up, ahead, left, *x), {'arc': lane_parts(lane, 13.75, arc+give, corner)['arc']}, 2.4)['arc']
            arcs.append((fit-.1*abs(give), arc, corner))
    fit, arc, corner = max(arcs)
    return dict(height=float(x[0]), dx=float(x[1]), dy=float(x[2]), turn=float(x[3]), lane=lane,
                arc=(arc, corner) if fit>.3 else None, scores={k: round(v, 2) for k, v in {**s, 'arc': fit}.items()})


# ---- all of it ----
def angles(matrix):
    """The yaw, pitch and roll that geometry.axes turns back into this matrix."""
    right, down, ahead = matrix
    yaw, pitch = math.atan2(ahead[1], ahead[0]), math.asin(np.clip(-ahead[2], -1, 1))
    level = np.array([math.sin(yaw), -math.cos(yaw), 0])
    below = np.cross(ahead, level)
    return [math.degrees(yaw), math.degrees(pitch), math.degrees(math.atan2(right@below, right@level))]


def line_up(image, court, say=lambda text: None):
    """Returns a camera view and court for geometry.Camera, with what was measured along the way."""
    h, w = image.shape[:2]
    sharp = focus(image)
    if sharp<18:
        raise NotFound('This camera is out of focus.')
    say('Finding straight edges')
    edge = Edges(image)
    lines = runs(edge)
    room = measure_lens(lines, (w, h))
    say('Looking for the rim')
    def judge(rim):
        """A ring is the hoop when the camera could hang behind it and the floor below it is a court."""
        score, center, up = rim
        away = center-(center@up)*up
        reach = np.linalg.norm(away)
        if reach<.35:
            return None
        away = away/reach
        if room:
            # Gravity comes from the room. The rim only tells which of its directions is up.
            k = int(np.abs(axes@up).argmax())
            up = axes[k]*np.sign(axes[k]@up)
            ahead = max((s*a for i, a in enumerate(axes) if i!=k for s in (1, -1)), key=lambda a: a@away)
        else:
            ahead = away
        left = np.cross(up, ahead)
        floor = find_floor(edge, lens, center, up, ahead, left) if room else None
        # Backboards put the camera one to two and a half feet behind the middle of the rim, not beside it.
        odd = max(0, reach-2.2)+max(0, abs(center@left)-.6)+max(0, -center@up-3)
        good = sum(min(1, floor['scores'][k]) for k in ('side', 'stripe', 'circle'))/3 if floor else 0
        return dict(score=score, center=center, up=up, ahead=ahead, left=left, floor=floor, value=score+.35*good-.09*odd)

    rims, lens = [], Lens(LENS[0]*w/960, LENS[1], (w/2, h/2))
    used = 0
    if room:
        lens, axes, used = room
        rims = find_rim(edge, lens, [s*a for a in axes for s in (1, -1)], 90000)
    if not rims or rims[0][0]<.45:
        plain = Lens(LENS[0]*w/960, LENS[1], (w/2, h/2))
        loose = find_rim(edge, plain, None, 260000)
        if not rims or loose[0][0]>rims[0][0]+.15:
            room, used, lens, rims = None, 0, plain, loose
    say('Reading the court lines')
    fits = [f for f in map(judge, [r for r in rims if r[0]>rims[0][0]-.22]) if f]
    if not fits:
        raise NotFound('The camera is right above the rim. Mount it on the backboard.')
    best = max(fits, key=lambda f: f['value'])
    if best['score']<.4 or best['value']<.38:
        raise NotFound('The rim is not in view.')
    score, center, up, ahead, left, floor = (best[k] for k in ('score', 'center', 'up', 'ahead', 'left', 'floor'))
    court = dict(court)
    if floor:
        # Nearly every rim is at 10 feet. The lines on a home court are rarely exact to the inch.
        height = floor['height']
        court.update(height=10. if abs(height-10)<.3 else round(height*12)/12, lane=floor['lane'], ft=court['rim']+13.75)
        if floor['arc']:
            court['arc'], court['corner'] = floor['arc']
        turn = floor['turn']
        ahead, left = ahead*math.cos(turn)+left*math.sin(turn), left*math.cos(turn)-ahead*math.sin(turn)
    turned = np.stack([ahead, left, up])
    spot = -turned@center
    view = dict(size=[w, h], K=[[lens.f, 0, float(lens.c[0])], [0, lens.f, float(lens.c[1])], [0, 0, 1]],
                D=[lens.k, 0., 0., 0.], rotation=angles(turned.T),
                position=[court['rim']+float(spot[0]), court['width']/2+float(spot[1]), court['height']+float(spot[2])],
                marks={}, auto=True, error=0., score=round(score, 3), focus=sharp)
    return dict(view=view, court=court, rim=round(score, 2), lens='measured' if room else 'usual',
                edges=used, lines=bool(floor), arc=bool(floor and floor['arc']),
                height='measured' if floor else 'usual', scores=floor['scores'] if floor else None,
                # How far the camera sits from the middle of the rim: behind it, to its left and above it.
                mount=[round(-float(spot[0]), 2), round(float(spot[1]), 2), round(float(spot[2]), 2)])


def elsewhere(image, court, say=lambda text: None):
    """The same, in a process of its own, so the picture on the phone and the shot tracker never wait for it.
    The picture travels through a pipe and is never written down."""
    work = subprocess.Popen([sys.executable, __file__, '--pipe'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    try:
        work.stdin.write(json.dumps(court).encode()+b'\n'+cv2.imencode('.png', image)[1].tobytes())
        work.stdin.close()
        for line in work.stdout:
            news = json.loads(line)
            if 'step' in news:
                say(news['step'])
            elif 'missing' in news:
                raise NotFound(news['missing'])
            else:
                return news['found']
        raise RuntimeError('The search stopped early.')
    finally:
        work.kill()
        work.wait()


def pipe():
    def tell(**news):
        print(json.dumps(news), flush=True)
    court = json.loads(sys.stdin.buffer.readline())
    image = cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(), np.uint8), cv2.IMREAD_COLOR)
    try:
        tell(found=line_up(image, court, lambda text: tell(step=text)))
    except NotFound as exc:
        tell(missing=str(exc))


if __name__=='__main__' and sys.argv[1:]==['--pipe']:
    cv2.setNumThreads(2)
    pipe()
elif __name__=='__main__':
    import time
    from geometry import Camera, layout
    from worker import DEFAULT
    picture = cv2.imread(sys.argv[1])
    began = time.time()
    found = line_up(picture, DEFAULT, lambda text: print(f'{time.time()-began:5.1f}s', text))
    print(f'{time.time()-began:5.1f}s', json.dumps(found, indent=1))
    if len(sys.argv)>2:
        cam, court = Camera(found['view']), found['court']
        for r in (RIM, TUBE):
            pts = [[court['rim']+r*math.cos(a), court['width']/2+r*math.sin(a), court['height']] for a in CIRCLE]
            cv2.polylines(picture, [np.rint(cam.project(pts)).astype(np.int32)], True, (60, 230, 90), 1, cv2.LINE_AA)
        for curves in lane_parts(court['lane'], court['ft']-court['rim'], court['arc'], court['corner']).values():
            for p in curves:
                uv = cam.project(np.column_stack([p[:, 0]+court['rim'], p[:, 1]+court['width']/2, np.zeros(len(p))]))
                cv2.polylines(picture, [np.rint(uv[uv[:, 0]>-900]).astype(np.int32)], False, (40, 200, 255), 1, cv2.LINE_AA)
        cv2.imwrite(sys.argv[2], picture)

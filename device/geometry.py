"""Calibrate in native stream pixels. World coordinates in feet from the monitored end."""
import math
import cv2
import numpy as np
from scipy.optimize import least_squares


def layout(court):
    length, w, lane, ft, rim, height = [float(court[k]) for k in
        ('length', 'width', 'lane', 'ft', 'rim', 'height')]
    if not (35 <= length <= 110 and 20 <= w <= 65 and 4 <= lane < w and
            2 < rim < ft < length / 2 and 5 <= height <= 12 and
            0 <= court['corner'] <= w/2 and 0 <= court['arc'] <= 32):
        raise ValueError('Check court dimensions.')
    mid = w / 2
    marks = {'Rim center': [rim, mid, height], 'Stripe center': [ft, mid, 0],
             'Center court': [length/2, mid, 0], 'Baseline center': [0, mid, 0]}
    for label, sign in [('A', -1), ('B', 1)]:
        side = mid + sign * lane/2
        marks.update({label+' baseline corner': [0, mid*(1+sign), 0],
                      label+' lane baseline': [0, side, 0],
                      label+' lane elbow': [ft, side, 0],
                      label+' half court': [length/2, mid*(1+sign), 0],
                      label+' board lower': [rim-1.25, mid+sign*3, height-1],
                      label+' board upper': [rim-1.25, mid+sign*3, height+2.5]})
    return marks


def initial(i, size):
    w, h = size
    f = w / math.radians(160)
    return dict(size=list(size), K=[[f, 0, w/2], [0, f, h/2], [0, 0, 1]],
                D=[0.0]*4, rotation=[31*(1-2*i), 54, 30*(1-2*i)], marks={})


def axes(rotation):
    yaw, pitch, roll = np.radians(rotation)
    f = np.array([np.cos(yaw)*np.cos(pitch), np.sin(yaw)*np.cos(pitch), -np.sin(pitch)])
    right = np.array([np.sin(yaw), -np.cos(yaw), 0])
    down = np.cross(f, right)
    return np.stack([right*np.cos(roll)+down*np.sin(roll),
                     down*np.cos(roll)-right*np.sin(roll), f])


class Camera:
    def __init__(self, p):
        self.K, self.D = np.array(p['K'], float), np.array(p['D'], float)
        self.R = axes(p['rotation'])
        self.center = np.array(p['position'], float)
        self.size = p['size']

    def project(self, xyz):
        local = (np.asarray(xyz).reshape(-1, 3)-self.center) @ self.R.T
        uv = cv2.fisheye.projectPoints(local.reshape(-1, 1, 3), np.zeros(3),
                                       np.zeros(3), self.K, self.D)[0].reshape(-1, 2)
        # Behind the lens, or so far to the side that the lens model folds back into the picture.
        bend = float(np.ravel(self.D)[0])
        limit = min(1.75, .97*math.sqrt(-1/(3*bend))) if bend < 0 else 1.75
        uv[(local[:, 2] <= 0) | (np.arctan2(np.hypot(local[:, 0], local[:, 1]), local[:, 2]) > limit)] = -1000
        return uv

    def rays(self, uv):
        xy = cv2.fisheye.undistortPoints(np.array(uv, float).reshape(-1, 1, 2), self.K, self.D)
        v = np.column_stack([xy.reshape(-1, 2), np.ones(len(xy))]) @ self.R
        return v / np.linalg.norm(v, axis=1, keepdims=True)

    def floor(self, uv):
        ray = self.rays([uv])[0]
        if ray[2] < -.04:
            return (self.center - ray*self.center[2]/ray[2])[:2]

    def coverage(self, court):
        w, h = self.size
        grid = [[x*court['length']/96, y*court['width']/50, 0]
                for y in range(51) for x in range(49)]
        px = self.project(grid)
        return ((px >= 0) & (px < [w, h])).all(axis=1).astype(int).tolist()


def solve(p, court, index):
    refs = layout(court)
    pts = p['marks']
    if len(pts) < 6 or 'Rim center' not in pts:
        raise ValueError('Mark the rim and at least five other landmarks.')
    obj = np.array([refs[k] for k in pts], float)
    xy = np.array(list(pts.values()), float)
    if xy.shape != (len(pts), 2) or not ((xy >= 0) & (xy < p['size'])).all():
        raise ValueError('Mark points inside the feed.')
    mid = court['width']/2
    start = [court['rim']-1.5, mid+(1-2*index)*.223, court['height']+2.5]

    def camera(v):
        return Camera(dict(p, rotation=v[3:], position=v[:3]))

    def residual(v):
        return (camera(v).project(obj)-xy).ravel()

    seed = p.get('position', start) + p['rotation']
    # Keep the choice in the result. Dropping it here made the next save refit a pose set by hand.
    if p.get('manual'):
        fit = np.array(seed)
    else:
        fit = min([least_squares(residual, seed[:5]+[r], loss='soft_l1', f_scale=4)
                   for r in {seed[5], -seed[5], 0}], key=lambda x: x.cost).x
    cam = camera(fit)
    misses = np.linalg.norm(residual(fit).reshape(-1, 2), axis=1)
    error = float(np.sqrt(np.mean(misses**2)))
    if not error < 15 or not np.linalg.norm(fit[:3]-start) < 4:
        raise ValueError('Pose inconsistent with mount. Check orientation, lens and landmarks.')
    w, h = p['size']
    left, right, top, bottom = cam.rays([[0, h/2], [w-1, h/2], [w/2, 0], [w/2, h-1]])
    fov = lambda a, b: round(math.degrees(math.acos(np.clip(a@b, -1, 1))), 2)
    return dict(p, position=fit[:3].tolist(), rotation=fit[3:].tolist(), error=round(error, 3),
                residuals={k: round(float(m), 1) for k, m in zip(pts, misses)},
                fov=[fov(left, right), fov(top, bottom)])


def board(frame):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    ok, corners = cv2.findChessboardCornersSB(gray, (9, 6))
    if not ok:
        raise ValueError('Show all 9 × 6 inner checkerboard corners.')
    return corners.astype(np.float64)


def intrinsics(samples, p):
    if len(samples) < 12:
        raise ValueError('Capture at least 12 varied board angles and positions.')
    obj = np.zeros((54, 1, 3), np.float64)
    obj[:, 0, :2] = np.mgrid[0:9, 0:6].T.reshape(-1, 2)
    flags = cv2.fisheye.CALIB_RECOMPUTE_EXTRINSIC | cv2.fisheye.CALIB_FIX_SKEW
    rms, k, d, *_ = cv2.fisheye.calibrate([obj]*len(samples), samples, tuple(p['size']),
                                           None, None, flags=flags)
    if not rms < 3 or not np.isfinite(k).all() or not np.isfinite(d).all():
        raise ValueError('Lens fit failed. Repeat with more varied samples.')
    return dict(p, K=k.tolist(), D=d.ravel().tolist(), lensError=round(rms, 3))


def value_and_spot(pos, court, config):
    x, y = map(float, pos)
    if not (0 <= x <= court['length'] and 0 <= y <= court['width']):
        return None, None
    cross = abs(y-court['width']/2)
    distance = math.hypot(max(x-court['rim'], 0), cross)
    margin = max(distance-court['arc'], cross-court['corner'])
    points = (None if abs(margin) < 1 else 3 if margin > 0 else 2) if court['arc'] else 2
    if config['freeThrow']:
        points = 1 if abs(x-court['ft']) < 3 and cross < 4 else None
    u, v = x*94/court['length'], y*50/court['width']
    if config['basket'] == 'right':
        u, v = 94-u, 50-v
    return points, dict(x=round(u, 1), y=round(v, 1))

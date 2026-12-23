"""One track space and one shot state machine for a single monitored hoop."""
import math
from collections import Counter, deque
from uuid import uuid4
import numpy as np
from scipy.optimize import linear_sum_assignment
from geometry import value_and_spot


def team_color(color, colors):
    votes = sorted((np.linalg.norm(color-np.array(list(bytes.fromhex(code[1:])))), team)
                   for team, code in colors.items())
    return votes[0][1] if votes[0][0] < 105 and votes[1][0]-votes[0][0] > 35 else None


class Tracks:
    def __init__(self):
        self.tracks = {}
        self.serial = 0

    def update(self, t, detections, config):
        self.tracks = {k: v for k, v in self.tracks.items() if t-v['t'] < 1.45}
        old = list(self.tracks.values())
        costs = np.full((len(old), len(detections)), 1e5)
        for i, track in enumerate(old):
            dt = max(0, t-track['t'])
            estimate = track['pos']+min(dt, .75)*track['velocity']
            for j, d in enumerate(detections):
                distance = np.linalg.norm(estimate-d['pos'])
                color = np.linalg.norm(track['color']-d['color'])
                if distance < 2.4+dt*10 and color < 125:
                    costs[i, j] = distance+color*.024
        assignment = {j: old[i] for i, j in zip(*linear_sum_assignment(costs)) if costs[i, j] < 1e4}
        for j, d in enumerate(detections):
            track = assignment.get(j)
            if track is None:
                self.serial += 1
                track = self.tracks[self.serial] = dict(id=self.serial, velocity=np.zeros(2),
                    pos=d['pos'], color=d['color'], t=t, reads=deque(maxlen=6), team=None, observations=0)
            dt = t-track['t']
            if dt > .06:
                speed = (d['pos']-track['pos'])/dt
                track['velocity'] = .55*track['velocity']+.45*np.clip(speed, -18, 18)
            track.update(pos=d['pos'], t=t, color=.75*track['color']+.25*d['color'],
                         observations=track['observations']+1, confidence=d['confidence'])
            team = team_color(track['color'], config['colors'])
            if team != track['team']:
                track['reads'].clear()
            track['team'] = team
            self.identify(track,team,d.get('jersey'),config)
            d['track'] = track['id']

    def identify(self, track, team, jersey, config):
        if self.tracks.get(track['id']) is not track or track['team']!=team:
            return
        if team and jersey and config['rosters'][team].count(jersey)==1:
            track['reads'].append(jersey)
        best = Counter(track['reads']).most_common()
        track['jersey'] = best[0][0] if best and best[0][1] >= 2 and (
            len(best)==1 or best[0][1]>best[1][1]+1) else None

    def shooter(self, t, pos):
        candidates = sorted((np.linalg.norm(v['pos']-pos), k) for k, v in self.tracks.items()
                            if -.15 <= t-v['t'] < .55 and v['observations'] >= 2)
        if candidates and candidates[0][0] < 3.5 and (len(candidates)==1 or candidates[1][0]-candidates[0][0] > 1.25):
            player = self.tracks[candidates[0][1]].copy()
            if player['jersey'] and any(v['id']!=player['id'] and t-v['t']<.65 and
                    v['team']==player['team'] and v['jersey']==player['jersey'] for v in self.tracks.values()):
                player['jersey']=None
            return player


def locate(cameras, balls, diameter, previous=None):
    """Rank ray pairs using parallax, separation, apparent diameter and continuity."""
    options = []
    rays = {i: cameras[i].rays([b[0] for b in picks]) for i, picks in balls.items() if picks}
    for i, directions in rays.items():
        a = cameras[i]
        for ray, (_, r, score) in zip(directions, balls[i]):
            depth = diameter*a.K[0, 0]/(2*r)
            options.append((a.center+depth*ray, min(.63, score), False))
            if i != 0 or 1 not in rays:
                continue
            b = cameras[1]
            for other, (_, r2, score2) in zip(rays[1], balls[1]):
                if np.linalg.norm(np.cross(ray, other)) < .012:
                    continue
                u, v = np.linalg.lstsq(np.column_stack((ray, -other)), b.center-a.center, rcond=None)[0]
                x, y = a.center+u*ray, b.center+v*other
                gap = np.linalg.norm(x-y)
                if min(u, v) <= 0 or gap > .28:
                    continue
                if not (.6 < u/depth < 1.65 and .6 < v*2*r2/(b.K[0, 0]*diameter) < 1.65):
                    continue
                options.append(((x+y)/2, min(score, score2)-gap*.22, True))
    ranked = []
    for xyz, confidence, stereo in options:
        if not (-3 < xyz[0] < 65 and 0 < xyz[2] < 27):
            continue
        diff = np.linalg.norm(xyz-previous) if previous is not None else 0
        ranked.append((confidence-.04*diff, xyz, confidence, stereo))
    if ranked:
        return max(ranked, key=lambda row: row[0])[1:]


def position(xyz, court, basket):
    x, y = xyz[0]*94/court['length'], xyz[1]*50/court['width']
    if basket == 'right':
        x, y = 94-x, 50-y
    return [round(float(x), 2), round(float(y), 2)]


def live_sample(t, obs, players, court, cfg):
    # Report measured feet only. Never draw a prediction as an observation.
    visible = [dict(id=p['id'], team=p['team'], jersey=p['jersey'],
                    xy=position(p['pos'], court, cfg['basket']), age=round((t-p['t'])*1000))
               for p in players.tracks.values() if 0 <= t-p['t'] < .48 and p['observations'] >= 2]
    ball = None
    if obs and obs[1] >= .78 and obs[2]:
        ball = position(obs[0], court, cfg['basket'])+[round(float(obs[0][2]), 2)]
    return dict(epoch=cfg['epoch'], players=visible, ball=ball)


def impact(samples, center, diameter, *, details=False):
    """Estimate a sector from a resolved velocity change at the rim tube.

    Five samples test a directly observed contact. Six can resolve a collision
    between exposures when independently fitted paths agree inside that interval.
    """
    if len(samples) not in (5,6) or not all(pair and q >= .9 for _, _, q, pair in samples):
        return
    times = np.array([s[0]-samples[2][0] for s in samples])
    if np.any((np.diff(times)<.012) | (np.diff(times)>.055)):
        return
    p = np.array([point-center for _,point,_,_ in samples])
    p[:,2] += 16.087*times**2
    at = 0.
    if len(samples)==5:
        incoming, outgoing = (p[0]-p[2])/times[0], (p[4]-p[2])/times[4]
        for i, v in [(1,incoming),(3,outgoing)]:
            if np.linalg.norm(p[i]-p[2]-times[i]*v) > .13:
                return
        x, y, z = p[2]
    else:
        # In gravity-compensated coordinates each free-flight segment is linear.
        # Reject isolated jumps and fits whose closest meeting is outside the
        # two adjacent frames. Never search across a dropped or predicted frame.
        if times[3] > .041 or np.linalg.norm(p[2])>2 or np.linalg.norm(p[3])>2:
            return
        incoming = (p[2]-p[0])/(-times[0])
        outgoing = (p[5]-p[3])/(times[5]-times[3])
        if (np.linalg.norm(p[1]-p[2]-times[1]*incoming)>.095 or
                np.linalg.norm(p[4]-p[3]-(times[4]-times[3])*outgoing)>.095):
            return
        change = outgoing-incoming
        if change @ change < 100:
            return
        at = (p[2]-p[3]+times[3]*outgoing) @ change / (change @ change)
        if not 0 <= at <= times[3]:
            return
        before, after = p[2]+at*incoming, p[3]+(at-times[3])*outgoing
        if np.linalg.norm(before-after)>.09:
            return
        x, y, z = (before+after)/2
        z -= 16.087*at**2
        incoming[2] -= 32.174*at
        outgoing[2] -= 32.174*at
    r = math.hypot(x,y)
    if r < .4 or z < .04 or abs(math.hypot(r-.75,z)-diameter/2-.03) > .095:
        return
    angle = math.atan2(y, x)
    quadrant = round(angle/(math.pi/2))
    if abs(angle-quadrant*math.pi/2) > math.radians(30):
        return
    normal = np.array([x*(r-.75)/r, y*(r-.75)/r, z])
    normal /= np.linalg.norm(normal)
    impulse = outgoing-incoming
    if (incoming[2] < -3 and incoming @ normal < -4 and outgoing @ normal > 2
            and impulse @ normal > .85*np.linalg.norm(impulse)
            and np.linalg.norm(outgoing) < 1.12*np.linalg.norm(incoming)):
        sector = ('front','right','back','left')[quadrant%4]
        if details:
            return samples[2][0]+float(at), sector, center+np.array([x,y,z])
        return sector


class Shots:
    def __init__(self, court):
        self.court = court
        self.center = np.array([court['rim'], court['width']/2, court['height']])
        self.path = deque(maxlen=120)
        self.trail = deque(maxlen=96)
        self.contact = None
        self.until = 0
        self.release = self.above = self.crossing = self.start_revision = None

    def reset(self):
        self.path.clear()
        self.trail.clear()
        self.contact = None
        self.release = self.above = self.crossing = self.start_revision = None

    def matches_flight(self, t, xyz):
        """Reattach a release across an unseen apex, never infer a rim crossing."""
        if not self.release or self.above is not None or self.crossing is not None:
            return False
        samples = [(at, point) for at, point, quality, paired in self.path
                   if paired and quality >= .78 and self.release[0]-.15 <= at < t]
        if len(samples)<7 or not .15 < samples[-1][0]-samples[0][0] or t-samples[-1][0] > 1.1:
            return False
        times = np.array([at-self.release[0] for at, _ in samples])
        positions = np.array([p for _, p in samples])
        positions[:, 2] += 16.087*times**2
        dt = t-self.release[0]
        a = np.column_stack((np.ones_like(times), times))
        origin, velocity = np.linalg.lstsq(a, positions, rcond=None)[0]
        predicted = origin+dt*velocity
        predicted[2] -= 16.087*dt**2
        error = np.linalg.norm(a @ np.stack((origin,velocity))-positions,axis=1)
        return (np.median(error)<.45 and np.linalg.norm(predicted-xyz)<1.65
                and velocity[2]-32.174*dt < 0 and xyz[2] > self.center[2]+.5
                and np.linalg.norm(xyz[:2]-self.center[:2])<6)

    def observe(self, t, xyz, confidence, stereo, players, cfg, wall_ms, calibrated, synchronized=True):
        if t < self.until:
            return
        if self.path and (t-self.path[-1][0] > .32 or t <= self.path[-1][0] or
                          np.linalg.norm(self.path[-1][1]-xyz) > 1.6+65*(t-self.path[-1][0])):
            if t-self.path[-1][0] > .32 and self.matches_flight(t, xyz):
                self.path.clear()
            else:
                self.reset()
        delta = xyz-self.center
        radius, z = np.linalg.norm(delta[:2]), delta[2]
        self.path.append((t, xyz, confidence, stereo))
        self.trail.append((t, xyz, confidence, stereo and synchronized))
        if self.above is not None and radius < 3 and not self.contact:
            window = list(self.trail)[-6:]
            self.contact = impact(window[-5:], self.center, self.court['diameter'], details=True)
            if not self.contact and len(window)==6:
                self.contact = impact(window, self.center, self.court['diameter'], details=True)
        if self.start_revision is None:
            self.start_revision = cfg['revision']
        if len(self.path) < 2:
            return
        prev = self.path[-2][1]-self.center
        approach = np.linalg.norm(prev[:2])-radius
        if z < .8 and xyz[2] > 3 and approach > 0 and z > prev[2] and self.above is None:
            shooter = players.shooter(t, xyz[:2])
            if shooter:
                self.release = (t, shooter, cfg['revision'])
        if z > .45 and radius < 4.5 and z < prev[2]:
            if any(np.linalg.norm(p[:2]-self.center[:2]) > radius+.7 or
                   p[2] > xyz[2]+.5 for _, p, _, _ in self.path):
                self.above = t
        if self.above is None or t-self.above > .95:
            return
        if prev[2] > 0 >= z and t-self.path[-2][0] < .16:
            at = prev+(delta-prev)*prev[2]/(prev[2]-z)
            self.crossing = (t, np.linalg.norm(at[:2]))
        if not self.crossing or len(self.path) < 5:
            return
        time_at, offset = self.crossing
        if t <= time_at or t-time_at > .35 or z > -.43 or prev[2] <= z:
            return
        uncertain_exit = not self.contact and (offset>3.25 or t-self.above>.6)
        if offset > 9:
            return
        if uncertain_exit:
            # A dropped frame at impact may leave too few samples for a sector.
            # Only suggest a review with observed proximity and a release.
            if not self.release or not any(paired and q>=.8 and np.linalg.norm(p-self.center)<1.45
                    for at,p,q,paired in self.trail if t-.95<=at<time_at):
                return
        # Measure clearance at a fixed depth between actual observations. The first
        # sample below the net can arrive significantly later at a lower frame rate.
        a,b = (self.path[-3],self.path[-2]) if prev[2] <= -.43 else (self.path[-2],self.path[-1])
        above, below = a[1]-self.center, b[1]-self.center
        if not above[2] > -.43 >= below[2] or b[0]-a[0] > .12:
            return
        clearance = above+(below-above)*(above[2]+.43)/(above[2]-below[2])
        exit_radius = np.linalg.norm(clearance[:2])
        made = True if offset < .38 and exit_radius < .64 else False if offset > .92 and radius > .92 else None
        recent = [v for v in self.path if time_at-.145 <= v[0] <= t]
        quality = min(v[2] for v in recent)
        verified = (calibrated and not uncertain_exit and len(recent) >= 4 and all(v[3] for v in self.trail if v[0]>=time_at-.145)
                    and made is not None and quality >= .90)
        points = spot = jersey = None
        team, revision = cfg['team'], self.start_revision
        reasons = []
        if not verified:
            reasons.append('Check rim crossing')
        if self.release and 0 < t-self.release[0] < 2.6:
            _, player, revision = self.release
            points, spot = value_and_spot(player['pos'], self.court, cfg)
            if player['team'] and team != player['team']:
                team = 'unknown'
                reasons.append('Check attacking team')
            elif player['team']==team:
                jersey = player['jersey']
        if cfg.get('quick'):
            # Quick play has one basket for everyone. Only shirt colors a person chose can name a side.
            shooter = self.release[1] if self.release else None
            team = (cfg.get('shirts') and shooter and shooter['team']) or 'unknown'
            jersey = None
            reasons = [r for r in reasons if r != 'Check attacking team']
        if not points:
            reasons.append('Check release location')
        if team == 'unknown' and not cfg.get('quick'):
            reasons.append('Choose team')
        start = self.release[0]-.18 if self.release else t-1.8
        trace = [[round((at-t)*1000), *position(p,self.court,cfg['basket']), round(float(p[2]),2)]
                 for at,p,q,paired in self.trail if at>=start and paired and q>=.78]
        contact = None
        if self.contact and calibrated and made is not None and t-self.contact[0]<.95:
            when, side, center = self.contact
            contact = dict(ms=round((when-t)*1000), sector=side, made=bool(made),
                           ball=[*position(center, self.court, cfg['basket']), round(float(center[2]), 3)])
        sector = contact['sector'] if contact and made is False else None
        self.reset()
        self.until = t+1.35
        return dict(id=str(uuid4()), epoch=cfg['epoch'], captured=wall_ms, revision=revision,
                    team=team, points=points, made=made, jersey=jersey, spot=spot,
                    confidence=round(float(quality), 3), verified=bool(verified and not reasons),
                    trace=trace, sector=sector, contact=contact, basket=cfg['basket'],
                    court=self.court, reason=' · '.join(reasons))

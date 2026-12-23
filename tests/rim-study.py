"""Synthetic sensitivity study. No real images or measured error distributions."""
import copy
import math
from collections import Counter
import sys

import numpy as np

from practice import Court, COURT, Camera, solve
from tracking import impact


def timed_impacts():
    # Constant restitution toy collisions. Sample at 30 Hz, slide the true
    # collision relative to the closest frame, then add independent 3D noise.
    center = np.array([5.25, 25., 10.])
    rng = np.random.default_rng(20261221)
    for sigma in (0., .03, .08):
        for phase in (0, .125, .25, .375, .5):
            counts = Counter()
            for rotation in range(4):
                for degrees in range(-24, 25, 3):
                    theta = rotation*math.pi/2+math.radians(degrees)
                    axis = np.array([math.cos(theta), math.sin(theta), 0.])
                    normal = .8*axis+np.array([0,0,.6])
                    contact = center+.75*axis+(.03+COURT['diameter']/2)*normal
                    expected = ('front','right','back','left')[rotation]
                    for speed in (8, 12, 16, 20):
                        approach = -axis*speed+np.array([0,0,-12.])
                        exit_velocity = approach-1.72*(approach @ normal)*normal
                        samples = []
                        for index in range(-3,4):
                            dt = (index-phase)/30
                            velocity = exit_velocity if dt > 0 else approach
                            xyz = contact+velocity*dt-np.array([0,0,16.087*dt**2])
                            samples.append((dt,xyz+rng.normal(0,sigma,3),.95,True))
                        label = None
                        for i in range(3):
                            label = impact(samples[i:i+5],center,COURT['diameter'])
                            if not label and i and '--direct-only' not in sys.argv:
                                label = impact(samples[i-1:i+5],center,COURT['diameter'])
                            if label:
                                break
                        counts['correct' if label==expected else 'wrong' if label else 'unknown'] += 1
            print(f'noise {sigma:.2f} ft, offset {phase*1000/30:5.2f} ms, '
                  f'correct {counts["correct"]}, unknown {counts["unknown"]}, wrong {counts["wrong"]}')


def landmark_errors():
    court = Court()
    rng = np.random.default_rng(20261221)
    for sigma in (0, .5, 1.5):
        counts = Counter()
        for seed in range(5 if sigma else 1):
            profiles = copy.deepcopy(court.profiles)
            for view in profiles:
                view['marks'] = {k:(np.array(uv)+rng.normal(0,sigma,2)).tolist()
                                 for k,uv in view['marks'].items()}
            court.fitted = [Camera(solve(p,COURT,i)) for i,p in enumerate(profiles)]
            cfg = dict(epoch='trial', revision=0, team='home', basket='right' if seed%2 else 'left',
                       freeThrow=False, colors={'home':'#2262e9','away':'#db334d'},
                       rosters={'home':['12'],'away':['8']})
            for case in ('front','right','left','miss','three','pass','rebound','blocked'):
                sectors = [e['sector'] for e in court.play(case,cfg) if e['sector']]
                if case in ('front','right','left'):
                    counts['correct' if sectors==[case] else 'wrong' if sectors else 'unknown'] += 1
                else:
                    counts['spurious' if sectors else 'clear'] += 1
        print('landmark noise',sigma,'px',dict(counts),flush=True)


def image_timing():
    court = Court()
    cfg = dict(epoch='trial', revision=0, team='home', basket='right', freeThrow=False,
               colors={'home':'#2262e9','away':'#db334d'},rosters={'home':['12'],'away':['8']})
    counts = Counter()
    for step in range(8):
        for side in ('front','back','left','right'):
            events = court.play(side,cfg,phase=step/8)
            assert len(events)==1 and events[0]['made'] is False, (side,step,events)
            assert events[0]['sector']==side, (side,step,events[0]['sector'])
            counts['verified' if events[0]['verified'] else 'review'] += 1
    print('image timing, correct sectors',sum(counts.values()),dict(counts))


if __name__=='__main__':
    timed_impacts()
    if '--raster' in sys.argv:
        landmark_errors()
    if '--phase' in sys.argv:
        image_timing()

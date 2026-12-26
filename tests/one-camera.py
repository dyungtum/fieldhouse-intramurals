"""One camera on made-up hoops: does it line itself up, and does it call shots right?

    python tests/one-camera.py [hoops] [shots per hoop]

Every hoop hangs, points and measures differently, and every picture and shot is drawn. A pass says
the software holds together. It says nothing about accuracy on a real court.
"""
import collections
import sys
from multiprocessing import Pool
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1]/'device')]
import cv2
import numpy as np

from autocal import NotFound, line_up
from geometry import Camera
from hoop_sim import Scene, flight, gym
from solo import Solo
from worker import DEFAULT

CFG = dict(epoch='test', basket='left', freeThrow=False, revision=0)


def hoop(seed):
    """A made-up hoop. The first one is the usual one, the rest vary in every way that matters."""
    rng = np.random.default_rng(seed)
    if not seed:
        return gym(rng)
    return gym(rng, dict(height=float(rng.choice([9, 9.5, 10, 10])), lane=int(rng.choice([12, 12, 16]))),
               mount=(rng.uniform(1.2, 1.5), rng.uniform(-.5, .5), rng.uniform(.6, 1.2)),
               turned=(rng.uniform(-34, 34), rng.uniform(48, 60), rng.uniform(-30, 30)),
               floor=[(82, 66, 122), (90, 120, 150), (120, 116, 112)][seed%3])


def shoot(args):
    seed, n, view, court = args
    cv2.setNumThreads(1)
    image, true, real = hoop(seed)
    rng = np.random.default_rng(1000*seed+n)
    path, made = flight(rng, real, miss=n%2==0)
    scene, solo = Scene(image, true, real), Solo(Camera(view), court, image)
    people, events = [(tuple(path[0, 1:3]+[.5, 0]), (150, 90, 60))], []
    for k in range(6):
        solo.step(-.4+k/30, scene.frame(None, people=people, noise=rng), [] if k%4==0 else None, CFG, 0)
    for k, (t, frame, _) in enumerate(scene.film(path, rng, people=people)):
        events += solo.step(t, frame, [] if k%4==0 else None, CFG, round(t*1000))
    calls = [e['made'] for e in events if e.get('kind')!='rebound']
    touched = np.linalg.norm(path[:, 1:]-scene.hoop, axis=1).min()<1.25
    said = 'nothing' if not calls else 'twice' if len(calls)>1 else 'asks' if calls[0] is None else 'make' if calls[0] else 'miss'
    return 'make' if made else 'miss' if touched else 'airball', said


if __name__=='__main__':
    hoops, shots = (int(x) for x in (sys.argv[1:]+['4', '30'][len(sys.argv)-1:])[:2])
    total, lost = collections.Counter(), 0
    with Pool() as pool:
        for seed in range(hoops):
            image, view, court = hoop(seed)
            try:
                got = line_up(image, dict(DEFAULT))
            except NotFound as exc:
                lost += 1
                print(f'Hoop {seed}: {exc}')
                continue
            rim = [court['rim'], court['width']/2, court['height']]
            # What matters is where things are seen from the rim, so compare the cameras relative to it.
            off = Camera(view).center-rim-(Camera(got['view']).center-[got['court']['rim'], got['court']['width']/2, got['court']['height']])
            calls = collections.Counter(pool.imap_unordered(shoot, [(seed, n, got['view'], got['court']) for n in range(shots)]))
            total += calls
            print(f"Hoop {seed}: camera placed within {np.linalg.norm(off)*12:.1f} in, rim {got['court']['height']} ft (true {court['height']}, {got['height']})",
                  ', '.join(f'{truth} called {said} {n}' for (truth, said), n in sorted(calls.items())), flush=True)
    makes, misses = (sum(n for (truth, _), n in total.items() if truth==kind) for kind in ('make', 'miss'))
    wrong = total['make', 'miss']+total['miss', 'make']+total['airball', 'make']
    print(f"Simulated: {total['make', 'make']} of {makes} makes and {total['miss', 'miss']} of {misses} misses right, {wrong} called the wrong way, {lost} hoops not found")
    sys.exit(bool(lost or wrong>.01*(makes+misses) or total['make', 'make']<.95*makes or total['miss', 'miss']<.85*misses))

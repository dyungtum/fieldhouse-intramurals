"""Synthetic observations and local persistence tests. No camera or network required."""
import tempfile
import unittest
from pathlib import Path
import numpy as np
import cv2
from geometry import Camera, initial, layout, solve, value_and_spot
from tracking import Shots, Tracks, locate
from detect import Motion
from worker import DEFAULT, Storage, pair_frames

CFG = dict(team='home', basket='left', freeThrow=False, revision=0, epoch='trial',
           colors=dict(home='#222222', away='#eeeeee'), rosters=dict(home=['12'], away=[]))


class Tests(unittest.TestCase):
    def test_pair_across_boundary(self):
        fresh = {0: [(1.024, None)], 1: [(1., None)]}
        self.assertFalse(pair_frames(fresh, [0,0], 1.04))
        fresh[1].append((1.033, None))
        pair = pair_frames(fresh, [0,0], 1.052)
        self.assertEqual(pair[1][0], 1.033)
        self.assertEqual(pair[0][0], 1.024)
        self.assertIn(0, pair_frames({0: fresh[0]}, [0,0], 1.10))

    def test_profile(self):
        p = initial(0, (960, 720))
        p.update(rotation=[14., 51., 17.], position=[3.9, 25.3, 12.6])
        cam = Camera(p)
        for key, xyz in layout(DEFAULT).items():
            uv = cam.project([xyz])[0]
            if np.all(uv>=0) and np.all(uv<p['size']):
                p['marks'][key] = uv.tolist()
        p.pop('position')
        p['rotation'] = [31, 54, 30]
        fitted = solve(p, DEFAULT, 0)
        self.assertLess(fitted['error'], .1)
        np.testing.assert_allclose(fitted['position'], cam.center, atol=.01)
        back = Camera(fitted).floor(cam.project([[19, 25, 0]])[0])
        np.testing.assert_allclose(back, [19, 25], atol=.01)

    def test_stereo(self):
        cams, observations = [], {}
        target = np.array([5.25, 25, 9.5])
        for i in range(2):
            p = initial(i, (960, 720))
            p['position'] = [3.9, 25+.223*(1-2*i), 12.5]
            cam = Camera(p)
            cams.append(cam)
            r = cam.K[0, 0]*.77/(2*np.linalg.norm(target-cam.center))
            observations[i] = [(cam.project([target])[0], r, .97)]
        point, _, stereo = locate(cams, observations, .77)
        self.assertTrue(stereo)
        np.testing.assert_allclose(point, target, atol=.01)
        self.assertFalse(locate(cams, {0: observations[0]}, .77)[2])

    def test_ball(self):
        motion = Motion()
        image = np.zeros((720, 960, 3), np.uint8)
        motion.balls(image, [])
        cv2.circle(image, (200, 150), 28, (0, 95, 212), -1)
        self.assertEqual(len(motion.balls(image, [])), 1)
        self.assertEqual(motion.balls(image, []), [])

    def test_physical_rules(self):
        self.assertEqual(value_and_spot([26.5, 25], DEFAULT, CFG)[0], 3)
        self.assertEqual(value_and_spot([24.95, 25], DEFAULT, CFG)[0], None)
        self.assertEqual(value_and_spot([19, 25], DEFAULT, dict(CFG, freeThrow=True))[0], 1)
        self.assertEqual(value_and_spot([0, 0], DEFAULT, dict(CFG, basket='right'))[1], dict(x=94, y=50))

    def test_occlusion_and_consensus(self):
        tracks = Tracks()
        for t in [0., .15, .6]:
            d = dict(pos=np.array([12+t, 25]), color=np.array([35]*3), jersey='12', confidence=.85)
            tracks.update(t, [d], CFG)
            self.assertEqual(d['track'], 1)
        self.assertEqual(tracks.shooter(.65, d['pos'])['jersey'], '12')
        self.assertIsNone(tracks.shooter(1.3, d['pos']))
        tracks.update(2.2, [d], CFG)
        self.assertEqual(d['track'], 2)

    def test_paths(self):
        def run(offset, stereo=True, truncate=False):
            shots, tracks = Shots(DEFAULT), Tracks()
            path = [(4, 6), (3, 7), (2, 9), (1.5, 11.2), (1, 11.4), (.5, 10.7), (.2, 10.25),
                    (0, 9.85), (0, 9.3), (0, 8.6)]
            result = []
            for j, (x, z) in enumerate(path[:7] if truncate else path):
                if j<3:
                    tracks.update(j*.05, [dict(pos=np.array([9., 25.]), color=np.array([34]*3),
                                             jersey='12', confidence=.9)], CFG)
                event = shots.observe(j*.05, np.array([x+5.25, 25+offset, z]), .96, stereo, tracks, CFG, 500, True)
                if event:
                    result.append(event)
            return result
        self.assertEqual(run(0, truncate=True), [])
        made, = run(0)
        self.assertTrue(made['verified'] and made['made'])
        self.assertEqual(made['jersey'], '12')
        self.assertFalse(run(0, stereo=False)[0]['verified'])
        self.assertFalse(run(1.3)[0]['made'])
        self.assertIsNone(run(.6)[0]['made'])

    def test_recovery(self):
        with tempfile.TemporaryDirectory() as root:
            path = Path(root)/'vision.db'
            store = Storage(path)
            store.enqueue({'id': 'a'})
            store.profile('court', {'saved': 1})
            restarted = Storage(path)
            self.assertEqual(restarted.profile(), {'saved': 1})
            self.assertEqual(restarted.sync([]), [{'id': 'a'}])
            self.assertEqual(restarted.sync(['a']), [])


if __name__ == '__main__':
    unittest.main()

"""Synthetic observations and local persistence tests. No camera or network required."""
from collections import deque
from concurrent.futures import Future
import tempfile
import unittest
from pathlib import Path
import numpy as np
import cv2
from autocal import dark
from geometry import Camera, initial, layout, solve, value_and_spot
from solo import Court, SecondView, Solo
from worker import align_pair, companion_frame
from tracking import Shots, Tracks, locate, impact
from detect import Motion
from network import Joiner, likely, parse
from worker import DEFAULT, Storage, Worker, pair_frames, setup_codes, straighten, wifi_codes

CFG = dict(team='home', basket='left', freeThrow=False, revision=0, epoch='trial',
           colors=dict(home='#222222', away='#eeeeee'), rosters=dict(home=['12'], away=[]))


def phone(text, distance, width=6.5, wifi=False):
    """What a wide court camera sees of a phone screen showing a QR code. Distances in centimeters."""
    options = cv2.QRCodeEncoder_Params()
    options.version, options.mode = 1, cv2.QRCodeEncoder_MODE_ALPHANUMERIC
    if wifi:
        options.version, options.mode = 0, cv2.QRCodeEncoder_MODE_BYTE
    code = cv2.copyMakeBorder(cv2.QRCodeEncoder_create(options).encode(text), 2, 2, 2, 2, cv2.BORDER_CONSTANT, value=255)
    code = cv2.resize(code, None, fx=16, fy=16, interpolation=cv2.INTER_NEAREST)
    lens = np.array(initial(0, (960, 720))['K'])
    v, u = np.mgrid[0:720, 0:960].astype(float)
    x, y = (u-lens[0, 2])/lens[0, 0], (v-lens[1, 2])/lens[1, 1]
    angle = np.hypot(x, y)+1e-9
    scale = distance*np.tan(np.minimum(angle, 1.5))/angle/width*code.shape[0]
    screen = cv2.remap(code, (x*scale+code.shape[0]/2).astype(np.float32), (y*scale+code.shape[0]/2).astype(np.float32),
                       cv2.INTER_LINEAR, borderValue=60)
    noise = np.random.default_rng(4).normal(0, 6, screen.shape)
    image = np.clip(cv2.GaussianBlur(screen.astype(float), (0, 0), 1)+noise, 0, 255).astype(np.uint8)
    return cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)


class RimTracking(unittest.TestCase):
    def setUp(self):
        self.blank = np.zeros((720, 960, 3), np.uint8)
        self.camera = Camera(dict(initial(0, (960, 720)), rotation=[-32, 53, 28],
                                  position=[3.91, 24.82, DEFAULT['height']+.91]))
        self.tracker = Solo(self.camera, DEFAULT, self.blank)
        self.cfg = dict(CFG, freeThrow=True)

    def ball(self, x, z):
        return dict(xyz=self.tracker.hoop+[x, 0, z], quality=.9, whole=True, alone=True)

    def test_companion_sees_ball_through_moving_net(self):
        other = SecondView(self.camera, DEFAULT, Court(self.blank))
        center = tuple(np.rint(self.camera.project([self.tracker.hoop])[0]).astype(int))
        picture = self.blank.copy()
        for x in range(0, 960, 36):
            cv2.line(picture, (x, 0), (x, 719), (180, 180, 180), 4)
        self.assertIsNone(other.refine(0, picture, self.camera, None))
        cv2.circle(picture, center, 110, (100, 100, 100), -1)
        observation = other.refine(.033, picture, self.camera, None)
        self.assertTrue(observation['second'])
        self.assertEqual(other.matches, 0)
        self.assertLess(np.linalg.norm(observation['xyz']-self.tracker.hoop), .5)

    def test_rattle_then_net_and_outside_miss(self):
        for side, made in ((.32, True), (.87, False)):
            o = Solo(self.camera, DEFAULT, self.blank)
            events = []
            for i, (x, z) in enumerate([(.74, .42), (.61, .6), (.55, .4), (side, .04),
                                       (side+.07, -.2), (side+.22, -.42), (side+.33, -.73),
                                       (side+.35, -.95)]):
                event = o.shot(1+i/30, self.ball(x, z), self.cfg, 2000)
                if event:
                    events.append(event)
            event = o.shot(3, None, self.cfg, 4000)
            if event:
                events.append(event)
            self.assertEqual([e['made'] for e in events], [made])
            e = events[0]
            self.assertEqual(e['arc'][-1], e['trace'][0])
            self.assertEqual(e['trace'][-1][0], 0)
            self.assertIsNone(e['contact'])

    def test_release_and_unrelated_low_object_do_not_score(self):
        o = self.tracker
        for t, x, z in [(1, 14, -4), (1.04, 13, -3), (1.08, 12, -2), (1.12, 11, -1), (2, 9, -6)]:
            b = self.ball(x, z)
            o.path.append((t, b['xyz'], .9, b))
            self.assertIsNone(o.missed(t, b, self.cfg, round(t*1000)))

    def test_airball_replays_only_the_observed_descent(self):
        o = self.tracker
        for i in range(4):
            t = 3+i/30
            b = self.ball(3, -1-.6*i)
            o.path.append((t, b['xyz'], .9, b))
            event = o.missed(t, b, self.cfg, round(t*1000))
        self.assertIs(event['made'], False)
        self.assertEqual([p[0] for p in event['trace']], [-100, -67, -33, 0])
        self.assertIsNone(event['arc'])


class Tests(unittest.TestCase):
    def test_setup_code(self):
        reader, flat, text = cv2.QRCodeDetector(), straighten(), 'FH8K2MQ9XD4T7VBN3A'
        for distance in (15, 20):
            self.assertEqual(setup_codes(reader, flat, phone(text, distance)), ({text}, True))
        # Any other QR code in the gym is noticed and never passed on.
        self.assertEqual(setup_codes(reader, flat, phone('WIFI-GYM-PASSWORD', 18)), (set(), True))
        self.assertEqual(setup_codes(reader, flat, np.full((720, 960, 3), 90, np.uint8)), (set(), False))

    def test_lights_off(self):
        rng = np.random.default_rng(3)
        glow = np.clip(rng.normal((34, 18, 30), 4, (720, 960, 3)), 0, 255).astype(np.uint8)
        self.assertTrue(dark(glow))
        # A dim driveway with one lit patch is still a place to play.
        dim = glow.copy()
        dim[200:500, 300:700] = 120
        self.assertFalse(dark(dim))
        self.assertFalse(dark(np.full((720, 960, 3), 90, np.uint8)))

    def test_wifi_code(self):
        reader, views = cv2.QRCodeDetector(), (straighten(), straighten(1200, 1400))
        text = 'WIFI:S:Smith Family;P:basketball2024;F:3f9a0c5e7b1d2468ace0;;'
        for distance in (12, 15, 18):
            self.assertEqual(wifi_codes(reader, views, phone(text, distance, wifi=True)), [text])
        self.assertEqual(wifi_codes(reader, views, phone('FH8K2MQ9XD4T7VBN3A', 15)), [])
        self.assertEqual(parse(text), dict(name='Smith Family', password='basketball2024', hidden=False, proof='3f9a0c5e7b1d2468ace0'))
        # The codes phones share by themselves, with the characters that need a backslash.
        self.assertEqual(parse(r'WIFI:T:WPA;S:Sam\;s \"5G\";P:a\:b\\c\;d12;H:true;;'),
                         dict(name='Sam;s "5G"', password='a:b\\c;d12', hidden=True, proof=None))
        self.assertEqual(parse('WIFI:T:nopass;S:Open;;')['password'], '')
        for bad in ('https://example.com', 'WIFI:T:WPA;P:basketball2024;;', 'WIFI:S:Home;P:short;;', 'WIFI:T:WEP;S:Old;P:abcdefgh;;',
                    'WIFI:S:'+'x'*33+';P:basketball2024;;'):
            self.assertIsNone(parse(bad))

    def test_wifi_name_as_typed(self):
        near = {'Smith Family', "Sam's Wi-Fi", 'Gym', 'Gym-5G', 'gym 5g', ''}
        self.assertEqual(likely('Smith Family', near), 'Smith Family')
        self.assertEqual(likely('smith family', near), 'Smith Family')
        self.assertEqual(likely('Sam\u2019s wifi', near), "Sam's Wi-Fi")
        self.assertEqual(likely('Gym', near), 'Gym')
        self.assertIsNone(likely('GYM5G', near), 'two networks fit, so neither is guessed')
        self.assertIsNone(likely('Jones', near))

    def test_wifi_joining(self):
        class Fake:
            online, can, joined, answer = False, True, [], 'joined'

            def state(self):
                return self.online, 'Home' if self.online else None

            def allowed(self):
                return self.can

            def join(self, **wanted):
                self.joined.append(wanted['name'])
                self.online = self.answer == 'joined'
                return self.answer
        net, now, seen = Fake(), [0], []
        joiner = Joiner(net, lambda: seen, lambda: now[0])

        def run(seconds):
            end = now[0]+seconds
            while now[0] < end:
                now[0] += joiner.step()
        code = 'WIFI:S:Home;P:%s;F:3f9a0c5e7b1d2468ace0;;'
        seen.append(code % 'basketball2024')
        run(20)
        self.assertEqual(net.joined, [], 'a unit that is still starting gets a moment to find its own network')
        net.answer = 'refused'
        run(14)
        self.assertEqual((net.joined, joiner.shown()), (['Home'], []))
        run(10)
        self.assertEqual(len(net.joined), 1, 'the same code is not tried over and over')
        net.answer, seen[0] = 'joined', code % 'basketball2025'
        run(3)
        self.assertEqual((len(net.joined), joiner.shown()), (2, ['3f9a0c5e7b1d2468ace0']))
        # Once online the cameras are left alone. After a router restart the unit waits for its own network first.
        run(20)
        net.online = False
        run(100)
        self.assertEqual(len(net.joined), 2)
        net.can = False
        run(60)
        self.assertEqual(len(net.joined), 2, 'without permission nothing is tried')
        net.can = True
        run(6)
        self.assertEqual(len(net.joined), 3)
        now[0] += 1900
        self.assertEqual(joiner.shown(), [])

    def test_rim_sectors(self):
        center = np.array([5.25,25,10])
        for dx,dy,expected in [(1,0,'front'),(-1,0,'back'),(0,1,'right'),(0,-1,'left'),(.707,.707,None)]:
            axis = np.array([dx,dy,0])
            normal = axis*.8+np.array([0,0,.6])
            hit = center+axis*.75+.415*normal
            def samples(bounce, paired=True):
                return [(t,hit+(abs(t) if bounce else -t)*normal*13-np.array([0,0,16.087*t*t]),
                         .95, paired or t!=0) for t in np.arange(-2,3)/30]
            self.assertEqual(impact(samples(True),center,.77), expected)
            self.assertIsNone(impact(samples(False),center,.77))
            self.assertIsNone(impact(samples(True,False),center,.77))

    def test_between_exposures(self):
        center = np.array([5.25,25,10])
        normal = np.array([.8,0,.6])
        hit = center+np.array([.75,0,0])+.415*normal
        times = (np.arange(6)-2.5)/30
        samples = [(t,hit+abs(t)*normal*13-np.array([0,0,16.087*t*t]),.96,True) for t in times]
        self.assertEqual(impact(samples,center,.77),'front')
        self.assertIsNone(impact(samples,center+np.array([0.,0.,1.]),.77))
        self.assertIsNone(impact([(t,p,q,t>0) for t,p,q,_ in samples],center,.77))
        self.assertIsNone(impact([(t*2,p,q,b) for t,p,q,b in samples],center,.77))
        self.assertIsNone(impact([(t,p+(np.array([0,.3,0]) if t>0 else 0),q,b)
                                  for t,p,q,b in samples],center,.77))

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
        self.assertEqual(set(fitted['residuals']), set(p['marks']))
        by_hand = dict(fitted, manual=True, rotation=[v+.1 for v in fitted['rotation']])
        for _ in range(2):  # preview, then save
            by_hand = solve(by_hand, DEFAULT, 0)
        self.assertTrue(by_hand['manual'])
        np.testing.assert_allclose(by_hand['rotation'], np.array(fitted['rotation'])+.1)
        back = Camera(fitted).floor(cam.project([[19, 25, 0]])[0])
        np.testing.assert_allclose(back, [19, 25], atol=.01)

    def test_auto_pair(self):
        views = {i: dict(view=dict(initial(i,(960,720)), position=[3.9, 25.2-.4*i, h+1]),
                         lens='measured', rim=.8, court=dict(DEFAULT, height=h))
                 for i,h in enumerate((9.,9.5))}
        self.assertIsNone(align_pair({0:views[0]}, 0))
        self.assertAlmostEqual(align_pair(views, 1), 121.9)
        a,b = [Camera(v['view']) for v in views.values()]
        self.assertEqual(a.center[2], b.center[2])
        target = np.array([5.25,25.,9.5])
        first = dict(uv=a.project([target])[0], xyz=target+.04)
        second = dict(uv=b.project([target])[0], xyz=target-.04, quality=.95)
        helper = SecondView(b, views[1]['court'], None)
        np.testing.assert_allclose(helper.match(a, first, [second]), target, atol=.001)
        for bad in ([], [second,second], [dict(second, xyz=target+1)], [dict(second, quality=.4)]):
            self.assertIsNone(helper.match(a, first, bad))
        self.assertEqual(companion_frame([(1., 'same'),(1.033,'later')],1.001),(1.,'same'))
        self.assertIsNone(companion_frame([(1.,'late')],1.003))
        self.assertIsNone(companion_frame([],1.))
        views[1]['view']['position'][1] += 2
        self.assertIsNone(align_pair(views, 1))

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

    def test_orange_rim_at_rest_and_moving_ball(self):
        motion = Motion()
        frame = np.zeros((720,960,3),np.uint8)
        cv2.ellipse(frame,(375,240),(98,65),0,0,360,(19,81,198),6)
        for _ in range(3):
            self.assertEqual(motion.balls(frame,[]),[])
        cv2.circle(frame,(375,175),29,(34,94,232),-1)
        hit, = motion.balls(frame,[])
        np.testing.assert_allclose(hit[0],[375,175],atol=1)

    def test_late_reads_and_ambiguous_players(self):
        tracks = Tracks()
        def person(x):
            return dict(pos=np.array([x,25.]),color=np.array([34.]*3),confidence=.9,jersey='12')
        for t in (0,.13,.26):
            tracks.update(t,[person(15),person(25)],CFG)
        self.assertIsNone(tracks.shooter(.26,np.array([15.,25.]))['jersey'])
        old=tracks.tracks[1]
        tracks.update(2,[person(15)],CFG)
        tracks.identify(old,'home','12',CFG)
        self.assertIsNone(tracks.tracks[3]['jersey'])
        tracks.identify(tracks.tracks[3],'away','12',CFG)
        self.assertIsNone(tracks.tracks[3]['jersey'])
        tracks.identify(tracks.tracks[3],'home','12',CFG)
        self.assertEqual(tracks.tracks[3]['jersey'],'12')

    def test_physical_rules(self):
        self.assertEqual(value_and_spot([26.5, 25], DEFAULT, CFG)[0], 3)
        self.assertEqual(value_and_spot([24.95, 25], DEFAULT, CFG)[0], None)
        self.assertEqual(value_and_spot([19, 25], DEFAULT, dict(CFG, freeThrow=True))[0], 1)
        self.assertEqual(value_and_spot([0, 0], DEFAULT, dict(CFG, basket='right'))[1], dict(x=94, y=50))

    def test_red_uniform_does_not_merge_with_ball(self):
        frame = np.zeros((720,960,3),np.uint8)
        cv2.rectangle(frame,(220,130),(320,260),(77,51,219),-1)
        motion = Motion()
        motion.balls(frame, [])
        cv2.circle(frame,(200,150),28,(34,94,232),-1)
        ball, = motion.balls(frame, [])
        np.testing.assert_allclose(ball[0],[200,150],atol=1)
        self.assertAlmostEqual(ball[1],28,delta=1)

    def test_optical_fit(self):
        from geometry import intrinsics, board
        k = np.array([[355.,0,477.],[0,353.,357.],[0,0,1.]])
        d = np.array([-.023,.004,-.0005,.0001])
        grid = np.zeros((54,1,3))
        grid[:,0,:2] = np.mgrid[0:9,0:6].T.reshape(-1,2)
        samples = []
        for j in range(20):
            r = np.array([.38*np.cos(j), .45*np.sin(j), .24*np.sin(j*.7)])
            t = np.array([-4.+3*np.cos(j*.7),-2.5+1.7*np.sin(j*.5),9.+2*np.sin(j)])
            samples.append(cv2.fisheye.projectPoints(grid,r,t,k,d)[0])
        p = intrinsics(samples, initial(0,(960,720)))
        np.testing.assert_allclose(p['K'],k,atol=.1)
        canvas = np.full((720,960,3),255,np.uint8)
        for y in range(7):
            for x in range(10):
                if (x+y)%2==0:
                    cv2.rectangle(canvas,(100+x*70,90+y*70),(169+x*70,159+y*70),(0,0,0),-1)
        self.assertEqual(board(canvas).shape,(54,1,2))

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
        def run(offset, stereo=True, truncate=False, cfg=CFG):
            shots, tracks = Shots(DEFAULT), Tracks()
            path = [(4, 6), (3, 7), (2, 9), (1.5, 11.2), (1, 11.4), (.5, 10.7), (.2, 10.25),
                    (0, 9.85), (0, 9.3), (0, 8.6)]
            result = []
            for j, (x, z) in enumerate(path[:7] if truncate else path):
                if j<3:
                    tracks.update(j*.05, [dict(pos=np.array([9., 25.]), color=np.array([34]*3),
                                             jersey='12', confidence=.9)], cfg)
                event = shots.observe(j*.05, np.array([x+5.25, 25+offset, z]), .96, stereo, tracks, cfg, 500, True)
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
        # Quick play counts the shot, reads no number and names a side only from shirts someone chose.
        quick, = run(0, cfg={**CFG, 'quick': 'q', 'team': 'unknown'})
        self.assertTrue(quick['verified'] and quick['made'])
        self.assertEqual((quick['team'], quick['jersey']), ('unknown', None))
        shirts, = run(0, cfg={**CFG, 'quick': 'q', 'team': 'unknown', 'shirts': True})
        self.assertIn(shirts['team'], ('home', 'away'))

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

    def test_profile_removal(self):
        with tempfile.TemporaryDirectory() as root:
            store = Storage(Path(root)/'vision.db')
            store.profile('old', {'saved': 1})
            store.profile('court', {'saved': 2})
            with self.assertRaisesRegex(ValueError, 'in use'):
                store.remove('court')
            store.remove('old')
            with self.assertRaisesRegex(ValueError, 'not found'):
                store.remove('old')
            self.assertEqual(store.profile(), {'saved': 2})

    def test_number_reading_failure_keeps_tracking(self):
        worker = object.__new__(Worker)
        worker.errors, worker.read_times = deque(), deque()
        job = Future()
        job.set_exception(RuntimeError('bad crop'))
        worker.reading = (job, {}, 'home', 0.)
        worker.read_jersey(Tracks(), [], CFG, .1)
        self.assertIsNone(worker.reading)
        self.assertIn('bad crop', worker.errors[0])


if __name__ == '__main__':
    unittest.main()

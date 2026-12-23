"""Synthetic #12 three-pointer through the production shot state machine and outbox.
Used by tests/camera-loop.cjs only. This process never opens a camera or a live database.
"""
from http.server import HTTPServer
import os
import tempfile
import time

import numpy as np
import worker
from tracking import Tracks, Shots


def simulate(cfg):
    players = Tracks()
    shot = Shots(worker.DEFAULT)
    # Feet sampled at 30 Hz. Only feed measured positions into the state machine.
    for j in range(41):
        t = j/30
        if j < 5:
            players.update(t, [dict(pos=np.array([27., 25.]), jersey='12',
                color=np.array([20, 20, 20]), confidence=.92)], cfg)
        u = j/36
        xyz = np.array([27.-21.75*u, 25., 6+4*u+19*u*(1-u)])
        outcome = shot.observe(t, xyz, .96, True, players, cfg, int(time.time()*1000), True)
        if outcome:
            return outcome
    raise ValueError('No simulated detection')


class Fixture:
    def __init__(self, store):
        self.store = store
        self.sent = False
        self.retried = False

    def handle(self, route, body):
        assert route == 'sync'
        if not self.sent and body['config'].get('mode')=='auto':
            self.store.enqueue(simulate(body['config']))
            self.sent = True
        ack = body['ack']
        if ack and not self.retried:
            self.retried = True
            ack = []  # lose the first acknowledgement
        batch = self.store.sync(ack)
        if self.retried and not batch:
            print('delivered', flush=True)
        return batch


if __name__=='__main__':
    with tempfile.TemporaryDirectory() as root:
        worker.token = os.environ['TRIAL_TOKEN']
        worker.worker = Fixture(worker.Storage(os.path.join(root, 'trial.db')))
        server = HTTPServer(('127.0.0.1', 0), worker.Handler)
        print(server.server_port, flush=True)
        server.timeout = 5
        for _ in range(10):
            server.handle_request()
            if worker.worker.retried and not worker.worker.store.sync([]):
                break
        server.server_close()

"""Recover an isolated outbox after an unclean process exit. No CSI or real storage."""
import json
import os
from pathlib import Path
import sys
from http.server import HTTPServer

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'device'))
from trial import simulate
import worker

store=worker.Storage(sys.argv[1])
if sys.argv[2]=='queue':
    event=simulate(json.loads(sys.stdin.read()))
    store.enqueue(event)
    print(event['id'],flush=True)
    os._exit(0)

class Replay:
    def handle(self,route,body):
        assert route=='sync'
        return store.sync(body['ack'])

worker.token=os.environ['TRIAL_TOKEN']
worker.worker=Replay()
with HTTPServer(('127.0.0.1',int(sys.argv[2])),worker.Handler) as server:
    server.timeout=10
    while store.sync([]):
        server.handle_request()
    print('acknowledged',flush=True)

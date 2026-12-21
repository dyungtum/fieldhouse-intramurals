"""Read-only frame checks and a timed, score-free benchmark on the installed unit."""
import json
import time
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np

base = Path.home()/'.local/share/fieldhouse'
env = dict(line.split('=', 1) for line in (base/'data/unit.env').read_text().splitlines())


def rpc(route, **body):
    request = urllib.request.Request('http://127.0.0.1:8791/'+route, data=json.dumps(body).encode(),
                                     headers={'Authorization': 'Bearer '+env['VISION_TOKEN']})
    with urllib.request.urlopen(request, timeout=4) as response:
        data = response.read()
        return data if route=='frame' else json.loads(data)


if __name__=='__main__':
    for i in range(2):
        image = cv2.imdecode(np.frombuffer(rpc('frame', i=i, overlay=False), np.uint8), cv2.IMREAD_COLOR)
        print('Camera', i+1, 'live JPEG', image.shape, flush=True)
    seconds = int(sys.argv[1]) if len(sys.argv)>1 else 60
    if seconds:
        rpc('benchmark')
    for _ in range(max(1, seconds//5)):
        if seconds:
            time.sleep(5)
        s = rpc('status')
        print({key: s[key] for key in ['version','cpu','memory','temperature','latency','skew','pending',
                                       'inferences','errors','sync','ready']},
              [(c['fps'], c['processing'], c['synchronized']) for c in s['cameras']], flush=True)

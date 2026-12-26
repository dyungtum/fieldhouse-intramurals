"""Read-only frame checks and a timed, score-free benchmark on the installed unit."""
import json
import time
import sys
import statistics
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
    # The cameras need a moment after a restart.
    for _ in range(30):
        if all(c['online'] for c in rpc('status')['cameras']):
            break
        time.sleep(1)
    for i in range(2):
        image = cv2.imdecode(np.frombuffer(rpc('frame', i=i, overlay=False), np.uint8), cv2.IMREAD_COLOR)
        print('Camera', i+1, 'live JPEG', image.shape, flush=True)
    seconds = int(sys.argv[1]) if len(sys.argv)>1 else 60
    if seconds:
        rpc('benchmark')
    measurements = []
    for _ in range(max(1, seconds//5)):
        if seconds:
            time.sleep(5)
        s = rpc('status')
        if seconds:
            measurements.append(s)
        print({key: s[key] for key in ['version','cpu','memory','temperature','latency','skew','pending',
                                       'inferences','errors','sync','ready']},
              [(c['fps'], c['processing'], c['synchronized']) for c in s['cameras']], flush=True)
    if measurements:
        # The final sample may already be outside the timed processing window.
        window = measurements[:-1] or measurements
        medians = {key: statistics.median(s[key] for s in window if s[key] is not None)
                   for key in ('latency','skew','inferences','cpu','memory','temperature')
                   if any(s[key] is not None for s in window)}
        for i in (0,1):
            for key in ('fps','processing'):
                medians[f'cam{i+1}_{key}'] = statistics.median(s['cameras'][i][key] for s in window)
        print('Hardware medians', json.dumps(medians), flush=True)
        if not all(s['sync'] and not s['errors'] for s in window):
            raise SystemExit('Check worker errors and scorebook connection.')
        if not min(medians['cam1_processing'], medians['cam2_processing'], medians['inferences']) > 0:
            raise SystemExit('At least one processing stream stalled.')
        if not all(c['synchronized'] for c in window[-1]['cameras']):
            print('Check timestamp skew. Camera software synchronization was not confirmed.', flush=True)

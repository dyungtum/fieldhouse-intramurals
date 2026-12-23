"""Generate paired virtual camera detections without accessing CSI or live storage."""
import json
import sys
from practice import Court

court = Court()
for request in sys.stdin:
    item = json.loads(request)
    sample = []
    events = court.play(item['case'],item['config'],phase=item['phase'],record=sample)
    print(json.dumps(dict(events=events,sample=sample,**court.last)),flush=True)

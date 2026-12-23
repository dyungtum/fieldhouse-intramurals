"""Real-time synthetic input on the Pi. Uses the model and real OCR, no CSI or game DB."""
from collections import deque
import tempfile
import time
import os
from pathlib import Path
import cv2
import numpy as np
from practice import Court, COURT, worker

class Stream:
    def __init__(self,i):
        self.identifier='sim'+str(i)
        self.frames=deque(maxlen=4)
        self.role='virtual'
        self.synchronized=True

    def status(self):
        return dict(online=bool(self.frames) and time.monotonic()-self.frames[-1][0]<.3)

class TestDetector:
    """Run the model normally for load, supply labeled foot/crop observations separately."""
    def __init__(self,model,court):
        self.model=model
        self.court=court
        self.actual=0

    def objects(self,frame,rotation):
        people,balls=self.model.objects(frame,rotation)
        self.actual+=len(people)
        i=int(rotation<0)
        cam=self.court.true[i]
        shoe=cam.project([[27,25,0]])[0]
        crop=np.full((40,40,3),(233,98,34),np.uint8)
        cv2.putText(crop,'12',(1,30),cv2.FONT_HERSHEY_DUPLEX,40/44,(255,255,255),2,cv2.LINE_AA)
        return [dict(foot=shoe,center=shoe,confidence=.98,crop=crop,color=np.array([34.,98.,233.]))],balls

def run():
    cfg=dict(mode='auto',epoch='isolated',revision=0,team='home',basket='right',freeThrow=False,
             colors={'home':'#2262e9','away':'#db334d'},rosters={'home':['12'],'away':['8']})
    court=Court()
    shot=[]
    court.play('three',cfg,capture=shot)
    streams=[Stream(0),Stream(1)]
    with tempfile.TemporaryDirectory() as tmp:
        store=worker.Storage(Path(tmp)/'bench.sqlite')
        store.profile('mock',dict(ids=[cam.identifier for cam in streams],approved=True,court=COURT,
                                   views=[dict(p,lensError=0) for p in court.profiles]))
        w=worker.Worker(store,streams)
        assert w.detector is not None
        w.detector=TestDetector(w.detector,court)
        w.cfg=cfg
        def feed(sequence,both=True):
            start=time.monotonic()
            for j,pair in enumerate(sequence):
                time.sleep(max(0,start+j/30-time.monotonic()))
                t=time.monotonic()
                for i,cam in enumerate(streams):
                    if both or not i:
                        cam.frames.append((t,pair[i]))
        # Hold the ball, take a shot, interrupt camera 2, restore it and repeat.
        feed([shot[0]]*55+shot+[court.scenes]*25)
        first=store.sync([])
        print('first',[(e['verified'],e['jersey'],e['points']) for e in first],flush=True)
        feed([court.scenes]*24,False)
        assert not w.can_post()
        feed([shot[0]]*36+shot+[court.scenes]*30)
        result=store.sync([])
        status=w.status()
        print('combined',[(e['verified'],e['jersey'],e['points']) for e in result],flush=True)
        print('synthetic load',dict(processed_fps=[s['processing'] for s in status['cameras']],modelCalls=len(w.inferences),
              ocrCalls=len(w.read_times),reviewErrors=status['errors'],latency=status['latency'],
              modelPersonBoxes=w.detector.actual,restored=w.can_post()),flush=True)
        assert w.can_post() and not status['errors'] and len(w.read_times)>=2
        assert len(result)==2 and all(e['made'] and e['points']==3 and e['jersey']=='12' for e in result)
        w.cfg=dict(mode='stop')
        time.sleep(.35)
        assert not w.handle('telemetry',{})
        w.ocr.shutdown()

if __name__=='__main__':
    run()

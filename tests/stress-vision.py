"""Repeatable photometric perturbations. A stress probe, not an accuracy estimate."""
import cv2
import numpy as np
import practice
from practice import Court, Motion

def stress(mode):
    class Perturbed(Motion):
        def __init__(self):
            super().__init__()
            self.number = 0

        def balls(self, frame, neural):
            self.number += 1
            if mode=='drop' and self.number%6==0:
                return []
            if mode=='dim':
                frame=cv2.convertScaleAbs(frame,alpha=.48)
            if mode=='blur':
                frame=cv2.GaussianBlur(frame,(7,7),1.7)
            if mode=='bright':
                frame=cv2.convertScaleAbs(frame,alpha=.90,beta=52)
            if mode=='rim':
                # Replace the virtual white rim paint with orange in a static background.
                white=cv2.inRange(frame,(220,215,220),(253,249,249))
                frame[white>0]=(19,81,198)
            return super().balls(frame,neural)
    practice.Motion=Perturbed
    court=Court()
    counts={'auto':0,'review':0,'missing':0,'spurious':0,'wrong':0}
    for case in ('three','two','front','left','right','back','miss','stripe','blocked','pass','rebound'):
        cfg=dict(epoch='trial',revision=0,team='home',basket='right',freeThrow=case=='stripe',
                 colors={'home':'#2262e9','away':'#db334d'},rosters={'home':['12'],'away':['8']})
        events=court.play(case,cfg)
        if case in ('blocked','pass','rebound'):
            counts['spurious']+=len(events)
        elif not events:
            counts['missing']+=1
        else:
            counts['spurious']+=len(events)-1
            e=events[0]
            expected=(case in ('three','two','stripe'),{'three':3,'stripe':1}.get(case,2))
            if not e['verified']:
                counts['review']+=1
            elif expected!=(e['made'],e['points']) or e['jersey']!='12':
                counts['wrong']+=1
            else:
                counts['auto']+=1
    print(mode,counts,flush=True)
    return counts

if __name__=='__main__':
    runs=[stress(mode) for mode in ['normal','dim','blur','bright','drop','rim']]
    assert all(not (r['wrong'] or r['spurious'] or r['missing']) for r in runs)

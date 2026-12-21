"""Independent camera observations. No image or crop leaves the process for inference."""
import math
import subprocess
import time
import cv2
import numpy as np


class Detector:
    """OpenCV Zoo NanoDet-Plus 416, COCO person and sports ball only."""
    def __init__(self, weights):
        self.net = cv2.dnn.readNet(weights)
        self.next_read = self.index = 0

    def objects(self, frame, rotation):
        h, w = frame.shape[:2]
        c, s = map(abs, (math.cos(math.radians(rotation)), math.sin(math.radians(rotation))))
        factor = 416/max(w*c+h*s, h*c+w*s)
        transform = cv2.getRotationMatrix2D((w/2, h/2), -rotation, factor)
        transform[:, 2] += [208-w/2, 208-h/2]
        back = cv2.invertAffineTransform(transform)
        tile = cv2.warpAffine(frame, transform, (416, 416))
        rgb = cv2.cvtColor(tile, cv2.COLOR_BGR2RGB).astype(np.float32)
        blob = (rgb-np.array([103.53, 116.28, 123.675], np.float32))/np.array([57.375, 57.12, 58.395], np.float32)
        self.net.setInput(cv2.dnn.blobFromImage(blob.astype(np.float32)))
        out = self.net.forward(self.net.getUnconnectedOutLayersNames())
        found = {0: [], 32: []}
        for cls, box in zip(out[::2], out[1::2]):
            n = math.isqrt(cls.shape[1])
            step = 416/n
            for kind in found:
                scores = cls[0, :, kind]
                ids = np.flatnonzero(scores > (.42 if kind == 0 else .25))
                if not len(ids):
                    continue
                logits = box[0, ids].reshape(-1, 4, 8)
                probs = np.exp(logits-logits.max(axis=2, keepdims=True))
                offset = (probs @ np.arange(8))/probs.sum(axis=2)*step
                for j, (l, t, r, b) in zip(ids, offset):
                    x, y = (j % n+.5)*step-.5, (j//n+.5)*step-.5
                    found[kind].append(([x-l, y-t, l+r, t+b], float(scores[j])))
        people, balls = [], []
        for kind, hits in found.items():
            if not hits:
                continue
            boxes, scores = zip(*hits)
            for j in np.ravel(cv2.dnn.NMSBoxes(list(boxes), list(scores), .24, .5)):
                x, y, width, height = boxes[j]
                foot = back @ [x+width/2, y+height, 1]
                center = back @ [x+width/2, y+height/2, 1]
                if kind == 32:
                    balls.append((center, (width+height)/4/factor, scores[j]))
                    continue
                if min(width, height) < 8:
                    continue
                chest = tile[max(0, int(y+.17*height)):int(y+.61*height),
                             max(0, int(x+.16*width)):int(x+.84*width)]
                if chest.size:
                    people.append(dict(foot=foot, center=center, confidence=scores[j],
                                       color=np.median(chest, axis=(0, 1))[::-1], crop=chest))
        if people and time.monotonic() >= self.next_read:
            pool = [p for p in people if min(p['crop'].shape[:2]) >= 13]
            if pool:
                person = pool[self.index % len(pool)]
                person['jersey'] = digits(person['crop'])
                self.index += 1
                self.next_read = time.monotonic()+.22
        for p in people:
            del p['crop']
        return people, balls


def digits(crop):
    gray = cv2.cvtColor(cv2.resize(crop, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC),
                        cv2.COLOR_BGR2GRAY)
    mask = cv2.threshold(gray, 0, 255, cv2.THRESH_OTSU)[1]
    if np.mean(mask) < 127:
        mask = 255-mask
    try:
        raw = subprocess.run(['tesseract', 'stdin', 'stdout', '--psm', '8', '-c',
                              'tessedit_char_whitelist=0123456789', 'tsv'],
                             input=cv2.imencode('.png', mask)[1].tobytes(), timeout=.8,
                             stdout=subprocess.PIPE, stderr=subprocess.DEVNULL).stdout
        for line in raw.decode().splitlines()[1:]:
            parts = line.split('\t')
            if len(parts)==12 and parts[-1].isdigit() and len(parts[-1])<=2 and float(parts[-2])>=70:
                return parts[-1]
    except (OSError, subprocess.TimeoutExpired):
        pass


def orange(frame):
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    return cv2.inRange(hsv, (0, 88, 55), (24, 255, 255)) | cv2.inRange(hsv, (173, 105, 65), (179, 255, 255))


def rim_hint(frame):
    """Ellipse proposal for operator confirmation. Never treat it as proof of a make."""
    choices = []
    for cnt in cv2.findContours(orange(frame), cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)[0]:
        if len(cnt) < 12:
            continue
        (x, y), (a, b), angle = cv2.fitEllipse(cnt)
        if b > frame.shape[1]*.04 and b < frame.shape[1]*.65 and a > b*.25:
            fit = cv2.contourArea(cnt)/(math.pi*a*b/4)
            if .8 < fit < 1.15:
                choices.append((a*b, [x, y]))
    if not choices:
        raise ValueError('No clear rim. Mark the center manually.')
    return max(choices)[1]


class Motion:
    def __init__(self):
        self.last = None

    def balls(self, frame, neural):
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        previous, self.last = self.last, gray
        if previous is None:
            return []
        change = cv2.absdiff(gray, previous)
        choices = []
        # The rim can be red, but merging red uniforms into the ball contour
        # destroys its apparent radius and corrupts stereo depth near the hoop.
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        mask = cv2.inRange(hsv, (2, 88, 55), (24, 255, 255))
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        for cnt in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
            x, y, w, h = cv2.boundingRect(cnt)
            if min(w, h) < 6 or min(w, h)/max(w, h) < .64 or w > frame.shape[1]*.3:
                continue
            center, r = cv2.minEnclosingCircle(cnt)
            fill = cv2.contourArea(cnt)/(math.pi*r*r)
            if fill < .56 or np.mean(change[y:y+h, x:x+w] > 16) < .045:
                continue
            match = any(np.linalg.norm(p-center) < max(15, radius*1.6) for p, radius, _ in neural)
            score = min(.99, .56+.40*fill+(.09 if match else 0))
            choices.append((np.array(center), r, score))
        return sorted(choices, key=lambda x: -x[2])[:5]

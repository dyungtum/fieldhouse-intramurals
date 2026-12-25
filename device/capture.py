"""Picamera2 capture, newest frames only. Run directly for the dual CSI smoke test."""
import threading
import os
import time
import statistics
from collections import deque

SIZE = (960, 720)
EXPOSURE_US = int(os.getenv('VISION_EXPOSURE_US', '8333'))


class Capture:
    def __init__(self, index, identifier, role=None):
        self.index = index
        self.identifier = identifier
        self.role = role
        self.synchronized = False
        self.exposure = self.gain = None
        self.infrared = False
        self.again = False
        # Two thirds of a second. A short stall anywhere else must not cost the frame where the ball meets the net.
        self.frames = deque(maxlen=20)
        self.stamps = deque(maxlen=240)
        self.error = ''
        self.count = 0
        threading.Thread(target=self.run, daemon=True).start()

    def run(self):
        from picamera2 import Picamera2
        while True:
            try:
                # Some lenses let infrared light in, which turns the court pink. They have their own color profile.
                extra = {}
                if self.infrared:
                    extra['tuning'] = Picamera2.load_tuning_file('ov5647_noir.json')
                self.again = False
                with Picamera2(self.index, **extra) as camera:
                    controls = {'FrameRate': 30}
                    if self.role and 'SyncMode' in camera.camera_controls:
                        from libcamera import controls as lib
                        controls['SyncMode'] = getattr(lib.rpi.SyncModeEnum, self.role)
                    camera.configure(camera.create_video_configuration(
                        main={'size': SIZE, 'format': 'RGB888'},
                        sensor={'output_size': (1296, 972), 'bit_depth': 10},
                        controls=controls, buffer_count=4, queue=False))
                    camera.start()
                    # Equal start times alone do not align exposure midpoints.
                    # Keep automatic gain per lens, but use a common shutter.
                    if EXPOSURE_US and 'ExposureTimeMode' in camera.camera_controls:
                        from libcamera import controls as lib
                        camera.set_controls({'ExposureTimeMode':lib.ExposureTimeModeEnum.Manual,
                            'AnalogueGainMode':lib.AnalogueGainModeEnum.Auto,
                            'ExposureTime':EXPOSURE_US})
                    while not self.again:
                        with camera.captured_request() as req:
                            meta = req.get_metadata()
                            image = req.make_array('main').copy()
                            timestamp = (meta['SensorTimestamp']+meta['ExposureTime']*500)*1e-9
                            self.synchronized = bool(meta.get('SyncReady', False))
                            self.exposure = int(meta['ExposureTime'])
                            self.gain = round(float(meta.get('AnalogueGain',1)),2)
                        if image.shape[:2] != SIZE[::-1]:
                            raise ValueError('Unexpected stream size')
                        self.frames.append((timestamp, image))
                        self.stamps.append(timestamp)
                        self.count += 1
                        self.error = ''
            except Exception as exc:
                self.error = str(exc)[:180]
                self.frames.clear()
                time.sleep(3)

    def tint(self, infrared):
        """Switch color profile. The camera restarts, which takes about a second."""
        if infrared != self.infrared:
            self.infrared = infrared
            self.again = True

    def status(self):
        times = list(self.stamps)
        age = time.monotonic()-times[-1] if times else None
        online = age is not None and age < 1
        fps = (len(times)-1)/(times[-1]-times[0]) if online and len(times)>1 else 0
        return dict(id=self.identifier, fps=round(fps, 1), count=self.count,
                    online=online, error=self.error, age=age, synchronized=self.synchronized,
                    exposure=self.exposure, gain=self.gain)


def open_pair():
    from picamera2 import Picamera2
    sensors = sorted((info['Id'], i) for i, info in enumerate(Picamera2.global_camera_info())
                     if info['Model'].lower()=='ov5647')
    roles = ['Server', 'Client'] if len(sensors)==2 and os.getenv('VISION_SYNC','1')=='1' else [None]*2
    return [Capture(i, uid, roles[j]) for j, (uid, i) in enumerate(sensors[:2])]


if __name__ == '__main__':
    pair = open_pair()
    assert len(pair)==2, 'Expected two OV5647 sensors'
    time.sleep(3)
    starts = [cam.count for cam in pair]
    time.sleep(10)
    for cam, start in zip(pair, starts):
        print(cam.status(), '10s fps', (cam.count-start)/10, flush=True)
        assert cam.count-start > 0
    print('Median nearest timestamp gap (ms)', 1000*statistics.median(
        min(abs(t-u) for u in list(pair[1].stamps)) for t in list(pair[0].stamps)[2:-2]), flush=True)
    # Avoid destroying libcamera handles concurrently with active daemon callbacks.
    os._exit(0)

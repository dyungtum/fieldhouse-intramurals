#!/bin/bash
set -u
printf 'Model: '; tr -d '\0' </proc/device-tree/model; echo
uname -mrs
grep PRETTY_NAME /etc/os-release
free -h
df -h /
python3 --version
node --version || true
id
ip -brief address
ip route show default
for cmd in 'vcgencmd measure_temp' 'vcgencmd get_throttled' 'rpicam-hello --list-cameras' 'libcamera-hello --list-cameras'; do
  if command -v "${cmd%% *}" >/dev/null; then $cmd; fi
done
python3 - <<'PY'
import importlib.util
for name in ['cv2','picamera2','numpy','scipy','psutil','libcamera']:
    print(name, 'installed' if importlib.util.find_spec(name) else 'missing')
PY
systemctl list-units --type=service --state=running --no-pager --no-legend | cut -d' ' -f1
ss -ltn
if sudo -n true 2>/dev/null; then echo "Passwordless sudo available"; fi

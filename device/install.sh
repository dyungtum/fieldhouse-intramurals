#!/bin/bash
# Run as the camera user on 64-bit Raspberry Pi OS Trixie, from a clean checkout.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ $(uname -m) == aarch64 && $EUID != 0 ]] || { echo 'Use a non-root arm64 account'; exit 1; }
host=${1:-$(hostname).local}
[[ $host =~ ^[a-zA-Z0-9.-]+$ ]] || exit 1
base=$HOME/.local/share/fieldhouse
units=$HOME/.config/systemd/user
mkdir -p "$base"/{data,ocr,releases} "$units"
version=${FIELDHOUSE_VERSION:-$(git rev-parse --short HEAD 2>/dev/null || date +%s)}
[[ $version =~ ^[a-zA-Z0-9._-]+$ ]] || exit 1
release=$(mktemp -d "$base/releases/$version.XXXXXX")
cp -r server src assets index.html device "$release/"
(
 cd "$base"
 if [[ ! -x node/bin/node ]]; then
   if [[ ! -f node.tar.xz ]]; then
     curl -fSL --retry 3 https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-arm64.tar.xz -o node.tar.xz
   fi
   echo '1d72b6c0f94bed300f455af7a57c373b1b899cf6768c51176b336a200db5de31  node.tar.xz' | sha256sum -c -
   mkdir -p node
   tar -xJf node.tar.xz --strip-components=1 -C node
 fi
 if [[ ! -f nano.onnx ]]; then
   curl -fSL --retry 3 https://media.githubusercontent.com/media/opencv/opencv_zoo/48b10fa505aeb51fbd127fc60a5c660040e823b7/models/object_detection_nanodet/object_detection_nanodet_2022nov.onnx -o nano.onnx
 fi
 echo '4b82da9944b88577175ee23a459dce2e26e6e4be573def65b1055dc2d9720186  nano.onnx' | sha256sum -c -
 [[ -x venv/bin/python ]] || python3 -m venv --system-site-packages venv
 venv/bin/python -m pip install --only-binary=:all: --index-url https://pypi.org/simple opencv-python-headless==4.12.0.88 scipy==1.16.3
 venv/bin/python -c 'import cv2, scipy, picamera2, psutil; cv2.dnn.readNet("nano.onnx")'
 if ! command -v tesseract >/dev/null && [[ ! -x ocr/usr/bin/tesseract ]]; then
   (cd ocr && apt-get download tesseract-ocr tesseract-ocr-eng libtesseract5 libleptonica6
    for pkg in ./*.deb; do dpkg-deb -x "$pkg" .; done)
 fi
 if [[ ! -f data/unit.env ]]; then
   openssl req -x509 -newkey rsa:3072 -nodes -days 365 -subj "/CN=$host" \
     -addext "subjectAltName=DNS:$host" -keyout data/tls.key -out data/tls.pem 2>/dev/null
   cat >data/unit.env <<EOF
VISION_TOKEN=$(openssl rand -hex 32)
VISION_DB=$base/data/vision.sqlite
VISION_MODEL=$base/nano.onnx
FIELDHOUSE_DB=$base/data/fieldhouse.sqlite
PUBLIC_ORIGIN=https://$host:8443
TLS_KEY=$base/data/tls.key
TLS_CERT=$base/data/tls.pem
BIND=0.0.0.0
PORT=8443
EOF
 fi
 openssl x509 -in data/tls.pem -noout -fingerprint -sha256
)
loginctl enable-linger "$USER"
for service in fieldhouse fieldhouse-vision; do
 cmd="$base/node/bin/node server/main.mjs"
 if [[ $service == fieldhouse-vision ]]; then cmd="$base/venv/bin/python -u device/worker.py"; fi
 cat >"$units/$service.service" <<EOF
[Unit]
Description=$service
StartLimitIntervalSec=0
[Service]
WorkingDirectory=$base/current
EnvironmentFile=$base/data/unit.env
Environment=VISION_VERSION=$version
Environment=PATH=$base/ocr/usr/bin:/usr/bin:/bin
Environment=LD_LIBRARY_PATH=$base/ocr/usr/lib/aarch64-linux-gnu
Environment=OMP_THREAD_LIMIT=1
Environment=OPENBLAS_NUM_THREADS=1
Environment=LIBCAMERA_LOG_LEVELS=*:ERROR
ExecStart=$cmd
Restart=always
RestartSec=3
TimeoutStopSec=6
UMask=0077
NoNewPrivileges=yes
LimitCORE=0
[Install]
WantedBy=default.target
EOF
 if [[ -d $base/ocr/usr/share/tesseract-ocr/5/tessdata ]]; then
   sed -i "/^\[Service\]/a Environment=TESSDATA_PREFIX=$base/ocr/usr/share/tesseract-ocr/5/tessdata" "$units/$service.service"
 fi
done
ln -s "$release" "$base/next-$$"
mv -Tf "$base/next-$$" "$base/current"
systemctl --user daemon-reload
systemctl --user enable fieldhouse.service fieldhouse-vision.service
systemctl --user restart fieldhouse.service fieldhouse-vision.service
sleep 4
systemctl --user is-active fieldhouse fieldhouse-vision
curl --noproxy '*' --resolve "$host:8443:127.0.0.1" --cacert "$base/data/tls.pem" -fsS "https://$host:8443/" >/dev/null
echo "Fieldhouse at https://$host:8443/"
if [[ $(nmcli -t general permissions 2>/dev/null | grep -c '\(network-control\|modify.system\):yes') != 2 ]]; then
  echo 'To let this unit join a home Wi-Fi from a phone, run once: sudo bash device/wifi.sh'
fi
echo 'New unit? Open that address on a phone next to it, or run device/claim.sh here for a setup link.'

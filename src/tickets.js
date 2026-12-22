import {icon} from './identity.js';
// Round per paid ticket so the displayed quote matches every order size.
const percent = 5, fixedCents = 50;
export const feeLabel = `${percent}% + $${(fixedCents / 100).toFixed(2)}`;
export function serviceFee(price) {
  const cents = Math.round(price * 100);
  return cents > 0 ? (Math.round(cents * percent / 100) + fixedCents) / 100 : 0;
}

export const ticketAlphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const codePattern = new RegExp(`^FH-[${ticketAlphabet}]{4}-[${ticketAlphabet}]{4}$`);

// Decode the exact payload emitted by qrSVG. Never follow links in a QR code.
export function ticketCode(payload) {
  return typeof payload === 'string' && codePattern.test(payload) ? payload.slice(3) : '';
}

export function startScanner(modal, onTicket) {
  const sheet = modal(`<div class="gd-sign-head"><h2>Scan ticket</h2>
    <button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>
    <p data-instruction>Center one ticket in the frame to check it in.</p>
    <div class="scan-frame"><video muted playsinline></video></div>
    <p role="status">Starting camera…</p>
    <div class="row"><button type="button" class="btn" data-photo>Choose QR image</button>
      <button type="button" class="ghost" data-act="close">Enter code instead</button></div>
    <input type="file" accept="image/*" hidden>`);
  sheet.classList.add('scanner');
  const video = sheet.querySelector('video');
  const status = sheet.querySelector('[role="status"]');
  const file = sheet.querySelector('input');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d',{willReadFrequently:true});
  let stream, timer, stopped = false, manual = false;
  const active = () => !stopped && sheet.isConnected;
  function releaseCamera() {
    clearTimeout(timer);
    stream?.getTracks().forEach(track=>track.stop());
    video.srcObject = null;
    video.parentElement.hidden = true;
    sheet.querySelector('[data-instruction]').hidden = true;
  }
  function stop() {
    stopped = true;
    releaseCamera();
    observer.disconnect();
    document.removeEventListener('visibilitychange', pause);
    window.removeEventListener('pagehide', stop);
  }
  function pause() {
    if (!document.hidden) return;
    manual = true;
    releaseCamera();
    status.textContent = 'Camera paused. Reopen the scanner to resume.';
  }
  const observer = new MutationObserver(()=>{ if (!sheet.isConnected) stop(); });
  observer.observe(sheet.parentElement,{childList:true});
  document.addEventListener('visibilitychange',pause);
  window.addEventListener('pagehide',stop);

  // Load the offline decoder only when staff choose to scan.
  const decoder = import('../assets/vendor/jsQR.js').then(()=>window.jsQR).catch(()=>null);
  async function decode(source,width,height) {
    const read = await decoder;
    if (!active()) return false;
    if (!read || !context) throw new Error('Decoder unavailable');
    if (source === video && manual) return false;
    const scale = Math.min(1, 1100 / Math.max(width,height));
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    context.drawImage(source,0,0,canvas.width,canvas.height);
    const pixels = context.getImageData(0,0,canvas.width,canvas.height);
    const result = read(pixels.data,canvas.width,canvas.height);
    if (!result) return false;
    const code = ticketCode(result.data);
    if (!code) {
      status.textContent = 'This isn’t a Fieldhouse ticket. Try another code.';
      return true;
    }
    stop();
    onTicket(code);
    return true;
  }
  async function frame() {
    if (!active() || manual) return;
    try {
      if (video.readyState >= 2) await decode(video,video.videoWidth,video.videoHeight);
      if (active() && !manual) timer = setTimeout(frame,180);
    } catch {
      releaseCamera();
      status.textContent = 'Couldn’t read the camera. Enter the ticket code instead.';
    }
  }
  sheet.querySelector('[data-photo]').onclick = () => file.click();
  file.onchange = async () => {
    if (!file.files.length) return;
    manual = true;
    releaseCamera();
    const url = URL.createObjectURL(file.files[0]);
    file.value = '';
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!await decode(img,img.naturalWidth,img.naturalHeight)) status.textContent = 'No QR code found. Choose a clearer image or enter the code.';
    } catch {
      status.textContent = 'Couldn’t read this image. Try a screenshot or enter the code.';
    } finally { URL.revokeObjectURL(url); }
  };
  async function start() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if (!active() || manual) return releaseCamera();
      video.srcObject = stream;
      await video.play();
      status.textContent = 'Ready to scan';
      frame();
    } catch {
      releaseCamera();
      if (active() && !manual) status.textContent = 'Camera unavailable. Allow camera access, choose a QR image or enter the ticket code.';
    }
  }
  start();
}

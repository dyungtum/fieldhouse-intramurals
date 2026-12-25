// The setup guide: one picture, one question and one button at a time. The public site uses it to put a unit
// on Wi-Fi, and the unit's own pages use it to name the hoop and check the cameras, so it feels like one thing.
import {escape} from './dialog.js';
import {icon} from './identity.js';
import {calm} from './motion.js';

/* ---------- the picture ---------- */
// One drawing holds every part. A scene only moves and shows them, so each step flows out of the last.
const lens=(key,x)=>`<g class="ua-lens" data-lens="${key}" transform="translate(${x} 36)"><circle class="ua-halo" r="19"/><circle class="ua-ring" r="14"/><circle class="ua-glass" r="8.5"/><path class="ua-glint" d="M-4-3a5 5 0 0 1 4-2.6"/></g>`;
export const unitArt=`<svg class="unit-art" viewBox="0 0 400 260" aria-hidden="true">
  <defs><linearGradient id="ua-face" x1="0" y1="0" x2="1" y2="1"><stop class="ua-s1" offset="0"/><stop class="ua-s2" offset="1"/></linearGradient>
    <clipPath id="ua-box"><rect x="-120" y="-62" width="240" height="124" rx="20"/></clipPath>
    <radialGradient id="ua-glow"><stop class="ua-g1" offset="0"/><stop class="ua-g2" offset="1"/></radialGradient></defs>
  <ellipse class="ua-light" cx="200" cy="138" rx="230" ry="150" fill="url(#ua-glow)"/>
  <g class="ua-outlet"><rect x="306" y="112" width="56" height="96" rx="10"/><path d="M326 172v12m16-12v12m-8 8v1M326 128v12m16-12v12"/></g>
  <g class="ua-cable"><path d="M156 156C156 238 232 240 266 206S288 138 322 137"/><g class="ua-plug"><rect x="319" y="120" width="30" height="32" rx="7"/></g></g>
  <g class="ua-arcs"><path d="M182 40a26 26 0 0 1 36 0"/><path d="M169 25a45 45 0 0 1 62 0"/><path d="M156 10a64 64 0 0 1 88 0"/></g>
  <g class="ua-unit"><g transform="translate(200 122)"><g clip-path="url(#ua-box)"><rect x="-120" y="-62" width="240" height="124" fill="url(#ua-face)"/>
      <path class="ua-side" d="M-120 6-44 38-58 62H-120ZM120 6 44 38 58 62H120Z"/><path class="ua-under" d="M-44 38H44L58 62H-58Z"/>
      <path class="ua-edge" d="M-120 6-44 38H44L120 6"/><path class="ua-vents" d="M-40 46h16m-18 5h17m-19 5h18M24 46h16m-15 5h17m-16 5h18"/><rect class="ua-plate" x="-17" y="45" width="34" height="11" rx="3"/></g>
    <rect class="ua-rim" x="-120" y="-62" width="240" height="124" rx="20"/>
    <path class="ua-mark" transform="translate(-20 -38) scale(.92)" d="M10 1h34l-7 8H8zm-3 12h27l-7 8H5zm-3 12h12L0 36z"/>${lens('a',-88)}${lens('b',88)}</g></g>
  <g class="ua-phone"><path class="ua-beam" d="M112 160 70 206h88Z"/><g transform="rotate(-5 112 270)"><rect class="ua-back" x="70" y="198" width="86" height="172" rx="17"/><rect class="ua-bump" x="79" y="207" width="30" height="30" rx="9"/><circle class="ua-eye" cx="88.500" cy="216.500" r="5"/><circle class="ua-eye" cx="99.500" cy="227.500" r="5"/></g>
    <g class="ua-far"><rect x="164" y="192" width="78" height="28" rx="14"/><text x="203" y="211">5 inches</text></g></g>
  <g class="ua-hoop"><path class="ua-post" d="M193 176h14v90h-14z"/><rect class="ua-board" x="96" y="28" width="208" height="126" rx="8"/><rect class="ua-square" x="168" y="88" width="64" height="48" rx="2"/><path class="ua-net" d="M174 160l8 38m44-38-8 38m-28-38 6 38m14-38-6 38M176 172h48m-45 13h42"/><path class="ua-iron" d="M172 160h56"/><text class="ua-name" x="200" y="72"></text></g>
</svg>`;

/* ---------- the frame ---------- */
export function guide(root,{heading='h2',onclose}={}){
  root.classList.add('su');
  root.innerHTML=`<div class="su-bar"><button type="button" class="su-key" data-su="back" aria-label="Back">${icon('right')}</button><ol class="su-steps"></ol><button type="button" class="su-key" data-su="close" aria-label="Close">${icon('close')}</button></div>
    <div class="su-art">${unitArt}<div class="su-code"></div></div><div class="su-panel"></div>`;
  const [bar,scene,panel]=root.children,back=bar.querySelector('[data-su=back]'),close=bar.querySelector('[data-su=close]'),steps=bar.querySelector('ol');
  close.hidden=!onclose;close.onclick=()=>onclose();
  const drawing=scene.querySelector('.unit-art');
  // Where the drawing sits and how big it is, so it can glide to its next size.
  const place=()=>{const r=drawing.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,k:Math.min((r.width-24)/400,(r.height-14)/260)}};
  let screen=0,goBack=null,at=0;
  back.onclick=()=>goBack?.();
  const self={
    panel,find:s=>panel.querySelector(s),all:s=>panel.querySelectorAll(s),
    is:n=>n===screen,
    // Each screen replaces the last. The number it returns tells a slow reply whether its screen is still up.
    show({picture='idle',step=0,of=0,title,lead='',body='',foot='',form=false,back:to=null,small=false}){
      const top=panel.firstElementChild&&panel.getBoundingClientRect().top,was=top&&place(),way=step<at?-1:1,tag=form?'form':'div';
      goBack=to;back.hidden=!to;at=step;
      steps.hidden=!step;
      steps.setAttribute('aria-label',`Step ${step} of ${of}`);
      if(steps.children.length!==of)steps.innerHTML='<li></li>'.repeat(of);
      [...steps.children].forEach((li,i)=>{li.className=i<step?'on':'';i===step-1?li.setAttribute('aria-current','step'):li.removeAttribute('aria-current')});
      self.scene(picture);self.code('');
      root.classList.toggle('su-small',small);
      panel.innerHTML=`<${tag} class="su-in"${form?' novalidate autocomplete="off"':''}><div class="su-text"><${heading} tabindex="-1">${title}</${heading}>${lead?`<p class="su-lead">${lead}</p>`:''}${body}</div><div class="su-foot">${foot}</div></${tag}>`;
      panel.scrollTop=0;
      if(top!=null&&!calm()){
        const moved=top-panel.getBoundingClientRect().top;
        if(Math.abs(moved)>1&&innerWidth<=760)panel.animate([{transform:`translateY(${moved}px)`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.75,.25,1)'});
        const now=place();
        if(now.k>0&&(Math.abs(now.k-was.k)>.01||Math.abs(now.y-was.y)>1))drawing.animate([{transform:`translate(${was.x-now.x}px,${was.y-now.y}px) scale(${was.k/now.k})`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.75,.25,1)'});
        self.find('.su-text').animate([{opacity:.15,transform:`translateX(${12*way}px)`},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.75,.25,1)'});
      }
      self.find(heading).focus({preventScroll:true});
      return ++screen;
    },
    title(text){const h=self.find(heading);if(h.textContent!==text)h.textContent=text},
    scene(name){scene.dataset.scene=name},
    // A QR code takes the picture's place at full size, so the cameras get as many pixels as the screen has.
    code(svg,label=''){const box=scene.querySelector('.su-code');box.innerHTML=svg?`<div class="qr" role="img" aria-label="${label}">${svg}</div>`:'';root.classList.toggle('su-showing',!!svg)},
    // The camera's own picture can take the drawing's place too.
    picture(node){const box=scene.querySelector('.su-code');box.replaceChildren(node);root.classList.add('su-showing')},
    lenses(a,b){for(const [key,state] of [['a',a],['b',b]])scene.querySelector(`[data-lens=${key}]`).dataset.state=state||''},
    hoop(name){const t=scene.querySelector('.ua-name'),text=name.trim()||' ';t.textContent=text;t.style.fontSize=Math.min(34,Math.max(11,370/Math.max(text.length,1)))+'px'},
  };
  return self;
}

/* ---------- small parts ---------- */
// A field that says what is wrong underneath itself, not in a browser bubble.
export function wrong(input,message){
  const note=input.closest('.su-field').querySelector('.su-note');
  note.dataset.hint??=note.innerHTML;
  note.textContent=message;note.classList.add('bad');note.setAttribute('role','alert');input.setAttribute('aria-invalid','true');input.focus();
  input.addEventListener('input',()=>{note.innerHTML=note.dataset.hint;note.classList.remove('bad');note.removeAttribute('role');input.removeAttribute('aria-invalid')},{once:true});
}
export const field=({label,name,value='',hint='',attrs='',peek=null})=>`<div class="su-field"><label for="su-${name}">${label}</label><div class="su-input"><input id="su-${name}" name="${name}" value="${escape(value)}" aria-describedby="su-${name}-note" autocapitalize="none" autocorrect="off" spellcheck="false" ${attrs}>${peek===null?'':`<button type="button" class="su-peek" data-for="su-${name}" aria-pressed="${peek}" aria-label="Show password">${icon(peek?'eye':'eyeOff')}</button>`}</div><p class="su-note" id="su-${name}-note">${hint}</p></div>`;
export function peeking(root){
  for(const b of root.querySelectorAll('.su-peek'))b.onclick=()=>{
    const input=root.querySelector('#'+b.dataset.for),show=input.type==='password';
    input.type=show?'text':'password';b.setAttribute('aria-pressed',show);b.innerHTML=icon(show?'eye':'eyeOff');
  };
}
// A button that fills while something needs time, then becomes ready by itself.
export function filling(node,{from,until,wait='Ready in',ready,done}){
  const label=node.textContent;
  let timer;
  const turn=()=>{
    if(!node.isConnected)return clearInterval(timer);
    const left=until-Date.now();
    if(left<=0){clearInterval(timer);node.classList.remove('su-wait');node.removeAttribute('aria-disabled');node.textContent=ready||label;return done?.()}
    const s=Math.ceil(left/1000);
    node.style.setProperty('--p',Math.min(1,(Date.now()-from)/(until-from)));
    const text=`${wait} ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
    if(node.textContent!==text)node.textContent=text;
  };
  if(until<=Date.now()){done?.();return}
  node.classList.add('su-wait');node.setAttribute('aria-disabled','true');
  timer=setInterval(turn,200);turn();
}
// Two short notes. The screen faces the unit at that moment, so the person has to hear when to look.
let speaker;
export function readySound(){try{speaker??=new (window.AudioContext||window.webkitAudioContext)();speaker.resume?.()}catch{}}
export function chime(){
  navigator.vibrate?.([60,60,120]);
  if(speaker?.state!=='running')return;
  [[660,0],[990,.16]].forEach(([tone,at])=>{
    const o=speaker.createOscillator(),g=speaker.createGain(),t=speaker.currentTime+at;
    o.type='sine';o.frequency.value=tone;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.5);
    o.connect(g).connect(speaker.destination);o.start(t);o.stop(t+.55);
  });
}
// What this browser calls the way past a certificate it does not know.
export function trustSteps(agent=navigator.userAgent){
  if(/Firefox|FxiOS/.test(agent))return ['Advanced','Accept the Risk and Continue'];
  if(/EdgA?\/|EdgiOS/.test(agent))return ['Advanced','Continue to basketball.local'];
  if(/iPhone|iPad|Macintosh/.test(agent)&&!/Chrome|CriOS/.test(agent))return ['Show Details','visit this website'];
  return ['Advanced','Proceed to basketball.local'];
}

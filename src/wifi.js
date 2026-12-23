// Puts a new court unit on the home Wi-Fi. The phone shows the network as a QR code and the unit's own cameras read it.
// Nothing here is sent or saved. The password exists only on this screen and in the code it draws.
import {escape,qr,sheet} from './dialog.js';

const unit='https://basketball.local:8443';
const plain=text=>text.replace(/[\\;,:"]/g,'\\$&');
const hex=bytes=>[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
// The unit sees only a hash of this phone's key. The phone then opens the unit with the key itself,
// so a photo of the code lets nobody else claim the unit.
async function proof(){
  const key=hex(crypto.getRandomValues(new Uint8Array(16)));
  return {key,shown:hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)))).slice(0,20)};
}
export const wifiCode=({name,password='',hidden=false},shown='')=>
  `WIFI:S:${plain(name)};${password?`P:${plain(password)};`:''}${hidden?'H:true;':''}${shown?`F:${shown};`:''};`;

export function wifiSetup(){
  const mine=crypto.subtle?proof():Promise.resolve({key:'',shown:''}),typed={name:'',password:'',open:false,hidden:false};
  const dialog=sheet('Put your unit on Wi-Fi','<div data-step></div>'),step=dialog.querySelector('[data-step]'),title=dialog.querySelector('h2');
  dialog.classList.add('wifi-setup');
  function form(){
    title.textContent='Put your unit on Wi-Fi';
    step.innerHTML=`<form class="qp-setup" autocomplete="off"><p class="muted">Use the network this phone is on. Your phone shows it to the unit as a code. Nothing is sent or saved.</p>
      <label>Network name<input name="network" maxlength="32" required autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" value="${escape(typed.name)}"></label>
      <label>Wi-Fi password<span class="with-show"><input name="wifi" type="password" minlength="8" maxlength="63" autocomplete="off" autocapitalize="none" spellcheck="false" value="${escape(typed.password)}"><button type="button" class="ghost" data-peek aria-pressed="false">Show</button></span></label>
      <details class="fold"${typed.open||typed.hidden?' open':''}><summary>Other kinds of network</summary><label class="chk"><input type="checkbox" name="open"${typed.open?' checked':''}> It has no password</label><label class="chk"><input type="checkbox" name="hidden"${typed.hidden?' checked':''}> Its name is hidden</label></details>
      <p class="err" role="alert"></p><button class="pri">Show code</button></form>`;
    const f=step.firstElementChild,peek=f.querySelector('[data-peek]'),error=f.querySelector('.err'),{network,wifi,open,hidden}=f.elements;
    const sync=()=>{wifi.required=!open.checked;wifi.disabled=peek.disabled=open.checked};
    sync();open.onchange=sync;
    peek.onclick=()=>{const show=wifi.type==='password';wifi.type=show?'text':'password';peek.textContent=show?'Hide':'Show';peek.setAttribute('aria-pressed',show)};
    f.oninput=()=>{error.textContent=''};
    f.onsubmit=async e=>{
      e.preventDefault();
      // Phones add a space after a suggested word. Network names never start or end with one by choice.
      Object.assign(typed,{name:network.value.trim(),password:open.checked?'':wifi.value,open:open.checked,hidden:hidden.checked});
      if(!typed.name||new TextEncoder().encode(typed.name).length>32){error.textContent='Check the network name. It can have up to 32 characters.';return network.focus()}
      show(await mine);
    };
    network.focus();
  }
  function show({key,shown}){
    title.textContent='Show this to the unit';
    step.innerHTML=`<p>Plug the unit in and give it a minute. Then turn your screen toward either camera, 5 to 7 inches away, and hold it still for ten seconds.</p>
      <div class="code-card"><div class="qr" role="img" aria-label="Wi-Fi code for the unit’s cameras">${qr(wifiCode(typed,shown),'',{level:'L',margin:16})}</div></div>
      <p class="muted">The unit needs about half a minute to join <b>${escape(typed.name)}</b>. The first time, your browser warns about its certificate.</p>
      <a class="pri" href="${unit}/pair${key?'#wifi='+key:''}" target="_blank" rel="noopener">Open my court unit</a>
      <button type="button" class="btn" data-back>Change Wi-Fi details</button>
      <details class="fold"><summary>It didn’t open</summary><ul class="how"><li>Check the Wi-Fi password. The unit can’t tell you when it’s wrong.</li><li>Keep this phone on the same Wi-Fi.</li><li>Turn your brightness to about half and try a little closer.</li><li>Or plug the unit into your router with a network cable. It needs no code then.</li></ul></details>`;
    step.querySelector('[data-back]').onclick=form;
    title.tabIndex=-1;title.focus({preventScroll:true});dialog.scrollTop=0;
  }
  form();
}

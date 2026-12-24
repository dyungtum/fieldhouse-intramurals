// Puts a new court unit on the home Wi-Fi. The phone shows the network as a QR code and the unit's own cameras read it.
// Nothing here is sent or saved. The password exists only on this screen and in the code it draws.
import {escape,qr} from './dialog.js';
import {icon} from './identity.js';
import {chime,field,filling,guide,peeking,readySound,trustSteps,wrong} from './setup.js';

const unit='https://basketball.local:8443';
// A cold unit starts, wakes its cameras and then waits 30 seconds for a network before it looks for a code.
const waking=75000,holding=15000,joining=30000;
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
// Phones swap in curly quotes and long dashes while someone types. A Wi-Fi password never has either.
export const typedPassword=text=>text.trim().replace(/[‘’]/g,'\'').replace(/[“”]/g,'"').replace(/–/g,'-').replace(/—/g,'--').replace(/…/g,'...');
export function passwordProblem(text){
  if(/[^ -~]/.test(text))return 'Wi-Fi passwords use only plain letters, numbers and symbols.';
  if(text.length<8)return `Wi-Fi passwords have at least 8 characters. This has ${text.length}.`;
  return text.length>63&&!/^[0-9a-f]{64}$/i.test(text)?'That’s too long for a Wi-Fi password.':'';
}

export function wifiSetup(){
  const mine=crypto.subtle?proof():Promise.resolve({key:'',shown:''}),typed={name:'',password:'',open:false,hidden:false,more:false};
  const dialog=document.createElement('dialog');
  let ready=0,lock=null,thing='phone',away='5 inches';
  const desk=()=>thing==='computer';
  dialog.className='su-dialog';dialog.setAttribute('aria-label','Set up a court unit');
  dialog.innerHTML='<div></div>';
  document.body.append(dialog);
  const g=guide(dialog.firstChild,{onclose:()=>dialog.close()}),on=(name,run)=>{g.find(`[data-go=${name}]`).onclick=run};
  // The phone faces the unit for a while with nobody touching it, so it must not go dark.
  const awake=async want=>{try{if(!want){await lock?.release();lock=null}else lock=await navigator.wakeLock?.request('screen')}catch{}};
  dialog.addEventListener('close',()=>{awake(false);dialog.remove()});
  const of=4,go=(name,text,look='pri')=>`<button type="button" class="${look}" data-go="${name}">${text}</button>`;

  // Someone at a computer would have to turn the monitor around. The phone in their pocket is the right tool.
  function handoff(){
    const link=new URL('?play=setup',location.href.split(/[?#]/)[0]).href;
    g.show({title:'Continue on your phone',lead:'The unit reads a code off your screen, so a phone works best. Scan this with your phone’s camera.',
      foot:go('here','Use this computer instead','btn')});
    g.code(qr(link,'',{level:'M',margin:16}),'Link that opens setup on your phone');
    on('here',()=>{thing='computer';away='6 inches';plug()});
  }
  function plug(){
    g.show({picture:'plug',step:1,of,title:'Plug in your unit',lead:'Any outlet will do. Keep it on a table for now. It goes up over the hoop at the end.',
      foot:go('new','I just plugged it in')+go('on','It’s already on','ghost')});
    on('new',()=>{ready=Date.now()+waking;network()});
    on('on',()=>{ready=0;network()});
  }
  function network(){
    g.show({picture:'wifi',step:2,of,small:true,form:true,back:plug,title:'What’s your Wi-Fi?',lead:`Use the network this ${thing} is on.`,
      body:field({label:'Network name',name:'network',value:typed.name,hint:`It’s in your ${thing}’s Wi-Fi settings.`,attrs:'maxlength="32" autocomplete="off" enterkeyhint="next"'})+
        `<div data-secret>${field({label:'Password',name:'wifi',value:typed.password,peek:true,hint:'Check it closely. The unit can’t tell you if it’s wrong.',attrs:'maxlength="64" autocomplete="off" enterkeyhint="go"'})}</div>
        <details class="fold su-more"${typed.more?' open':''}><summary>No password, or a hidden name?</summary><label class="chk"><input type="checkbox" name="open"${typed.open?' checked':''}> No password</label><label class="chk"><input type="checkbox" name="hidden"${typed.hidden?' checked':''}> The name is hidden</label></details>`,
      foot:`<button class="pri">Next</button><p class="su-safe">${icon('lock')}Never sent or saved. Only your unit sees it.</p>`});
    const f=g.find('form'),{network:name,wifi,open,hidden}=f.elements,secret=g.find('[data-secret]');
    const sync=()=>{secret.hidden=open.checked};
    sync();open.onchange=sync;peeking(f);
    f.onsubmit=e=>{
      e.preventDefault();
      // Phones add a space after a suggested word. Network names never start or end with one by choice.
      Object.assign(typed,{name:name.value.trim(),password:open.checked?'':typedPassword(wifi.value),open:open.checked,hidden:hidden.checked,more:f.querySelector('details').open});
      if(!typed.name)return wrong(name,'Enter your network’s name.');
      if(new TextEncoder().encode(typed.name).length>32)return wrong(name,'Network names have up to 32 characters.');
      const problem=!typed.open&&passwordProblem(typed.password);
      if(problem)return wrong(wifi,problem);
      hold();
    };
    if(!typed.name&&matchMedia('(hover:hover)').matches)name.focus();
  }
  function hold(){
    // A phone goes to the unit. A computer stays put, so the unit goes to the computer.
    g.show({picture:desk()?'point':'hold',step:3,of,back:network,title:'Next, show it a code',
      body:`<ol class="su-list"><li><span>${desk()?'Point <b>either camera</b> at your screen':'Turn your screen toward <b>either camera</b>'}, about ${away} away.</span></li><li><span>Hold still until your ${thing} <b>chimes</b>, about 15 seconds.</span></li></ol>`,
      foot:go('code','Show the code')});
    const b=g.find('[data-go=code]');
    if(ready>Date.now())filling(b,{from:ready-waking,until:ready,wait:'Unit starting up',ready:'Show the code'});
    b.onclick=()=>{if(!b.hasAttribute('aria-disabled')){readySound();code()}};
  }
  async function code(){
    const {shown}=await mine,screen=g.show({step:3,of,back:hold,title:desk()?'Point the unit here':'Turn your phone around',lead:desk()?'Either camera, about 6 inches from the code. Hold still until you hear the chime.':'About 5 inches from either camera. Hold still until it chimes, or count to 15.',
      foot:`<div class="su-timer" role="timer"><i></i></div>${go('next','Done','btn')}`});
    g.code(qr(wifiCode(typed,shown),'',{level:'L',margin:16}),'Wi-Fi code for the unit’s cameras');
    awake(true);
    const bar=g.find('.su-timer i');
    bar.style.animationDuration=holding+'ms';
    const timer=setTimeout(()=>{if(g.is(screen)&&dialog.open){chime();join()}},holding);
    on('next',()=>{clearTimeout(timer);join()});
  }
  async function join(){
    awake(false);
    const {key}=await mine,[first,then]=trustSteps(),from=Date.now(),press=desk()?'Click':'Tap';
    const screen=g.show({picture:'join',step:4,of,back:hold,title:'Give it a moment',lead:`Your unit needs about half a minute to join <b>${escape(typed.name)}</b>.`,
      body:`<div class="su-card"><h3>Your browser will ask first</h3><p>It doesn’t know your unit yet. That’s expected, and it happens once.</p><ol class="su-taps"><li>${press} <kbd>${first}</kbd></li><li>${press} <kbd>${then}</kbd></li></ol></div>`,
      foot:`<a class="pri" data-go="open" href="${unit}/pair${key?'#wifi='+key:''}" target="_blank" rel="noopener">Open my unit</a>${go('again','Show the code again','ghost')}`});
    const link=g.find('[data-go=open]');
    filling(link,{from,until:from+joining,done(){if(g.is(screen)){g.title('Open your unit');g.find('.su-lead').innerHTML=`It should be on <b>${escape(typed.name)}</b> by now.`;g.scene('joined')}}});
    link.onclick=e=>{
      if(link.hasAttribute('aria-disabled'))return e.preventDefault();
      // The unit opens in its own tab. Coming back here usually means it did not work.
      document.addEventListener('visibilitychange',function back(){if(document.hidden)return;document.removeEventListener('visibilitychange',back);if(dialog.open&&g.is(screen))asked()});
    };
    on('again',hold);
  }
  function asked(){
    g.show({picture:'joined',step:4,of,back:join,title:'Did your unit open?',lead:'If it did, finish setting it up in that tab.',foot:go('yes','Yes, it opened')+go('no','No, help me','btn')});
    on('yes',()=>dialog.close());on('no',help);
  }
  function help(){
    const row=(name,symbol,title,text)=>`<li><button type="button" class="row-open" data-go="${name}" aria-label="${title}"></button>${icon(symbol)}<span><span class="who-name">${title}</span><span class="sub-line">${text}</span></span>${icon('right','go')}</li>`;
    g.show({picture:'wifi',step:4,of,small:true,back:join,title:'Let’s fix it',lead:'Most of the time it’s the first one.',
      body:`<ul class="rows su-help">${row('edit','lock','Check the password',typed.open?'You said there isn’t one':`You typed <b class="su-typed">${escape(typed.password)}</b>`)}${row('again',thing,'Show the code again','A little closer, at half brightness')}${row('retry','wifi','Try opening it again',`This ${thing} has to be on <b>${escape(typed.name)}</b>`)}</ul>
        <p class="su-cable"><b>Still stuck?</b> Plug the unit into your router with a network cable. It needs no Wi-Fi code then.</p>`,foot:''});
    on('edit',network);on('again',hold);on('retry',join);
  }
  dialog.showModal();
  if(matchMedia('(pointer:fine) and (min-width:900px)').matches)handoff();else plug();
}

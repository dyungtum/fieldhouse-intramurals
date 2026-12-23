// Pairs this phone, tablet or computer, or sets up a court unit nobody owns yet.
import {icon} from './identity.js';
import {escape,qr} from './dialog.js';
import {enter,slide} from './motion.js';
const stage=document.getElementById('stage');
const find=s=>stage.querySelector(s);
const atHome=()=>unit.place==='home';
let unit,screen=0,pending='';
async function request(path,input){
  let response;
  try{
    response=await fetch('/api/'+path,{cache:'no-store',signal:AbortSignal.timeout(10000),
      ...input&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}});
  }catch{throw Error('Can’t reach the unit. Check that this device is on the same Wi-Fi.')}
  const value=await response.json().catch(()=>({}));
  if(!response.ok)throw Object.assign(Error(value.error||'That didn’t work. Try again.'),{status:response.status});
  return value;
}
// Each screen replaces the last. A slow reply for an old screen is ignored.
function paint(html){
  stage.innerHTML=html;
  const title=find('h1');
  title.tabIndex=-1;title.focus({preventScroll:true});
  scrollTo(0,0);
  enter(stage,'pair'+ ++screen);
  return screen;
}
const steps=n=>`<ol class="progress" aria-label="Step ${n} of 3">${['Prove it’s yours','Your login','Check cameras'].map((name,i)=>`<li class="${i+1<n?'past':i+1===n?'on':''}"${i+1===n?' aria-current="step"':''}>${name}</li>`).join('')}</ol>`;
function submit(form,run){
  const button=form.querySelector('.pri'),error=form.querySelector('.err'),label=button.innerHTML;
  form.oninput=()=>{error.textContent=''};
  form.onsubmit=async event=>{
    event.preventDefault();error.textContent='';button.disabled=true;
    try{await run()}catch(e){error.textContent=e.message;button.disabled=false;button.innerHTML=label}
  };
}
function thisDevice(){
  const agent=navigator.userAgent,touch=navigator.maxTouchPoints>1;
  if(/iPhone/.test(agent))return ['iPhone','phone'];
  if(/iPad/.test(agent)||/Macintosh/.test(agent)&&touch)return ['iPad','tablet'];
  if(/Android/.test(agent))return /Mobile/.test(agent)?['Android phone','phone']:['Android tablet','tablet'];
  return [/Windows/.test(agent)?'Windows computer':/Macintosh/.test(agent)?'Mac':/CrOS/.test(agent)?'Chromebook':'Computer','computer'];
}

function enterCode(note=''){
  paint(`<h1>${unit.claimed?'Pair this device':'Enter a setup code'}</h1><p>${unit.claimed?atHome()?'On the phone that set up this hoop, open the account menu, then <b>Add a phone or tablet</b>. Scan the code there, or type it here.':'An organizer opens <b>Court camera</b>, then <b>Devices</b>, then <b>Add device</b>. Scan the code there, or type it here.':'Whoever installed the unit can make a setup code with <b>device/claim.sh</b>.'}</p>
    <form><label>Code<input name="code" class="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="12" required></label>
    <p class="err" role="alert">${escape(note)}</p><button class="pri">Continue</button></form>
    ${unit.claimed?'<a class="ghost" href="/">Sign in with a password instead</a>':unit.fresh?'<button type="button" class="ghost" data-show>Show a code to the cameras instead</button>':''}`);
  const input=find('[name=code]');
  input.addEventListener('input',()=>{
    const plain=input.value.toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,8);
    if(input.selectionStart===input.value.length)input.value=plain.length>4?plain.slice(0,4)+'-'+plain.slice(4):plain;
  });
  find('[data-show]')?.addEventListener('click',showCamera);
  submit(find('form'),()=>useCode(input.value));
  if(!note)input.focus();
}
async function useCode(code){
  const pass=await request('pair/check',{code});
  pending='';
  if(pass.kind==='owner')createLogin(code);else nameDevice(code,pass);
}
function nameDevice(code,pass){
  const [name,kind]=thisDevice(),home=atHome(),owner=pass.role==='organizer';
  paint(`<span class="big">${icon(kind)}</span><h1>Join ${escape(pass.unit)}</h1><p>${home?`This ${kind} can start games, take shots and keep score${owner?', and manage the hoop':''}.`:`This device will be signed in as <b>${owner?'an organizer':'a scorekeeper'}</b>.`}</p>
    <form><label>Device name<input name="name" maxlength="40" required autocomplete="off" value="${escape(name)}"></label><small class="muted">${home?'So you can tell your phones apart, like “Sam’s phone”.':'Shown to organizers and in the scorebook’s history. “Front table iPad” works better than a brand.'}</small>
    <p class="err" role="alert"></p><button class="pri">Pair this device</button></form>`);
  find('[name=name]').select();
  submit(find('form'),async()=>{
    const label=find('[name=name]').value;
    await request('pair/finish',{code,name:label,kind});
    paint(`<span class="big ok">${icon('check')}</span><h1>You’re in</h1><p><b>${escape(label.trim())}</b> is ${home?'ready to play':`paired as ${owner?'an organizer':'a scorekeeper'}`}. It stays signed in while it’s used at least once a month.</p>
      ${home?'<a class="pri" href="/?play=1">Start playing</a>':`<a class="pri" href="/">Open Fieldhouse</a>${unit.cameras?'<a class="btn" href="/?play=1">Start a quick play</a><a class="ghost" href="/device">Open the court camera</a>':''}`}`);
  });
}

// ---- First-time setup ----
function welcome(){
  paint(`<span class="big">${icon('camera')}</span><h1>Set up your court unit</h1><p>It takes about two minutes. Keep the unit on a table for now. You put it up over the hoop later.</p>
    <button type="button" class="pri" data-start>Get started</button><button type="button" class="ghost" data-code>I have a setup code</button>`);
  find('[data-start]').onclick=showCamera;
  find('[data-code]').onclick=()=>enterCode();
}
async function showCamera(){
  const mine=paint(`${steps(1)}<h1>Show this to the unit</h1><p>Turn your screen toward either camera, about a hand’s length away (6 to 9 inches).</p>
    <div class="code-card"><div class="qr" role="img" aria-label="Setup code for the unit’s cameras"></div></div><p class="look" role="status">Starting…</p>
    <details><summary>Not reading?</summary><p class="muted">Turn your brightness to about half. On a desktop computer, open this page on a phone instead. The unit has to see the code itself, so only someone standing next to it can do this.</p></details>
    <button type="button" class="ghost" data-code>Use a setup code instead</button>`);
  find('[data-code]').onclick=()=>enterCode();
  const say=(text,state='')=>{const node=find('.look');if(node.textContent!==text)node.textContent=text;node.dataset.state=state};
  let until=0;
  while(mine===screen){
    try{
      if(Date.now()>until-5000){
        const next=await request('pair/begin',{});
        if(mine!==screen)return;
        find('.qr').innerHTML=qr(next.token,'Alphanumeric');
        until=next.until;
      }
      if(!document.hidden){
        const result=await request('pair/look',{});
        if(mine!==screen)return;
        if(result.code)return createLogin(result.code);
        if(!result.online)say('The cameras are still starting. Keep the unit plugged in.','bad');
        else if(result.seen)say('Almost there. Hold still, then try a little closer or farther.','near');
        else say(result.online===2?'Both cameras are looking for your code':'One camera is looking for your code');
      }
    }catch(e){
      if(mine!==screen)return;
      if(e.status===409&&(await request('unit').catch(()=>unit)).claimed)return start();
      if(e.status===410)until=0;
      else say(e.message,'bad');
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    await new Promise(resolve=>setTimeout(resolve,500));
  }
}
function createLogin(code){
  paint(`${steps(2)}<h1>Where’s your hoop?</h1>
    <form><div class="seg" role="group" aria-label="Where the unit is"><button type="button" data-place="home" aria-pressed="true">At home</button><button type="button" data-place="gym" aria-pressed="false">Gym or league</button></div>
    <label><span data-label>Hoop name</span><input name="unit" maxlength="40" required autocomplete="off" value="Driveway"></label>
    <p class="muted" data-login>Your login gets you back in from any phone.</p>
    <label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="40" pattern="[A-Za-z0-9_\\-]+" title="Letters, numbers, hyphens and underscores" required></label>
    <label>Password<span class="with-show"><input name="password" type="password" autocomplete="new-password" minlength="14" maxlength="400" required aria-describedby="rule"><button type="button" class="ghost" data-peek aria-pressed="false">Show</button></span><small id="rule" class="muted">At least 14 characters. A few random words work well.</small></label>
    <p class="err" role="alert"></p><button class="pri">Create login</button></form>`);
  const form=find('form');
  const peek=find('[data-peek]');
  peek.onclick=()=>{
    const hidden=form.password.type==='password';
    form.password.type=hidden?'text':'password';peek.textContent=hidden?'Hide':'Show';peek.setAttribute('aria-pressed',hidden);
  };
  // Most people name it after where it hangs. A gym has more than one basket, so it starts empty.
  let place='home';
  for(const b of stage.querySelectorAll('[data-place]'))b.onclick=()=>{
    if(form.unit.value===(place==='home'?'Driveway':''))form.unit.value=b.dataset.place==='home'?'Driveway':'';
    place=b.dataset.place;
    for(const x of stage.querySelectorAll('[data-place]'))x.setAttribute('aria-pressed',x===b);
    find('[data-label]').textContent=place==='home'?'Hoop name':'Unit name';
    form.unit.placeholder=place==='home'?'Driveway':'Court 1';
    find('[data-login]').textContent=place==='home'?'Your login gets you back in from any phone.':'You’re the organizer. This login gets you back in from any device.';
    slide(stage);
  };
  slide(stage);
  submit(form,async()=>{
    const {unit:name,username,password}=form.elements;
    await request('pair/finish',{code,place,unit:name.value,username:username.value.trim(),password:password.value});
    unit.name=name.value.trim();unit.claimed=true;unit.place=place;document.getElementById('unit').textContent=unit.name;
    checkCameras();
  });
}
async function checkCameras(){
  if(!unit.cameras)return location.assign('/');
  const home=atHome();
  const mine=paint(`${steps(3)}<h1>Check the cameras</h1><ul class="rows" id="checks"></ul><p id="verdict" class="muted" role="status">Asking the unit…</p>
    <div class="nexts">${home?'<a class="btn" href="/?play=1">Skip and start playing</a>':'<a class="pri" href="/device#devices">Finish setup</a>'}</div>`);
  while(mine===screen){
    const s=await request('camera/status',{}).catch(()=>null);
    if(mine!==screen)return;
    const cameras=[0,1].map(j=>s?.cameras[j]),all=cameras.every(c=>c?.online),synced=all&&cameras.every(c=>c.synchronized);
    const line=(name,note,ok)=>`<li><span><span class="who-name">${name}</span><span class="sub-line">${escape(note)}</span></span><span class="row-end"><span class="pill ${ok?'ok':'bad'}">${ok?'Good':'Check'}</span></span></li>`;
    const html=!s?line('Camera service','Not answering yet. It can take a minute after power-up.',false):
      cameras.map((c,j)=>line('Camera '+(j+1),c?.online?`Sending ${Math.round(c.fps)} pictures a second`:'No picture. Unplug the unit, check its ribbon cable, then plug it back in.',c?.online)).join('')+
      (all?line('Timing',synced?'Both cameras take each picture together':'The cameras are not in step yet',synced):'')+
      (s.temperature?line('Temperature',`${Math.round(s.temperature)} °C`,s.temperature<80):'');
    if(find('#checks').innerHTML!==html)find('#checks').innerHTML=html;
    const good=all&&synced;
    find('#verdict').textContent=home?good?s.ready?s.version==='Simulation'?'Your hoop is ready. These cameras are simulated.':'Your hoop is ready. The cameras count your shots.':
      'The cameras work. Put the unit up over the hoop, then line them up once so they can count your shots.':'You can play now and tap your shots in by hand.':
      good?'The unit works. Next, pair the scorer’s phone or tablet. Mount the unit when you’re at the court.':'You can finish now and come back to this under Devices.';
    if(home){
      const next=!good?'<a class="btn" href="/?play=1">Skip and start playing</a>':s.ready?'<a class="pri" href="/?play=1">Start playing</a><a class="ghost" href="/device#add">Add another phone</a>':
        '<a class="pri" href="/device#align">Line up cameras</a><a class="ghost" href="/?play=1">Play now, tap in shots</a>';
      if(find('.nexts').innerHTML!==next)find('.nexts').innerHTML=next;
    }
    await new Promise(resolve=>setTimeout(resolve,2000));
  }
}
async function start(){
  const code=location.hash.slice(1)||pending;
  // The code works once. Keep it out of the address bar and browser history.
  if(code){pending=code;history.replaceState(null,'',location.pathname)}
  unit=await request('unit');
  document.getElementById('unit').textContent=unit.claimed?unit.name:'';
  document.title=(unit.claimed?'Pair a device':'Set up your court unit')+' | Fieldhouse';
  if(code.startsWith('wifi=')){
    pending='';
    if(unit.fresh)return request('pair/wifi',{key:code.slice(5)}).then(pass=>createLogin(pass.code),e=>{if(!e.status)throw e;welcome()});
  }else if(code)return useCode(code).catch(e=>{if(!e.status)throw e;pending='';enterCode(e.message)});
  if(unit.fresh)return welcome();
  if(!unit.claimed)return enterCode();
  const account=(await request('state').catch(()=>null))?.account;
  if(!account)return enterCode();
  paint(`<span class="big ok">${icon('check')}</span><h1>Already signed in</h1><p>This device is using <b>${escape(account.label)}</b>${atHome()?'':` as ${account.role==='organizer'?'an organizer':'a scorekeeper'}`}.</p>
    <a class="pri" href="/">${atHome()?'Start playing':'Open Fieldhouse'}</a>${!atHome()&&unit.cameras&&['organizer','scorekeeper'].includes(account.role)?'<a class="btn" href="/?play=1">Start a quick play</a>':''}${account.role==='organizer'&&unit.cameras?'<a class="ghost" href="/device#devices">Add another device</a>':''}`);
}
addEventListener('hashchange',()=>location.hash&&start().catch(failed));
function failed(e){
  paint(`<h1>Can’t reach the unit</h1><p>${escape(e.message)}</p><button type="button" class="pri">Try again</button>`);
  find('.pri').onclick=()=>start().catch(failed);
}
start().catch(failed);

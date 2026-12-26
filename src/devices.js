// The Devices page: what this court unit still needs, and every phone, tablet and login that can use it.
import {icon} from './identity.js';
import {ask,escape,qr,sheet} from './dialog.js';
import {slide} from './motion.js';

const words={
  gym:{name:{scorekeeper:'Scorekeeper',organizer:'Organizer'},
    hint:{scorekeeper:'Scores games, sets up tracking and reviews shots.',organizer:'Everything a scorekeeper can do, plus calibration, teams, schedules and devices.'},
    step:'Scoring device added',pair:'Pair the phone or tablet at the scorer’s table.',mount:'Mount the unit over a basket. It finds the rim by itself.',
    none:'Add the one at the scorer’s table. It scans a code and is ready to score, with no password to type.',confirmed:'An organizer confirmed the test on this court.'},
  home:{name:{scorekeeper:'Can play',organizer:'Can manage'},
    hint:{scorekeeper:'Starts games, takes shots and keeps score.',organizer:'Can also line up the cameras and add or remove phones.'},
    step:'Another phone added',pair:'Add a phone for family or friends.',mount:'Put the unit up over the hoop. It finds the rim by itself.',
    none:'Add one for family or friends. It scans a code and is ready to play, with no password to type.',confirmed:'You confirmed the test on this court.'},
};
function ago(at){
  const minutes=Math.floor((Date.now()-at)/60000);
  if(minutes<3)return 'Active now';
  if(minutes<60)return `Active ${minutes} minutes ago`;
  if(minutes<1440)return `Active ${Math.floor(minutes/60)} h ago`;
  return 'Last active '+new Date(at).toLocaleDateString([],{month:'short',day:'numeric'});
}
// Every step the unit has to pass before it can follow a game, in the order staff do them.
export function readiness(status,connected,devices,say=words.gym){
  const cameras=status?.cameras||[],online=[0,1].filter(j=>cameras[j]?.online);
  const synced=online.length===2&&cameras.every(c=>c.synchronized);
  // Practice cameras are generated, so they never count as tested on a court.
  const tested=!!status?.ready&&!!status.profile.approved&&status.version!=='Simulation';
  return [
    {name:'Cameras on',done:online.length===2,note:!connected?'The camera service is not answering.':online.length===2?`Both sending about ${Math.round(Math.min(cameras[0].fps,cameras[1].fps))} pictures a second.`:
      online.length?`Camera ${online[0]===0?2:1} has no picture. Check its cable.`:'No picture from either camera. Check the cables.',go:'health',verb:'Open diagnostics'},
    {name:'Cameras in step',done:synced,note:synced?'Both take each picture at the same moment.':'Waiting for both cameras to run together.',go:'health',verb:'Open diagnostics'},
    {name:say.step,done:devices>0,note:devices?devices===1?'1 phone, tablet or computer is paired.':`${devices} phones, tablets or computers are paired.`:say.pair,go:'add',verb:'Add a device'},
    {name:'Mounted and lined up',done:!!status?.ready,note:status?.ready?`Using ${status.profile.name||'the saved profile'}.`:say.mount,go:'align',verb:'Line up'},
    {name:'Tested with real shots',done:tested,note:tested?say.confirmed:status?.version==='Simulation'?'These cameras are simulated, so there is no real court to test.':'Until then, every shot waits for a person to confirm it.',go:'align',verb:'Open checks'},
  ];
}
export function devicesPage(root,{send,notify,problem,show}){
  let info,status,connected=false,invite,open,ready;
  root.innerHTML=`<div class="columns even" data-stagger><div class="card" id="unitCard"><div class="row"><h2 id="unitName"></h2><span id="unitState" class="pill"></span><button type="button" class="ghost sm" id="unitRename" aria-label="Rename this unit">${icon('pencil')}</button></div>
      <details id="steps" open><summary>Every step is done</summary><ol class="rows ready" id="ready"></ol></details></div>
    <div class="access"><div class="card"><div class="row"><h2>Paired devices</h2><button type="button" class="pri" id="addDevice">${icon('plus')}Add device</button></div><div id="paired"></div></div>
      <details class="card" id="passwords"><summary>Password sign-ins</summary><ul class="rows" id="logins"></ul><div class="row"><button type="button" class="btn" id="addLogin">Add a password sign-in</button></div></details></div></div>`;
  const find=id=>root.querySelector('#'+id);
  const set=(node,html)=>{if(node.dataset.key!==html){node.dataset.key=html;node.innerHTML=html;return true}};
  const post=async(action,input)=>{const next=await send(action,input);if(next.devices){info=next;draw()}return next};
  const guard=(button,run)=>async()=>{button.disabled=true;try{await run()}catch(e){problem(e)}finally{button.disabled=false}};
  const say=()=>words[info?.place]||words.gym;
  function draw(){
    if(!info)return;
    const roleName=say().name,steps=readiness(status,connected,info.devices.length,say()),next=steps.find(s=>!s.done),left=steps.filter(s=>!s.done).length;
    find('unitName').textContent=info.unit;
    // Once everything is done the list folds away. Until then it stays in view.
    if(ready!==!left){ready=!left;find('steps').classList.toggle('all-done',ready);find('steps').open=!ready}
    find('passwords').firstElementChild.textContent=info.accounts.length?`Password sign-ins (${info.accounts.length})`:'Add a password, in case you lose this phone';
    find('unitState').className='pill '+(left?'':'ok');
    find('unitState').textContent=left?`${steps.length-left} of ${steps.length} ready`:'Ready';
    if(set(find('ready'),steps.map(s=>`<li class="${s.done?'done':s===next?'now':''}"><span class="mark" aria-hidden="true">${s.done?icon('check'):''}</span><span><span class="who-name">${s.name}<span class="vh">${s.done?', done':', to do'}</span></span><span class="sub-line">${escape(s.note)}</span></span>
      ${s===next?`<span class="row-end${s.go==='add'?' beside':''}"><button type="button" class="btn sm" data-go="${s.go}">${s.verb}</button></span>`:''}</li>`).join('')))
      for(const b of find('ready').querySelectorAll('[data-go]'))b.onclick=()=>b.dataset.go==='add'?add().catch(problem):show(b.dataset.go);
    const row=(name,sub,username,glyph,keep)=>`<li><span class="device">${icon(glyph)}<span><span class="who-name">${escape(name)}</span><span class="sub-line">${escape(sub)}</span></span></span>
      <span class="row-end">${username===info.you?'<span class="pill">You</span>':keep?'':`<button type="button" class="ghost sm dan" data-remove="${escape(username)}" aria-label="Remove ${escape(name)}">Remove</button>`}</span></li>`;
    const list=info.devices.length?`<ul class="rows">${info.devices.map(d=>row(d.name,`${roleName[d.role]} · ${ago(d.seen)}`,d.username,d.kind)).join('')}</ul>`:
      '<div class="none"><b>No phones or tablets yet</b><p class="muted">'+say().none+'</p></div>';
    const owners=info.accounts.filter(a=>a.role==='organizer'&&!a.temporary).length;
    const people=info.accounts.map(a=>row(a.username,roleName[a.role]+(a.expired?' · Setup access ended':a.temporary?' · Temporary setup access':''),a.username,'user',a.role==='organizer'&&!a.temporary&&owners<2)).join('');
    if(set(find('paired'),list)|set(find('logins'),people))
      for(const b of root.querySelectorAll('[data-remove]'))b.onclick=guard(b,()=>remove(b.dataset.remove));
  }
  async function remove(username){
    const device=info.devices.find(d=>d.username===username),name=device?.name||username;
    if(!await ask(`Remove ${name}?`,device?'It is signed out right away and has to pair again. Scores it entered stay in the scorebook.':
      'This login stops working right away. Scores it entered stay in the scorebook.','Remove',true))return;
    await post('remove',{username});
    notify(name+' removed');
  }
  async function add(){
    if(!info)await post('list',{});
    if(open)return;
    const {name:roleName,hint:roleHint}=say();
    let role='scorekeeper',timer,done=false;
    const dialog=sheet('Add a device','<div class="invite"></div>',()=>{
      clearInterval(timer);open=null;
      if(!done&&invite)send('cancel',{}).catch(()=>{});
      invite=null;
    });
    open=dialog;
    const body=dialog.querySelector('.invite');
    body.innerHTML=`<div class="seg" role="group" aria-label="What this device can do">${Object.entries(roleName).map(([key,name])=>`<button type="button" data-role="${key}" aria-pressed="${key===role}">${name}</button>`).join('')}</div>
      <p class="muted" id="roleHint"></p><div class="code-card"><div class="qr" role="img" aria-label="Pairing code to scan"></div></div>
      <ol class="how"><li>Join the same Wi-Fi as this unit.</li><li>Point the phone or tablet’s camera at the code.</li><li>Allow the page to open. The browser warns about it the first time.</li></ol>
      <p class="typed">Or open <b class="where"></b> and enter <b class="digits"></b></p><p class="wait" role="status"></p>
      <details><summary>Why is there a warning?</summary><p class="muted">This unit makes its own security certificate because it works without the internet, so browsers don’t recognize it. To be sure you reached the right unit, compare the certificate’s SHA-256 fingerprint:</p><p class="print"></p></details>`;
    const part=s=>body.querySelector(s);
    if(info.certificate)part('.print').textContent=info.certificate;else part('details').remove(),part('.how li:last-child').textContent='Open the page and name the device.';
    async function fresh(){
      part('#roleHint').textContent=roleHint[role];
      const next=await send('invite',{role});
      if(open!==dialog)return;
      invite=next;
      part('.qr').innerHTML=qr(info.origin+'/pair#'+next.code);
      part('.where').textContent=info.origin.replace('https://','')+'/pair';
      part('.digits').textContent=next.code;
      part('.code-card').classList.remove('old');
      tick();
    }
    const again=()=>fresh().catch(e=>{part('.wait').textContent=e.message});
    for(const b of body.querySelectorAll('[data-role]'))b.onclick=()=>{
      role=b.dataset.role;
      for(const x of body.querySelectorAll('[data-role]'))x.setAttribute('aria-pressed',x===b);
      slide(dialog);
      again();
    };
    let count=0;
    async function tick(){
      if(!invite||done)return;
      const left=Math.ceil((invite.until-Date.now())/1000);
      if(left<=0){
        invite=null;
        part('.code-card').classList.add('old');
        part('.wait').textContent='This code has expired. ';
        const b=document.createElement('button');b.type='button';b.className='btn sm';b.textContent='Show a new code';b.onclick=again;
        part('.wait').append(b);
        return;
      }
      const text=`Waiting for the device · code good for ${left>90?Math.round(left/60)+' minutes':left>60?'1 minute':'less than a minute'}`;
      if(part('.wait').textContent!==text)part('.wait').textContent=text;
      if(count++%2)return;
      const mine=invite.id,next=await send('list',{}).catch(()=>null);
      const joined=next?.devices.find(d=>d.invite===mine);
      if(!joined||done||open!==dialog)return;
      done=true;info=next;draw();
      dialog.querySelector('h2').textContent='Device added';
      body.innerHTML=`<div class="paired-now"><span class="big">${icon('check')}</span><b>${escape(joined.name)}</b><p class="muted">${roleName[joined.role]} · Signed in and ready</p></div><div class="row ends-row"><button type="button" class="btn" data-more>Add another</button><button type="button" class="pri" data-done>Done</button></div>`;
      body.querySelector('[data-more]').onclick=()=>{dialog.addEventListener('close',()=>setTimeout(add));dialog.close()};
      body.querySelector('[data-done]').onclick=()=>dialog.close();
      body.querySelector('[data-done]').focus();
    }
    timer=setInterval(tick,1000);
    slide(dialog);
    again();
  }
  find('addDevice').onclick=guard(find('addDevice'),add);
  find('addLogin').onclick=()=>{
    const dialog=sheet('Add a password sign-in',`<form autocomplete="on"><p class="muted">It gets you back in from any phone on this Wi-Fi.</p><label>Username<input name="username" maxlength="40" required autocomplete="username" autocapitalize="none" spellcheck="false"></label><label>Password<input name="password" type="password" minlength="14" maxlength="400" required autocomplete="new-password"></label><p class="muted">At least 14 characters. A few random words work well.</p><p class="err" role="alert"></p><div class="row"><button type="button" class="ghost" data-cancel>Cancel</button><button class="pri">Add sign-in</button></div></form>`);
    const form=dialog.querySelector('form');
    form.username.focus();
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    form.onsubmit=async e=>{
      e.preventDefault();
      try{await post('login',{username:form.username.value.trim(),password:form.password.value});dialog.close();notify('Password sign-in added')}
      catch(error){dialog.querySelector('.err').textContent=error.message}
    };
  };
  find('unitRename').onclick=()=>{
    const dialog=sheet('Name this unit',`<form><label>Name<input name="unit" maxlength="40" required autocomplete="off" value="${escape(info.unit)}"></label><p class="err" role="alert"></p><div class="row"><button type="button" class="ghost" data-cancel>Cancel</button><button class="pri">Save name</button></div></form>`);
    const form=dialog.querySelector('form');
    form.unit.select();
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    form.onsubmit=async e=>{
      e.preventDefault();
      try{await post('rename',{name:form.unit.value});dialog.close();notify('Name saved')}
      catch(error){dialog.querySelector('.err').textContent=error.message}
    };
  };
  return {
    add,
    update(nextStatus,nextConnected){status=nextStatus;connected=nextConnected;draw()},
    load:()=>post('list',{}),
  };
}

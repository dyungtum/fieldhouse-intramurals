// Pairs this phone, tablet or computer, or sets up a court unit nobody owns yet.
import {icon} from './identity.js';
import {escape,qr} from './dialog.js';
import {factLine,heightPicker,lineup,other} from './lineup.js';
import {chime,field,guide,peeking,readySound,wrong} from './setup.js';
const g=guide(document.getElementById('stage'),{heading:'h1'});
const find=g.find,atHome=()=>unit.place==='home';
let unit,pending='',of=3;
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
const on=(name,run)=>find(`[data-go=${name}]`)?.addEventListener('click',run);
const go=(name,text,look='pri')=>`<button type="button" class="${look}" data-go="${name}">${text}</button>`;
const link=(href,text,look='pri')=>`<a class="${look}" href="${href}">${text}</a>`;
const failure='<p class="err" role="alert"></p>';
function submit(run){
  const form=find('form'),button=form.querySelector('.pri'),error=form.querySelector('.err');
  form.addEventListener('input',()=>{error.textContent=''});
  form.onsubmit=async event=>{
    event.preventDefault();error.textContent='';button.disabled=true;
    try{await run(form.elements)}catch(e){error.textContent=e.message}finally{button.disabled=false}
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
  g.show({picture:'idle',form:true,title:unit.claimed?'Pair this device':'Enter a setup code',
    lead:unit.claimed?atHome()?'On the phone that set up this hoop, open the account menu, then <b>Add a phone or tablet</b>.':'An organizer opens <b>Court camera</b>, then <b>Devices</b>, then <b>Add device</b>.':'Whoever installed the unit can make one with <b>device/claim.sh</b>.',
    back:unit.open?()=>addHoop():unit.fresh?welcome:null,
    body:`<div class="su-field"><label for="su-code">Code</label><input id="su-code" name="code" class="su-codebox" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="12" aria-describedby="su-code-note"><p class="su-note" id="su-code-note"></p></div>`,
    foot:`<p class="err" role="alert">${escape(note)}</p><button class="pri">Continue</button>${unit.claimed?link('/','Sign in with a password','ghost'):''}`});
  const input=find('[name=code]');
  input.addEventListener('input',()=>{
    const plain=input.value.toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,8);
    if(input.selectionStart===input.value.length)input.value=plain.length>4?plain.slice(0,4)+'-'+plain.slice(4):plain;
  });
  submit(()=>input.value.length<9?wrong(input,'The code has 8 letters and numbers.'):useCode(input.value));
  if(!note)input.focus();
}
async function useCode(code){
  const pass=await request('pair/check',{code});
  pending='';
  if(pass.kind==='owner')nameHoop(code,2);else nameDevice(code,pass);
}
function nameDevice(code,pass){
  const [name,kind]=thisDevice(),home=atHome(),owner=pass.role==='organizer';
  g.show({picture:'hoop',form:true,title:`Join ${escape(pass.unit)}`,
    lead:home?`This ${kind} can start games, take shots and keep score${owner?', and manage the hoop':''}.`:`This device will be signed in as <b>${owner?'an organizer':'a scorekeeper'}</b>.`,
    body:field({label:'Device name',name:'name',value:name,hint:home?'So you can tell your phones apart, like “Sam’s phone”.':'Shown to organizers and in the scorebook. “Front table iPad” works well.',attrs:'maxlength="40" autocomplete="off" enterkeyhint="go"'}),
    foot:failure+'<button class="pri">Pair this device</button>'});
  g.hoop(pass.unit);
  submit(async f=>{
    const label=f.name.value.trim();
    if(!label)return wrong(f.name,'Give this device a name.');
    await request('pair/finish',{code,name:label,kind});
    g.show({picture:'done',title:'You’re in',lead:`<b>${escape(label)}</b> is ${home?'ready to play':`paired as ${owner?'an organizer':'a scorekeeper'}`}. It stays signed in while it’s used at least once a month.`,
      foot:home?link('/?play=1','Start playing'):link('/','Open Fieldhouse')+(unit.cameras?link('/?play=1','Start a quick play','btn')+link('/device','Open the court camera','ghost'):'')});
    g.lenses('on','on');
  });
}

// ---- First-time setup ----
// A new unit on the same Wi-Fi is one tap away: it is added, then it finds the hoop by itself.
function addHoop(note=''){
  const [name,kind]=thisDevice();
  g.show({picture:'done',title:'We found your hoop camera',lead:'It’s new and on this Wi-Fi. Add it, and it finds the rim by itself.',
    foot:`<p class="err" role="alert">${escape(note)}</p>`+go('add','Add my hoop')+go('gym','It’s for a gym or league','ghost')});
  on('gym',welcome);
  on('add',async()=>{
    const b=find('[data-go=add]');b.disabled=true;b.textContent='Adding…';
    try{
      const {unit:named}=await request('pair/add',{name,kind});
      Object.assign(unit,{name:named,claimed:true,fresh:false,open:false,place:'home'});document.getElementById('unit').textContent=named;
      findHoop();
    }catch(e){
      const now=await request('unit').catch(()=>null);
      if(now?.claimed){unit=now;return enterCode(e.message)}
      addHoop(e.message);
    }
  });
}
// The camera's view fills the picture while it looks for the rim, then shows what it found.
let eye;
const play=(what,text,look='pri')=>link('/?play='+what,text,look);
async function findHoop(){
  eye?.stop();
  const box=document.createElement('div');
  const mine=g.show({picture:'done',title:'Finding your hoop',lead:'Allow about a minute for both cameras. Keep the area under the rim clear.',
    body:'<p class="su-look" role="status">Looking through the cameras</p>',foot:play('1','Skip, tap shots in by hand','ghost')});
  g.picture(box);eye=lineup(box);
  const say=text=>{const node=find('.su-look');if(node&&node.textContent!==text)node.textContent=text};
  let found;
  try{found=await eye.run(say)}catch(e){
    if(!g.is(mine))return;
    g.show({picture:'done',title:'Can’t find the hoop yet',lead:escape(e.message),
      body:'<p class="su-note">The camera needs to see the whole rim. Turn the lights on, and check that nothing covers the lens. If the unit isn’t up yet, put it on the backboard first, near the middle.</p>',
      foot:go('again','Try again')+link('/device#align','Line it up by hand','btn')+play('1','Play now, tap shots in','ghost')});
    g.picture(box);on('again',findHoop);
    return;
  }
  if(!found||!g.is(mine))return;
  chime();ready(found,box);
}
function ready(found,box){
  const note=other(found);
  g.show({picture:'done',title:'Your hoop is ready',lead:`${factLine(found)}.`,
    body:(found.height==='usual'?heightPicker(found):'')+(note?`<p class="su-note">${escape(note)}</p>`:''),
    foot:play('free','Shoot free throws')+`<div class="su-two">${play('game','1 on 1 or 2 on 2','btn')}${play('cup','Tournament','btn')}</div>`+play('1','More ways to play','ghost')});
  g.picture(box);
  for(const b of g.all('[data-height]'))b.onclick=async()=>{
    for(const x of g.all('[data-height]'))x.setAttribute('aria-pressed',x===b);
    try{await eye.height(+b.dataset.height);find('.su-lead').textContent=factLine(eye.found)+'.'}catch(e){find('.su-lead').textContent=e.message}
  };
}
function welcome(){
  g.show({picture:'done',back:unit.open?()=>addHoop():null,title:'Set up your court unit',lead:'It takes about two minutes. Keep the unit on a table for now. It goes up over the hoop at the end.',
    foot:go('start','Get started')+go('code','I have a setup code','ghost')});
  on('start',()=>{readySound();showCamera()});on('code',()=>enterCode());
}
async function showCamera(){
  of=4;
  const mine=g.show({step:1,of,back:welcome,title:'Show this to the unit',lead:'Turn your screen toward either camera, about 5 inches away. Your phone chimes when the unit has read it.',
    body:`<p class="su-look" role="status">Starting…</p><details class="fold su-more"><summary>Not reading?</summary><p class="su-lead">Turn your brightness to about half. On a computer, open this page on a phone instead. The unit has to see the code itself, so only someone standing next to it can do this.</p></details>`,
    foot:go('code','Use a setup code instead','ghost')});
  on('code',()=>enterCode());
  const say=(text,state='')=>{const node=find('.su-look');if(node.textContent!==text)node.textContent=text;node.dataset.state=state};
  let until=0;
  while(g.is(mine)){
    try{
      if(Date.now()>until-5000){
        const next=await request('pair/begin',{});
        if(!g.is(mine))return;
        g.code(qr(next.token,'Alphanumeric'),'Setup code for the unit’s cameras');
        until=next.until;
      }
      if(!document.hidden){
        const result=await request('pair/look',{});
        if(!g.is(mine))return;
        if(result.code){chime();return nameHoop(result.code,2)}
        if(!result.online)say('The cameras are still starting','bad');
        else if(result.seen)say('Almost. Hold still, then a little closer','near');
        else say(result.online===2?'Both cameras are looking':'One camera is looking');
      }
    }catch(e){
      if(!g.is(mine))return;
      if(e.status===409&&(await request('unit').catch(()=>unit)).claimed)return start();
      if(e.status===410)until=0;
      else say(e.message,'bad');
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    await new Promise(resolve=>setTimeout(resolve,500));
  }
}
const made={place:'home',name:'Driveway',username:'',password:''};
const usual={home:['Driveway','Backyard','Garage'],gym:['Court 1','Court 2','Main gym']};
function nameHoop(code,step=1){
  of=step+2;
  g.show({picture:'hoop',step,of,small:true,form:true,title:'Where’s your hoop?',
    body:`<div class="su-picks" role="group" aria-label="Where the unit is"><button type="button" data-place="home">${icon('home')}At home</button><button type="button" data-place="gym">${icon('court')}Gym or league</button></div>
      ${field({label:'Name it',name:'unit',value:made.name,attrs:'maxlength="40" autocomplete="off" enterkeyhint="next"'})}<div class="su-chips" role="group" aria-label="Common names"></div>`,
    foot:'<button class="pri">Next</button>'});
  const input=find('[name=unit]'),chips=find('.su-chips');
  const paint=()=>{
    made.name=input.value;g.hoop(input.value);
    for(const b of chips.children)b.setAttribute('aria-pressed',b.textContent===input.value.trim());
  };
  // Most people name it after where it hangs. Tapping a place offers the names people use there.
  const pick=place=>{
    if(usual[made.place].includes(input.value.trim())&&place!==made.place)input.value=usual[place][0];
    made.place=place;
    for(const b of g.all('[data-place]'))b.setAttribute('aria-pressed',b.dataset.place===place);
    chips.innerHTML=usual[place].map(name=>`<button type="button">${name}</button>`).join('');
    paint();
  };
  for(const b of g.all('[data-place]'))b.onclick=()=>pick(b.dataset.place);
  chips.onclick=e=>{const b=e.target.closest('button');if(b){input.value=b.textContent;paint()}};
  input.addEventListener('input',paint);
  pick(made.place);
  find('form').onsubmit=e=>{
    e.preventDefault();
    if(!input.value.trim())return wrong(input,'Give your hoop a name.');
    createLogin(code,step+1);
  };
}
// Four everyday words and two digits. Long enough to be safe, short enough to read to someone across the driveway.
const words='amber anchor apple arrow autumn bacon badge bagel banjo barn basil beach berry birch bison blaze bonus brave brick bridge brook cabin cactus camel candle canoe canyon cargo castle cedar cherry chili cider cinder clover coast cobalt cocoa comet copper coral cotton cougar crane creek crisp cruise daisy dance delta denim desert diner dollar domino dragon drum eagle ember falcon fern fiddle field finch flame flint forest fossil fox frost galaxy garden garlic ginger glacier globe gold grape gravel grove guitar hammer harbor hazel heron hickory honey horizon igloo indigo island ivory jacket jaguar jasper jelly jungle kayak kettle kite koala ladder lagoon lantern lemon lilac linen lion lobster lotus lunar magnet mango maple marble meadow melon mint mocha monkey moss motor mountain mustang nectar noble north nutmeg oak oasis ocean olive onion opal orange orbit orchid otter owl oyster paddle panda papaya parade pebble pecan pepper piano pickle pilot pine planet plum polar pony poppy prairie puffin pumpkin quartz quilt rabbit radar raven reef ribbon ridge river robin rocket saddle sage salmon sandal sapphire scout shadow silver sketch sky slate snow solar spark spruce squash stone storm summer sunset swan tango teapot thunder tiger timber toast topaz trail tulip tundra tunnel turtle umbrella valley velvet violet voyage waffle walnut wave willow winter wolf yellow zebra zephyr'.split(' ');
function suggestion(){
  const pick=crypto.getRandomValues(new Uint32Array(5));
  return [...pick.slice(0,4)].map(n=>words[n%words.length]).join('-')+'-'+(10+pick[4]%90);
}
function createLogin(code,step){
  g.show({picture:'hoop',step,of,small:true,form:true,back:()=>nameHoop(code,step-1),title:'Create your login',
    lead:made.place==='home'?'It gets you back in from any phone.':'You’re the organizer. It gets you back in from any device.',
    body:field({label:'Username',name:'username',value:made.username,attrs:'autocomplete="username" maxlength="40" enterkeyhint="next"'})+
      field({label:'Password',name:'password',value:made.password,peek:false,hint:'A few random words work well.',attrs:'type="password" autocomplete="new-password" maxlength="400" enterkeyhint="go"'})+
      `<div class="su-meter"><i></i>${go('suggest','Suggest one','btn')}</div>`,
    foot:failure+'<button class="pri">Create login</button>'});
  g.hoop(made.name);
  const {username,password}=find('form').elements,note=find('#su-password-note'),meter=find('.su-meter'),peek=find('.su-peek');
  const rate=()=>{
    Object.assign(made,{username:username.value,password:password.value});
    const n=password.value.length;
    meter.style.setProperty('--p',Math.min(100,n/14*100)+'%');meter.style.setProperty('--tone',n>=14?'var(--ok)':'var(--warn)');
    if(!note.classList.contains('bad'))note.textContent=!n?'At least 14 characters. A few random words work well.':n<14?`${14-n} more character${n===13?'':'s'}`:'Good password';
  };
  peeking(find('form'));
  find('form').addEventListener('input',()=>setTimeout(rate));
  on('suggest',()=>{
    password.value=suggestion();
    if(password.type==='password')peek.click();
    password.dispatchEvent(new Event('input',{bubbles:true}));
    setTimeout(()=>{note.textContent='Save it in your phone’s passwords, or write it down.'},1);
  });
  rate();
  submit(async()=>{
    const user=username.value.trim();
    if(user.length<3||!/^[A-Za-z0-9_-]+$/.test(user))return wrong(username,user.length<3?'Use at least 3 characters.':'Use only letters, numbers, hyphens and underscores.');
    if(password.value.length<14)return wrong(password,`Add ${14-password.value.length} more. It needs at least 14 characters.`);
    await request('pair/finish',{code,place:made.place,unit:made.name.trim(),username:user,password:password.value});
    made.password='';
    Object.assign(unit,{name:made.name.trim(),claimed:true,place:made.place});document.getElementById('unit').textContent=unit.name;
    checkCameras(step+1);
  });
}
async function checkCameras(step=3){
  if(!unit.cameras)return location.assign('/');
  // At home the next step is the hoop itself. The unit looks for it and says so when it isn't up yet.
  if(atHome())return findHoop();
  const mine=g.show({picture:'idle',step,of,title:'Checking the cameras',body:'<p class="su-lead" id="verdict" role="status">Asking the unit…</p><ul class="su-checks" id="checks"></ul>',foot:'<div class="su-foot" id="nexts"></div>'});
  g.lenses('wait','wait');
  while(g.is(mine)){
    const s=await request('camera/status',{}).catch(()=>null);
    if(!g.is(mine))return;
    const cameras=[0,1].map(j=>s?.cameras[j]),all=cameras.every(c=>c?.online),synced=all&&cameras.every(c=>c.synchronized);
    const line=(name,note,ok)=>`<li class="${ok?'ok':'bad'}"><i>${icon(ok?'check':'close')}</i><span><b>${name}</b>${note?`<small>${escape(note)}</small>`:''}</span><span class="vh">${ok?'Good':'Check'}</span></li>`;
    const html=!s?line('Camera service','Not answering yet. It can take a minute after power-up.',false):
      cameras.map((c,j)=>line('Camera '+(j+1),c?.online?'':'No picture. Unplug the unit, check its ribbon cable, then plug it back in.',c?.online)).join('')+
      (all?line(synced?'Working as a pair':'Timing',synced?'':'The cameras are not in step yet',synced):'')+
      (s.temperature>=80?line('Too hot',`${Math.round(s.temperature)} °C. Give it some shade or air.`,false):'');
    if(find('#checks')._html!==html){find('#checks')._html=html;find('#checks').innerHTML=html}
    if(s)g.lenses(...cameras.map(c=>c?.online?'on':'bad'));
    const good=all&&synced;
    g.title(good?'The unit works':'Checking the cameras');
    const verdict=good?'Next, pair the scorer’s phone or tablet. Mount the unit when you’re at the court.':'You can finish now and come back to this under Devices.';
    if(find('#verdict').textContent!==verdict)find('#verdict').textContent=verdict;
    const next=link('/device#devices','Finish setup');
    if(find('#nexts')._html!==next){find('#nexts')._html=next;find('#nexts').innerHTML=next}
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
    if(unit.fresh)return request('pair/wifi',{key:code.slice(5)}).then(pass=>nameHoop(pass.code),e=>{if(!e.status)throw e;unit.open?addHoop():welcome()});
  }else if(code)return useCode(code).catch(e=>{if(!e.status)throw e;pending='';enterCode(e.message)});
  if(unit.open)return addHoop();
  if(unit.fresh)return welcome();
  if(!unit.claimed)return enterCode();
  const account=(await request('state').catch(()=>null))?.account;
  if(!account)return enterCode();
  g.show({picture:'done',title:'Already signed in',lead:`This device is using <b>${escape(account.label)}</b>${atHome()?'':` as ${account.role==='organizer'?'an organizer':'a scorekeeper'}`}.`,
    foot:(atHome()?link('/?play=1','Start playing'):link('/','Open Fieldhouse'))+(!atHome()&&unit.cameras&&['organizer','scorekeeper'].includes(account.role)?link('/?play=1','Start a quick play','btn'):'')+(account.role==='organizer'&&unit.cameras?link('/device#devices','Add another device','ghost'):'')});
}
addEventListener('hashchange',()=>location.hash&&start().catch(failed));
function failed(e){
  g.show({picture:'wifi',title:'Can’t reach the unit',lead:escape(e.message),foot:go('retry','Try again')});
  on('retry',()=>start().catch(failed));
}
start().catch(failed);

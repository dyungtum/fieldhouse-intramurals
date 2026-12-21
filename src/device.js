import {tracker} from './live-tracker.js';
const $=id=>document.getElementById(id);
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const labels={shadow:'Compare only',auto:'Automatic',review:'Review only',pause:'Paused',stop:'Stopped'};
const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
let data,status,profile,page='live',initialized=false,frozen=false,epoch,timer,staff;
const updateTracker=tracker($('tracker'),game=>call('telemetry',{game}));
let selected=new URL(location.href).searchParams.get('game')||'';
const i=()=>+$('lens').value;
const selectedGame=()=>data.games.find(g=>g.id===selected);
const view=()=>profile.views[i()];
function notify(message){
  $('notice').textContent=message;clearTimeout(timer);
  timer=setTimeout(()=>$('notice').textContent='',4000);
}
function error(e){$('error').hidden=false;$('error').textContent=e.message;notify(e.message)}
async function call(action,input={}){
  const r=await fetch('/api/camera/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  if(!r.ok)throw Error((await r.json()).error);
  return action==='frame'?createImageBitmap(await r.blob()):r.json();
}
function click(id,fn){
  $(id).onclick=async()=>{
    $(id).disabled=true;$('error').hidden=true;
    try{await fn()}catch(e){error(e)}finally{$(id).disabled=false}
  };
}
function options(select,values,value){
  select.replaceChildren(...values.map(v=>new Option(v[1],v[0])));
  if(values.some(v=>v[0]===value))select.value=value;
}
function show(next){
  page=next;
  $('score').hidden=page!=='game'||!data||!selectedGame();
  for(const button of document.querySelectorAll('[data-page]')){
    const on=button.dataset.page===page;
    $(button.dataset.page).hidden=!on;
    if(on){button.setAttribute('aria-current','page');$('heading').textContent=button.textContent}
    else button.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
}
for(const button of document.querySelectorAll('[data-page]'))button.onclick=()=>show(button.dataset.page);
click('manage',()=>show('game'));
click('openAlign',()=>show('align'));
function games(){
  const choices=data.games.filter(g=>g.tour===$('tour').value);
  options($('match'),choices.map(g=>[g.id,`${g.home} vs ${g.away} · ${g.status}`]),selected);
  selected=$('match').value;
  const g=selectedGame();
  options($('team'),[['unknown','Needs review'],['home',g?.home||'Home'],['away',g?.away||'Away']],
    g&&g.id===data.config.game?data.config.team:'unknown');
  $('roster').textContent=g?['home','away'].map(s=>g[s]+' · '+(g.rosters[s].map(n=>'#'+n).join(', ')||'No jerseys')).join('   /   '):'Create a basketball game in Fieldhouse to begin.';
  $('scorebook').href=$('gameLink').href=g?'/?game='+encodeURIComponent(g.id)+'&section=gamecast':'/';
  $('queue').replaceChildren();$('history').replaceChildren();
}
$('tour').onchange=()=>{games();refresh()};
$('match').onchange=()=>{selected=$('match').value;games();refresh()};
function controls(){
  const c=data.config;
  selected=selectedGame()?.id||c.game||data.games[0]?.id||'';
  options($('tour'),[...new Set(data.games.map(g=>g.tour))].map(v=>[v,v]),selectedGame()?.tour);
  games();
  $('basket').value=c.basket||'left';
  $('ft').checked=!!c.freeThrow;
  $('home').value=c.colors?.home||'#2262e9';
  $('away').value=c.colors?.away||'#db334d';
  if(['auto','review','shadow'].includes(c.mode))$('policy').value=c.mode;
  epoch=c.epoch;
}
function line(p){
  return `Q${p.period} · ${new Date(p.captured).toLocaleTimeString()} · ${p.team} · ${p.jersey?'#'+p.jersey:'Unassigned'} · ${p.points||'?'} pt · ${p.made==null?'Unclear':p.made?'Make':'Miss'} · ${Math.round(p.confidence*100)}%${p.sector?' · '+p.sector+' rim est.':''}`;
}
function review(p,g){
  const box=el('div','');box.className='review';box.dataset.id=p.id;
  box.append(el('b',line(p)),el('p',p.reason||'Check the play against the scorebook.'));
  const fields=el('div','');fields.className='row';
  const select=(title,choices,value)=>{
    const s=el('select','');s.setAttribute('aria-label',title);
    options(s,choices,value);fields.append(s);return s;
  };
  const team=select('Team',[['','Team'],['home',g.home],['away',g.away]],p.team);
  const made=select('Result',[['','Result'],['true','Make'],['false','Miss']],String(p.made));
  const points=select('Points',[['','Value'],['1','1 pt'],['2','2 pt'],['3','3 pt']],String(p.points));
  const player=select('Player',[]);
  const roster=jersey=>options(player,[['','Team only'],...(g.rosters[team.value]||[]).map(n=>[n,'#'+n])],jersey);
  team.onchange=()=>roster('');roster(p.jersey);
  const version=data.version;
  for(const dismiss of [false,true]){
    const b=el('button',dismiss?'Dismiss':'Record shot');b.className=dismiss?'btn':'pri';
    b.onclick=async()=>{
      if(dismiss&&!confirm('Dismiss this detection?'))return;
      if(!dismiss&&!(team.value&&made.value&&points.value))return error(Error('Select team, result and points.'));
      try{
        b.disabled=true;
        await call('review',{id:p.id,dismiss,version,team:team.value,made:made.value==='true',points:+points.value,jersey:player.value});
        box.remove();await refresh();
      }catch(e){error(e);box.remove();await refresh()}
    };
    fields.append(b);
  }
  box.append(fields);return box;
}
function drawGame(){
  const g=selectedGame(),c=data.config;
  $('score').hidden=page!=='game'||!g;
  $('welcome').hidden=!!g;
  $('manage').textContent=data.history.some(e=>e.decision==='review')?'Review shots':g?'Manage game':'Set up game';
  updateTracker(g,c,data.version);
  if(g)$('score').innerHTML=`<strong>${escape(g.home)}</strong><div><b>${g.score.join(' – ')}</b><small>Q${g.period} · ${escape(g.status)}</small></div><strong>${escape(g.away)}</strong>`;
  $('mode').textContent=labels[c.mode]+(c.game?' · '+(data.games.find(x=>x.id===c.game)?.[c.team]||'Team unset'):'');
  $('pause').hidden=['pause','stop'].includes(c.mode);
  $('start').textContent=c.mode==='pause'?'Resume tracking':c.mode==='stop'?'Start tracking':'Apply changes';
  $('truth').hidden=c.mode!=='shadow'||c.game!==selected;
  $('results').hidden=!data.metrics;
  if(data.metrics){
    const m=data.metrics;
    $('results').innerHTML='<h2>Latest comparison</h2>'+Object.entries(m).map(([k,v])=>`<div class="entry">${escape(k)}<b>${Array.isArray(v)?v.join(' / '):v}</b></div>`).join('');
  }
  const pending=data.history.filter(x=>x.decision==='review');
  if(!g)return;
  const queue=$('queue');
  for(const node of queue.children)if(!pending.some(p=>p.id===node.dataset.id))node.remove();
  if(!pending.length)queue.textContent='No shots waiting.';
  else{
    if(!queue.childElementCount)queue.textContent='';
    for(const p of pending)if(!queue.querySelector('[data-id="'+p.id+'"]'))queue.append(review(p,g));
  }
  $('history').innerHTML=data.history.map(p=>`<div class="entry">${escape(line(p))}<span>${p.decision}${p.latency!=null?' · '+p.latency+' ms':''}</span></div>`).join('')||'<p>No detections yet.</p>';
}
async function assign(mode){
  if(mode==='auto'&&!status?.canPost)throw Error('Check synchronization, lens and alignment quality, then validate and approve the mount.');
  if(mode==='auto'&&!confirm('Post verified shots to the official scorebook?'))return;
  if(!['stop','pause'].includes(mode)&&!status?.ready)throw Error('Calibrate both cameras before starting.');
  await call('assign',{previous:epoch,game:selected,team:$('team').value,basket:$('basket').value,
    mode,freeThrow:$('ft').checked,colors:{home:$('home').value,away:$('away').value}});
  initialized=false;await refresh();
}
click('start',()=>assign($('policy').value));
click('stop',()=>assign('stop'));
click('pause',()=>assign('pause'));
for(const id of ['make','miss'])click(id,async()=>{
  await call('mark',{made:id==='make',epoch,jersey:$('number').value});notify('Marked '+id);
});
click('restart',async()=>{if(confirm('Restart both camera streams?')){await call('restart');notify('Restarting cameras')}});
click('benchmark',async()=>{await call('benchmark');notify('Running for 60 seconds')});

function diagnostics(){
  const s=status;
  $('setup').hidden=!!s.canPost&&!!selectedGame();
  $('openAlign').hidden=staff?.role!=='organizer';
  const online=s.cameras.filter(v=>v.online);
  $('pairCheck').textContent=online.length===2&&online.every(v=>v.synchronized)?'Both synchronized':online.length+' of 2 online · Check sync';
  $('lensCheck').textContent=s.profile.views.filter(v=>v.lensError!=null&&v.lensError<2).length+' of 2 fitted';
  $('poseCheck').textContent=s.ready?s.profile.name:'Mount and mark both views';
  $('autoCheck').textContent=s.canPost?'Eligible':s.ready?'Check calibration and validate on court':'Waiting for calibration';
  const entries={'CPU':s.cpu==null?'—':s.cpu+'%','Memory':s.memory+'%','Temperature':s.temperature==null?'—':s.temperature+' °C',
    'Frame latency':s.latency==null?'—':s.latency+' ms','Frame gap':s.skew==null?'—':s.skew+' ms','Undelivered':s.pending};
  $('numbers').innerHTML=Object.entries(entries).map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('');
  $('readiness').textContent=(s.ready?s.profile.name+' · Calibrated':'Calibration required')+(data.config.reason?' · '+data.config.reason:'');
  const more={'Software':s.version,'Network':s.network.join(', '),'Fieldhouse':s.sync?'Connected':'Disconnected',
    'Player detector':s.model?s.inferences+' inferences/s':'Unavailable','Number reads':(s.jerseyReads||0)+'/s','Processing':s.benchmarking?'Benchmark running':labels[data.config.mode]};
  for(let j=0;j<2;j++){
    const cam=s.cameras[j];
    const text=cam?.online?`${cam.fps} fps · ${cam.processing} processed/s${cam.synchronized?' · Synced':''}`:'No signal';
    $('cam'+j).textContent=text;
    more['Camera '+(j+1)]=text+(cam?.online&&cam.exposure?' · '+(cam.exposure/1000).toFixed(2)+' ms · '+cam.gain+'× gain':'');
  }
  $('details').innerHTML=Object.entries({...more,...entries}).map(([k,v])=>`<div class="entry">${k}<b>${escape(v)}</b></div>`).join('');
  $('logs').textContent=[data.error,...s.errors,...s.cameras.map(c=>c.error)].filter(Boolean).join(' · ')||'No errors reported.';
  $('samples').textContent=s.samples[i()]+' samples';
  if(!profile)load(s.profile);
  if(!s.ready)$('readiness').textContent='Calibration required';
  else if(!s.canPost)$('readiness').textContent+=' · Review only';
  if($('profiles').options.length!==s.profiles.length)options($('profiles'),s.profiles.map(name=>[name,name]),profile.name);
}
let requestId=0;
async function refresh(){
  const n=++requestId;
  try{
    const d=await call('dashboard',{game:selected});
    if(n!==requestId)return;
    data=d;
    if(!initialized||epoch!==data.config.epoch||!selected&&data.games.length){controls();initialized=true}
    drawGame();
    $('connection').textContent=data.connected?'Fieldhouse connected':'Camera service offline';
    if(data.connected){status=await call('status');diagnostics()}
    else status=null;
  }catch(e){$('connection').textContent='Disconnected';status=null;error(e)}
}

const dimensions={length:'Length',width:'Width',rim:'Rim from baseline',height:'Rim height',lane:'Lane width',ft:'Free throw line',arc:'Arc radius',corner:'Corner offset from center',diameter:'Ball diameter'};
function field(parent,label,value,change){
  const node=el('label',label),input=el('input','');
  input.type='number';input.step='any';input.value=value;
  input.onchange=()=>{change(+input.value);$('approved').checked=false};
  node.append(input);parent.append(node);
}
function court(){
  $('dimensions').replaceChildren();
  for(const [k,label] of Object.entries(dimensions))field($('dimensions'),label,profile.court[k],n=>profile.court[k]=n);
}
$('preset').onchange=()=>{
  const sizes={'Youth':[74,42,12,15,8,0,0],'High school':[84,50,12,19,10,19.75,19.75],
    College:[94,50,12,19,10,22.146,21.656],Pro:[94,50,16,19,10,23.75,22]};
  const values=sizes[$('preset').value];
  if(values){
    ['length','width','lane','ft','height','arc','corner'].forEach((k,j)=>profile.court[k]=values[j]);
    $('approved').checked=false;court();
  }
};
function load(p){
  profile=structuredClone(p);
  $('name').value=p.name||'';$('approved').checked=!!p.approved;
  $('preset').value='';court();adjust();coverage();
}
function adjust(){
  const v=view(), keys=Object.keys(status.marks);
  options($('landmark'),keys.map(k=>[k,k]),keys.find(k=>!v.marks[k]));
  $('params').replaceChildren();
  v.position??=[profile.court.rim-1.5,profile.court.width/2+(1-2*i())*.223,profile.court.height+2.5];
  const add=(label,arr,key)=>field($('params'),label,arr[key],n=>arr[key]=n);
  ['Yaw','Pitch','Roll'].forEach((k,j)=>add(k,v.rotation,j));
  ['X','Y','Z'].forEach((k,j)=>add(k,v.position,j));
  ['fx','fy'].forEach((k,j)=>{add(k,v.K[j],j);add(j?'cy':'cx',v.K[j],2)});
  v.D.forEach((_,j)=>add('k'+(j+1),v.D,j));
  $('manual').checked=!!v.manual;
  $('fitInfo').textContent=v.lensError!=null?'Lens RMS '+v.lensError+' px':'Lens not measured';
  $('marks').replaceChildren();
  for(const [key,pos] of Object.entries(v.marks)){
    const b=el('button',key+' · '+pos.map(Math.round).join(', '));b.className='ghost';
    b.onclick=()=>$('landmark').value=key;$('marks').append(b);
  }
  redraw();
}
$('manual').onchange=()=>view().manual=$('manual').checked;
$('lens').onchange=()=>{frozen=false;$('freeze').textContent='Freeze frame';adjust()};
let cursor;
const style=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k).trim();
function redraw(){
  if(!profile)return;
  const canvas=$('editor'),ctx=canvas.getContext('2d');
  ctx.drawImage($('stream'+i()),0,0);
  for(const [key,[x,y]] of Object.entries({...view().marks,...(cursor?{'+':cursor}:{})})){
    ctx.strokeStyle=style('brand');ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.stroke();
    ctx.fillStyle='white';ctx.font='bold 18px Inter';ctx.fillText(key,x+9,y);
  }
}
function mark(point,key=$('landmark').value){view().marks[key]=point;cursor=null;$('approved').checked=false;adjust()}
$('editor').onclick=e=>{
  const r=$('editor').getBoundingClientRect();
  mark([(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*720/r.height]);
};
$('editor').onkeydown=e=>{
  if(e.key==='Enter'&&cursor)return mark(cursor);
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();cursor??=[480,360];
  const j=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;
  cursor[j]=Math.min(j?719:959,Math.max(0,cursor[j]+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)*(e.shiftKey?10:1)));redraw();
};
click('freeze',()=>{frozen=!frozen;$('freeze').textContent=frozen?'Live frame':'Freeze frame'});
click('undo',()=>{delete view().marks[$('landmark').value];$('approved').checked=false;adjust()});
const calibrate=(action,p={})=>call('calibrate',{action,i:i(),...p});
click('suggest',async()=>mark((await calibrate('hint')).point,'Rim center'));
for(const a of ['sample','clear'])click(a,async()=>{$('samples').textContent=(await calibrate(a)).count+' samples'});
click('fit',async()=>{profile.views[i()]=await calibrate('lens',{view:view()});$('approved').checked=false;adjust()});
click('load',async()=>{load(await calibrate('load',{name:$('profiles').value}));notify('Profile loaded')});
for(const a of ['save','preview'])click(a,async()=>{
  load(await calibrate(a,{name:$('name').value,views:profile.views,court:profile.court,approved:$('approved').checked}));
  notify(a==='save'?'Profile saved':'Alignment calculated');
});
function coverage(){
  const ctx=$('map').getContext('2d'),w=760/49,h=480/51,c=profile.court;
  ctx.clearRect(0,0,760,480);
  const groups=[0,0,0,0],colors=['line','mut','stadium','brand'];
  for(let n=0;n<49*51;n++){
    const k=profile.coverage?profile.coverage[0][n]+2*profile.coverage[1][n]:0;
    groups[k]++;ctx.fillStyle=style(colors[k]);ctx.fillRect(n%49*w,Math.floor(n/49)*h,w+.5,h+.5);
  }
  ctx.strokeStyle='white';ctx.lineWidth=3;
  ctx.strokeRect(2,2,756,476);ctx.strokeRect(0,240-240*c.lane/c.width,1520*c.ft/c.length,480*c.lane/c.width);
  ctx.beginPath();ctx.arc(1520*c.rim/c.length,240,9,0,Math.PI*2);ctx.stroke();
  $('coverage').textContent=profile.coverage?groups.map((v,j)=>['Blind','Camera 1','Camera 2','Overlap'][j]+' '+Math.round(100*v/2499)+'%').join(' · ')+' · Geometric estimate only':'Solve the alignment for coverage.';
  $('fitReport').textContent=profile.baseline?profile.views.map((v,j)=>`Camera ${j+1} · ${v.error} px RMS · ${v.fov.join('° × ')}°`).join(' / ')+' · Separation '+profile.baseline+' mm':'';
}
async function feed(j){
  const canvas=$('stream'+j),ctx=canvas.getContext('2d');
  while(true){
    if(!document.hidden&&((page==='health'&&$('cameraPreview').open)||(page==='align'&&j===i()&&!frozen))){
      try{
        if(!status?.cameras[j]?.online)throw Error();
        const image=await call('frame',{i:j,overlay:page==='health'&&$('overlay').checked});
        if(page!=='align'||!frozen)ctx.drawImage(image,0,0);
        image.close();
      }catch{
        ctx.clearRect(0,0,960,720);ctx.fillStyle='white';ctx.font='26px Inter';ctx.fillText('No signal',420,360);
      }
      if(page==='align'&&j===i())redraw();
    }
    await new Promise(resolve=>setTimeout(resolve,140));
  }
}
async function init(){
  for(let j=0;j<2;j++)$('feeds').insertAdjacentHTML('beforeend',`<figure><canvas width="960" height="720" id="stream${j}" aria-label="Camera ${j+1}"></canvas><figcaption>Camera ${j+1}<span class="muted" id="cam${j}"></span></figcaption></figure>`);
  staff=(await (await fetch('/api/state')).json()).account;
  if(staff?.role!=='organizer'){
    document.querySelector('[data-page=align]').hidden=true;$('benchmark').hidden=$('restart').hidden=true;
  }
  await refresh();feed(0);feed(1);
  if(location.hash==='#review')show('game');
  setInterval(()=>{if(!document.hidden)refresh()},1600);
}
init().catch(error);

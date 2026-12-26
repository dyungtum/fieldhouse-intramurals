import {tracker} from './live-tracker.js';
import {icon} from './identity.js';
import {periodLabel} from './scoring.js';
import {ask,escape} from './dialog.js';
import {factLine,heightPicker,lineup,other as otherCamera} from './lineup.js';
import {devicesPage} from './devices.js';
import {moreMenu} from './menu.js';
import {enter,slide,tick} from './motion.js';
const $=id=>document.getElementById(id);
const el=(tag,text='',className='')=>{const node=document.createElement(tag);node.textContent=text;node.className=className;return node};
const capital=s=>s[0].toUpperCase()+s.slice(1);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sides=['home','away'],tracking=['shadow','review','auto'];
const other={home:'away',away:'home',left:'right',right:'left'};
const choices={shadow:'Compare only',review:'Review every shot',auto:'Post verified shots'};
const policies={shadow:'Compare only, so nothing reaches the scoreboard.',review:'Every shot waits for review.',auto:'Clear shots post by themselves. The rest wait for review.'};
let data,status,staff,page='live',epoch,formEpoch,formDirty=false,refill=true,switching=false;
let link='connecting',updated=0,skew=0;
let selected=new URL(location.href).searchParams.get('game')||'';
const setup={team:'unknown',basket:'left'};
const updateTracker=tracker($('tracker'),game=>call('telemetry',{game}));
const selectedGame=()=>data?.games.find(g=>g.id===selected);
const trackedGame=()=>data?.games.find(g=>g.id===data.config.game);
const organizer=()=>staff?.role==='organizer';
const clock=at=>new Date(at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});

// ---- Small pieces shared by every section ----
for(const button of document.querySelectorAll('#nav button'))button.insertAdjacentHTML('afterbegin',icon(button.dataset.icon));
$('barMore').innerHTML=moreMenu([{icon:'court',label:'Switch ends',hint:'Asks who attacks the watched basket',attrs:{id:'switch'}},
  {icon:'close',label:'Stop tracking',attrs:{id:'stop'}}],{label:'More',name:'More tracking actions'});
$('service').innerHTML=moreMenu([{icon:'timeline',label:'Test processing for 60 s',hint:'Pause tracking first',attrs:{id:'benchmark'}},
  {icon:'camera',label:'Restart camera service',hint:'Pause tracking first',attrs:{id:'restart'}}],{name:'More camera service actions'});
for(const node of document.querySelectorAll('[data-tip]')){
  node.className='info-tip';
  node.innerHTML=`<button type="button" class="info-tip-btn" aria-label="${escape(node.dataset.label)}" aria-expanded="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.01"/></svg></button><span class="info-tip-body" role="tooltip">${escape(node.dataset.tip)}</span>`;
}
function tips(open){
  for(const tip of document.querySelectorAll('.unit .info-tip')){
    const on=tip===open&&!tip.classList.contains('open');
    tip.classList.toggle('open',on);tip.firstChild?.setAttribute('aria-expanded',on);
  }
}
document.addEventListener('click',e=>tips(e.target.closest('.info-tip')));
document.addEventListener('keydown',e=>{if(e.key==='Escape')tips()});
let timer;
function notify(message,action,run){
  $('notice').textContent=message;clearTimeout(timer);
  if(action){
    const b=el('button',action);
    b.onclick=()=>{$('notice').textContent='';attempt(b,run)};
    $('notice').append(b);
  }
  timer=setTimeout(()=>$('notice').textContent='',action?9000:4000);
}
// Any new action retires the last problem.
document.addEventListener('click',()=>{$('error').hidden=true},true);
function error(e){$('error').hidden=false;$('error').textContent=e.message}
async function call(action,input={},area='camera'){
  let r;
  try{
    r=await fetch('/api/'+area+'/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),
      signal:AbortSignal.timeout(action==='calibrate'?35000:8000)});
  }catch{throw Error('This device could not reach Fieldhouse. Check the Wi-Fi and try again.')}
  if(!r.ok){
    const body=await r.json().catch(()=>({}));
    throw Object.assign(Error(body.error||'Fieldhouse could not do that. Try again.'),{status:r.status});
  }
  return action==='frame'?createImageBitmap(await r.blob()):r.json();
}
async function attempt(button,fn){
  button.disabled=true;$('error').hidden=true;
  try{await fn()}catch(e){error(e);if([401,409].includes(e.status))await refresh()}
  finally{button.disabled=false;draw()}
}
const click=(id,fn)=>{$(id).onclick=()=>attempt($(id),fn)};
function options(select,values,value){
  const key=JSON.stringify(values);
  if(select.dataset.key!==key){select.dataset.key=key;select.replaceChildren(...values.map(v=>new Option(v[1],v[0])))}
  if(values.some(v=>v[0]===value))select.value=value;
}
// Buttons that work like radio choices, in the shared segmented style.
function segment(node,label,choices,value,change){
  node.setAttribute('role','group');node.setAttribute('aria-label',label);
  const key=JSON.stringify(choices);
  if(node.dataset.key!==key){
    node.dataset.key=key;
    node.replaceChildren(...choices.map(([id,text])=>{const b=el('button',text);b.type='button';b.dataset.value=id;return b}));
  }
  for(const b of node.children){
    b.setAttribute('aria-pressed',b.dataset.value===String(value));
    b.onclick=()=>{for(const x of node.children)x.setAttribute('aria-pressed',x===b);change(b.dataset.value)};
  }
}
function rows(node,list){
  const html=list.map(([label,value,tone])=>`<div class="entry"><span>${escape(label)}</span><b class="${tone||''}">${tone==='good'?icon('check'):''}${escape(value)}</b></div>`).join('');
  if(node.dataset.key!==html){node.dataset.key=html;node.innerHTML=html}
}
function show(next,{record=next!==page}={}){
  page=next;
  for(const button of document.querySelectorAll('[data-page]')){
    const on=button.dataset.page===page;
    $(button.dataset.page).hidden=!on;
    if(on){button.setAttribute('aria-current','page');$('heading').textContent=button.querySelector('span').textContent}
    else button.removeAttribute('aria-current');
  }
  if(record)history.pushState(null,'','#'+page);
  if(page==='devices')devices.load().catch(error);
  draw();
  scrollTo(0,0);
  enter($(page),page);
}
for(const button of document.querySelectorAll('[data-page]'))button.onclick=()=>show(button.dataset.page);
function pageFromHash(){
  const name={review:'game',add:'devices'}[location.hash.slice(1)]||location.hash.slice(1);
  return ['game','health',...organizer()?['align','devices']:[]].includes(name)?name:'live';
}
addEventListener('popstate',()=>show(pageFromHash(),{record:false}));

const devices=devicesPage($('devices'),{send:(action,input)=>call(action,input,'pair'),notify,problem:error,show});
// Last seen times and new sign-ins, while the page is open.
setInterval(()=>{if(page==='devices'&&!document.hidden&&link==='ok')devices.load().catch(()=>{})},15000);

// ---- Tracking bar: what is happening now and the one thing to do next ----
const teamName=(g,side)=>g?.[side]||'Unknown team';
const pendingShots=()=>data.history.filter(p=>p.decision==='review');
const canPost=()=>!!status?.canPost&&status.cameras.every(c=>c.online);
function cameraAlerts(){
  if(!status)return [];
  const lost=[0,1].filter(j=>!status.cameras[j]?.online);
  if(lost.length===2)return ['Both cameras have no signal. Score by hand until they return.'];
  return lost.map(j=>`Camera ${j+1} has no signal. Shots wait for review until it returns.`);
}
const resumePolicy=()=>{const p=data.config.policy||'shadow';return p==='auto'&&!canPost()?'review':p};
function suggestion(){
  const c=data.config,g=trackedGame();
  if(!sides.includes(c.team))return null;
  // Teams trade ends once, at halftime. Overtime keeps the second-half direction.
  const crossed=(c.period<=2)!==(g.period<=2);
  return crossed!==switching?other[c.team]:c.team;
}
async function resume(team){
  const c=data.config;
  await call('assign',{previous:c.epoch,game:c.game,team,basket:c.basket,mode:resumePolicy(),colors:c.colors,
    freeThrow:!!c.freeThrow&&trackedGame().period===c.period});
  switching=false;await refresh();
  notify(`Tracking resumed for ${teamName(trackedGame(),team)}`);
}
function describe(){
  const c=data.config,g=trackedGame(),on=tracking.includes(c.mode),paused=c.mode==='pause';
  if(link==='signedout')return {pill:'Signed out',tone:'bad',title:'Your staff sign-in ended',
    detail:'Sign in on Fieldhouse, then reload this page. The unit keeps running.',link:['/','Go to Fieldhouse']};
  if(link==='lost')return {pill:'Reconnecting',tone:'bad',title:'This device lost its connection',
    detail:`Fieldhouse may still be tracking. This page last heard from it at ${clock(updated)}. Check the Wi-Fi.`};
  if(!data.connected)return {pill:'Cameras offline',tone:'bad',title:'The camera service is not answering',controls:on,
    detail:'Score by hand. This page reconnects by itself, and shots the unit already saved arrive for review.'};
  if(on&&c.quick)return {pill:'Quick play',tone:'hot',title:'Quick play is using the cameras',alerts:cameraAlerts(),controls:true,
    detail:'Its shots stay out of the scorebook. Stop it to track a scheduled game.',link:['/?play=1','Open Quick play']};
  if(on){
    const alerts=cameraAlerts();
    if(c.mode==='auto'&&!alerts.length&&status&&!status.canPost)alerts.push('Automatic posting is off until the calibration checks pass. Shots wait for review.');
    if(c.team==='unknown')alerts.push({note:'No attacking team is set, so every shot needs a team.'});
    if(c.freeThrow)alerts.push({note:'Free throws are on. Each shot counts 1 point. Turn it off when play resumes.'});
    return {pill:'Tracking',tone:'hot',title:c.team==='unknown'?`Watching the ${c.basket} basket`:`${teamName(g,c.team)} attacks the ${c.basket} basket`,alerts,controls:true,
      lead:`Score the ${other[c.basket]} basket by hand.`,detail:`${policies[c.mode]}${g&&g.id!==selected?` Game: ${g.home} vs ${g.away}.`:''}`};
  }
  if(!status?.ready)return {pill:'Not calibrated',title:'The cameras are not ready to track',alerts:cameraAlerts(),calibrate:true,controls:paused,
    detail:`${status?.profile.ids?'The saved profile does not match the cameras connected now.':'Mount the unit over one basket, then line up both cameras.'} Until then, score by hand.${organizer()?'':' Ask an organizer to calibrate.'}`};
  if(paused&&c.game){
    const changed=!g||c.hold==='matchup';
    if(changed||g.status!=='live')return {pill:'Paused',title:changed?'The matchup changed':`${g.home} vs ${g.away} is not open for scoring`,setup:true,controls:true,
      detail:changed?'Choose the game again before tracking.':'Reopen it in the scorebook to keep tracking, or stop.'};
    const mode=resumePolicy();
    return {pill:'Paused',title:`Who attacks the ${c.basket} basket now?`,ask:true,controls:true,alerts:cameraAlerts(),
      lead:`${g.period!==c.period?periodLabel(g.period)+' started. ':c.hold==='restart'?'The unit restarted. ':''}Shots are not being watched.`,detail:`${mode!==c.policy&&c.policy==='auto'?'Automatic posting is unavailable, so shots will wait for review.':'After you resume: '+policies[mode][0].toLowerCase()+policies[mode].slice(1)}`};
  }
  return {pill:'Ready',tone:'ok',title:'Ready to track',alerts:cameraAlerts(),setup:true,
    detail:`${status.lined?'The camera lined itself up.':`Calibrated with ${status.profile.name||'the current profile'}.`}${status.canPost?'':' Automatic posting is not available yet, so shots wait for review.'}`};
}
function drawBar(){
  const s=describe(),c=data.config,on=tracking.includes(c.mode),waiting=pendingShots().length;
  // The Devices page lists what is missing itself.
  $('bar').hidden=page==='devices'&&!!s.calibrate;
  // Away from the game, the bar drops its details.
  $('bar').classList.toggle('slim',!!s.lead&&!['live','game'].includes(page));
  $('mode').className='pill '+(s.tone||'');$('mode').textContent=s.pill;
  $('simulated').hidden=!simulated();
  $('state').textContent=s.title;
  $('detail').replaceChildren(...s.lead?[el('b',s.lead),' ']:[],s.detail);
  if(s.link){const a=el('a',s.link[1]);a.href=s.link[0];$('detail').append(' ',a)}
  $('alerts').replaceChildren(...(s.alerts||[]).map(a=>el('li',a.note||a,a.note?'':'attn')));
  const answers=$('choices');
  answers.hidden=!s.ask;
  if(s.ask){
    const g=trackedGame(),likely=suggestion(),order=likely?[likely,other[likely]]:sides;
    const key=JSON.stringify([order.map(t=>g[t]),likely]);
    if(answers.dataset.key!==key){
      answers.dataset.key=key;
      answers.replaceChildren(...order.map(team=>{
        const b=el('button','Resume with '+g[team],team===likely?'pri':'btn');
        b.dataset.resume=team;b.onclick=()=>attempt(b,()=>resume(team));return b;
      }));
    }
  }
  const live=link==='ok'&&s.controls;
  $('pause').hidden=!live||!on||!!c.quick;$('switch').hidden=!live||!on||!sides.includes(c.team);
  $('ft').hidden=!live||!on||!!c.quick;$('ft').setAttribute('aria-pressed',!!c.freeThrow);
  $('stop').hidden=!live||c.mode==='stop';
  $('barMore').hidden=$('switch').hidden&&$('stop').hidden;
  const next=link!=='ok'?'':waiting&&page!=='game'?'game':s.calibrate&&organizer()&&page!=='align'?'align':s.setup&&page!=='game'?'game':'';
  $('manage').hidden=!next;
  $('manage').className=s.ask?'btn':'pri';
  $('manage').textContent=next==='align'?'Calibrate cameras':waiting?waiting===1?'Review 1 shot':`Review ${waiting} shots`:'Set up tracking';
  $('manage').onclick=()=>{show(next);if(next==='game'&&!waiting)$('setup').open=true};
  $('waiting').hidden=!waiting;$('waiting').innerHTML=waiting+'<span class="vh"> waiting for review</span>';
}
click('pause',async()=>{switching=false;await call('assign',{mode:'pause'});await refresh();notify('Tracking paused')});
click('switch',async()=>{
  await call('assign',{mode:'pause'});switching=true;await refresh();
  document.querySelector('[data-resume]')?.focus({preventScroll:true});
});
click('stop',async()=>{
  if(!await ask(data.config.quick?'Stop Quick play’s cameras?':'Stop tracking this game?',data.config.quick?'The session stays open. Shots can still be added by hand.':'Your setup is kept, and you can start again any time.','Stop tracking'))return;
  switching=false;await call('assign',{mode:'stop'});await refresh();notify('Tracking stopped');
});
click('ft',async()=>{
  const c=data.config;
  await call('assign',{previous:c.epoch,game:c.game,team:c.team,basket:c.basket,mode:c.mode,colors:c.colors,freeThrow:!c.freeThrow});
  await refresh();
  notify(data.config.freeThrow?'Free throws on. Each shot counts 1 point.':'Free throws off');
});

// ---- Tracking setup form ----
const policyInputs=document.querySelectorAll('[name=policy]');
const policy=()=>[...policyInputs].find(i=>i.checked)?.value;
const touched=()=>{formDirty=true;draw()};
function fill(){
  // A game keeps its own team, colors and scoring choice. The basket stays with the mount.
  const saved=data.setup,c=data.config;
  // After halftime or Switch ends, both places to resume must suggest the same team.
  setup.team=c.mode==='pause'&&c.game===selected&&trackedGame()&&suggestion()||saved?.team||'unknown';
  setup.basket=c.basket||saved?.basket||'left';
  $('home').value=saved?.colors?.home||'#2262e9';
  $('away').value=saved?.colors?.away||'#db334d';
  const value=saved?.policy||(tracking.includes(saved?.mode)?saved.mode:'shadow');
  for(const input of policyInputs)input.checked=input.value===value;
  formEpoch=c.epoch;formDirty=refill=false;
}
const rank=g=>g.id===data.config.game?0:g.status==='live'?1:['final','forfeit'].includes(g.status)?3:2;
const states={live:'Live',final:'Final',forfeit:'Forfeit'};
function gameLabel(g){
  return `${g.home} vs ${g.away} · ${states[g.status]||(g.when?new Date(g.when).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'}):'Not scheduled')}`;
}
// Setup is the main thing until tracking starts. Then it folds to one line.
let settled;
function foldSetup(){
  const c=data.config,now=c.game===selected&&c.mode!=='stop'&&c.hold!=='matchup';
  $('game').dataset.tracking=now;
  if(settled!==now)$('setup').open=!now;
  settled=now;
  $('setupNow').textContent=now?`${capital(c.basket)} basket · ${choices[c.mode]||choices[c.policy]||'Paused'}`:'';
}
function drawSetup(){
  foldSetup();
  const g=selectedGame(),tours=[...new Set(data.games.map(x=>x.tour))],c=data.config;
  options($('tour'),tours.map(v=>[v,v]),g?.tour);
  $('tourField').hidden=tours.length<2;
  const list=data.games.filter(x=>x.tour===(g?.tour||tours[0])).sort((a,b)=>rank(a)-rank(b)||String(a.when||'').localeCompare(b.when||''));
  options($('match'),list.map(x=>[x.id,gameLabel(x)]),selected);
  $('scorebook').hidden=!g||g.status==='live';
  $('scorebook').href=$('gameLink').href=g?'/?game='+encodeURIComponent(g.id)+'&section=gamecast':'/';
  const elsewhere=c.game&&c.game!==selected&&c.mode!=='stop'&&trackedGame();
  const note=!g?'Add a basketball game in Fieldhouse to begin.':g.status!=='live'?'This game is not open for scoring. Open it in the scorebook first.':
    elsewhere?`Tracking is set to ${elsewhere.home} vs ${elsewhere.away}. Starting here moves it to this game.`:'';
  $('gameNote').hidden=!note;$('gameNote').firstChild.textContent=note;
  drawEnds();
  segment($('team'),'Attacking team',[...sides.map(s=>[s,g?.[s]||capital(s)]),['unknown','Not sure']],setup.team,v=>{setup.team=v;touched()});
  for(const s of sides)$(s+'Name').textContent=g?.[s]||capital(s);
  const [a,b]=sides.map(id=>[1,3,5].map(i=>parseInt($(id).value.slice(i,i+2),16)));
  $('colorNote').hidden=Math.hypot(...a.map((v,i)=>v-b[i]))>=90;
  const auto=[...policyInputs].find(i=>i.value==='auto'),blocked=!canPost();
  $('autoWhy').textContent=!status?'':!status.canPost?'Not available until the calibration checks pass.':blocked?'Not available while a camera has no signal.':'';
  auto.disabled=blocked&&!auto.checked;
  const on=tracking.includes(c.mode)&&c.game===selected;
  $('start').textContent=on?'Apply changes':c.mode==='pause'&&c.game===selected?'Save and resume':
    {shadow:'Start comparing',review:'Start with review',auto:'Start posting shots'}[policy()]||'Start tracking';
  const why=!g||g.status!=='live'?' ':link!=='ok'||!data.connected?'The camera service is offline.':!status?.ready?'Calibrate both cameras before starting.':
    policy()==='auto'&&blocked?'Choose another option until automatic posting is available.':
    policy()==='auto'&&setup.team==='unknown'?'Choose the attacking team to post shots.':on&&!formDirty?' ':'';
  $('start').disabled=!!why;
  $('startWhy').hidden=!why.trim();$('startWhy').textContent=why;
  $('roster').replaceChildren(...(g?sides:[]).map(s=>el('p',`${g[s]}: ${g.rosters[s].map(n=>'#'+n).join(', ')||'no jersey numbers yet, so shots count for the team only.'}`)));
}
function drawEnds(){
  const node=$('basket');
  if(!node.childElementCount){
    node.setAttribute('role','group');node.setAttribute('aria-label','Watched basket');
    for(const side of ['left','right']){
      const b=el('button');b.type='button';b.dataset.value=side;
      b.innerHTML=`<svg viewBox="0 0 47 50" aria-hidden="true"><g fill="none" stroke="currentColor" ${side==='right'?'transform="matrix(-1 0 0 1 47 0)"':''}><path d="M47 1H1v48h46M1 19h18v12H1M19 19a6 6 0 0 1 0 12M1 3h9a22 22 0 0 1 0 44H1"/><circle class="hoop" cx="6" cy="25" r="2.4"/></g></svg><b>${capital(side)} basket</b><small></small>`;
      b.onclick=()=>{setup.basket=side;touched()};
      node.append(b);
    }
  }
  for(const b of node.children){
    const on=b.dataset.value===setup.basket;
    b.setAttribute('aria-pressed',on);b.querySelector('small').textContent=on?'Watched by cameras':'Scored by hand';
  }
}
async function choose(id){
  selected=id||'';refill=true;$('queue').replaceChildren();
  const url=new URL(location.href);url.searchParams.set('game',selected);history.replaceState(null,'',url);
  await refresh();
}
$('tour').onchange=()=>choose(data.games.find(g=>g.tour===$('tour').value)?.id);
$('match').onchange=()=>choose($('match').value);
for(const id of sides)$(id).oninput=touched;
for(const input of policyInputs)input.onchange=touched;
click('start',async()=>{
  const same=data.config.game===selected&&tracking.includes(data.config.mode);
  try{
    await call('assign',{previous:formEpoch,game:selected,team:setup.team,basket:setup.basket,mode:policy(),
      freeThrow:same&&!!data.config.freeThrow,colors:{home:$('home').value,away:$('away').value}});
  }catch(e){
    // Show what the other person chose before anyone overwrites it.
    if(/^Someone else/.test(e.message))refill=true;
    throw e;
  }
  switching=false;refill=true;await refresh();
  if($('setup').open){$('setup').open=false;$('setup').firstElementChild.focus({preventScroll:true})}
  notify(same?'Changes applied':'Tracking started');
});

// ---- Review queue ----
const reasons={'Check rim crossing':'The cameras could not tell whether it went in.','Check attacking team':'The shooter’s jersey does not match the attacking team.',
  'Check release location':'The shooter was hidden or close to a line, so the value is unclear.','Choose team':'The attacking team was not set.'};
const whys={settings:'Tracking settings changed during this shot.',late:'This shot arrived late, after a delay or a lost connection.',
  scorebook:'Someone changed the scorebook during this shot.',close:'Another shot was detected at almost the same time.'};
const shotName=(value,made)=>`${made?'Made':'Missed'} ${value===1?'free throw':value?value+'-pointer':'shot'}`;
function why(p){
  const list=[whys[p.why],...String(p.reason||'').split(' · ').map(r=>reasons[r])].filter(Boolean);
  return list.length?list.join(' '):p.why==='uncertain'?'The cameras were not sure enough to post it.':'';
}
function playerName(g,team,jersey){
  if(!jersey)return 'Unknown shooter';
  const list=(g.players?.[team]||[]).filter(p=>p.number===String(jersey));
  return '#'+jersey+(list.length===1?' '+list[0].name:'');
}
function age(at){
  const s=Math.max(0,Math.round((Date.now()+skew-at)/1000));
  return s<60?s+' s ago':s<3600?Math.round(s/60)+' min ago':clock(at);
}
const gap=n=>`${Math.abs(n.after)} s ${n.after<0?'earlier':'later'}`;
function reviewCard(p){
  const box=el('div','','review');box.dataset.id=p.id;
  // An unconfirmed rim crossing only carries a guess, so a person chooses the result.
  const draft={team:sides.includes(p.team)?p.team:'',made:typeof p.made==='boolean'&&!/rim crossing/.test(p.reason)?p.made:'',points:[1,2,3].includes(p.points)?p.points:'',jersey:p.jersey||''};
  const all=['made','points','team','jersey'],missing=all.filter(k=>draft[k]==='');
  let open=false,folded=false,chosen=false;
  box.innerHTML=`<div class="shot-line"><span><b class="who"></b><small class="what"></small></span><small class="age"></small><button class="btn sm unfold">Review</button></div>
    <p class="why"></p><p class="near"></p><div class="answers"></div>
    <div class="row"><button class="record"></button><button class="dismiss"></button><button class="ghost edit">Change details</button></div>`;
  const find=s=>box.querySelector(s),answers=find('.answers');
  function field(key,label,make){
    let node=answers.querySelector(`[data-field=${key}]`);
    if(!open&&!missing.includes(key)){node?.remove();return}
    if(!node){node=el('div','','answer');node.dataset.field=key;node.append(el('span',label),make());answers.append(node)}
    return node.lastChild;
  }
  function pick(key,label,choices,convert){
    const node=field(key,label,()=>el('div','','seg'));
    if(node)segment(node,label,choices,draft[key],v=>{draft[key]=convert(v);if(key==='team')draft.jersey='';paint()});
  }
  function paint(){
    const g=selectedGame(),n=p.near;
    if(!g)return;
    box.classList.toggle('folded',folded&&!chosen);
    find('.who').textContent=playerName(g,draft.team,draft.jersey);
    find('.what').textContent=[draft.team?g[draft.team]:'Team unclear',
      draft.made===''?`${draft.points?draft.points+'-point shot':'Shot'}, result unclear`:shotName(draft.points,draft.made),periodLabel(p.period)].join(' · ');
    find('.age').textContent=age(p.captured);
    find('.why').textContent=why(p);find('.why').hidden=!why(p);
    find('.near').hidden=!n;
    if(n)find('.near').textContent=`${shotName(n.value,n.made)} by ${n.jersey?'#'+n.jersey:'an unknown shooter'} was entered by hand ${gap(n)}. If it is the same shot, choose Already entered.`;
    pick('made','Result',[['true','Made'],['false','Missed']],v=>v==='true');
    pick('points','Points',[['1','1'],['2','2'],['3','3']],Number);
    pick('team','Team',sides.map(s=>[s,g[s]]),String);
    const shooter=field('jersey','Shooter',()=>{const s=el('select');s.setAttribute('aria-label','Shooter');return s});
    if(shooter){
      // Two players sharing a number cannot be told apart, so the shot stays with the team.
      const team=g.players?.[draft.team]||[],list=team.filter(x=>x.number&&team.filter(y=>y.number===x.number).length===1);
      options(shooter,[['','Unknown, count it for the team'],...list.map(x=>[x.number,`#${x.number} ${x.name}`])],draft.jersey);
      shooter.onchange=()=>{draft.jersey=shooter.value;paint()};
    }
    const record=find('.record'),todo=draft.made===''?'result':draft.points===''?'points':draft.team===''?'team':'';
    record.disabled=!!todo;
    record.textContent=todo?'Choose the '+todo:draft.made?`Record ${draft.points} for ${g[draft.team]}`:`Record miss for ${g[draft.team]}`;
    record.className='record '+(n?'btn':'pri');
    find('.dismiss').className='dismiss '+(n?'pri':'btn');
    find('.dismiss').textContent=n?'Already entered':'Not a shot';
    find('.edit').hidden=open||missing.length===all.length;
  }
  async function decide(input,message){
    await call('review',{id:p.id,...input});
    box.remove();
    await refresh();
    const ready=[...$('queue').querySelectorAll('.review:not(.folded) button:enabled')].find(b=>b.getClientRects().length);
    (ready||$('queueTitle')).focus({preventScroll:true});
    notify(message,'Undo',()=>takeBack(p.id));
  }
  find('.record').onclick=e=>attempt(e.currentTarget,()=>{
    const g=selectedGame();
    return decide({revision:g.revision,...draft},draft.made?`Recorded ${draft.points} for ${g[draft.team]}`:`Recorded a miss for ${g[draft.team]}`);
  });
  find('.dismiss').onclick=e=>attempt(e.currentTarget,()=>decide({dismiss:true},'Shot dismissed'));
  find('.edit').onclick=()=>{open=true;paint();answers.querySelector('button')?.focus({preventScroll:true})};
  find('.unfold').onclick=()=>{chosen=true;paint();box.querySelector('.answers button,.record:enabled,.dismiss')?.focus({preventScroll:true})};
  box.update=(next,later)=>{p=next;folded=later;paint()};
  return box;
}
async function takeBack(id){
  await call('undo',{id});await refresh();
  if(page!=='game')show('game');
  notify('Back in review');
}
click('dismissAll',async()=>{
  const list=pendingShots();
  if(!await ask(`Dismiss all ${list.length} waiting shots?`,'Nothing is added to the scoreboard. You can undo each one under Recent shots.','Dismiss all'))return;
  try{for(const p of list)await call('review',{id:p.id,dismiss:true})}finally{await refresh()}
});
let allRecent=false;
const outcomes={posted:'Posted automatically',accepted:'Confirmed',dismissed:'Dismissed',shadow:'Compared only'};
// One shot shows its buttons and keeps them while others arrive. The rest wait in one line each.
let current;
function drawReview(){
  const g=selectedGame(),pending=g?pendingShots():[],queue=$('queue'),cards=new Map();
  for(const node of [...queue.children]){
    if(pending.some(p=>p.id===node.dataset.id))cards.set(node.dataset.id,node);
    else node.remove();
  }
  if(!pending.some(p=>p.id===current))current=pending[0]?.id;
  pending.sort((a,b)=>(b.id===current)-(a.id===current));
  pending.forEach((p,i)=>{
    const node=cards.get(p.id)||reviewCard(p);
    node.update(p,p.id!==current);
    if(queue.children[i]!==node)queue.insertBefore(node,queue.children[i]||null);
  });
  if(!pending.length)queue.append(el('p',!g?'Choose a game first.':data.config.mode==='shadow'?'Nothing waits here while you compare.':'Nothing to check. New shots appear here.','muted'));
  $('queueTitle').textContent=pending.length?`Waiting for review (${pending.length})`:'Waiting for review';
  $('dismissAll').hidden=pending.length<4;
  const recent=g?data.history.filter(p=>p.decision!=='review'):[];
  $('recent').hidden=!recent.length;
  const key=JSON.stringify([recent,selected,allRecent]);
  if($('history').dataset.key!==key){
    $('history').dataset.key=key;
    $('history').replaceChildren(...recent.slice(0,allRecent?undefined:5).map(p=>{
      const row=el('div','','shot-line'),text=el('span'),off=p.changed==='removed'||['dismissed','shadow'].includes(p.decision);
      const who=playerName(g,p.team,p.jersey),what=typeof p.made==='boolean'?shotName(p.points,p.made):'Unclear shot';
      const name=el('b',who);name.append(el('span',teamName(g,p.team)));
      text.append(name,el('small',[what,`${periodLabel(p.period)}, ${clock(p.captured)}`,
        p.changed==='removed'?'Removed in the scorebook':p.changed==='edited'?'Edited in the scorebook':outcomes[p.decision]+(p.decision==='accepted'?' by '+p.actor:'')].join(' · ')));
      if(p.near&&!p.changed)text.append(el('small',`Possible double entry: a shot was entered by hand ${gap(p.near)}.`,'attn'));
      row.append(text,el('strong',off?'':p.made?'+'+p.points:'0'));
      if(!p.changed&&p.decision!=='shadow'){
        const b=el('button','Undo','ghost');b.setAttribute('aria-label',`Undo ${what} by ${who}`);
        b.onclick=()=>attempt(b,()=>takeBack(p.id));row.append(b);
      }
      return row;
    }));
    if(recent.length>5&&!allRecent){
      const b=el('button',`Show all ${recent.length} shots`,'ghost');
      b.onclick=()=>{allRecent=true;draw();$('history').children[5]?.querySelector('button')?.focus({preventScroll:true})};
      $('history').append(b);
    }
  }
  const m=data.metrics;
  $('truth').hidden=data.config.mode!=='shadow'||data.config.game!==selected;
  $('results').hidden=!m;
  if(m){
    const ratio=v=>v[1]?v.join(' of '):'No marks yet';
    if(!$('results').childElementCount)$('results').innerHTML='<h2>Latest comparison</h2><p class="muted">Cameras against your marks in one session. This is not a measured accuracy.</p><div class="rows"></div>';
    rows($('results').lastChild,[['Makes matched',ratio(m.makes)],['Misses matched',ratio(m.misses)],['Jersey number matched',ratio(m.jersey)],
      ['Shooter and team matched',ratio(m.attribution)],['Detected with no mark nearby',m.falsePositives],['Detected twice',m.duplicates]]);
  }
}
for(const id of ['make','miss'])click(id,async()=>{
  const mark=await call('mark',{made:id==='make',epoch:data.config.epoch,jersey:$('number').value});
  await refresh();
  notify('Marked '+id,'Undo',async()=>{await call('unmark',mark);await refresh();notify('Mark removed')});
});

// ---- Drawing and polling ----
function draw(){
  if(!data)return;
  const g=selectedGame();
  drawBar();
  $('welcome').hidden=!!g||link!=='ok';
  updateTracker(g,data.config,data.version);
  $('score').hidden=!g;
  if(g){
    const html=`<strong>${escape(g.home)}</strong><div><b>${g.score.join(' – ')}</b><small>${periodLabel(g.period)} · ${states[g.status]||'Not started'}</small></div><strong>${escape(g.away)}</strong>`;
    if($('score').dataset.key!==html){
      const before=$('score').querySelector('b')?.textContent;
      $('score').dataset.key=html;$('score').innerHTML=html;
      if(before&&before!==g.score.join(' – '))tick($('score').querySelector('b'));
    }
  }
  drawReview();drawSetup();drawDiagnostics();
  $('lock').hidden=!status;
  $('locked').hidden=link==='ok'&&!!status&&!tracking.includes(data.config.mode);
  const locked=link!=='ok'?'Calibration opens when this page reconnects.':status?'Tracking is on. Pause it to change the calibration.':'Waiting for the camera service. Calibration opens when it answers.';
  if($('locked').textContent!==locked){$('locked').innerHTML=icon('lock');$('locked').append(el('span',locked))}
  if(status){drawAuto();drawCalibration()}
  devices.update(status,data.connected);
  slide();
}
let requestId=0;
async function refresh(){
  const n=++requestId;
  try{
    const next=await call('dashboard',{game:selected});
    staff??=(await fetch('/api/state').then(r=>r.json()).catch(()=>null))?.account;
    for(const id of ['align','devices'])document.querySelector(`[data-page=${id}]`).hidden=!organizer();
    $('service').hidden=!organizer();
    const unit=next.connected?await call('status').catch(e=>{if(e.status===401)throw e;return null}):null;
    if(n!==requestId)return;
    // A missed status reply is not an outage. Keep the last one while the service is connected.
    data=next;status=unit||(next.connected?status:null);
    link='ok';updated=Date.now();skew=next.now-updated;
    if(!selectedGame()&&data.games.length){
      selected=(trackedGame()||[...data.games].sort((a,b)=>rank(a)-rank(b))[0]).id;
      return refresh();
    }
    const mine=epoch!==data.config.epoch&&data.config.actor===staff?.id;
    if(epoch!==data.config.epoch)$('notice').textContent='';
    epoch=data.config.epoch;
    if(refill||!formDirty)fill();
    // My own pause or free throw switch must not make unsaved edits look outdated.
    else if(mine)formEpoch=epoch;
    if(data.config.mode!=='pause')switching=false;
  }catch(e){
    if(n!==requestId)return;
    link=e.status===401?'signedout':'lost';
    if(!data){data={games:[],history:[],config:{mode:'stop'},connected:false};updated=Date.now()}
  }
  $('connection').textContent={ok:data.connected?'Connected':'Cameras offline',lost:'Reconnecting…',signedout:'Signed out'}[link];
  $('connection').dataset.state=link==='ok'&&data.connected?'ok':'bad';
  draw();
}

// ---- Calibration ----
let profile,savedKey,lensIndex=0,target='Rim center',placed='',cursor,frozen=false;
const skipped=[new Set(),new Set()];
const view=()=>profile.views[lensIndex];
const order=['Rim center','Stripe center','A lane elbow','B lane elbow','A lane baseline','B lane baseline','Baseline center','Center court',
  'A baseline corner','B baseline corner','A half court','B half court','A board lower','B board lower','A board upper','B board upper'];
const single={'Rim center':'center of the rim','Stripe center':'middle of the free throw line','Center court':'middle of the half-court line','Baseline center':'middle of the baseline'};
const paired={'baseline corner':s=>`${s} corner of the court`,'lane baseline':s=>`${s} lane line at the baseline`,'lane elbow':s=>`${s} end of the free throw line`,
  'half court':s=>`${s} end of the half-court line`,'board lower':s=>`lower ${s} corner of the backboard`,'board upper':s=>`upper ${s} corner of the backboard`};
// Facing midcourt from behind the hoop, side A is on the right.
const landmark=key=>single[key]||paired[key.slice(2)]?.(key[0]==='A'?'right':'left')||key;
const landmarks=()=>[...new Set([...order,...Object.keys(status.marks)])].filter(k=>status.marks[k]);
const enough=v=>Object.keys(v.marks).length>=6&&!!v.marks['Rim center'];
// Compare what a person can change. A solved position follows from the marks.
const keyOf=p=>JSON.stringify([p.name||'',p.court,!!p.approved,p.views.map(v=>[Object.entries(v.marks).sort(),v.K,v.D,v.lensError??null,!!v.manual,v.manual?[v.position,v.rotation]:0])]);
const unsaved=()=>!!profile&&keyOf({...profile,name:$('name').value.trim(),approved:$('approved').checked})!==savedKey;
function load(p){
  adopt(p);
  $('name').value=p.name||'';$('approved').checked=!!p.approved;$('preset').value='';
  savedKey=keyOf(profile);
  skipped.forEach(s=>s.clear());
}
function adopt(p){profile=structuredClone(p);court();advance();adjust()}
function advance(){target=landmarks().find(k=>!view().marks[k]&&!skipped[lensIndex].has(k))||''}
// Any new measurement needs another fit and another test on the court.
function stale(views=[view()]){
  for(const v of views){delete v.error;delete v.residuals}
  delete profile.coverage;delete profile.baseline;$('approved').checked=false;
}
function field(parent,label,value,change){
  const node=el('label',label),input=el('input');
  input.type='number';input.step='any';input.value=Number.isFinite(value)?+value.toFixed(5):'';
  input.onchange=()=>{change(+input.value);draw()};
  node.append(input);parent.append(node);
}
const dimensions={length:'Court length',width:'Court width',rim:'Baseline to rim center',height:'Rim height',lane:'Lane width',ft:'Baseline to free throw line',
  arc:'Three-point radius, 0 for none',corner:'Center to corner three, 0 for none',diameter:'Ball diameter'};
function court(){
  $('dimensions').replaceChildren();
  for(const [k,label] of Object.entries(dimensions))field($('dimensions'),label,profile.court[k],n=>{profile.court[k]=n;stale(profile.views)});
}
$('preset').onchange=()=>{
  const sizes={'Youth':[74,42,12,15,8,0,0],'High school':[84,50,12,19,10,19.75,19.75],
    College:[94,50,12,19,10,22.146,21.656],Pro:[94,50,16,19,10,23.75,22]};
  const values=sizes[$('preset').value];
  if(!values)return;
  ['length','width','lane','ft','height','arc','corner'].forEach((k,j)=>profile.court[k]=values[j]);
  stale(profile.views);court();draw();
};
function adjust(){
  const v=view();
  $('params').replaceChildren();
  v.position??=[profile.court.rim-1.5,profile.court.width/2+(1-2*lensIndex)*.223,(profile.court.height||10)+2.5];
  const add=(label,arr,key)=>field($('params'),label,arr[key],n=>{arr[key]=n;stale()});
  ['Turn','Tilt','Roll'].forEach((k,j)=>add(k+' (degrees)',v.rotation,j));
  ['From baseline','Across court','Height'].forEach((k,j)=>add(k+' (ft)',v.position,j));
  ['fx','fy'].forEach((k,j)=>{add('Lens '+k,v.K[j],j);add('Lens '+(j?'cy':'cx'),v.K[j],2)});
  v.D.forEach((_,j)=>add('Lens k'+(j+1),v.D,j));
  $('manual').checked=!!v.manual;
}
$('manual').onchange=()=>{view().manual=$('manual').checked;stale();draw()};
const wrong=v=>Object.entries(v.residuals||{}).filter(([,px])=>px>8).sort((a,b)=>b[1]-a[1]);
const quality=v=>v.error==null?[enough(v)?'Ready to check':`${Object.keys(v.marks).length} of 6 points`]:v.error>=4?['Rough fit','attn']:wrong(v).length?['Check a point','attn']:['Good fit','good'];
const tuned=()=>placed&&view().marks[placed];
// ---- Lining up by itself ----
let eye,finding='',failed='',shownHeight='';
function drawAuto(){
  if(page!=='align')return;
  eye??=lineup($('autoView'));
  const found=status.lined;
  if(!finding&&JSON.stringify(eye.found)!==JSON.stringify(found))eye.show(found);
  // A pair lined up by hand before this keeps its tools open.
  if($('byHand').dataset.set!==String(!!found)){$('byHand').dataset.set=!!found;$('byHand').open=!found&&status.ready}
  $('autoTitle').textContent=finding?'Finding the hoop':failed?'Can’t find the hoop yet':found?'Lined up':'Let it find the hoop';
  $('autoNote').textContent=finding||failed||(found?`${factLine(found)}.`:'The unit looks for the rim and the court lines by itself. It takes about half a minute.');
  $('autoOther').textContent=found&&!finding?otherCamera(found):'';
  $('autoRun').textContent=failed?'Try again':found?'Line up again':'Find the hoop';
  $('autoRun').className=found&&!failed?'btn':'pri';$('autoRun').hidden=!!finding;
  $('autoPlay').hidden=!found||!!finding;
  const height=found&&!finding&&found.height!=='measured'?heightPicker(found):'';
  if(shownHeight!==height){
    shownHeight=height;$('autoHeight').innerHTML=height;
    for(const b of $('autoHeight').querySelectorAll('button'))b.onclick=()=>eye.height(+b.dataset.height).then(refresh).catch(error);
  }
}
$('autoRun').onclick=async()=>{
  failed='';finding='Looking through the cameras';drawAuto();
  try{await eye.run(step=>{finding=step;drawAuto()})}catch(e){failed=e.message}
  finding='';await refresh();
};
function drawProfiles(){
  const active=status.profile,edits=unsaved(),known=!!active.ids||status.ready;
  $('profileState').className='pill '+(edits?'partial':known?'ok':'');
  $('profileState').textContent=edits?'Unsaved changes':known?'Saved':'Not calibrated';
  $('saved').hidden=!status.profiles.length;
  $('saved').firstElementChild.textContent=`Saved profiles (${status.profiles.length})`;
  $('profileNote').textContent=!known?'Nothing is saved for this unit yet. Work through the three steps, then save.':
    status.ready?`${active.name||'This profile'} is in use. The unit goes back to it after a restart.`:`${active.name} was made with different cameras. Line up both cameras again.`;
  const key=JSON.stringify([status.profiles,active.name]);
  if($('profiles').dataset.key===key)return;
  $('profiles').dataset.key=key;
  $('profiles').replaceChildren(...[...status.profiles].sort((a,b)=>(b===active.name)-(a===active.name)||a.localeCompare(b)).map(name=>{
    const row=el('div','','entry');row.dataset.profile=name;row.append(el('b',name));
    if(name===active.name){row.append(el('span','In use','pill ok'));return row}
    const use=el('button','Use','btn'),actions=el('div','','row');
    use.setAttribute('aria-label','Use '+name);
    actions.append(use);
    actions.insertAdjacentHTML('beforeend',moreMenu([{icon:'close',label:'Delete '+name,danger:true}],{name:'More actions for '+name,look:'ghost'}));
    const remove=actions.querySelector('.more-items button');
    use.onclick=()=>attempt(use,async()=>{
      if(unsaved()&&!await ask(`Use ${name}?`,'Your unsaved changes to the current profile are lost.','Use profile'))return;
      load(await calibrate('load',{name}));await refresh();notify('Profile loaded');
    });
    remove.onclick=()=>attempt(remove,async()=>{
      if(!await ask(`Delete ${name}?`,'This cannot be undone.','Delete profile',true))return;
      await calibrate('delete',{name});await refresh();notify('Profile deleted');
    });
    row.append(actions);
    return row;
  }));
}
function drawCalibration(){
  if(!profile||!unsaved()&&savedKey!==keyOf(status.profile))load(status.profile);
  const v=view(),c=profile.court,count=Object.keys(v.marks).length,left=6-count;
  $('lock').disabled=tracking.includes(data.config.mode)||link!=='ok';
  drawProfiles();
  // Number the three steps and point at the next one.
  const good=profile.views.map(v=>v.error!=null&&v.error<4&&!wrong(v).length),steps=[good.every(Boolean),!!profile.coverage,!unsaved()&&status.ready];
  // A later step only counts once the ones before it are done.
  steps.forEach((done,j)=>{steps[j]=done&&(!j||steps[j-1])});
  document.querySelectorAll('#lock .step').forEach((node,j)=>{
    const state=steps[j]?'done':steps.indexOf(false)===j?'now':'';
    if(node.dataset.state===state)return;
    node.dataset.state=state;node.firstElementChild.innerHTML=steps[j]?icon('check')+'<span class="vh">Done</span>':j+1;
  });
  const measured=profile.views.every(v=>v.error!=null);
  $('preview').className=(measured&&!steps[1]?'pri':'btn')+' edit';
  $('save').className=steps[1]?'pri':'btn';
  $('courtSummary').textContent=`Court size: ${c.length} × ${c.width} ft${c.height?`, rim at ${c.height} ft`:''}`;
  // One camera at a time
  segment($('lens'),'Camera',[['0','Camera 1'],['1','Camera 2']],lensIndex,j=>{lensIndex=+j;placed='';cursor=null;frozen=false;advance();adjust();draw()});
  [...$('lens').children].forEach((b,j)=>{
    const [text,tone]=status.cameras[j]?.online?quality(profile.views[j]):['No signal','attn'];
    b.innerHTML=`<span>Camera ${j+1}</span><small class="${tone||''}">${escape(text)}</small>`;
  });
  $('prompt').replaceChildren(...(target?[view().marks[target]?'Mark again: the ':'Tap the ',el('b',landmark(target)),
    left>0?`. ${left} more ${left===1?'point':'points'} to go.`:'. Extra points are optional and improve the fit.']:['Every point in this view is marked or skipped.']));
  $('skip').hidden=!target||!!v.marks[target]||target==='Rim center';$('suggest').hidden=target!=='Rim center';
  $('freeze').textContent=frozen?'Show live picture':'Freeze picture';
  $('pose').disabled=!enough(v);
  $('pose').className=(v.error==null?'pri':'btn')+' edit';
  const off=wrong(v);
  $('fitInfo').className=v.error==null?'muted':v.error<4&&!off.length?'good':'attn';
  $('fitInfo').textContent=v.error==null?enough(v)?'Enough points. Check how well they fit.':count>=5&&!v.marks['Rim center']?'Mark the center of the rim to finish.':'Mark at least six points, spread across the picture.':
    v.error<4?off.length?`Check the ${landmark(off[0][0])}. It is ${off[0][1]} px off, while the average is ${v.error.toFixed(1)}. Mark it again.`:
      `Good fit, ${v.error.toFixed(1)} px off on average. The dashed lines should sit on the painted lines.`:
    `Rough fit, ${v.error.toFixed(1)} px off on average. Automatic posting needs less than 4. ${off.length?'Mark this one again: '+landmark(off[0][0])+'.':'Check the court size and lens.'}`;
  $('tune').hidden=!tuned();
  $('placedName').textContent=placed?capital(landmark(placed)):'';
  // Rebuild only on a change. Replacing a control under a finger would swallow the tap.
  const drawn=JSON.stringify([lensIndex,target,placed,v.marks,v.residuals,[...skipped[lensIndex]],status.marks]);
  if($('marks').dataset.key!==drawn){
    $('marks').dataset.key=drawn;
    const active=document.activeElement?.closest('#marks,#diagram')?.id,key=document.activeElement?.dataset?.mark;
    $('marks').replaceChildren(...landmarks().map(k=>{
      const b=el('button','','mark-row'),px=v.residuals?.[k];b.type='button';b.dataset.mark=k;b.setAttribute('aria-pressed',k===target);
      b.append(el('span',capital(landmark(k))),el('small',v.marks[k]?px==null?'Marked':px>8?`Check, ${px} px off`:`${px} px off`:
        skipped[lensIndex].has(k)?'Skipped':k==='Rim center'?'Required':'Not marked',px>8?'attn':''));
      b.onclick=()=>choosePoint(k);return b;
    }));
    drawDiagram();
    if(active)$(active).querySelector(`[data-mark="${key}"]`)?.focus({preventScroll:true});
  }
  $('markCount').textContent=`All landmarks (${count} marked)`;
  $('lensInfo').textContent=v.lensError==null?'Lens: not measured yet':`Lens: measured, ${v.lensError} px`;
  const n=status.samples[lensIndex]||0;
  $('samples').textContent=n<12?`${n} of 12 pictures captured.`:`${n} pictures captured. Ready to measure.`;
  $('fit').disabled=n<12;$('sample').disabled=$('suggest').disabled=!status.cameras[lensIndex]?.online;
  coverage();gates();redraw();
}
function choosePoint(k){
  skipped[lensIndex].delete(k);
  target=k;placed=view().marks[k]?k:'';cursor=null;draw();
}
// A plan of the watched end, turned the way the camera sees it: hoop at the bottom, right on the right.
function drawDiagram(){
  const v=view(),half=status.marks['Center court']?.[0]||42,rim=status.marks['Rim center'];
  const spots=landmarks().map(k=>{
    const [x,y,z]=status.marks[k];
    // Backboard corners share one spot on a floor plan, so they get a front view of their own.
    return k.includes('board')?[k,67+(rim[1]-y)*2.3,20-(z-rim[2])*2.3]:[k,50-y*25/rim[1],44-x*42/half];
  });
  $('diagram').innerHTML=`<svg viewBox="-3 -1 82 48" role="group" aria-label="Landmarks, hoop at the bottom"><g class="lines"><path d="M0 2h50v42H0ZM19 44V25h12v19M19 25a6 6 0 0 1 12 0M5.25 44v-5.25a19.75 19.75 0 0 1 39.5 0V44M22 40.2h6"/><circle cx="25" cy="38.75" r=".9"/><path d="M60.1 14.25h13.8v8.05H60.1Z"/><circle cx="67" cy="20" r="1.7"/></g>
    <text x="67" y="30">Backboard</text>${spots.map(([k,x,y])=>{
      const state=k===target?'next':v.marks[k]?v.residuals?.[k]>8?'bad':'done':skipped[lensIndex].has(k)?'skip':'';
      return `<g role="button" tabindex="0" data-mark="${escape(k)}" class="spot ${state}" aria-label="${escape(capital(landmark(k)))}${v.marks[k]?', marked':''}"><circle cx="${x}" cy="${y}" r="3.2" class="hit"/><circle cx="${x}" cy="${y}" r="1.5"/></g>`}).join('')}</svg>`;
}
$('diagram').onclick=e=>{const k=e.target.closest('[data-mark]')?.dataset.mark;if(k&&!$('lock').disabled)choosePoint(k)};
$('diagram').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$('diagram').onclick(e)}};
click('skip',()=>{skipped[lensIndex].add(target);cursor=null;placed='';advance()});
// Canvas cannot read light-dark() variables, so resolve them for the current theme.
const probe=el('i');probe.hidden=true;document.body.append(probe);
const paint=color=>{probe.style.color=color.includes('(')?color:`var(--${color})`;return getComputedStyle(probe).color};
// Same fisheye model as device/geometry.py, so the drawn lines show the real fit.
function project(v,point){
  const {cos,sin}=Math,[yaw,pitch,roll]=v.rotation.map(a=>a*Math.PI/180);
  const f=[cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),-sin(pitch)],r=[sin(yaw),-cos(yaw),0];
  const d=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]];
  const along=axis=>axis.reduce((sum,n,i)=>sum+n*(point[i]-v.position[i]),0);
  const x=along(r.map((n,i)=>n*cos(roll)+d[i]*sin(roll))),y=along(d.map((n,i)=>n*cos(roll)-r[i]*sin(roll))),z=along(f);
  if(z<=0)return null;
  const radius=Math.hypot(x,y),t=Math.atan2(radius,z);
  const scale=radius<1e-9?0:v.D.reduce((sum,k,i)=>sum+k*t**(2*i+3),t)/radius;
  return [v.K[0][0]*scale*x+v.K[0][2],v.K[1][1]*scale*y+v.K[1][2]];
}
function courtLines(c){
  const mid=c.width/2,near=mid-c.lane/2,far=mid+c.lane/2,half=c.length/2;
  const line=(a,b)=>Array.from({length:41},(_,i)=>a.map((n,j)=>n+(b[j]-n)*i/40));
  return [line([0,0,0],[0,c.width,0]),line([0,0,0],[half,0,0]),line([0,c.width,0],[half,c.width,0]),line([half,0,0],[half,c.width,0]),
    line([0,near,0],[c.ft,near,0]),line([0,far,0],[c.ft,far,0]),line([c.ft,near,0],[c.ft,far,0]),
    Array.from({length:49},(_,i)=>[c.rim+.75*Math.cos(i*Math.PI/24),mid+.75*Math.sin(i*Math.PI/24),c.height])];
}
function redraw(){
  if(!profile||page!=='align')return;
  const canvas=$('editor'),ctx=canvas.getContext('2d'),v=view(),scale=960/(canvas.clientWidth||960),source=$('stream'+lensIndex);
  ctx.drawImage(source,0,0);
  if(v.error!=null){
    ctx.strokeStyle='white';ctx.lineWidth=2*scale;ctx.setLineDash([6*scale,4*scale]);
    for(const line of courtLines(profile.court)){
      ctx.beginPath();
      let pen=false;
      for(const point of line){const at=project(v,point);if(at)ctx[pen?'lineTo':'moveTo'](...at);pen=!!at}
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  const brand=paint('brand');
  function dot([x,y],chosen){
    ctx.lineWidth=2*scale;ctx.strokeStyle='white';ctx.fillStyle=brand;
    ctx.beginPath();ctx.arc(x,y,(chosen?9:5)*scale,0,7);if(!chosen)ctx.fill();ctx.stroke();
    if(!chosen)return;
    ctx.strokeStyle=brand;ctx.beginPath();
    for(const [a,b] of [[1,0],[0,1]]){ctx.moveTo(x-15*scale*a,y-15*scale*b);ctx.lineTo(x+15*scale*a,y+15*scale*b)}
    ctx.stroke();
  }
  for(const [key,point] of Object.entries(v.marks))dot(point,!cursor&&key===placed);
  if(cursor)dot(cursor,true);
  const at=tuned();
  if(!at)return;
  const zoom=$('loupe').getContext('2d');
  zoom.fillStyle=paint('stadium');zoom.fillRect(0,0,264,264);
  zoom.drawImage(source,at[0]-33,at[1]-33,66,66,0,0,264,264);
  zoom.strokeStyle=brand;zoom.lineWidth=2;zoom.beginPath();
  zoom.moveTo(132,0);zoom.lineTo(132,264);zoom.moveTo(0,132);zoom.lineTo(264,132);zoom.stroke();
}
function mark(point,key=target){
  if($('lock').disabled)return;
  if(!key)return notify('Choose a point in the diagram first');
  view().marks[key]=point.map((n,i)=>Math.min(i?719:959,Math.max(0,n)));
  placed=key;cursor=null;stale();advance();draw();
}
$('editor').onclick=e=>{
  const r=$('editor').getBoundingClientRect();
  mark([(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*720/r.height]);
};
$('editor').onkeydown=e=>{
  if(e.key==='Enter'&&cursor)return mark(cursor);
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();cursor??=[...(view().marks[target]||[480,360])];
  const j=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;
  cursor[j]=Math.min(j?719:959,Math.max(0,cursor[j]+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)*(e.shiftKey?10:1)));redraw();
};
for(const b of document.querySelectorAll('[data-nudge]'))b.onclick=()=>{
  const at=tuned(),[x,y]=b.dataset.nudge.split(',').map(Number);
  if(at)mark([at[0]+x,at[1]+y],placed);
};
click('freeze',()=>{frozen=!frozen});
click('undo',()=>{delete view().marks[placed];target=placed;placed='';stale()});
const calibrate=(action,p={})=>call('calibrate',{action,i:lensIndex,...p});
click('suggest',async()=>{mark((await calibrate('hint')).point,'Rim center');notify('Check that the point sits in the middle of the rim')});
click('sample',async()=>{status.samples[lensIndex]=(await calibrate('sample')).count;notify('Picture captured')});
click('clear',async()=>{status.samples[lensIndex]=(await calibrate('clear')).count});
click('fit',async()=>{profile.views[lensIndex]=await calibrate('lens',{view:view()});stale();adjust();notify('Lens measured')});
click('pose',async()=>{
  const j=lensIndex,solved=await calibrate('pose',{view:view(),court:profile.court});
  stale([]);profile.views[j]=solved;adjust();
  if(profile.views[1-j].error==null)notify(`Camera ${j+1} checked`,`Line up camera ${2-j}`,()=>{$('lens').children[1-j].click();$('heading').scrollIntoView()});
  else notify(`Camera ${j+1} checked`);
});
async function solveBoth(action){
  const short=profile.views.findIndex(v=>!enough(v));
  if(short>=0){lensIndex=short;placed='';advance();adjust();throw Error(`Camera ${short+1} needs the rim and at least five other points.`)}
  const wanted=$('approved').checked;
  const result=await calibrate(action,{name:$('name').value.trim(),views:profile.views,court:profile.court,approved:wanted});
  if(wanted&&!result.approved)error(Error(`The cameras measure ${result.baseline} mm apart. They should be 75 to 210 mm apart, so the test on this court was not accepted. Check the landmarks.`));
  return result;
}
click('preview',async()=>{adopt(await solveBoth('preview'));notify('Alignment calculated')});
click('save',async()=>{
  const name=$('name').value.trim();
  if(!name){$('name').focus();throw Error('Name the profile first, such as Court 1.')}
  if(name!==status.profile.name&&status.profiles.includes(name)&&!await ask(`Replace ${name}?`,'A profile with this name is already saved. The new one takes its place.','Replace profile'))return;
  load(await solveBoth('save'));await refresh();notify('Profile saved');
});
$('name').oninput=$('approved').onchange=()=>draw();
addEventListener('beforeunload',e=>{if(status&&unsaved())e.preventDefault()});
function coverage(){
  const canvas=$('map'),grid=profile.coverage,ink=paint('ink');
  const key=JSON.stringify([profile.court,grid?.map(v=>v.join('')),profile.baseline,profile.views.map(v=>v.fov),ink]);
  if(canvas.dataset.key===key)return;
  canvas.dataset.key=key;
  canvas.hidden=!grid;
  $('fitReport').textContent=profile.baseline?`Cameras are ${profile.baseline} mm apart. ${profile.views.map((v,j)=>v.fov?`Camera ${j+1} sees ${v.fov.map(Math.round).join('° by ')}°. `:'').join('')}Estimated, not measured on the floor.`:'';
  if(!grid){$('coverage').innerHTML='<p class="muted">Line up both cameras, then check them together to see how much of the floor they cover.</p>';return}
  const ctx=canvas.getContext('2d'),w=1000/51,h=840/49,c=profile.court,count=[0,0,0,0],one='color-mix(in srgb,var(--mut) 50%,var(--card))',tone=['bg',one,one,'color-mix(in srgb,var(--ok) 70%,var(--card))'].map(paint),cut=paint('card');
  ctx.clearRect(0,0,1000,840);
  for(let n=0;n<49*51;n++){
    const k=grid[0][n]+2*grid[1][n],x=1000-(Math.floor(n/49)+1)*w,y=840-(n%49+1)*h;
    count[k]++;
    ctx.fillStyle=tone[k];ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w)+1,Math.ceil(h)+1);
    if(k===1||k===2){ctx.strokeStyle=cut;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(k===1?x:x+w,y);ctx.lineTo(k===1?x+w:x,y+h);ctx.stroke()}
  }
  const across=y=>1000*(1-y/c.width),down=x=>840*(1-2*x/c.length),mid=c.width/2;
  ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(2,2,996,836);
  ctx.strokeRect(across(mid+c.lane/2),down(c.ft),1000*c.lane/c.width,840-down(c.ft));
  ctx.beginPath();ctx.arc(across(mid),down(c.rim),14,0,7);ctx.stroke();
  $('coverage').innerHTML=[['both','Both cameras',3],['one','Camera 1 only',1],['two','Camera 2 only',2],['unseen','Not seen',0]].map(([cls,label,k])=>
    `<div class="entry"><span><i class="swatch ${cls}"></i>${label}</span><b>${Math.round(100*count[k]/2499)}%</b></div>`).join('');
}
// Practice cameras are generated, so their mount never counts as tested on a court.
// Remember the answer, so the label stays when the camera service stops answering.
let practice=false;
const simulated=()=>practice=status?status.version==='Simulation':practice;
function gates(){
  const each=(key,none,text)=>profile.views.every(x=>x[key]==null)?none:profile.views.map(x=>x[key]==null?none:text(x[key])).join(', ');
  const v=profile.views,online=status.cameras.filter(c=>c.online),under=(key,limit)=>v.every(x=>x[key]!=null&&x[key]<limit),apart=profile.baseline;
  rows($('gates'),[['Both cameras on and in step',online.length===2&&online.every(c=>c.synchronized),online.length<2?`${online.length} of 2 on`:'Not in step'],
    ['Both lenses measured, under 2 px',under('lensError',2),each('lensError','not measured',n=>n+' px')],
    ['Both cameras fit, under 4 px',under('error',4),each('error','not checked',n=>n.toFixed(1)+' px')],
    ['Cameras 75 to 210 mm apart',apart>75&&apart<210,apart?apart+' mm':'Not checked'],
    ['Tested with real shots on this court',!simulated()&&$('approved').checked,simulated()?'Simulated':'Not yet']]
    .map(([label,ok,text])=>[label,ok?'Done':capital(text),ok?'good':'']));
  $('approved').closest('label').hidden=simulated();
}

// ---- Diagnostics ----
const known=(v,unit='')=>v==null?'Not measured':v+unit;
// One plain answer: does it work, and if not, what to do.
function verdict(errors){
  const s=status,lost=s?[0,1].filter(j=>!s.cameras[j]?.online):[],busy=tracking.includes(data.config.mode);
  const restart=organizer()&&!busy&&{go:'Restart camera service',run:()=>$('restart').click()};
  const last=!organizer()?'ask an organizer to restart the camera service.':busy?'pause tracking, then restart the camera service.':'restart the camera service.';
  if(link!=='ok')return {bad:true,title:'This page is not connected',note:`The details below are from ${clock(updated)}.`};
  if(!data.connected||!s)return {bad:true,title:'The camera service is not answering',note:'Check that the unit has power. This page reconnects by itself.'};
  if(lost.length)return {bad:true,title:lost.length===2?'Both cameras have no signal':`Camera ${lost[0]+1} has no signal`,note:`Check ${lost.length===2?'the cables. If they stay off':'its cable. If it stays off'}, ${last}`,...restart};
  if(!s.cameras.every(c=>c.synchronized))return {bad:true,title:'The cameras are not in step',note:`Shots wait for review until they are. If this lasts, ${last}`,...restart};
  if(s.temperature>=80)return {bad:true,title:'The unit is too hot',note:`It is at ${Math.round(s.temperature)} °C. Make sure nothing covers it.`};
  if(s.pending>5)return {bad:true,title:'Shots are slow to arrive',note:`${s.pending} shots are waiting to reach Fieldhouse.`};
  if(data.rejected?.count&&data.now-data.rejected.at<12*3600000)return {bad:true,title:'Check the score by hand',note:`The cameras sent ${data.rejected.count} unreadable ${data.rejected.count===1?'detection':'detections'}.`};
  const note='Both cameras are on and in step.'+(errors?` ${errors===1?'One recent error is':errors+' recent errors are'} listed below.`:'');
  if(!s.ready)return {title:'Working, but not calibrated',note,...organizer()&&{go:'Calibrate cameras',run:()=>show('align')}};
  return {ok:true,title:'Everything is working',note};
}
function drawVerdict(errors){
  const v=verdict(errors),kind=v.ok?'ok':v.bad?'bad':'';
  if($('verdictMark').dataset.kind!==kind){$('verdictMark').dataset.kind=kind;$('verdictMark').className='big '+kind;$('verdictMark').innerHTML=icon(v.ok?'check':v.bad?'close':'scan')}
  for(const [id,text] of [['verdict',v.title],['verdictNote',v.note]])if($(id).textContent!==text)$(id).textContent=text;
  $('verdictGo').hidden=!v.go;$('verdictGo').textContent=v.go||'';$('verdictGo').onclick=v.run||null;
}
function drawDiagnostics(){
  const s=status,lost=data.rejected?.count&&data.now-data.rejected.at<12*3600000;
  rows($('deliveryRows'),[['Camera service',data.connected?'Connected':'Offline',data.connected?'good':'attn'],
    ...(s?[['Shots waiting to reach Fieldhouse',s.pending,s.pending>5?'attn':'']]:[]),['Shots waiting for review',pendingShots().length],
    ...(lost?[['Unreadable detections skipped',data.rejected.count+'. Check the score by hand.','attn']]:[])]);
  const logs=[data.error,...(s?.errors||[]),...(s?.cameras||[]).map((c,j)=>c.error&&`Camera ${j+1}: ${c.error}`)].filter(Boolean);
  const key=logs.join('\n');
  if($('logs').dataset.key!==key){$('logs').dataset.key=key;$('logs').replaceChildren(...logs.map(text=>el('p',text)))}
  $('errors').hidden=!logs.length;$('errors').firstElementChild.textContent=`Recent errors (${logs.length})`;
  const busy=tracking.includes(data.config.mode);
  for(const id of ['benchmark','restart']){
    $(id).disabled=busy||!s||s.benchmarking;
    $(id).querySelector('small').hidden=!busy;
  }
  $('benchmark').querySelector('span').firstChild.data=s?.benchmarking?'Testing…':'Test processing for 60 s';
  drawVerdict(logs.length);
  if(!s){for(const id of ['cameraRows','deviceRows'])rows($(id),[['Status','No reply from the camera service','attn']]);return}
  // Zeros on a resting unit look like a fault.
  const working=busy||s.benchmarking,idle='Idle';
  const measured=s.cameras.filter(c=>c.exposure);
  rows($('cameraRows'),[...[0,1].map(j=>{
    const c=s.cameras[j];
    $('cam'+j).textContent=c?.online?`${c.fps} fps`:'No signal';
    return [`Camera ${j+1}`,c?.online?`${c.fps} fps, ${c.synchronized?'in step':'not in step'}`:c?'No signal':'Not connected',c?.online&&c.synchronized?'good':'attn'];
  }),['Calibration',s.ready?s.profile.name||'Loaded':'Not calibrated',s.ready?'good':''],
    ['Pictures processed per second',working?s.cameras.map(c=>c.processing).join(' and ')||'Not measured':idle],
    ['Time between the two pictures',known(s.skew,' ms')],['Delay from picture to result',known(s.latency,' ms')],
    ...measured.map(c=>[`Camera ${s.cameras.indexOf(c)+1} exposure`,`${(c.exposure/1000).toFixed(1)} ms, ${c.gain}× gain`])]);
  rows($('deviceRows'),[['Processor use',known(s.cpu,'%')],['Memory use',known(s.memory,'%')],
    ['Temperature',known(s.temperature==null?null:Math.round(s.temperature),' °C'),s.temperature>=80?'attn':''],
    ['Player detection',!s.model?'Not available':working?s.inferences+' per second':idle],['Jersey numbers read',working?(s.jerseyReads||0)+' per second':idle],
    ['Network',s.wifi?'Wi-Fi: '+s.wifi:s.network.join(', ')||'None'],['Software',s.version||'Unknown']]);
}
click('restart',async()=>{if(await ask('Restart both cameras?','They come back in about a minute.','Restart cameras')){await call('restart');notify('Restarting the cameras')}});
click('benchmark',async()=>{await call('benchmark');notify('Testing for 60 seconds. Watch the numbers here.')});
async function feed(j){
  const canvas=$('stream'+j),ctx=canvas.getContext('2d');
  while(true){
    if(!document.hidden&&((page==='health'&&$('cameraPreview').open)||(page==='align'&&j===lensIndex&&!frozen))){
      try{
        if(!status?.cameras[j]?.online)throw Error();
        const image=await call('frame',{i:j,overlay:page==='health'&&$('overlay').checked});
        if(page!=='align'||!frozen)ctx.drawImage(image,0,0);
        image.close();
      }catch{
        ctx.clearRect(0,0,960,720);ctx.fillStyle=paint('stadium');ctx.fillRect(0,0,960,720);
        ctx.fillStyle='white';ctx.textAlign='center';ctx.font='600 40px Inter, sans-serif';ctx.fillText('No picture from camera '+(j+1),480,350);
        ctx.font='32px Inter, sans-serif';ctx.fillText('Check its cable and the camera service.',480,405);
      }
      if(page==='align'&&j===lensIndex)redraw();
    }
    await sleep(140);
  }
}
async function init(){
  for(let j=0;j<2;j++)$('feeds').insertAdjacentHTML('beforeend',`<figure><canvas width="960" height="720" id="stream${j}" aria-label="Camera ${j+1}"></canvas><figcaption>Camera ${j+1}<span class="muted" id="cam${j}"></span></figcaption></figure>`);
  await refresh();
  const start=pageFromHash();
  if(start!=='live')show(start,{record:false});else enter(document.querySelector('main'),page);
  if(location.hash==='#add'&&organizer())devices.add().catch(error);
  feed(0);feed(1);
  // One request at a time. On a slow network overlapping polls would each be thrown away as outdated.
  while(true){
    await sleep(link==='signedout'?6000:1600);
    if(!document.hidden)await refresh();
  }
}
init().catch(error);

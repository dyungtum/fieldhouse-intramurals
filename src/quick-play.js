// Quick play: start shooting in one tap, at home or at the gym. No account, league or schedule needed.
// On a court unit its cameras count the shots and the unit keeps the sessions. Anywhere else a person taps
// make or miss, the sessions stay in this browser, and a demo camera can show how it feels.
import {arena,fly,homeCourt,live,tapped,wake} from './arena.js';
import {ask,escape,sheet} from './dialog.js';
import {describe as describeShot,rimMap,shotDistance} from './gamecast.js';
import {icon} from './identity.js';
import {moreMenu} from './menu.js';
import {calm,enter,slide,tick} from './motion.js';
import {boxScore,byImpact,champion,championName,change,counted,create,current,fromCamera,kinds,lineup,mine,open,over,personName,places,roster,roundName,score,settings,settled,sideOf,standings,summary,tally,team,upNext,valueAt,waiting,winner,zone} from './play.js';
import {hasInvitation,takeInvitation,linkedProfile,profileCall,profileStore,profileSite} from './player-profile.js';
import {unitArt} from './setup.js';
import {wifiSetup} from './wifi.js';

const storeKey='fieldhouse-quick',setupKey='fieldhouse-quick-setup';
const unitAddress='https://basketball.local:8443/?play=1';
const recall=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const keep=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
// A link can open setup or start something by itself, once.
let linked=new URLSearchParams(globalThis.location?.search).get('play');
// “Ann & Player 2” breaks between people, never inside a short name.
const pair=names=>names.split(' & ').map(n=>escape(n.length<13?n.replaceAll(' ','\u00a0'):n)).join(' &amp; ');
const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;

/* ---------- where sessions live ---------- */
function browserStore(){
  const all=()=>recall(storeKey,[]);
  const write=list=>{
    if(keep(storeKey,list.slice(0,60)))return;
    // Ball tracks take the most room. Older sessions give theirs up first.
    if(!keep(storeKey,list.slice(0,60).map((s,i)=>i?{...s,shots:s.shots.map(({trace,contact,...e})=>e)}:s)))
      throw Error('This browser is out of storage. Delete a few old sessions.');
  };
  const put=s=>{write([s,...all().filter(x=>x.id!==s.id)]);return s};
  const get=id=>{const s=all().find(x=>x.id===id);if(!s)throw Error('This session was deleted.');return s};
  return {remote:false,
    list:async()=>({sessions:all(),unit:null}),
    get:async id=>({session:get(id)}),
    create:async input=>put(create({...input,id:crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),at:new Date().toISOString()})),
    change:async(id,command)=>put(change(get(id),{at:new Date().toISOString(),...command})),
    remove:async id=>write(all().filter(s=>s.id!==id)),
    tracks:async id=>counted(get(id)).filter(e=>e.trace)};
}
function unitStore(){
  async function call(action,input={}){
    let response;
    try{response=await fetch('/api/play/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(8000)})}
    catch{throw Object.assign(Error('Can’t reach the court unit. Check the Wi-Fi.'),{offline:true})}
    const value=await response.json().catch(()=>({}));
    if(!response.ok)throw Object.assign(Error(value.error||'That didn’t work. Try again.'),{status:response.status});
    return value;
  }
  return {remote:true,call,
    list:()=>call('list'),get:(id,version)=>call('get',{id,version}),
    create:async session=>(await call('create',{session})).session,
    change:async(id,command)=>(await call('change',{id,command})).session,
    remove:id=>call('delete',{id}),tracks:async id=>(await call('replay',{id})).shots};
}

// Each way to play, shown on the court it uses. A picture only: the dots are not shots.
const scenery=options=>arena(options).replace('role="img"','').replace('<svg','<svg preserveAspectRatio="xMidYMid slice"');
const dot=(side,x,y)=>({side,made:true,value:2,spot:{x,y},basket:side==='away'?'right':'left'});
const modeArt={
  free:scenery({kind:'half',spot:{x:19,y:25}}),
  game:scenery({kind:'full',shots:[dot('home',21,17),dot('home',30,36),dot('away',74,18),dot('away',66,36)]}),
  cup:`<svg class="qp-bracket" viewBox="0 0 300 150" preserveAspectRatio="xMidYMid meet"><path d="M58 30h38v26h38M58 82h38V56M242 30h-38v26h-38M242 82h-38V56M150 56v28"/><path class="won" d="M58 30h38v26h54v28"/>
    ${[[24,20],[24,72],[242,20],[242,72]].map(([x,y],i)=>`<rect x="${x}" y="${y}" width="34" height="20" rx="6"${i?'':' class="won"'}/>`).join('')}<g transform="translate(126 84) scale(2)">${icon('trophy').replace(/<\/?svg[^>]*>/g,'')}</g></svg>`,
};

export function quickPlay({hosted=false,unit:hasUnit=false,staff=()=>false,toast,navigate}){
  let root,store,view={id:null},session=null,sessions=[],unit=null,camera=false,problem='',spot={x:17,y:25},all=false,busy=false;
  let showFloor=false,drawn='',latestKey='',pending=null,turnOf=0,lock=null,demo,seen=[];
  let profileName='',historyFilter='all';
  const skipped=new Set();
  const setup=recall(setupKey,{}),openFolds=new Set(),started=new Set();
  const remember=patch=>{Object.assign(setup,patch);keep(setupKey,setup)};
  const demoOn=()=>!store.remote&&!store.cloud&&setup.demo===true;
  const watching=()=>store.remote?camera:demoOn();
  const attempt=async run=>{try{problem='';return await run()}catch(e){toast(e.message)}};

  /* ---------- words ---------- */
  const person=personName;
  const gameOf=(s,e)=>s.games.find(g=>g.id===e.game);
  const isGame=s=>!!s.games;
  function shotText(s,e){
    if(!isGame(s))return describeShot({...e,type:'shot'});
    const name=person(s,e.by)||e.side&&team(s,sideOf(s,gameOf(s,e)[e.side]))?.name;
    return e.made?`${name} +${e.value}`:name?name+' missed':'Missed shot';
  }
  function facts(s,e){
    const feet=e.spot&&e.value!==1||isGame(s)&&e.spot?shotDistance({...e,court:e.court||homeCourt}):null;
    return [!isGame(s)&&s.players.length>1&&person(s,e.by),e.assist&&'Assist '+person(s,e.assist),e.block&&'Blocked by '+person(s,e.block),e.rebound&&'Rebound '+person(s,e.rebound),feet!=null&&Math.round(feet)+' ft',e.sector&&!e.made&&e.sector+' rim, estimated',
      e.source==='camera'&&(e.fixed?'Confirmed by you':'Camera')].filter(Boolean).join(' · ');
  }
  const simulated=s=>s.shots.some(e=>e.source==='demo');
  const heading=s=>s.kind==='game'||s.kind==='cup'&&current(s)?`${s.size} on ${s.size}`:kinds[s.kind].name;
  const when=at=>{const d=new Date(at),today=new Date().toDateString()===d.toDateString();
    return today?d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):d.toLocaleDateString([],{month:'short',day:'numeric'})};

  /* ---------- the first screen ---------- */
  function unitState(){
    if(!store.remote)return demoOn()?['Demo camera','on']:null;
    if(!unit)return ['Checking…',''];
    if(!unit.connected||!unit.online)return ['Cameras offline','bad'];
    if(unit.busy)return ['Cameras in use','busy'];
    if(unit.dark)return ['Too dark to count','busy'];
    return unit.ready?[unit.simulated?'Simulated cameras':'Cameras ready','on']:['Line up cameras','busy'];
  }
  function homeScreen(){
    const cameras=unitState(),going=sessions.filter(s=>!s.ended&&!over(s)&&s.shots.length),now=going[0];
    const mode=(kind,hint)=>`<button type="button" class="qp-mode" data-qp="setup" data-kind="${kind}"><span class="qp-art" aria-hidden="true">${modeArt[kind]}</span><span><b>${kinds[kind].name}</b><small>${hint}</small></span></button>`;
    const past=s=>{
      const stats=!isGame(s)&&tally(settled(s)),tracks=s.shots.filter(e=>!e.removed&&(e.trace||e.tracked)).length;
      const context=s.reviewed||s.review?'Camera review':s.inProgress?'Court snapshot':going.includes(s)?'In progress':s.archive?'Court unit':'';
      const date=new Date(s.at).toLocaleDateString([],{month:'short',day:'numeric'});
      const detail=[date,context,simulated(s)?'Demo':''].filter(Boolean).join(' · ');
      return `<li><button type="button" class="row-open" data-qp="open" data-id="${escape(s.id)}" aria-label="Open ${kinds[s.kind].name}, ${escape(summary(s))}, ${escape(detail)}"></button>
        <span class="qp-line"><span class="qp-kind-icon">${icon(kinds[s.kind].icon)}</span><span><span class="who-name">${kinds[s.kind].name}</span><span class="sub-line">${escape(detail)}</span></span></span>
        <span class="row-end">${tracks?`<span class="qp-reel" aria-label="${plural(tracks,'replay')}">${icon('play')}3D</span>`:''}
          ${stats?`<span class="qp-record"><b>${stats.makes}/${stats.attempts}</b><small>${stats.pct==null?'–':stats.pct+'%'}</small></span>`:`<span class="qp-match">${escape(summary(s))}</span>`}${icon('right','go')}</span></li>`;
    };
    const available=sessions.filter(s=>s!==now&&s.shots.length);
    const list=available.filter(s=>historyFilter==='all'||(historyFilter==='shots'?!isGame(s):isGame(s))),shown=list.slice(0,all?100:4);
    const history=available.length?`<section class="block qp-history"><header class="block-head"><h2>Past sessions</h2>
      ${available.length>4?`<button type="button" class="ghost see-all" data-qp="all">${all?'Show less':'Show all'}</button>`:''}</header>
      ${all&&available.some(isGame)&&available.some(s=>!isGame(s))?`<div class="seg" role="group" aria-label="Session type">${[['all','All'],['shots','Shooting'],['games','Games']].map(([filter,name])=>`<button data-qp="filter" data-filter="${filter}" aria-pressed="${filter===historyFilter}">${name}</button>`).join('')}</div>`:''}
      <ul class="rows card">${shown.map(past).join('')}</ul></section>`:'';
    // The floor shows the last real shoot around, so the first thing you see is your own shots.
    const before=available.find(s=>!isGame(s)&&!s.inProgress&&settled(s).length&&!simulated(s)),t=before&&tally(settled(before));
    const featured=store.cloud&&before?.shots.some(e=>e.tracked||e.trace);
    const lastSet=t?`${kinds[before.kind].name} · ${t.makes} of ${t.attempts} made`:'Start a session or play with friends';
    const floor=before?.kind==='shoot'?stageShots({...before,turn:null}).slice(-30):[];
    return `<div class="gd-heading"><h1 class="vh" tabindex="-1">Quick play</h1></div>
      <section class="qp-hero" aria-labelledby="qp-shoot"><div class="qp-hero-in">${arena({kind:'half',shots:floor,court:floor.findLast?.(e=>e.court)?.court||homeCourt,name:floor.length?'Your last shoot around':'A basket from half court',describe:e=>shotText(before,e)}).replace('<svg','<svg preserveAspectRatio="xMidYMax slice"')}
        ${featured?`<canvas class="qp-feature" width="1024" height="570" data-session="${escape(before.id)}" aria-hidden="true"></canvas>`:''}
        <div class="qp-hero-text"><div><h2 id="qp-shoot">${store.cloud?escape(profileName||'My court'):'Shoot around'}</h2>
          ${before?`<button class="qp-last-set" data-qp="${featured?'lastReel':'open'}" data-id="${escape(before.id)}">${featured?icon('play')+'Replay last session':'Last time · '+escape(lastSet)} ${icon('right')}</button>`:`<p>${lastSet}</p>`}</div><div class="qp-starts"><button type="button" class="pri" data-qp="start" data-kind="shoot">Start shooting</button><button type="button" class="btn" data-qp="start" data-kind="free">${setup.free?.goal===0?'Free throws':(setup.free?.goal||10)+' free throws'}</button></div></div>
        ${cameras?`<button type="button" class="btn qp-unit ${cameras[1]}" data-qp="connect"><i></i>${cameras[0]}</button>`:''}</div></section>
      <div class="qp-side-by" data-stagger>${now?`<button type="button" class="qp-going" data-qp="open" data-id="${escape(now.id)}">${icon(kinds[now.kind].icon)}<span><small>Keep going · ${kinds[now.kind].name}${simulated(now)?' · Demo':''}</small><b>${escape(summary(now))}</b></span>${icon('right','go')}</button>`:''}
      ${history}<section class="block"><header class="block-head"><h2>More ways to play</h2></header><div class="qp-modes">${mode('game','1v1 to 5v5')}${mode('cup','3 to 8 players or teams')}${mode('free','5 to 50 shots each')}
      ${cameras||store.cloud?'':`<button type="button" class="qp-mode qp-meet" data-qp="connect"><span class="qp-art" data-scene="done" aria-hidden="true">${unitArt}</span><span><b>Let the cameras count</b><small>Connect your court unit</small></span></button>`}</div></section>
      </div>`;
  }

  // A single frame from this player's last recorded set. Leave the regular
  // court in place when WebGL isn't available.
  async function cover(canvas){
    let scene;
    try{
      const [shots,{createScene},{replayTrack}]=await Promise.all([
        store.tracks(canvas.dataset.session),import('./replay-scene.js'),import('./replay-track.js')]);
      if(!canvas.isConnected)return;
      const tracks=shots.map(e=>replayTrack({...e,type:'shot'}));
      const track=tracks.find(t=>t?.rimVisible)||tracks.find(Boolean);
      if(!track)return;
      const gl=document.createElement('canvas');
      scene=createScene(gl);scene.load(track);
      scene.paint({view:track.rimVisible?'rim':'wide',ms:track.focus,size:canvas.width,
        aspect:canvas.width/canvas.height,safe:{top:.08,bottom:.19,left:.12,right:.02}});
      canvas.getContext('2d').drawImage(gl,0,0);
      canvas.classList.add('ready');
    }catch{/* A still image is optional. */}finally{scene?.dispose()}
  }

  /* ---------- a session ---------- */
  function head(s){
    const live=!s.ended&&!over(s),cam=!store.cloud&&(store.remote?hasUnit:true);
    const items=[cam&&live&&{label:watching()?'Turn the camera off':store.remote?'Use the cameras':'Use the demo camera',hint:watching()?'Then tap shots in by hand':'',icon:'camera',attrs:{'data-qp':'camera'}},
      s.players&&live&&{label:'Add a shooter',icon:'plus',attrs:{'data-qp':'player'}},{label:'Change names',icon:'pencil',attrs:{'data-qp':'names'}},
      s.ended&&!over(s)&&{label:'Keep going',icon:'play',attrs:{'data-qp':'resume'}},'-',{label:'Delete session',icon:'close',danger:true,attrs:{'data-qp':'delete'}}];
    return `<button type="button" class="ghost qp-back" data-qp="home" aria-label="Back to Quick play">${icon('right')}</button><h1>${heading(s)}</h1>
      ${live?'<button type="button" class="btn" data-qp="end">Finish</button>':''}${s.archive?'<span class="pill">Court unit</span>':s.review?'<span class="pill">Private review</span>':moreMenu(items,{name:'More for this session'})}`;
  }
  const badge=s=>{
    const demoShots=demoOn()&&open(s)||s.shots.some(e=>e.source==='demo');
    if(demoShots)return '<span class="qp-tag sim">Demo camera · simulated shots</span>';
    if(store.remote&&camera)return `<span class="qp-tag on"><i></i>${unit?.simulated?'Simulated cameras':'Cameras counting'}</span>`;
    return '';
  };
  function counts(s){
    const list=s.players.length>1?mine(s,s.turn):settled(s),t=tally(list),free=s.kind==='free';
    const dots=free&&s.goal?`<div class="qp-dots" role="img" aria-label="${t.makes} made, ${t.attempts-t.makes} missed, ${s.goal-t.attempts} left" style="--n:${Math.min(s.goal,25)}">${Array.from({length:s.goal},(_,i)=>`<i class="${list[i]?list[i].made?'made':'miss':''}"></i>`).join('')}</div>`:'';
    return `<div class="qp-count"><p class="qp-big" aria-label="${t.makes} made in ${t.attempts} attempts" data-tick="${t.makes}/${t.attempts}"><strong>${t.makes}</strong><span>/${t.attempts}</span></p>
      <dl><div><dt>Accuracy</dt><dd>${t.pct==null?'–':t.pct+'%'}</dd></div>${open(s)?`<div><dt>Streak</dt><dd>${t.streak}</dd></div>`:''}<div><dt>Best streak</dt><dd>${t.best}</dd></div></dl></div>${dots}`;
  }
  function people(s){
    if(!s.players||s.players.length<2)return '';
    return `<div class="seg qp-people" role="group" aria-label="Who is shooting">${s.players.map(p=>{
      const t=tally(mine(s,p.id));return `<button type="button" data-qp="turn" data-id="${p.id}" aria-pressed="${p.id===s.turn}">${escape(p.name)}<small>${t.makes}/${t.attempts}</small></button>`}).join('')}</div>`;
  }
  function versus(s,g){
    const total=score(s,g),won=winner(s,g),name=side=>team(s,sideOf(s,g[side]))?.name||'';
    const side=key=>`<div class="qp-team ${key}${won&&won!==sideOf(s,g[key])?' lost':''}"><b>${pair(name(key))}</b><strong data-tick="${total[key]}">${total[key]}</strong></div>`;
    return `<div class="qp-versus">${side('home')}<p>${s.kind==='cup'?`<em>${roundName(g)}</em>`:''}<span>First to <b>${s.to}</b></span>${s.byTwo?'<span>Win by 2</span>':''}</p>${side('away')}</div>`;
  }
  function board(s){
    const g=isGame(s)?current(s):null;
    if(isGame(s)&&!g)return '';
    return `${badge(s)}${g?versus(s,g):people(s)+counts(s)}`;
  }
  const stageShots=s=>{
    const g=isGame(s)?current(s):null;
    let list=counted(s).filter(e=>e.spot&&e.made!==null&&(!g||e.game===g.id));
    if(s.players?.length>1)list=list.filter(e=>e.by===s.turn||e===list.at(-1));
    return list.map(e=>({...e,side:e.side||'home',jersey:''}));
  };
  function stage(s){
    const g=isGame(s)?current(s):null;
    const shots=settled(s),recorded=shots.filter(e=>e.trace||e.tracked);
    const newest=recorded.at(-1),active=open(s);
    const live=active&&watching()&&!pending&&newest&&counted(s).at(-1)?.id===newest.id&&(!g||newest.game===g.id);
    const switcher=live?`<button type="button" class="btn qp-switch" data-qp="floor">${icon(showFloor?'film':'court')}${showFloor?'3D replay':'Live floor'}</button>`:'';
    if(newest&&(!active||live&&!showFloor)){
      const action=active?`data-id="${escape(newest.id)}"`:'data-reel="Tracked shots"';
      const label=active?'Replay shot '+shots.length:'Watch '+plural(recorded.length,'shot')+' in 3D';
      return `<div class="qp-studio">${switcher}
        <button type="button" class="qp-theater" data-qp="replay" ${action} data-track="${escape(newest.id)}">
          <canvas width="1080" height="660" aria-hidden="true"></canvas>
          <span class="qp-phase"></span><span class="btn">${icon('play')}${label}</span><i></i>
        </button>
      </div>`;
    }
    // A game scored by hand needs a score, not an empty floor.
    if(isGame(s)&&(!g||(!watching()||!open(s))&&!s.shots.some(e=>e.spot)))return '';
    const list=pending?[...stageShots(s),pending]:stageShots(s),last=pending||(list.at(-1)?.id===counted(s).at(-1)?.id?list.at(-1):null);
    const free=s.kind==='free',aim=open(s)&&!watching()&&!isGame(s)&&!free?spot:null;
    const size=list.findLast?.(e=>e.court)?.court||homeCourt;
    return (showFloor?switcher:'')+arena({kind:'half',court:size,shots:free?[]:list,latest:last?.trace||last&&!aim?last:null,spot:aim,name:`${plural(list.length,'shot')} on the floor`,describe:e=>shotText(s,e)});
  }
  // The score and the latest track arrive in one update. Leave the floor and
  // scoring controls available while the shot plays on the scoreboard.
  async function poster(s,button,animate){
    const canvas=button.querySelector('canvas'),phase=button.querySelector('.qp-phase');
    const e=s.shots.find(e=>e.id===button.dataset.track);
    let scene;
    try{
      const [{createScene},{replayTrack,timeline}]=await Promise.all([import('./replay-scene.js'),import('./replay-track.js')]);
      if(!button.isConnected)return;
      const full=e.trace?e:(await store.tracks(s.id)).find(t=>t.id===e.id);
      if(!button.isConnected)return;
      const track=replayTrack({...full,made:e.made,type:'shot'});
      if(!track)throw Error();
      const ctx=canvas.getContext('2d');
      const gl=document.createElement('canvas');
      scene=createScene(gl);
      const side=e.side==='away'?'away':'home';
      const color=getComputedStyle(document.documentElement).getPropertyValue('--'+side).match(/#[a-f0-9]{6}/i)?.[0];
      scene.load(track,{color:color||(side==='home'?'#2262e9':'#db334d'),shot:settled(s).indexOf(e)+1});
      const timing=timeline(track,{overview:true});
      const paint=(view,ms,approach=0,since=0)=>{
        scene.paint({view,ms,approach,since,size:canvas.width,aspect:canvas.width/canvas.height,safe:{top:.14,bottom:.17,left:.04,right:.04}});
        ctx.drawImage(gl,0,0);
        const status=track.estimate(ms)?'Estimated flight':!track.at(ms)?'Ball out of view':track.arc&&view==='wide'?'Dotted flight estimated':'';
        if(phase.textContent!==status)phase.textContent=status;
      };
      if(animate&&!calm()&&!document.querySelector('.fh-replays')){
        button.classList.add('playing');
        const bar=button.querySelector('i');
        let last=0,t=0;
        while(button.isConnected&&!document.hidden&&!document.querySelector('.fh-replays')){
          const now=await new Promise(requestAnimationFrame);
          if(!button.isConnected)return;
          if(last)t+=Math.min(100,now-last);
          last=now;
          if(t>=timing.duration)break;
          paint(timing.camera(t),timing.sample(t),Math.max(0,Math.min(1,(t-230)/620)),Math.max(0,t-timing.impact));
          bar.style.width=(100*t/timing.duration)+'%';
        }
      }
      if(button.isConnected&&(!button.classList.contains('playing')||document.hidden||document.querySelector('.fh-replays'))){
        const apex=track.arc?.reduce((a,b)=>a[2]>b[2]?a:b);
        paint(track.arc||!track.rimVisible?'wide':'rim',apex?.[0]??track.focus);
      }
    }catch{canvas.hidden=true;phase.textContent=''}
    finally{button.classList.remove('playing');scene?.dispose()}
  }
  // One question at a time, answered with one tap.
  function question(s){
    const list=waiting(s),e=list[0];
    if(!e||s.ended)return '';
    const more=list.length>1?`<span class="pill">${list.length-1} more</span>`:'';
    const no=`<button type="button" class="ghost" data-qp="drop" data-id="${escape(e.id)}">Not a shot</button>`;
    if(!isGame(s))return `<div class="row"><h2>Did it go in?</h2>${more}</div><p class="muted">The cameras lost sight of the ball${typeof e.guess==='boolean'?`. It looked like a ${e.guess?'make':'miss'}`:''}.</p>
      <div class="qp-answers"><button type="button" class="pri" data-qp="settle" data-id="${escape(e.id)}" data-made="true">${icon('check')}Made</button><button type="button" class="btn" data-qp="settle" data-id="${escape(e.id)}" data-made="false">${icon('close')}Missed</button></div>${no}`;
    const g=gameOf(s,e),values=e.value?[e.value]:s.values,known=lineup(s,g).find(p=>p.id===e.by);
    const who=known?[known]:lineup(s,g),picks=who.length?who:['home','away'].map(side=>({side,name:team(s,sideOf(s,g[side])).name}));
    return `<div class="row"><h2>${e.made?'Who scored?':'Did it go in?'}</h2>${more}</div><div class="qp-answers">${picks.map(p=>values.map(v=>
      `<button type="button" class="qp-add ${p.side}" data-qp="settle" data-id="${escape(e.id)}" data-made="true" ${p.id?`data-by="${p.id}"`:`data-side="${p.side}"`} data-value="${v}">${escape(p.name)} +${v}</button>`).join('')).join('')}</div>
      <div class="row">${e.made?'':`<button type="button" class="btn" data-qp="settle" data-id="${escape(e.id)}" data-made="false">Missed</button>`}${no}</div>`;
  }
  // One line per player: tap what they did. The cameras fill in what they see on their own.
  function crew(s,g){
    const rows=lineup(s,g),box=new Map(boxScore(s,g).map(r=>[r.id,r]));
    return `<div class="qp-crew">${['home','away'].map(side=>`<div role="group" aria-label="${escape(team(s,sideOf(s,g[side])).name)}" class="${side}">${rows.filter(p=>p.side===side).map(p=>`<div class="qp-man"><span><b>${escape(p.name)}</b><small>${plural(box.get(p.id).points,'pt')}</small></span>
      ${s.values.map(v=>`<button type="button" class="qp-add ${side}" data-qp="score" data-by="${p.id}" data-made="true" data-value="${v}" aria-label="${escape(p.name)} plus ${v}">+${v}</button>`).join('')}<button type="button" class="qp-off" data-qp="score" data-by="${p.id}" data-made="false" aria-label="${escape(p.name)} missed">${icon('close')}</button></div>`).join('')}</div>`).join('')}</div>`;
  }
  function pad(s){
    if(!open(s))return result(s);
    const g=isGame(s)?current(s):null,shoot=demoOn()?`<button type="button" class="pri qp-demo" data-qp="demo"${pending?' disabled':''}>${icon('play')}Take a demo shot</button>`:'';
    if(g&&s.people)return shoot+crew(s,g);
    if(g)return `${shoot}<div class="qp-pad game">${['home','away'].map(side=>`<div role="group" aria-label="${escape(team(s,sideOf(s,g[side])).name)}">${s.values.map(v=>
      `<button type="button" class="qp-add ${side}" data-qp="score" data-side="${side}" data-value="${v}" aria-label="${escape(team(s,sideOf(s,g[side])).name)} plus ${v}">+${v}</button>`).join('')}</div>`).join('')}</div>`;
    const three=s.kind==='shoot'&&!watching()?valueAt(spot,homeCourt)===3:false;
    return `${shoot}<div class="qp-pad${watching()?' small':''}"><button type="button" class="${watching()?'btn':'qp-make'}" data-qp="shot" data-made="true">${icon('check')}Make${three?' 3':''}</button>
      <button type="button" class="${watching()?'btn':'qp-miss'}" data-qp="shot" data-made="false">${icon('close')}Miss</button></div>`;
  }
  function result(s){
    if(s.review||s.archive)return '';
    const again=`<button type="button" class="pri" data-qp="again">${s.kind==='shoot'?'Shoot again':'Play again'}</button>`,back='<button type="button" class="btn" data-qp="home">Done</button>';
    if(s.kind==='cup'){
      const won=champion(s),g=current(s),next=!won&&upNext(s);
      if(won)return `<div class="qp-result">${icon('trophy')}<h2>${escape(championName(s))} won the tournament</h2>${leaders(boxScore(s))||'<p>Saved in Past sessions</p>'}<div class="row">${again}${back}</div></div>`;
      if(s.ended)return `<div class="qp-result"><h2>Tournament stopped</h2><p>Saved in Past sessions</p><div class="row">${again}${back}</div></div>`;
      if(!next)return '';
      const line=g?`${escape(team(s,winner(s,g)).name)} won`:'';
      return `<div class="qp-result">${line?`<h2>${line}</h2>`:''}${g?leaders(boxScore(s,g)):''}<p><span>Up next · ${roundName(next)}</span><b>${pair(team(s,sideOf(s,next.home)).name)} vs ${pair(team(s,sideOf(s,next.away)).name)}</b></p><button type="button" class="pri" data-qp="next">Start game</button></div>`;
    }
    let title='Finished';
    if(s.kind==='game'){const won=winner(s,s.games[0]);title=won?escape(team(s,won).name)+' won':'Game stopped'}
    else if(s.players.length>1){
      const list=s.players.map(p=>({p,t:tally(mine(s,p.id))})).sort((a,b)=>s.kind==='free'?b.t.makes-a.t.makes:(b.t.pct??-1)-(a.t.pct??-1)||b.t.makes-a.t.makes);
      const key=x=>s.kind==='free'?x.t.makes:x.t.pct;
      title=key(list[0])===key(list[1])?'It’s a tie':escape(list[0].p.name)+' had the best '+(s.kind==='free'?'set':'day');
    }else title=verdict(s);
    return `<div class="qp-result"><h2>${title}</h2>${s.people?leaders(boxScore(s)):''}<p>Saved in Past sessions</p><div class="row">${again}${back}</div></div>`;
  }
  // The names a game is remembered for. Only stats someone actually has.
  function leaders(rows){
    const list=['points','rebounds','assists'].map(key=>{
      const top=Math.max(0,...rows.map(r=>r[key])),who=rows.filter(r=>r[key]===top);
      const word=top===1?key.slice(0,-1):key;
      return top?`<div><dt>${word}</dt><dd><b>${top}</b>${escape(who.length>2?who.length+' players':who.map(r=>r.name).join(' & '))}</dd></div>`:'';
    }).join('');
    return list?`<dl class="qp-stars">${list}</dl>`:'';
  }
  // How a finished set compares with the ones before it. Only real sessions of the same kind and length count.
  function verdict(s){
    const now=tally(settled(s)),like=simulated(s)?[]:sessions.filter(x=>x.id!==s.id&&!simulated(x)&&x.kind===s.kind&&x.goal===s.goal&&x.at<s.at&&x.players.length===1).map(x=>tally(settled(x))).filter(t=>t.attempts>=5);
    if(!now.attempts)return 'No shots this time';
    if(now.attempts<5||!like.length)return `${now.makes} of ${now.attempts}`;
    if(like.every(t=>t.pct<now.pct))return `New best, ${now.pct}%`;
    const by=now.pct-like[0].pct;
    return by>0?`Up from ${like[0].pct}% last time`:`${now.makes} of ${now.attempts}`;
  }
  function last(s){
    if(s.ended&&!isGame(s))return '';
    const e=counted(s).filter(e=>!waiting(s).includes(e)).at(-1);
    if(!e)return open(s)&&!isGame(s)&&!watching()&&s.kind==='shoot'?'<p class="qp-tip">Tap the floor where you’re shooting from, then make or miss.</p>':
      open(s)&&store.remote&&camera?'<p class="qp-tip">Shoot whenever you’re ready.</p>':'';
    return `<span class="qp-mark ${e.made?'made':'miss'}">${icon(e.made?'check':'close')}</span><span><b>${escape(shotText(s,e))}</b><small>${escape(facts(s,e))}</small></span>
      <span class="row">${(e.trace||e.tracked)&&!root.querySelector('.qp-theater')?`<button type="button" class="btn" data-qp="replay" data-id="${escape(e.id)}">${icon('play')}3D</button>`:''}${s.ended?'':'<button type="button" class="ghost" data-qp="undo">Undo</button>'}</span>${s.people&&!s.ended?helped(s,e):''}`;
  }
  // The stats a camera cannot always see. One tap each, and the game never waits for them.
  function helped(s,e){
    const all=lineup(s,gameOf(s,e)),by=all.find(p=>p.id===e.by),row=(stat,label,list)=>list.length?`<div class="qp-chips" role="group" aria-label="${label}"><span>${label}</span>${list.map(p=>`<button type="button" data-qp="credit" data-id="${escape(e.id)}" data-stat="${stat}" data-who="${p.id}" aria-pressed="${e[stat]===p.id}">${escape(p.name)}</button>`).join('')}</div>`:'';
    if(!by&&!e.made)return `<div class="qp-chips" role="group" aria-label="Who shot?"><span>Shot by</span>${all.map(p=>`<button type="button" data-qp="settle" data-id="${escape(e.id)}" data-by="${p.id}">${escape(p.name)}</button>`).join('')}</div>`+row('rebound','Rebound',all);
    return e.made?row('assist','Assist',all.filter(p=>p.side===by?.side&&p.id!==by.id)):row('rebound','Rebound',all)+row('block','Block',all.filter(p=>p.side!==by.side));
  }
  // Who is who, told by today's clothes. Colors only, no pictures. This phone keeps them for three hours, so the next game knows them too.
  const recent=()=>Object.fromEntries(Object.entries(setup.looks||{}).filter(([,l])=>Date.now()-l.at<3*3600000));
  const dressed=s=>roster(s).filter(p=>!isGame(s)||lineup(s,current(s)).some(x=>x.id===p.id));
  const guessing=s=>store.remote&&camera&&unit?.solo&&open(s)&&dressed(s).length>1&&!skipped.has(s.id)?dressed(s).find(p=>!p.look):null;
  function who(s){
    const p=guessing(s);
    if(!p)return '';
    const taken=dressed(s).filter(x=>x.look).map(x=>JSON.stringify(x.look)),list=seen.filter(x=>x.colors.length&&!x.who&&!taken.includes(JSON.stringify(x.look)));
    return `<div class="row"><h2>Which one is ${escape(p.name)}?</h2><button type="button" class="ghost" data-qp="skip">Skip</button></div>
      ${list.length?`<div class="qp-looks">${list.map((x,i)=>`<button type="button" data-qp="look" data-id="${p.id}" data-look='${JSON.stringify(x.look)}' aria-label="Person ${i+1}, ${Math.round(x.feet)} feet from the rim"><i style="background:linear-gradient(${x.colors[0]} 58%,${x.colors[1]||x.colors[0]} 58%)"></i><span>${Math.round(x.feet)} ft away</span></button>`).join('')}</div><p class="muted">Tap their shirt and shorts. The cameras then know who shot.</p>`:'<p class="muted">Stand on the court where the camera can see you.</p>'}`;
  }

  /* ---------- digging in ---------- */
  function deeper(s){
    const list=settled(s).filter(e=>!isGame(s)||e.game),film=list.filter(e=>e.trace||e.tracked),parts=[];
    const edit=(e,number)=>s.ended?'':`<span class="row-end">${moreMenu([!isGame(s)&&{label:e.made?'Change to missed':'Change to made',icon:e.made?'close':'check',attrs:{'data-qp':'settle','data-id':e.id,'data-made':String(!e.made)}},
        ...(!isGame(s)&&s.players.length>1?s.players.filter(p=>p.id!==e.by).map(p=>({label:'Shot by '+p.name,icon:'user',attrs:{'data-qp':'settle','data-id':e.id,'data-by':p.id}})):[]),
        '-',{label:'Remove shot',icon:'close',danger:true,attrs:{'data-qp':'drop','data-id':e.id}}],{name:`Shot ${number}`,look:'ghost'})}</span>`;
    const summaryRows=!open(s)&&!isGame(s)&&film.length>0;
    // Saved practice and the unit's private camera review use the same rows.
    if(summaryRows){
      const log=list.map((e,i)=>{
        const tracked=e.trace||e.tracked,who=s.players.length>1?person(s,e.by):'';
        const text='Shot '+(i+1)+(who?' · '+who:'');
        return `<li>${tracked?`<button type="button" class="row-open" data-qp="replay" data-id="${escape(e.id)}" aria-label="Watch shot ${i+1} in 3D, ${e.made?'made':'missed'}"></button>`:''}
          <span class="qp-line"><span class="qp-mark ${e.made?'made':'miss'}">${icon(e.made?'check':'close')}</span>
          <span class="who-name">${escape(text)}</span></span><span class="row-end">${s.kind==='free'?(e.made?'Made':'Missed'):escape(shotText(s,e))}${tracked?icon('play','go'):''}${edit(e,i+1)}</span></li>`;
      }).join('');
      parts.push(`<ul class="rows qp-log">${log}</ul>`);
    }
    const fold=(key,title,body,note='')=>parts.push(`<details class="fold" data-fold="${key}"${openFolds.has(key)?' open':''}><summary><h3>${title}</h3>${note?`<small>${note}</small>`:''}</summary>${body}</details>`);
    if(s.people&&settled(s).length){
      const g=current(s);
      if(s.kind!=='cup')fold('box','Box score',boxTable(s,boxScore(s)));
      else{
        if(g&&settled(s).some(e=>e.game===g.id)&&!champion(s))fold('box','This game',boxTable(s,boxScore(s,g)));
        fold('all',s.format==='rotate'?'Standings':'Player stats',boxTable(s,s.format==='rotate'?places(s):boxScore(s).sort(byImpact),true));
      }
    }
    if(s.kind==='cup')fold('games',s.format==='everyone'?'Games and table':'Bracket',cupTable(s),`${s.games.filter(g=>winner(s,g)).length} of ${s.games.length} played`);
    const zones=[...new Set(['At the rim','Short range','Long twos','Threes','Free throws'])].map(name=>[name,tally(list.filter(e=>zone(e,homeCourt)===name))]).filter(([,t])=>t.attempts);
    if(!isGame(s)&&s.kind!=='free'&&zones.length)fold('range','By distance',`<ul class="qp-zones">${zones.map(([name,t])=>`<li><span>${name}</span><i style="--p:${t.pct}%"></i><b>${t.makes}/${t.attempts}</b><small>${t.pct}%</small></li>`).join('')}</ul>`);
    const rim=rimMap(film.map(e=>({...e,type:'shot',trace:e.trace||[0,0]})),'data-qp="replay" data-reel="Rim contact"');
    if(rim&&film.some(e=>e.sector&&!e.made))fold('rim','Where misses hit',`<div class="gc-rim">${rim.replace(/^.*?<\/summary>|<\/details>$/gs,'')}</div>`);
    if(film.length&&open(s))parts.push(`<button type="button" class="qp-film" data-qp="replay" data-reel="Tracked shots"><h3>3D replays</h3><small>${plural(film.length,'shot')}</small>${icon('right','go')}</button>`);
    if(list.length&&!summaryRows)fold('shots','Every shot',`<ul class="rows">${[...list].reverse().map((e,i)=>`<li><span class="qp-line"><span class="qp-mark ${e.made?'made':'miss'}">${icon(e.made?'check':'close')}</span><span><span class="who-name">${escape(shotText(s,e))}</span><span class="sub-line">${escape(facts(s,e))}</span></span></span>
      ${e.trace||e.tracked?`<button type="button" class="btn sm qp-shot-replay" data-qp="replay" data-id="${escape(e.id)}" aria-label="Watch shot ${list.length-i} in 3D">${icon('play')}Shot ${list.length-i}</button>`:''}
      ${edit(e,list.length-i)}</li>`).join('')}</ul>`,String(list.length));
    return parts.length?`<h2>${s.kind==='cup'?'Tournament':summaryRows?'Shots':'Go deeper'}</h2>${parts.join('')}`:'';
  }
  function boxTable(s,rows,whole=false){
    const far=s.values[1],any=key=>rows.some(r=>r[key]),spin=whole&&s.format==='rotate';
    const cols=[spin&&['W–L',r=>`${r.wins}–${r.games-r.wins}`],['Pts',r=>`<b>${r.points}</b>`],['FG',r=>`${r.makes}/${r.shots}`],[`${far}s`,r=>`${r.far}/${r.farShots}`],['Reb',r=>r.rebounds],['Ast',r=>r.assists],any('blocks')&&['Blk',r=>r.blocks]].filter(Boolean);
    const line=r=>`<tr><td>${r.side&&!whole?`<i class="${r.side}"></i>`:''}${escape(r.name)}</td>${cols.map(([,cell])=>`<td class="n">${cell(r)}</td>`).join('')}</tr>`;
    return `<table class="qp-box"><thead><tr><th>Player</th>${cols.map(([name])=>`<th class="n">${name}</th>`).join('')}</tr></thead><tbody>${rows.map(line).join('')}</tbody></table>`;
  }
  function cupTable(s){
    const line=g=>{
      const won=winner(s,g),total=score(s,g),name=side=>{const id=sideOf(s,g[side]),from=g[side].winner&&s.games.find(x=>x.id===g[side].winner);
        return `<span class="${won&&won!==id?'lost':''}">${pair(id?team(s,id).name:`Winner of game ${s.games.indexOf(from)+1}`)}</span>`};
      return `<li><span class="qp-line"><small>${s.games.indexOf(g)+1}</small><span>${name('home')} <i>vs</i> ${name('away')}</span></span><b class="row-end num">${won||s.now===g.id?`${total.home}–${total.away}`:''}</b></li>`;
    };
    const rounds=[...new Set(s.games.map(g=>g.round))];
    const table=s.format==='everyone'?`<table><thead><tr><th>Team</th><th class="n">W</th><th class="n">L</th><th class="n">+/−</th></tr></thead><tbody>${standings(s).map(r=>`<tr><td>${escape(r.name)}</td><td class="n">${r.wins}</td><td class="n">${r.losses}</td><td class="n">${r.points-r.against>0?'+':''}${r.points-r.against}</td></tr>`).join('')}</tbody></table>`:'';
    return table+`<div class="qp-rounds">${rounds.map(n=>`<section><h4>${roundName(s.format==='everyone'?{round:n}:s.games.find(g=>g.round===n))}</h4><ul class="rows">${s.games.filter(g=>g.round===n).map(line).join('')}</ul></section>`).join('')}</div>`;
  }

  /* ---------- drawing ---------- */
  function set(name,html){
    const node=root.querySelector(`[data-part=${name}]`);
    if(node._html===html)return false;
    const focused=node.contains(document.activeElement)&&document.activeElement.closest('[data-qp]')?.dataset;
    const before=[...node.querySelectorAll('[data-tick]')].map(e=>e.dataset.tick);
    node._html=html;node.innerHTML=html;node.hidden=!html;
    if(before.length)[...node.querySelectorAll('[data-tick]')].forEach((e,i)=>{if(before[i]!==undefined&&before[i]!==e.dataset.tick)tick(e)});
    if(focused)[...node.querySelectorAll('[data-qp]')].find(b=>b.dataset.qp===focused.qp&&b.dataset.id===focused.id&&b.dataset.made===focused.made&&b.dataset.side===focused.side&&b.dataset.value===focused.value)?.focus({preventScroll:true});
    return true;
  }
  function draw(){
    if(!root?.isConnected||!store)return;
    const screen=session?'session:'+session.id:'home';
    if(drawn!==screen){
      root.innerHTML=session?`<div class="gd-heading qp-head" data-part="head"></div><div class="qp-session" data-stagger><section class="qp-board" aria-label="Score"><div data-part="board" aria-live="polite"></div><div data-part="stage"></div></section>
        <section class="qp-main"><section class="card qp-ask" data-part="ask" aria-live="assertive"></section><section class="card qp-who" data-part="who" aria-label="Who is who"></section><div data-part="pad"></div><div class="qp-last" data-part="last"></div><section class="card qp-deeper" data-part="deeper"></section></section></div>`:'<div data-part="home"></div>';
      drawn=screen;latestKey='';showFloor=false;
    }
    if(!session){
      root.classList.add('qp-solo');root.classList.remove('qp-aim','qp-duel');
      if(set('home',homeScreen())){
        const canvas=root.querySelector('.qp-feature');
        if(canvas)cover(canvas);
      }
    }
    else{
      const s=session;
      set('head',head(s));set('board',board(s));
      const newest=settled(s).at(-1),key=newest?newest.id+newest.made:'',html=stage(s);
      if(set('stage',html)){
        const button=root.querySelector('.qp-theater');
        if(button)poster(s,button,latestKey&&key!==latestKey&&button.dataset.track===newest?.id);
        const svg=root.querySelector('.arena');
        if(svg){wake(svg,stageShots(s).findLast?.(x=>x.court)?.court||homeCourt);if(pending)fly(svg,pending);else if(latestKey&&key!==latestKey&&newest?.trace&&newest.spot&&newest.source!=='demo')fly(svg,newest)}
      }
      latestKey=key||'none';
      root.classList.toggle('qp-solo',!isGame(s));root.classList.toggle('qp-duel',isGame(s)&&!html);root.classList.toggle('qp-aim',open(s)&&!watching()&&s.kind==='shoot');
      const asks=question(s),dress=asks?'':who(s);
      // One set of names at a time. The question has its own.
      set('ask',asks);set('who',dress);set('pad',s.people&&(asks||dress)&&open(s)?'':pad(s));set('last',pending?'':last(s));set('deeper',deeper(s));
    }
    root.dispatchEvent(new Event('play-screen',{bubbles:true}));
    enter(root,'play:'+screen);slide(root);awake();
  }
  // Keep the screen on while a session is open, because the phone usually leans against something by the court.
  async function awake(){
    const want=!!session&&open(session)&&!document.hidden;
    if(want===!!lock||!navigator.wakeLock)return;
    if(!want){const old=lock;lock=null;return old.release?.()}
    lock={};
    try{const held=await navigator.wakeLock.request('screen');lock=held;held.addEventListener('release',()=>{if(lock===held)lock=null})}catch{setTimeout(()=>{lock=null},30000)}
  }

  /* ---------- doing ---------- */
  async function send(command){
    const id=session.id;
    const next=await store.change(id,command);
    if(session?.id===id)session=next;
    draw();
    return next;
  }
  const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  async function show(id,{push=true}={}){
    view={id:id||null};pending=null;openFolds.clear();
    if(!id){session=null;await list()}
    else{
      const got=await attempt(()=>store.get(id));
      if(!got){view={id:null};session=null;await list()}
      else{session=got.session;camera=!!got.camera;unit=got.unit??unit;seen=[];for(const key of ['box','all'])openFolds.add(key);if(session.kind==='cup')openFolds.add('games');if(session.review)openFolds.add('shots')}
    }
    draw();
    if(push){navigate();scrollTo(0,0);const title=root.querySelector('h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}}
  }
  function profile(){
    if(store.remote)return;
    if(!store.cloud){
      if(location.origin!==profileSite&&!['localhost','127.0.0.1'].includes(location.hostname)){
        location.assign(profileSite+'/?play=1');return;
      }
      const dialog=sheet('Player profile',`<p>On a linked device, open your player profile and choose <b>Link another device</b>. Open that link here or paste it below.</p>
        <form class="qp-profile-form"><label>Private profile link<input name="link" type="password" required autocomplete="off"></label>
        <button class="pri">Link this device</button><p class="muted">Without a link, sessions stay in this browser.</p></form>`);
      dialog.querySelector('form').onsubmit=event=>{
        event.preventDefault();
        const code=event.target.elements.link.value.trim().split('#connect=').at(-1);
        attempt(async()=>{await profileCall('claim',{},code);dialog.close();location.replace('?play=1')});
      };
      return;
    }
    const dialog=sheet('Player profile',`<form class="qp-profile-form"><label>Display name<input name="name" maxlength="24" required value="${escape(profileName)}"></label>
      <button class="pri">Save name</button></form>
      <div class="qp-privacy"><b>${icon('lock')}Private history</b><p>Scores and 3D replays sync across linked devices. Camera video stays on the court unit.</p></div>
      <div class="qp-profile-form"><button class="btn" data-link>${icon('phone')}Link another device</button><div data-code hidden></div>
      <button class="ghost" data-out>Sign out on this device</button></div>`);
    dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      attempt(async()=>{profileName=(await profileCall('rename',{name:event.target.elements.name.value})).name;dialog.close();draw()});
    };
    dialog.querySelector('[data-link]').onclick=()=>attempt(async()=>{
      const {code}=await profileCall('link'),url=location.origin+'/?play=1#connect='+code;
      const area=dialog.querySelector('[data-code]');
      area.hidden=false;
      area.innerHTML='<p>Open on your other device within 10 minutes. The link works once. Only share it with your own devices.</p><button class="btn">Copy private link</button>';
      area.querySelector('button').onclick=async event=>{
        try{await navigator.clipboard.writeText(url);event.target.textContent='Link copied'}
        catch{const input=document.createElement('input');input.readOnly=true;input.value=url;area.append(input);input.select()}
      };
    });
    dialog.querySelector('[data-out]').onclick=()=>attempt(async()=>{
      if(!await ask('Sign out here?','You’ll need another linked device or a fresh court link to sign in again.','Sign out'))return;
      await profileCall('disconnect');location.replace('?play=1');
    });
  }
  async function list(){
    try{const got=await store.list();sessions=got.sessions;unit=got.unit;profileName=got.name||''}catch(e){
      if(store.cloud&&e.status===401){localStorage.removeItem('fieldhouse-linked');location.replace('?play=1');return}
      if(!e.offline)toast(e.message);else unit={connected:false}
    }
  }
  // The camera service was still starting or slow to answer. Join it as soon as it is there.
  async function later(id){
    for(let n=0;n<20;n++){
      await sleep(1500);
      if(session?.id!==id||session.ended||camera)return;
      const got=await store.list().catch(()=>null);
      if(!got?.unit?.connected)continue;
      unit=got.unit;
      if(session?.id===id&&!camera&&unit.ready&&!unit.busy&&!unit.session)try{({camera}=await store.call('camera',{id,on:true}))}catch{continue}
      if(session?.id===id)draw();
      return;
    }
  }
  async function start(input){
    if(busy)return;
    busy=true;
    // An old message would sit on top of Make and Miss.
    const said=document.getElementById('toast');if(said)said.hidden=true;
    try{
      const s=await store.create(input);
      if(store.remote){
        ({unit}=await store.list().catch(()=>({unit})));
        // Cameras that are ready start counting by themselves. Someone else's session is asked about first.
        if(unit?.connected&&unit.ready&&!unit.busy&&(!unit.session||started.has(unit.session)||
            await ask('Use the cameras here?','They are counting another session, which can go on by hand.','Use them here')))
          await store.call('camera',{id:s.id,on:true,take:true}).catch(e=>toast(e.message));
        started.add(s.id);
      }
      await show(s.id);
      if(store.remote&&!unit?.connected)later(s.id);
      const known=store.remote?recent():{};
      for(const p of roster(s))if(known[p.name]&&p.name!=='You')await send({type:'look',id:p.id,look:known[p.name].look});
      if(s.kind==='cup')await send({type:'next'});
    }catch(e){toast(e.message)}finally{busy=false}
  }
  async function demoShot(){
    const s=session;
    if(pending||!s)return;
    demo??=(await import('./quick-demo.js')).default;
    const pool=s.kind==='free'?demo.free:demo.shots,shot=pool[s.shots.filter(e=>e.source==='demo').length%pool.length];
    const command=fromCamera(s,{...shot,id:uid(),captured:Date.now()},'demo');
    pending={...shot,id:command.id,side:'home',jersey:''};
    draw();
    // Let the ball land before the count changes, the way it happens on a court.
    if(!calm())await sleep((shot.trace.at(-1)[0]-shot.trace[0][0])/1.5+120);
    pending=null;
    if(session?.id===s.id)await attempt(()=>send(command));
    draw();
  }
  async function replay(id,reel){
    const s=session,tracks=await attempt(()=>store.tracks(s.id));
    if(!tracks)return;
    const {openReplays}=await import('./replays.js'),{replayTrack,timeline}=await import('./replay-track.js');
    const list=settled(s),items=[];
    list.forEach((e,i)=>{
      const full=tracks.find(t=>t.id===e.id);
      if(!full)return;
      const who=isGame(s)?person(s,e.by)||e.side&&team(s,sideOf(s,s.games.find(g=>g.id===e.game)[e.side])).name||'Missed shot':person(s,e.by);
      const play={...full,made:e.made,pointsAwarded:e.value,type:'shot',version:0,period:1,side:e.side||'home',playerId:e.by,playerName:who,jersey:'',value:isGame(s)&&s.values[0]===1?e.value?e.value+1:2:e.value||2,label:shotText(s,e)};
      const track=replayTrack(play),t=isGame(s)?null:tally(list.slice(0,i+1).filter(x=>x.by===e.by));
      const g=isGame(s)&&s.games.find(g=>g.id===e.game),sum=g?score({...s,shots:list.slice(0,i+1)},g):{home:0,away:0};
      const teams=g?{home:team(s,sideOf(s,g.home)).name,away:team(s,sideOf(s,g.away)).name}:{home:who,away:''};
      items.push({play,track,number:i+1,team:who,teams,ids:{},tally:sum,period:g?roundName(g).replace('Round undefined',''):'',clock:'',plain:g?'':`${t.makes} of ${t.attempts}`,score:g?`${sum.home} – ${sum.away}`:`${t.makes}/${t.attempts}`,timing:track?timeline(track,{overview:true}):null});
    });
    const allowed=()=>root?.isConnected&&session?.id===s.id&&(!s.review||staff());
    if(items.length)openReplays({items,id,reel:reel||false,simulation:tracks.some(e=>e.source==='demo')||!!unit?.simulated,allowed});
  }

  const names=(list,label,least,placeholder)=>`<fieldset class="qp-names"><legend class="vh">${label}</legend><div class="qp-names-head"><span aria-hidden="true">${label}</span>${least===2?'':`<div class="qp-step" data-least="${least}"><button type="button" data-less aria-label="Remove a ${placeholder.toLowerCase()}">${icon('minus')}</button><output aria-live="polite">${list.length}</output><button type="button" data-add aria-label="Add a ${placeholder.toLowerCase()}">${icon('plus')}</button></div>`}</div>
    <div class="qp-names-list">${list.map((name,i)=>`<input name="name" maxlength="24" autocomplete="off" aria-label="${placeholder} ${i+1}" placeholder="${placeholder} ${i+1}" value="${escape(name)}">`).join('')}</div></fieldset>`;
  // Everyone who played here before, so a name is typed once.
  const crewOf=()=>[...new Set([...(setup.crew||[]),...(setup.free?.players||[]),...(setup.shoot?.players||[])])].filter(n=>n&&n!=='You'&&!/^(Player|Shooter|Team) \d+$/.test(n)).slice(0,10);
  const shuffled=list=>{const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
  function choose(kind){
    const was=setup[kind]||{},value={goal:10,size:2,to:11,values:[1,2],byTwo:false,format:'knockout',by:'players',...was};
    const seg=(key,label,options)=>`<div class="qp-field"><span id="qp-${key}">${label}</span><div class="seg" role="group" aria-labelledby="qp-${key}" data-key="${key}">${options.map(([v,text])=>`<button type="button" data-value='${JSON.stringify(v)}' aria-pressed="${JSON.stringify(v)===JSON.stringify(value[key])}">${text}</button>`).join('')}</div></div>`;
    const rules=`${seg('values','Baskets count',[[[1,2],'1 and 2'],[[2,3],'2 and 3']])}<label class="chk"><input type="checkbox" name="byTwo"${value.byTwo?' checked':''}> Win by 2</label>`;
    const to=seg('to','Play to',[7,11,15,21].map(n=>[n,`${n}`]));
    const shirts=store.remote&&hasUnit?`<label class="chk"><input type="checkbox" name="shirts"${value.shirts?' checked':''}> Tell teams apart by shirt color</label><div class="row qp-shirts"><label><input type="color" name="home" value="${value.shirts?.home||'#2262e9'}"> First team</label><label><input type="color" name="away" value="${value.shirts?.away||'#db334d'}"> Second team</label></div>`:'';
    const chips=crewOf(),known=chips.length?`<div class="qp-chips qp-crewlist" role="group" aria-label="People who played before">${chips.map(n=>`<button type="button" data-crew>${escape(n)}</button>`).join('')}</div>`:'';
    const mix='<button type="button" class="ghost" data-mix>Mix teams</button>';
    const box=(name,i,side='')=>`<input name="who"${side?` class="${side}"`:''} maxlength="24" autocomplete="off" autocapitalize="words" enterkeyhint="next" aria-label="Player ${i+1}" placeholder="Player ${i+1}" value="${escape(name||'')}">`;
    const body=kind==='free'?seg('goal','Shots each',[[5,'5'],[10,'10'],[25,'25'],[50,'50'],[0,'Any']])+names(was.players?.length?was.players:['You'],'Shooters',1,'Shooter')+known:
      kind==='game'?seg('size','On each side',[1,2,3,4,5].map(n=>[n,`${n}`]))+`<fieldset class="qp-names"><legend class="vh">Who is playing?</legend><div class="qp-names-head"><span aria-hidden="true">Who’s playing?</span>${mix}</div><div class="qp-sides"></div></fieldset>${known}${to}<details class="fold"><summary>More rules</summary><div class="qp-more">${rules}${shirts}</div></details>`:
      seg('size','On each team',[1,2,3].map(n=>[n,`${n}`]))+`<div data-for="players"><fieldset class="qp-names"><legend class="vh">Players</legend><div class="qp-names-head"><span aria-hidden="true">Players</span>${mix}<div class="qp-step"><button type="button" data-less aria-label="Remove a player">${icon('minus')}</button><output aria-live="polite"></output><button type="button" data-add aria-label="Add a player">${icon('plus')}</button></div></div><div class="qp-names-list qp-pool"></div></fieldset>${known}</div>
        <div data-for="teams">${names(was.names?.length?was.names:['','','',''],'Teams',3,'Team')}</div>${seg('format','Format',[['knockout','Knockout'],['everyone','Everyone plays']])}<details class="fold"><summary>More rules</summary><div class="qp-more">${to}${seg('by','Keep stats for',[['players','Each player'],['teams','Teams only']])}${rules}</div></details>`;
    const dialog=sheet(kinds[kind].name,`<form class="qp-setup">${body}<div class="qp-go">${kind==='free'?'':'<p class="qp-sum" role="status"></p>'}<button class="pri">Start</button></div></form>`),form=dialog.querySelector('form'),part=q=>form.querySelector(q);
    // The picture from the card you tapped, so the dialog is clearly the same game.
    dialog.classList.add('pictured');
    dialog.querySelector('header').insertAdjacentHTML('afterbegin',`<span class="qp-art" aria-hidden="true">${modeArt[kind]}</span>`);
    let people=[...(was.people||[])];
    const typed=()=>[...form.querySelectorAll('[name=who]')].map(i=>i.value.trim());
    const keepTyped=()=>{typed().forEach((n,i)=>{people[i]=n})};
    // How many players a tournament has. A 2 on 2 needs two full teams at least.
    let count=Math.min(24,Math.max(value.size===1?3:value.size*2,was.count||(value.size===1?4:value.size*2)));
    const least=()=>value.size===1?3:value.size*2,most=()=>value.size*8;
    const rotating=()=>kind==='cup'&&value.by==='players'&&value.size===2&&count===4;
    const teamsNow=list=>{const out=[];for(let i=0;i<list.length;i+=value.size)out.push({players:list.slice(i,i+value.size)});return out};
    function paint(){
      if(kind==='game')part('.qp-sides').innerHTML=['home','away'].map((side,k)=>`<div class="${side}">${Array.from({length:value.size},(_,i)=>box(people[k*value.size+i],k*value.size+i,side)).join('')}</div>`).join('');
      if(kind==='cup'){
        count=Math.min(most(),Math.max(least(),count));
        for(const node of form.querySelectorAll('[data-for]'))node.hidden=node.dataset.for!==value.by;
        part('.qp-pool').innerHTML=Array.from({length:count},(_,i)=>box(people[i],i)).join('');
        const step=part('[data-for=players] .qp-step');step.querySelector('output').textContent=count;
        step.querySelector('[data-less]').disabled=count<=least();step.querySelector('[data-add]').disabled=count>=most();
      }
      sum();
    }
    function sum(){
      const step=part('[data-least]'),n=form.querySelectorAll('[name=name]').length;
      if(step){step.querySelector('output').textContent=n;step.querySelector('[data-add]').disabled=n>=8;step.querySelector('[data-less]').disabled=n<=+step.dataset.least}
      const node=part('.qp-sum');
      if(!node)return;
      if(kind==='game'){node.textContent=typed().some(Boolean)?`First to ${value.to}`:`First to ${value.to}. Add names to keep each player’s stats.`;return}
      const rotate=rotating(),teams=value.by==='teams'?n:Math.ceil(count/value.size),short=value.by==='players'&&count%value.size;
      part('[data-key=format]').closest('.qp-field').hidden=rotate||teams<3;part('[data-for=players] [data-mix]').hidden=rotate;
      node.textContent=rotate?`3 games, first to ${value.to}. Everyone partners with everyone once.`:teams<3?`Add ${plural(value.size*3-count,'more player')} for a tournament, or play 4 with rotating partners.`:
        `${plural(teams,'team')}, ${plural(value.format==='everyone'?teams*(teams-1)/2:teams-1,'game')}, first to ${value.to}.${short?` The last team has ${short}.`:''}`;
      part('.qp-go .pri').disabled=!rotate&&teams<3;
    }
    dialog.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const group=b.closest('.seg');
      if(group){
        keepTyped();const before=value.size;
        value[group.dataset.key]=JSON.parse(b.dataset.value);
        if(kind==='cup'&&before!==value.size)count=value.size===1?4:value.size*(value.size===2?2:3);
        for(const x of group.children)x.setAttribute('aria-pressed',x===b);
        slide(dialog);paint();return;
      }
      if(b.hasAttribute('data-crew')){
        const all=[...form.querySelectorAll(kind==='free'?'[name=name]':'[name=who]')],same=all.find(i=>i.value.trim()===b.textContent),free=all.find(i=>!i.value.trim()||i.value.trim()==='You');
        if(same)same.value='';else if(free)free.value=b.textContent;
        keepTyped();return sum();
      }
      if(b.hasAttribute('data-mix')){keepTyped();const n=kind==='game'?value.size*2:count;people=shuffled(Array.from({length:n},(_,i)=>people[i]||''));return paint()}
      const step=b.closest('.qp-step');
      if(!step)return;
      if(step.closest('[data-for=players]')){keepTyped();count+=(b.hasAttribute('data-add')?1:-1)*(value.size===1?1:value.size);return paint()}
      const inputs=()=>form.querySelectorAll('[name=name]');
      if(b.hasAttribute('data-add')){
        const next=inputs()[0].cloneNode(),n=inputs().length+1;
        next.value='';next.placeholder=next.placeholder.replace(/\d+$/,n);next.setAttribute('aria-label',next.placeholder);
        [...inputs()].at(-1).after(next);
      }else [...inputs()].at(-1).remove();
      sum();
    });
    form.addEventListener('input',sum);
    paint();
    form.onsubmit=e=>{
      e.preventDefault();keepTyped();
      const list=[...form.querySelectorAll('[name=name]')].map(i=>i.value.trim()),who=typed();
      const rule={...value,byTwo:form.byTwo?.checked||false,shirts:form.shirts?.checked?{home:form.home.value,away:form.away.value}:null};
      let input;
      if(kind==='free')input={kind,...rule,players:list};
      else if(kind==='game'){
        // Without a single name the game keeps the score only.
        const filled=who.some(Boolean)?who.map((n,i)=>n||'Player '+(i+1)):null;
        input={kind,...rule,teams:filled?teamsNow(filled):['Blue','Red']};
      }else if(value.by==='teams')input={kind,...rule,teams:list};
      else{
        const filled=who.map((n,i)=>n||'Player '+(i+1));
        input=rotating()?{kind,...rule,format:'rotate',players:filled}:{kind,...rule,teams:teamsNow(filled)};
      }
      const {players,teams,format,...saved}=input;
      remember({[kind]:kind==='free'?input:{...saved,format:value.format,people,count,...(value.by==='teams'?{names:list}:was.names?{names:was.names}:{})},
        crew:[...new Set([...(kind==='free'?list:who).filter(Boolean),...crewOf()])].slice(0,12)});
      dialog.close();start(input);
    };
    slide(dialog);
  }
  function connect(){
    if(store.remote&&unit?.connected&&unit.online&&!unit.busy&&!unit.ready)return sheet('Line up the cameras',`<p>Once the unit is up on the backboard, it finds the rim by itself in about half a minute. Until then you can tap shots in by hand.</p><div class="row ends"><a class="pri" href="/device#align">Line up now</a></div>`);
    if(store.remote){
      const text=!unit?.connected||!unit.online?'The cameras are not answering. Check that the unit has power, then give it a minute.':unit.busy?'The cameras are following a scheduled game. Stop that game’s tracking to use them here.':unit.dark?'It’s too dark for the cameras to see. Turn the lights on and they start counting by themselves.':unit.simulated?'These cameras are simulated. No real court is being watched.':unit.paired?'Both cameras are lined up. They work together to track the ball near the rim.':`${unit.solo||unit.online===1?'One camera is':'Both cameras are'} on and lined up. Counting starts when you start playing.`;
      return sheet('Court cameras',`<p>${text}</p><div class="row ends"><a class="btn" href="/device${!unit?.connected||!unit.online?'#health':''}">Open court camera</a></div>`);
    }
    const here=hosted&&hasUnit,row=(attrs,symbol,title,text,href)=>`<li>${href?`<a class="row-open" ${attrs} href="${href}" target="_blank" rel="noopener" aria-label="${title}"></a>`:`<button type="button" class="row-open" ${attrs} aria-label="${title}"></button>`}<span class="qp-kind">${icon(symbol)}<span><span class="who-name">${title}</span><span class="sub-line">${text}</span></span></span>${icon('right','go')}</li>`;
    const dialog=sheet(here?'Use this unit’s cameras':'Let the cameras count',`<p>${here?'Pair this phone once. After that the cameras count your shots.':'It watches the basket. You just play.'}</p>
      ${here?'<a class="pri" href="/pair">Pair this phone</a>':'<button type="button" class="pri" data-new>Set up a new unit</button>'}
      <ul class="rows">${here?'':row('','wifi','Open my unit','It’s plugged in and on this Wi-Fi',unitAddress)}${row('data-demo','play',demoOn()?'Turn the demo camera off':'Try the demo camera',demoOn()?'Then tap shots in by hand':'Simulated shots, to see how it works')}</ul>`);
    dialog.classList.add('qp-connect','pictured');
    dialog.querySelector('header').insertAdjacentHTML('afterbegin',`<span class="qp-art qp-meet" data-scene="done" aria-hidden="true">${unitArt}</span>`);
    dialog.querySelector('[data-new]')?.addEventListener('click',()=>{dialog.close();wifiSetup()});
    dialog.querySelector('[data-demo]').onclick=()=>{remember({demo:!demoOn()});dialog.close();draw();toast(demoOn()?'Demo camera on. Its shots are simulated.':'Demo camera off')};
  }
  function rename(){
    // Teams named after their players follow the players' names.
    const list=session.players||[...(session.people||[]),...(session.format==='rotate'?[]:session.teams.filter(t=>!t.people))];
    const dialog=sheet('Change names',`<form class="qp-setup"><fieldset class="qp-names">${list.map((p,i)=>`<input name="${p.id}" maxlength="24" autocomplete="off" aria-label="Name ${i+1}" value="${escape(p.name)}">`).join('')}</fieldset><button class="pri">Save names</button></form>`);
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault();dialog.close();
      attempt(async()=>{for(const p of list){const name=e.target.elements[p.id].value.trim();if(name&&name!==p.name)await send({type:'rename',id:p.id,name})}});
    };
  }
  function addPlayer(){
    const dialog=sheet('Add a shooter','<form class="qp-setup"><label>Name<input name="name" maxlength="24" required autocomplete="off"></label><button class="pri">Add shooter</button></form>');
    dialog.querySelector('form').onsubmit=e=>{e.preventDefault();dialog.close();attempt(()=>send({type:'player',name:e.target.elements.name.value}))};
    dialog.querySelector('input').focus();
  }
  const actions={
    async lastReel(d){
      await show(d.id);
      if(session?.id===d.id)await replay(null,'Tracked shots');
    },
    profile,connect,filter:d=>{historyFilter=d.filter;all=true;draw()},all:()=>{all=!all;historyFilter='all';draw()},home:()=>{historyFilter='all';return show(null)},open:d=>show(d.id),setup:d=>choose(d.kind),
    start:d=>start({kind:d.kind,players:setup[d.kind]?.players,...(d.kind==='free'?{goal:setup.free?.goal??10}:{})}),
    again:()=>start(settings(session)),
    shot:d=>send({type:'shot',id:uid(),made:d.made==='true',...(session.kind==='shoot'&&!watching()?{spot,value:valueAt(spot,homeCourt)}:{})}),
    score:d=>send({type:'shot',id:uid(),made:d.made!=='false',side:d.side,by:d.by,...(d.value?{value:+d.value}:{})}),
    credit:d=>send({type:'credit',shot:d.id,stat:d.stat,who:d.who}),
    look:d=>{const look=JSON.parse(d.look);remember({looks:{...recent(),[person(session,d.id)]:{look,at:Date.now()}}});return send({type:'look',id:d.id,look})},skip:()=>{skipped.add(session.id);draw()},
    settle:d=>send({type:'settle',shot:d.id,...(d.made?{made:d.made==='true'}:{}),...(d.side?{side:d.side}:{}),...(d.value?{value:+d.value}:{}),...(d.by?{by:d.by}:{})}),
    async drop(d){await send({type:'remove',shot:d.id});toast('Shot removed',()=>attempt(()=>send({type:'remove',shot:d.id,on:false})))},
    undo:()=>{const e=counted(session).filter(e=>!waiting(session).includes(e)).at(-1);return e&&actions.drop({id:e.id})},
    turn:d=>send({type:'turn',by:d.id}),next:()=>send({type:'next'}),player:addPlayer,names:rename,demo:demoShot,
    floor:()=>{showFloor=!showFloor;draw()},
    replay:d=>replay(d.id,d.reel),resume:()=>send({type:'resume'}),
    async end(){
      if(session.kind==='cup'&&!await ask('Stop the tournament?','The games played so far are kept.','Stop tournament'))return;
      if(!counted(session).length){const id=session.id;await store.remove(id);return show(null)}
      await send({type:'end'});scrollTo(0,0);
    },
    async delete(){if(!await ask('Delete this session?','Its shots are gone for good.','Delete session',true))return;await store.remove(session.id);await show(null);toast('Session deleted')},
    async camera(){
      if(!store.remote){remember({demo:!demoOn()});draw();return toast(demoOn()?'Demo camera on. Its shots are simulated.':'Demo camera off')}
      const on=!camera;({camera}=await store.call('camera',{id:session.id,on,take:true}));draw();toast(camera?'Cameras are counting':'Cameras off');
    },
  };
  function press(event){
    const b=event.target.closest('[data-qp]');
    if(b&&root.contains(b)){event.preventDefault();return attempt(async()=>actions[b.dataset.qp](b.dataset))}
    const floor=event.target.closest('.qp-aim .arena');
    if(floor){const at=tapped(floor,event);if(at){spot=at;draw()}}
  }
  addEventListener('storage',e=>{if(e.key==='fieldhouse-linked'&&root?.isConnected){location.reload();return}if(e.key===storeKey&&store&&!store.remote&&!store.cloud&&root?.isConnected){if(session)store.get(session.id).then(got=>{session=got.session;draw()},()=>show(null));else list().then(draw)}});
  document.addEventListener('visibilitychange',()=>{if(root?.isConnected)awake()});

  async function refreshLibrary(mine){
    while(mine===turnOf&&root.isConnected){
      await sleep(20000);
      if(mine!==turnOf||!root.isConnected||document.hidden||!store.cloud)continue;
      if(!session){await list();if(mine===turnOf)draw()}
      else if(session.archive&&session.inProgress){
        const id=session.id;
        const fresh=await store.get(id).catch(()=>null);
        if(fresh&&mine===turnOf&&session?.id===id&&fresh.session.version!==session.version){session=fresh.session;draw()}
      }
    }
  }
  async function poll(mine){
    let wait=0;
    while(mine===turnOf&&root.isConnected){
      await sleep(wait||(!session?5000:camera?600:1500));wait=0;
      if(mine!==turnOf||!root.isConnected||document.hidden||!store.remote)continue;
      try{
        if(!session){await list();draw();continue}
        if(session.review)continue;
        const id=session.id,got=await store.get(id,session.version);
        if(session?.id!==id)continue;
        unit=got.unit;
        const was=camera;
        camera=got.camera;
        if(got.session&&got.session.version>=session.version)session=got.session;
        // A finished game lets go of the cameras by itself. Only a surprise needs a message.
        if(was&&!camera&&open(session))toast('The cameras stopped counting this session.');
        if(problem){problem='';toast('Connected again')}
        if(guessing(session)&&!waiting(session).length){
          const c=homeCourt;
          seen=(await store.call('lineup',{id})).people.map(p=>({...p,feet:shotDistance({spot:{x:p.xy[0],y:p.xy[1]},court:c})??0})).sort((x,y)=>x.feet-y.feet);
        }
        draw();
      }catch(e){
        if(e.status===404)await show(null);
        else if(!problem){problem=e.message;toast(e.message)}
        wait=2500;
      }
    }
  }
  // The ball and the people the cameras can see right now, drawn on the same floor.
  async function follow(mine){
    let seen=false;
    while(mine===turnOf&&root.isConnected){
      await sleep(camera&&session?110:900);
      const svg=root.querySelector('.arena');
      if(!store.remote||!camera||!session||document.hidden||!svg?._scene)continue;
      const sample=await store.call('live',{id:session.id}).catch(()=>null),any=!!(sample?.ball||sample?.players?.length);
      if((any||seen)&&svg.isConnected)live(svg,sample);
      seen=any;
    }
  }
  return {
    view:()=>view.id,profile,
    // Drawn once into its own part of the page. The rest of the app never redraws over it.
    async mount(node,id=view.id){
      if(root===node&&id===view.id)return;
      if(!hosted&&hasInvitation()){
        const code=takeInvitation();
        await attempt(()=>profileCall('claim',{},code));
      }
      const next=hosted&&hasUnit&&staff()?'unit':!hosted&&linkedProfile()?'cloud':'browser';
      root=node;drawn='';root.onclick=press;
      if(store?.kind!==next)store=Object.assign(next==='unit'?unitStore():next==='cloud'?profileStore():browserStore(),{kind:next});
      const mine=++turnOf;
      await show(id,{push:false});
      if(store.remote){poll(mine);follow(mine)}
      if(store.cloud)refreshLibrary(mine);
      const what=linked;linked=null;
      if(what==='setup'&&!hosted)wifiSetup();
      else if(!session&&['shoot','free'].includes(what))await actions.start({kind:what});
      else if(!session&&['game','cup'].includes(what))choose(what);
    },
    start:input=>start(input),
  };
}

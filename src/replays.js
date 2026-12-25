import {replayTrack,sequence,timeline} from './replay-track.js';
import {court,describe,jersey,rimLabel,safe,shotDistance,youthCourt} from './gamecast.js';
import {crest,icon} from './identity.js';
import {periodLabel,pointsFor} from './scoring.js';

export function shotBook(events,teams,opening={home:0,away:0},ids={}){
  const tally={...opening},items=[];
  for(const play of events){
    if(play.voided)continue;
    tally[play.side]+=pointsFor(play);
    if(play.type!=='shot')continue;
    const track=replayTrack(play);
    items.push({play,track,team:teams[play.side],teams,ids,tally:{...tally},period:periodLabel(play.period),
      score:tally.home+' – '+tally.away,clock:play.clock||'',timing:track?timeline(track):null});
  }
  return items;
}

export function collections(items){
  const recorded=items.filter(s=>s.track);
  const groups=new Map([['All shots',items],['Tracked shots',recorded],['Made baskets',recorded.filter(s=>s.play.made)],
    ['Rim contact',recorded.filter(s=>s.track.sector)],['Misses',recorded.filter(s=>!s.play.made)],
    ['Three-pointers',recorded.filter(s=>s.play.value===3)],['Free throws',recorded.filter(s=>s.play.value===1)]]);
  if(recorded.every(s=>s.play.made||s.track.sector))groups.delete('Misses');
  const players=new Map();
  for(const s of recorded){
    if(!s.play.playerId)continue;
    if(!players.has(s.play.playerId))players.set(s.play.playerId,[]);
    players.get(s.play.playerId).push(s);
  }
  for(const rows of players.values()){
    const first=rows[0].play;
    const name=first.jersey===''?first.playerName:rows[0].team+' · #'+first.jersey+' '+first.playerName;
    groups.set(name,Object.assign(rows,{player:first}));
  }
  return [...groups].filter(([,rows])=>rows.length).map(([name,rows])=>[name,rows,rows.player]);
}

// The opening card of a reel. Counts describe tracked clips, not the player's full line.
export function reelTitle(name,rows,player){
  const clips=rows.filter(s=>s.track),made=clips.filter(s=>s.play.made).length;
  const first=clips[0],last=clips.at(-1),{teams}=first;
  const count=clips.length+(clips.length===1?' tracked shot':' tracked shots')+', '+made+' made';
  if(first.plain)return {name:player?.playerName||name,detail:clips.every(s=>s.play.value===1)?'Free throws':'Shoot around',note:count};
  return player?{name:player.playerName,number:player.jersey,side:player.side,detail:teams[player.side],note:count}:
    {name,detail:teams.home+' vs '+teams.away,note:count+(first.period===last.period?' · '+first.period:' · '+first.period+' to '+last.period)};
}

// What the evidence supports, in one line. Uncertainty is stated, never smoothed over.
export function evidence({play:p,track:t}){
  if(!t)return p.type==='shot'&&p.spot?'Location from the scorebook. No ball tracking for this shot.':'No ball tracking for this shot.';
  const gap=t.gaps.reduce((n,[a,b])=>n+b-a,0);
  return [t.sector?rimLabel(t.sector)+', estimated from the ball’s path':
      !t.rimVisible?'Track ends before the rim':p.made?'':'Rim contact unconfirmed',
    t.arc?'Dotted flight is estimated':'',gap?'Ball out of view for '+(gap/1000).toFixed(1)+' s':'',p.version?'Corrected play':''].filter(Boolean).join('. ');
}

const angles=[['auto','Auto'],['wide','Side'],['rim','Rim'],['top','Top'],['court','Court']];
const speeds=[1,.5,.25],speedNames=['Normal speed','Half speed','Quarter speed'];
const formats=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp9','video/webm'];

// reel: true for every tracked shot, or the name of a collection to open and run.
export function openReplays({items,id,simulation=false,allowed=()=>true,reel=false}){
  if(!items.length||!allowed())return;
  document.querySelector('dialog.fh-replays')?.close();
  const quick=!!items[0].number,solo=quick&&items.every(s=>s.plain&&s.team===items[0].team);
  const groups=collections(items).filter(([name,rows],i)=>!quick||!i||rows.length<items.length),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const dialog=document.createElement('dialog');
  dialog.className=quick?'fh-replays rp-quick':'fh-replays';
  dialog.setAttribute('aria-label','3D shot replay');
  dialog.innerHTML=`<header class="rp-head"><div class="rp-score" role="status"></div>
      <div class="rp-seg rp-compare" role="group" aria-label="Compare original footage" hidden>
        <button data-original="off" aria-pressed="true">3D only</button><button data-original="left" aria-label="Compare left camera">Left cam</button><button data-original="right" aria-label="Compare right camera">Right cam</button>
      </div>
      ${simulation?'<span class="rp-sim">Simulation</span>':''}<button type="button" class="rp-icon" data-close aria-label="Close replay">${icon('close')}</button></header>
    <section class="rp-stage"><div class="rp-picture"><canvas tabindex="0"></canvas><button type="button" class="rp-reset" data-reset hidden>Reset view</button>
      <span class="rp-hint">Drag to look around</span></div><div class="rp-source" hidden><video muted playsinline preload="auto"></video><span></span></div><div class="rp-empty" role="status"></div></section>
    <section class="rp-desk">
      <div class="rp-caption"><div class="rp-who"></div></div>
      <div class="rp-tools">
        <div class="rp-scrub"><div class="rp-marks" aria-hidden="true"></div><input type="range" aria-label="Replay position" min="0" max="1000" step="1" value="0"></div>
        <div class="rp-play"><button type="button" class="rp-icon" data-step="-1" aria-label="Previous shot">${icon('prev')}</button>
          <button type="button" class="rp-icon rp-main" data-toggle aria-label="Play">${icon('play')}</button>
          <button type="button" class="rp-icon" data-step="1" aria-label="Next shot">${icon('next')}</button></div>
        <button type="button" class="btn" data-focus aria-pressed="false">${icon('rim')}Freeze at rim</button>
        <div class="rp-seg rp-angles" role="group" aria-label="Camera angle">${angles.map(([key,name])=>`<button type="button" data-angle="${key}" aria-pressed="${key==='auto'}">${name}</button>`).join('')}</div>
        <div class="rp-saver"><span class="rp-options"></span><form class="rp-save" hidden><fieldset><legend>Clip</legend><div class="rp-seg">
            <label><input type="radio" name="scope" value="shot" checked><span>This shot</span></label><label><input type="radio" name="scope" value="reel"><span>Whole reel</span></label></div></fieldset>
          <fieldset><legend>Shape</legend><div class="rp-seg"><label><input type="radio" name="shape" value="wide" checked><span>Landscape</span></label><label><input type="radio" name="shape" value="tall"><span>Vertical</span></label></div></fieldset>
          <p>Silent video, saved only on this device. Check before sharing players’ names.</p>
          <button class="pri">Save video</button><div class="rp-progress" hidden><progress max="1" value="0"></progress><span role="status"></span><button type="button" class="btn" data-cancel>Cancel</button></div></form></div></div>
    </section>
    <aside class="rp-rail"><div class="rp-set">${quick?`<button class="btn rp-library" type="button" aria-expanded="false">${icon('list')}Shots (${items.length})</button>`: ''}<select aria-label="Highlight reel">${groups.map(([name,rows],i)=>`<option value="${i}">${safe(name)} (${rows.length})</option>`).join('')}</select>
      <button type="button" class="btn" data-run>${icon('play')}Play all</button></div><div class="rp-shots"></div></aside>`;
  document.body.append(dialog);
  const find=s=>dialog.querySelector(s),canvas=find('canvas'),picture=find('.rp-picture'),slider=find('.rp-scrub input');
  const empty=find('.rp-empty'),toggle=find('[data-toggle]'),freeze=find('[data-focus]'),more=find('.rp-options'),panel=find('.rp-save');
  const run=find('[data-run]'),list=find('.rp-shots'),filter=find('.rp-set select'),reset=find('[data-reset]'),hint=find('.rp-hint');
  const library=find('.rp-library');
  function showShots(on){
    if(!library)return;
    library.setAttribute('aria-expanded',String(on));
    library.innerHTML=on?icon('close')+'Close list':icon('list')+'Shots ('+items.length+')';
    dialog.classList.toggle('rp-browse',on);
    if(on)list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }
  if(library)library.onclick=()=>showShots(!dialog.classList.contains('rp-browse'));
  let rows=items,group=0,current,player,elapsed=0,frame=0,last=0,running=false,frozen=false,angle='auto',speed=0,alive=true,unit=1,job=null;
  let orbit={yaw:0,pitch:0,zoom:1},make,menu,savable=false;
  const mime=canvas.captureStream&&window.MediaRecorder&&formats.find(type=>MediaRecorder.isTypeSupported(type));
  const playable=()=>player&&current?.track;
  const compare=find('.rp-compare'),source=find('.rp-source'),movie=find('video'),label=find('.rp-source span');
  let original='off';
  // No media request until someone asks to compare. Both surfaces follow
  // the same exposure time, including slow motion, seeks and the rim hold.
  function syncClip(){
    if(source.hidden||!current?.timing||!movie.readyState||movie.seeking)return;
    const {timing,play}=current;
    // Include the camera's lead-in and follow-through during the 3D holds.
    // Never extend the reconstruction past the measured samples.
    const seconds=(play.clip.end+timing.sample(elapsed))/1000;
    const remaining=timing.duration-elapsed;
    const target=Math.max(0,Math.min(movie.duration,elapsed<850?seconds*elapsed/850:
      remaining<850?movie.duration+(seconds-movie.duration)*remaining/850:seconds));
    if(Math.abs(movie.currentTime-target)>.015)movie.currentTime=target;
  }
  movie.onloadedmetadata=movie.onseeked=syncClip;
  movie.onerror=()=>{label.textContent='Original unavailable'};
  function compareWith(key){
    original=key;
    const clip=current?.play.clip;
    compare.hidden=!clip;
    source.hidden=!clip||key==='off';
    picture.parentNode.classList.toggle('paired',!source.hidden);
    for(const b of compare.children)b.setAttribute('aria-pressed',String(b.dataset.original===key));
    if(source.hidden){
      if(movie.hasAttribute('src')){movie.removeAttribute('src');movie.load()}
    }else{
      label.textContent=(key==='left'?'Left':'Right')+' camera · Approx. sync';
      const url='/review/'+clip.number+'-'+key+'.mp4';
      if(movie.getAttribute('src')!==url)movie.src=url;
      syncClip();
    }
  }
  for(const b of compare.children)b.onclick=()=>compareWith(b.dataset.original);
  const tracked=()=>rows.filter(s=>s.track);
  const after=step=>{const clips=tracked();return clips[clips.indexOf(current)+step]};

  // Speed and saving wait in a More menu, so the picture and the shots keep the room.
  function options(){
    if(!menu)return;
    const html=menu([...speedNames.map((label,i)=>({label,on:i===speed,attrs:{'data-speed':String(i)}})),
      '-',savable&&{label:'Save video',icon:'download',attrs:{'data-save':true}}],{label:['','½×','¼×'][speed],name:'Speed and saving'});
    if(more.dataset.speed===String(speed)&&more.dataset.savable===String(savable))return;
    const focused=more.contains(document.activeElement);
    more.innerHTML=html;more.dataset.speed=speed;more.dataset.savable=savable;
    if(focused)more.querySelector('button').focus({preventScroll:true});
  }
  function controls(){
    const done=current.timing&&elapsed>=current.timing.duration,name=frame?'Pause':done?'Play again':'Play';
    if(toggle.ariaLabel!==name){toggle.ariaLabel=name;toggle.innerHTML=icon(frame?'pause':'play')}
    freeze.setAttribute('aria-pressed',String(frozen));
    if(current.timing){
      slider.value=elapsed/current.timing.duration*1000;
      slider.style.setProperty('--at',(elapsed/current.timing.duration*100).toFixed(2)+'%');
      slider.setAttribute('aria-valuetext',`${(elapsed/1000).toFixed(1)} of ${(current.timing.duration/1000).toFixed(1)} seconds`);
    }
  }
  function paint(){
    syncClip();
    if(!playable())return controls();
    const next=running&&after(1);
    player.draw(elapsed,{view:angle,graphics:false,unit,orbit,enter:running&&frame&&current!==tracked()[0]?elapsed:null,leave:next&&frame?current.timing.duration-elapsed:null});
    controls();
  }
  function pause(){cancelAnimationFrame(frame);frame=0;last=0}
  function tick(now){
    if(!alive)return;
    elapsed=Math.min(current.timing.duration,elapsed+(last?Math.min(100,now-last)*speeds[speed]:0));
    last=now;
    if(elapsed<current.timing.duration){frame=requestAnimationFrame(tick);paint();return}
    const next=running&&after(1);
    if(next)return select(next,true);
    pause();running=false;paint();
  }
  function play(){
    if(!playable())return;
    pause();frozen=false;
    if(elapsed>=current.timing.duration)elapsed=0;
    frame=requestAnimationFrame(tick);controls();
  }
  function turn(next){
    orbit=next;reset.hidden=!orbit.yaw&&!orbit.pitch&&orbit.zoom===1;
    if(!frame)paint();
  }
  const level=()=>turn({yaw:0,pitch:0,zoom:1});
  function look(key){
    angle=key;level();
    for(const b of dialog.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(b.dataset.angle===key));
    paint();
  }
  function atRim(){
    if(!current.track?.rimVisible)return;
    pause();running=false;frozen=true;
    if(angle==='wide'||angle==='court')look('auto');
    // Auto cuts overhead here, where the four sides of the rim read best.
    elapsed=current.timing.impact+(current.track.sector?1000:0);
    paint();
  }
  function select(item,autoplay=false){
    if(!item||!alive)return;
    pause();frozen=false;
    const {play:p,track:t,teams,ids,tally}=item,changed=item!==current;
    current=item;
    compareWith(original);
    const mark=side=>`<span class="${side}">${crest(ids?.[side],teams[side])}<b>${safe(teams[side])}</b></span>`;
    find('.rp-score').innerHTML=item.plain?`<span class="home"><b>${safe(item.team)}</b></span><strong>${safe(item.plain)}</strong>`:`${mark('home')}<strong>${tally.home}<i>–</i>${tally.away}</strong>${mark('away')}<small>${safe([item.period,item.clock].filter(Boolean).join(' '))}</small>`;
    const distance=shotDistance(p),facts=evidence(item);
    find('.rp-who').innerHTML=`${jersey(p,true)}<div><strong>${item.number?'Shot '+item.number+(solo?'':' · '):''}${solo?'':safe(p.playerName||item.team)}</strong><span>${describe(p)}${distance!=null&&p.value!==1?', '+distance.toFixed(1)+' ft':''}</span>${facts?`<small>${safe(facts)}</small>`:''}</div>`;
    canvas.setAttribute('aria-label',`3D replay. ${p.playerName||item.team}, ${describe(p).toLowerCase()}. ${facts}`);
    for(const row of list.children)row.setAttribute('aria-pressed',String(rows[+row.dataset.clip]===item));
    const active=list.querySelector('[aria-pressed=true]');
    if(active&&list.scrollHeight>list.clientHeight)list.scrollTo({top:active.offsetTop-list.clientHeight*.4,behavior:calm||!changed?'auto':'smooth'});
    const shown=!!t&&!!player;
    picture.hidden=!shown;empty.hidden=shown;
    find('.rp-tools').dataset.off=String(!shown);
    for(const el of [slider,toggle,...dialog.querySelectorAll('[data-angle]')])el.disabled=!shown;
    freeze.disabled=!shown||!t.rimVisible;
    savable=!!mime&&shown;options();
    find('[data-step="-1"]').disabled=rows.indexOf(item)<=0;
    find('[data-step="1"]').disabled=rows.indexOf(item)>=rows.length-1;
    if(!t){
      const spot=p.spot?court({shots:[p],latest:p,teams,side:p.side,court:p.court||youthCourt,action:()=>''}):'';
      empty.innerHTML=(spot.replaceAll('role="button" tabindex="0"',''))+`<p>${safe(evidence(item))}</p>`;
      return controls();
    }
    const share=ms=>(ms/item.timing.duration*100).toFixed(2);
    find('.rp-marks').innerHTML=item.timing.gaps.map(([a,b])=>`<i class="gap" style="left:${share(a)}%;width:${share(b-a)}%"></i>`).join('')+
      (t.rimVisible?`<i class="rim" style="left:${share(item.timing.impact)}%"></i>`:'');
    if(!player){if(!make)return;empty.innerHTML='<p>Setting up the court…</p>';return}
    if(changed)level();
    player.load(item);
    elapsed=autoplay||item.number?0:item.timing.impact+(t.sector?1000:0);
    if(!autoplay&&!item.number&&t.rimVisible)frozen=true;
    if(autoplay)play();
    paint();
  }
  function fill(index,item,autoplay){
    group=index;rows=groups[index][1];filter.value=String(index);
    run.disabled=!player||!tracked().length;
    list.innerHTML=rows.map((s,i)=>{
      const p=s.play,sector=s.track?.sector;
      return `<button type="button" data-clip="${i}">${jersey(p)}<span><b>${s.number?'Shot '+s.number+(solo?'':' · '):''}${solo?'':safe(p.playerName||s.team)}</b><small>${describe(p)}${sector?', '+rimLabel(sector).toLowerCase():s.track?'':', not tracked'}</small></span>
        <span class="rp-at"><strong>${s.score.replaceAll(' ','')}</strong><small>${safe([s.period,s.clock].filter(Boolean).join(' '))}</small></span></button>`;
    }).join('');
    select(item||tracked()[0]||rows[0],autoplay);
  }
  function all(){showShots(false);running=true;select(tracked()[0],true)}

  filter.onchange=()=>{showShots(false);running=!calm;fill(+filter.value,null,!calm)};
  list.onclick=e=>{const b=e.target.closest('[data-clip]');if(b){running=false;showShots(false);select(rows[+b.dataset.clip],!calm);if(library&&library.offsetWidth)library.focus({preventScroll:true})}};
  toggle.onclick=()=>{if(frame){pause();paint()}else play()};
  run.onclick=all;freeze.onclick=()=>frozen?play():atRim();reset.onclick=level;
  slider.oninput=()=>{pause();running=frozen=false;elapsed=current.timing.duration*slider.value/1000;paint()};
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b?.dataset.angle)look(b.dataset.angle);
    else if(b?.dataset.step)go(+b.dataset.step);
    else if(b?.dataset.speed){speed=+b.dataset.speed;options()}
    else if(b?.hasAttribute('data-save'))return job||open(true);
    if(!panel.hidden&&!job&&!e.target.closest('.rp-saver'))open(false);
  });
  const go=step=>{const next=rows[rows.indexOf(current)+step];if(next){running=false;select(next,!calm&&!!next.track)}};
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('select')||e.target.closest('.rp-save'))return;
    const key=e.key.toLowerCase(),slide=e.target===slider,n=angles[+key-1];
    if(key===' '&&!e.target.matches('button'))toggle.click();
    else if(key==='f')freeze.click();
    else if(key==='n'||key==='p')go(key==='n'?1:-1);
    else if(n&&playable())look(n[0]);
    else if(!slide&&playable()&&(key==='arrowleft'||key==='arrowright')){
      pause();running=frozen=false;elapsed=Math.max(0,Math.min(current.timing.duration,elapsed+(key==='arrowleft'?-100:100)));paint();
    }else return;
    e.preventDefault();
  });
  // Look around the frozen or moving picture. The recorded path never changes.
  let grab=null;
  const held=new Map();
  canvas.onpointerdown=e=>{
    held.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);
    grab={x:e.clientX,y:e.clientY,...orbit,spread:0};hint.classList.add('done');
  };
  canvas.onpointermove=e=>{
    if(!grab||!held.has(e.pointerId))return;
    held.set(e.pointerId,[e.clientX,e.clientY]);
    if(held.size===2){
      const [a,b]=[...held.values()],spread=Math.hypot(a[0]-b[0],a[1]-b[1]);
      grab.spread||=spread;turn({...orbit,zoom:Math.max(.6,Math.min(2.6,grab.zoom*spread/grab.spread))});
    }else if(!grab.spread)turn({...orbit,yaw:grab.yaw-(e.clientX-grab.x)*.008,pitch:Math.max(-1.5,Math.min(1.4,grab.pitch+(e.clientY-grab.y)*.006))});
  };
  canvas.onpointerup=canvas.onpointercancel=e=>{held.delete(e.pointerId);if(!held.size)grab=null};
  canvas.addEventListener('wheel',e=>{e.preventDefault();turn({...orbit,zoom:Math.max(.6,Math.min(2.6,orbit.zoom*Math.exp(-e.deltaY*.0012)))})},{passive:false});
  const fit=new ResizeObserver(()=>{
    const {width,height}=picture.getBoundingClientRect();
    if(!width||!height)return;
    const scale=Math.min(devicePixelRatio||1,2,1680/width);
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);unit=canvas.width/width;
    if(!frame)paint();
  });
  fit.observe(picture);

  /* ---------- saving ---------- */
  function open(show){panel.hidden=!show;(show?panel.querySelector('input:checked'):more.querySelector('button'))?.focus()}
  const status=text=>{find('.rp-progress span').textContent=text};
  panel.onsubmit=async e=>{
    e.preventDefault();
    if(job||!make||!playable())return;
    const form=new FormData(panel),whole=form.get('scope')==='reel',tall=form.get('shape')==='tall';
    const list=whole?rows:[current],film=sequence(list,{card:whole?2100:0}),[name,,who]=groups[group];
    const title=whole&&reelTitle(name,list,who);
    const mine=job={stop:false};
    pause();running=false;paint();
    for(const el of panel.querySelectorAll('fieldset,.pri'))el.disabled=true;
    find('.rp-progress').hidden=false;status('Getting ready');
    const output=document.createElement('canvas'),parts=[];
    output.width=tall?720:1280;output.height=tall?1280:720;
    let shot,stream,note='Video saved.';
    try{
      shot=make(output,{simulation});
      shot.load(film.clips[0].item);await shot.ready();
      const show=t=>{const at=film.at(t);shot.load(at.item);shot.draw(at.t,{title:at.card&&title,enter:at.index?at.enter:null,leave:at.index<film.clips.length-1?at.leave:null});return at.index};
      show(0);
      stream=output.captureStream(30);
      const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});
      const ended=new Promise((done,fail)=>{recorder.onstop=done;recorder.onerror=()=>fail(Error('Recorder stopped'))});
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      recorder.start(1000);
      let t=0,then=performance.now(),index=0;
      while(t<film.duration&&!mine.stop&&alive){
        await new Promise(requestAnimationFrame);
        const now=performance.now(),upcoming=film.at(Math.min(film.duration,t+34)).index;
        t=Math.min(film.duration,t+Math.min(66,now-then));then=now;
        // Building the next clip takes a moment. Leave that pause out of the file.
        const load=upcoming!==index&&film.at(t).index!==index;
        if(load)recorder.pause();
        index=show(t);
        if(load){recorder.resume();then=performance.now()}
        find('progress').value=t/film.duration;
        status(Math.ceil((film.duration-t)/1000)+' s left');
      }
      await new Promise(done=>setTimeout(done,120));
      recorder.stop();await ended;
      if(!mine.stop&&alive&&allowed()&&parts.length){
        const link=document.createElement('a'),what=whole?(who?'number-'+who.jersey:name):current.period+' shot '+(items.indexOf(current)+1);
        link.href=URL.createObjectURL(new Blob(parts,{type:mime.split(';')[0]}));
        link.download=`Fieldhouse ${what} ${tall?'vertical':'landscape'}`.toLowerCase().replace(/[^a-z0-9]+/g,'-')+(mime.includes('mp4')?'.mp4':'.webm');
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      }else note='Cancelled.';
    }catch{note='This browser could not save the video. Try Chrome or Edge.'}
    stream?.getTracks().forEach(track=>track.stop());shot?.dispose();job=null;
    if(!alive)return;
    for(const el of panel.querySelectorAll('fieldset,.pri'))el.disabled=false;
    find('progress').value=0;status(note);find('[data-cancel]').hidden=true;
    setTimeout(()=>{if(alive&&!job){find('.rp-progress').hidden=true;find('[data-cancel]').hidden=false}},4000);
  };
  find('[data-cancel]').onclick=()=>{if(job)job.stop=true};

  find('[data-close]').onclick=()=>dialog.close();
  const check=setInterval(()=>{if(!allowed())dialog.close()},400);
  const hide=()=>{if(document.hidden&&frame){pause();paint()}};
  document.addEventListener('visibilitychange',hide);
  dialog.oncancel=e=>{if(!panel.hidden&&!job){e.preventDefault();open(false)}};
  dialog.onclose=()=>{
    alive=false;clearInterval(check);cancelAnimationFrame(frame);fit.disconnect();
    document.removeEventListener('visibilitychange',hide);
    movie.removeAttribute('src');movie.load();
    player?.dispose();dialog.remove();
  };
  dialog.showModal();
  toggle.focus({preventScroll:true});
  make=()=>{};
  const start=typeof reel==='string'?Math.max(0,groups.findIndex(([name])=>name===reel)):reel?Math.max(0,groups.findIndex(([name])=>name==='Tracked shots')):0;
  const target=reel?null:items.find(s=>s.play.id===id)||items.find(s=>s.track)||items[0];
  fill(start,target,false);
  if(!items.some(s=>s.track))return;
  import('./menu.js').then(({moreMenu})=>{menu=moreMenu;options()});
  import('./replay-video.js').then(async({video})=>{
    await Promise.all(['700 30px "Barlow Condensed"','600 14px Inter'].map(face=>document.fonts.load(face)));
    if(!alive)return;
    make=video;player=video(canvas,{simulation});
    run.disabled=!tracked().length;
    running=!!reel&&!calm;
    select(current,!calm);
  }).catch(()=>{
    if(!alive)return;
    player=null;picture.hidden=true;empty.hidden=false;savable=false;options();run.disabled=true;
    empty.innerHTML='<p>This browser cannot draw the 3D replay. The shot list still works.</p>';
  });
}

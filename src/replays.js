import {replayTrack,timeline} from './replay-track.js';
import {periodLabel,pointsFor} from './scoring.js';

const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const result=p=>(p.made?'Made ':'Missed ')+(p.value===1?'FT':p.value+'PT');

export function shotBook(events,teams,opening={home:0,away:0}){
  const tally={...opening},items=[];
  for(const play of events){
    if(play.voided)continue;
    tally[play.side]+=pointsFor(play);
    if(play.type!=='shot')continue;
    const track=replayTrack(play);
    items.push({play,track,team:teams[play.side],period:periodLabel(play.period),
      score:tally.home+' – '+tally.away,clock:play.clock||'',timing:track?timeline(track):null});
  }
  return items;
}

export function collections(items){
  const recorded=items.filter(s=>s.track);
  const groups=new Map([['All shots',items],['Camera shots',recorded],['Made baskets',recorded.filter(s=>s.play.made)],
    ['Rim contact',recorded.filter(s=>s.track.sector)],['Misses',recorded.filter(s=>!s.play.made)],
    ['Three-pointers',recorded.filter(s=>s.play.value===3)],['Free throws',recorded.filter(s=>s.play.value===1)]]);
  const players=new Map();
  for(const s of recorded){
    if(!s.play.playerId)continue;
    if(!players.has(s.play.playerId))players.set(s.play.playerId,[]);
    players.get(s.play.playerId).push(s);
  }
  for(const rows of players.values()){
    const first=rows[0],name=first.team+' · #'+first.play.jersey+' '+first.play.playerName;
    groups.set(name,rows);
  }
  return [...groups].filter(([,rows])=>rows.length);
}

export function openReplays({items,id,simulation=false,allowed=()=>true,reel=false}){
  if(!items.length||!allowed())return;
  document.querySelector('dialog.fh-replays')?.close();
  const dialog=document.createElement('dialog');
  dialog.className='fh-replays';
  dialog.setAttribute('aria-label','Shot replay');
  const groups=collections(items);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  dialog.innerHTML=`<header class="rp-head"><div><img src="/assets/mark.svg" width="31" alt="">Shot replay</div>
    <span>${simulation?'Simulation':'Gamecast'}</span><button class="ghost" data-close>Close</button></header>
    <section class="rp-grid">
      <div class="rp-stage">
        <div class="rp-picture"><canvas width="1440" height="810" aria-label="3D shot reconstruction"></canvas>
          <div class="rp-empty" role="status"></div></div>
        <div class="rp-tools">
          <button data-toggle class="pri">Play</button>
          <input type="range" aria-label="Replay timeline" min="0" max="1000" step="1" value="0">
          <button data-focus class="ghost">At rim</button>
          <select aria-label="Camera view" data-view><option value="auto">Auto</option><option value="side">Sideline</option><option value="rim">Rim</option><option value="top">Overhead</option></select>
          <select aria-label="Playback speed" data-rate><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
        </div>
        <div class="rp-caption"><div><strong></strong><span></span></div><button class="btn" data-save>Save clip</button></div>
        <div class="rp-note" role="status"></div>
      </div>
      <aside class="rp-rail"><div class="rp-set"><select aria-label="Highlight reel">${groups.map(([name,rows],i)=>`<option value="${i}">${safe(name)} (${rows.length})</option>`).join('')}</select>
        <button class="btn" data-run>Play reel</button></div>
        <div class="rp-shots"></div></aside>
    </section>`;
  document.body.append(dialog);
  const find=s=>dialog.querySelector(s), canvas=find('canvas'), slider=find('input');
  const empty=find('.rp-empty'),toggle=find('[data-toggle]'),focus=find('[data-focus]'),save=find('[data-save]');
  const rate=find('[data-rate]'),view=find('[data-view]'),run=find('[data-run]'),list=find('.rp-shots');
  const note=find('.rp-note'),filter=find('.rp-set select');
  let rows=items,current,player,elapsed=0,request,started=0,sequence=false,recorder,alive=true,rendered=null;
  const canSave=!!(canvas.captureStream&&window.MediaRecorder);
  const control=()=>{toggle.textContent=request?'Pause':elapsed>=current.timing?.duration?'Replay':'Play'};
  function stop(){
    cancelAnimationFrame(request);request=0;started=0;control();
  }
  function paint(){
    if(!player||!current.track)return;
    const {duration,sample}=current.timing;
    slider.value=elapsed/duration*1000;
    player.draw(sample(elapsed),view.value);
    control();
  }
  function tick(now){
    if(!alive||!dialog.open)return;
    if(!started)started=now;
    elapsed=Math.min(current.timing.duration,elapsed+Math.min(100,now-started)*Number(rate.value));
    started=now;
    paint();
    if(elapsed>=current.timing.duration){
      stop();
      if(recorder?.state==='recording')recorder.stop();
      const next=sequence&&rows.slice(rows.indexOf(current)+1).find(s=>s.track);
      if(next)select(next,true);
      else sequence=false;
    }else request=requestAnimationFrame(tick);
  }
  function play(){
    stop();
    if(!player||!current.track)return;
    if(elapsed>=current.timing.duration)elapsed=0;
    request=requestAnimationFrame(tick);control();
  }
  function select(item,autoplay=false){
    if(!item||!alive)return;
    current=item;stop();
    const {play:p,track:t}=item;
    const title=(p.playerName?('#'+p.jersey+' '+p.playerName):item.team)+' · '+result(p);
    find('.rp-caption strong').textContent=t?(t.sector?'Estimated contact · '+t.sector+' rim':
      t.rimVisible?'Rim contact unconfirmed':'Partial track · rim out of view'):title;
    find('.rp-caption span').textContent=[t?p.playerName||item.team:item.period,
      t?result(p):item.score,t?.gaps.length?'Gap in tracking':'',p.version?'Corrected':''].filter(Boolean).join('  ·  ');
    canvas.setAttribute('aria-label',title+(t?.sector?' · estimated '+t.sector+' rim':''));
    for(const row of list.children)row.setAttribute('aria-pressed',String(rows[+row.dataset.clip]===item));
    const active=list.querySelector('[aria-pressed=true]');
    if(active)list.scrollTop=active.offsetTop-list.clientHeight*.4;
    empty.hidden=!!t&&!!player;canvas.hidden=!empty.hidden;
    find('.rp-tools').hidden=!empty.hidden;
    save.hidden=!canSave||!empty.hidden;
    focus.disabled=!t?.rimVisible;
    note.textContent='';
    if(!t){
      empty.innerHTML=`<b>${safe(title)}</b><span>${p.spot?'Recorded location · '+safe(p.spot.x)+', '+safe(p.spot.y)+' ft':'Scorebook entry'}<br>No paired camera track for this shot.</span>`;
      return;
    }
    if(!player){empty.textContent='Loading court…';return}
    if(item!==rendered){player.load(item);rendered=item}
    elapsed=autoplay?0:item.timing.impact;
    paint();
    if(autoplay)play();
  }
  function showRows(index,item,autoplay){
    rows=groups[index][1];filter.value=String(index);
    const shots=rows.filter(s=>s.track);
    run.disabled=!shots.length;
    list.innerHTML=rows.map(({play:p,period,clock,track,score},i)=>`<button data-clip="${i}">
      <span class="rp-shirt ${p.side==='home'?'home':'away'}">${safe(p.jersey||'–')}</span>
      <span><b>${safe(p.playerName||rows[i].team)}</b><small>${period} ${safe(clock)} · ${result(p)}${track?.sector?' · '+track.sector+' rim':track?'':' · Log only'}</small></span>
      <strong>${score}</strong></button>`).join('');
    select(item||shots[0]||rows[0],autoplay);
  }
  filter.onchange=()=>{sequence=false;showRows(+filter.value,null,!reduced)};
  list.onclick=e=>{
    const b=e.target.closest('[data-clip]');
    if(b){sequence=false;select(rows[+b.dataset.clip],!reduced)}
  };
  toggle.onclick=()=>request?stop():play();
  run.onclick=()=>{sequence=true;select(rows.find(s=>s.track),true)};
  focus.onclick=()=>{stop();sequence=false;elapsed=current.timing.impact;view.value='top';paint()};
  slider.oninput=()=>{stop();sequence=false;elapsed=current.timing.duration*slider.value/1000;paint()};
  view.onchange=paint;
  function lock(locked){
    for(const el of [filter,run,slider,toggle,focus,rate,view,save,...list.children])el.disabled=locked;
    if(!locked)focus.disabled=!current.track?.rimVisible;
  }
  save.onclick=()=>{
    const mime=['video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9','video/webm'].find(v=>MediaRecorder.isTypeSupported(v));
    if(!mime){note.textContent='Video export unavailable in this browser.';return}
    sequence=false;stop();elapsed=0;paint();
    const stream=canvas.captureStream(30),parts=[];
    const cleanup=()=>{stream.getTracks().forEach(t=>t.stop());lock(false)};
    try{
      recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5500000});
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      recorder.onstop=()=>{
        cleanup();
        if(!alive||!allowed()||!parts.length)return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob(parts,{type:mime}));
        link.download='Fieldhouse-'+current.period+'-shot-'+(items.indexOf(current)+1)+(mime.includes('mp4')?'.mp4':'.webm');
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),20000);
        note.textContent='Clip ready. Keep player information private.';
      };
      recorder.start();lock(true);note.textContent='Saving a silent replay on this device…';play();
    }catch{cleanup();note.textContent='Clip export unavailable on this device.'}
  };
  find('[data-close]').onclick=()=>dialog.close();
  const check=setInterval(()=>{if(!allowed())dialog.close()},400);
  const hide=()=>{if(document.hidden&&request&&recorder?.state!=='recording')stop()};
  document.addEventListener('visibilitychange',hide);
  dialog.onclose=()=>{
    alive=false;clearInterval(check);stop();document.removeEventListener('visibilitychange',hide);
    if(recorder?.state==='recording')recorder.stop();
    player?.dispose();dialog.remove();
  };
  dialog.showModal();
  const target=items.find(s=>s.play.id===id)||items.find(s=>s.track)||items[0];
  sequence=reel&&!reduced;
  showRows(0,target,false);
  if(!items.some(s=>s.track))return;
  import('./replay-video.js').then(async ({video})=>{
    await document.fonts.ready;
    if(!alive)return;
    player=video(canvas,simulation);
    select(current,!reduced);
  }).catch(()=>{
    empty.hidden=false;canvas.hidden=true;find('.rp-tools').hidden=save.hidden=true;
    empty.textContent='3D replay needs WebGL 2. The shot log is still available.';
    run.disabled=true;
  });
}

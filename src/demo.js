import {rimPanel,rimFrame,frameAt} from './court.js';
import {crest} from './identity.js';
import demo from './demo-game.js';
import {scoreboard,floor,player,ball,trail,mark,box,safe,name,action} from './live-tracker.js';
const {scenes,result}=demo;
const $=id=>document.getElementById(id);
const g={home:'Lakeside Lightning',away:'Summit Select',clubs:{home:'demo-lightning',away:'demo-select'},opening:{home:0,away:0}};
const c={length:84,width:50,height:10,ft:19,lane:12,rim:5.25,arc:19.75,corner:19.75};
const players={home:['12','4','21','33'],away:['8','11','24','35']};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let time=0,total=0,index=-1,lastKey='',playing=false,chart=false,elapsed=0,prior=0,hits=false;
const ledger=[];
scenes.forEach((s,i)=>{
  s.start=total;s.number=i;s.duration=s.sample?4.8:3.55;
  s.settle=s.sample?2.32:.65;
  s.before=ledger.slice();
  if(s.play)ledger.push(s.play);
  if(s.stat)ledger.push(s.stat);
  if(s.credit)ledger[ledger.length-1]={...ledger.at(-1),...s.credit};
  s.after=ledger.slice();total=Math.round((total+s.duration)*100)/100;
});
$('timeline').max=total;
$('method').textContent=`${result.frames} pairs of generated images passed through the simulation. The scorebook handled ${result.automatic} automatic shots, ${result.reviews} reviews and ${result.duplicates} duplicate deliveries. The final book includes ${result.plays} attempts across both ends. Assists and rebounds are scorer entries.`;
$('plays').innerHTML=scenes.map((s,i)=>{
  const p=s.play||s.credit;
  const side=s.play?.side||(s.q<=2?'home':'away');
  return `<button data-jump="${i}"><span class="lt-number ${side}">${safe(p?.jersey||s.num||'–')}</span>
    <span><b>${p?.playerName?safe(p.playerName):safe(s.title)}</b><small>Q${s.q} · ${s.clock} · ${s.play?action(s.play):s.kind}</small></span>
    <span>${s.score.join('–')}</span></button>`;
}).join('');
$('player').add(new Option('All shooters',''));
for(const person of new Map(ledger.filter(e=>e.playerId).map(e=>[e.playerId,e])).values()){
  $('player').add(new Option(name(person),person.playerId));
}
const rink=$('floor');
const misses=scenes.filter(s=>s.play?.sector);
let marks,motion,panel;
function setCourt(s){
  if(chart||['Final','Halftime'].includes(s.kind)){
    rink.innerHTML=floor(c);
  }else{
    const manual=s.kind==='Manual'||s.kind==='Correction';
    const side=s.play?.side||'home';
    const inset=manual?`<aside class="lt-rim lt-post"><div class="lt-angle">Scorekeeper</div>
      ${crest(g.clubs[side],g[side])}<div class="lt-call"><b>${s.credit?'Reassigned':'+'+s.play.value+' points'}</b>
      <small>${safe((s.play||s.credit).playerName)}</small></div></aside>`:rimPanel();
    rink.innerHTML=`<div class="lt-dual">${floor(c,s.kind==='Manual'?'left':'right')}${inset}</div>`;
  }
  marks=rink.querySelector('.lt-marks');
  motion=rink.querySelector('.lt-motion');
  panel=rink.querySelector('.lt-rim');
}
function formation(s,progress){
  const p=s.play||s.after.at(-1);
  if(s.kind==='Final'||s.kind==='Halftime')return plot(s.after.filter(p=>p.spot));
  const side=s.side||p?.side||'home', jersey=String(s.num||p?.jersey||'?');
  const other=side==='home'?'away':'home', right=s.kind!=='Manual';
  const x=s.side?s.sample?.[0]?.[1]:p?.spot?.x, y=s.side?s.sample?.[0]?.[2]:p?.spot?.y;
  const shooter=[x??70,y??25];
  const list=players[side].filter(n=>n!==jersey).slice(0,3);
  const positions=[
    [[20,5],[9,44],[13,15],[13,34],[27,12],[25,40],[7,20]],
    [[10,8],[22,42],[27,14],[16,35],[16,12],[28,37],[9,30]],
    [[31,11],[14,42],[9,14],[20,35],[23,13],[31,37],[7,18]],
    [[18,43],[10,6],[29,35],[17,13],[24,40],[31,15],[8,30]]
  ][s.number%4];
  // Leave the lane and the basket clear during a free throw.
  if(p?.value===1)positions.splice(0,7,[28,9],[28,41],[12,33],[12,17],[6,33],[6,17],[39,24]);
  const occupied=[shooter];
  const team=positions.map(([u,v],i)=>{
    const offset=1.7*Math.sin(i*2.3+s.number);
    const step=Math.min(1,Math.max(0,(progress-.05*(i%4))*1.24));
    const advance=reduce||p?.value===1?0:step*step*(3-2*step);
    const xx=u+offset-advance*[4,2,-3,2,-2,5,1][i], yy=v+advance*[3,-2,4,-2,4,-5,1][i]+offset;
    const pair=right?[94-xx,yy]:[xx,50-yy];
    for(const point of occupied){
      const dx=pair[0]-point[0],dy=pair[1]-point[1],d=Math.hypot(dx,dy);
      if(d<5.4){
        pair[0]=point[0]+(dx||.01)*5.4/Math.max(.01,d);
        pair[1]=point[1]+dy*5.4/Math.max(.01,d);
      }
    }
    pair[0]=Math.min(91.3,Math.max(2.7,pair[0]));
    pair[1]=Math.min(47.5,Math.max(2.5,pair[1]));
    occupied.push(pair);
    return player(pair,i<3?side:other,i<3?list[i]:players[other][i-3]);
  });
  return team.join('')+`<circle cx="${shooter[0]}" cy="${50-shooter[1]}" r="2.85" fill="none" stroke="var(--brand)" stroke-width=".35"/>`+
    player(shooter,side,jersey);
}
function plot(shots){
  // Keep every overlapping attempt visible and retain a leader to its release spot.
  const used=[];
  return shots.map(p=>{
    const {x,y}=p.spot;
    for(let k=0;k<80;k++){
      const radius=3.25*Math.sqrt(k);
      const spot={x:x+radius*Math.cos(k*2.4),y:y+radius*Math.sin(k*2.4)};
      if(spot.x<2||spot.x>92||spot.y<2||spot.y>48||used.some(q=>Math.hypot(q.x-spot.x,q.y-spot.y)<3.1))continue;
      used.push(spot);
      return (k?`<path d="M${x} ${50-y}L${spot.x} ${50-spot.y}" stroke="white" stroke-width=".16"/>`:'')+mark({...p,spot});
    }
    return mark(p);
  }).join('');
}
function focusScene(s){
  index=s.number;
  for(const [i,node] of [...$('plays').children].entries())node.setAttribute('aria-pressed',i===index);
  for(const b of document.querySelectorAll('[data-q]'))b.setAttribute('aria-pressed',s.q===+b.dataset.q);
  const list=$('plays'),current=list.children[index];
  list.scrollTop=current.offsetTop-list.offsetTop-list.clientHeight*.37;
  $('back').disabled=!index;
  $('forward').disabled=index===scenes.length-1;
}
function draw(){
  const s=scenes.findLast(s=>s.start<=time)||scenes[0];
  if(index!==s.number)focusScene(s);
  elapsed=time-s.start;
  const done=elapsed>=s.settle||['Final','Halftime'].includes(s.kind);
  const key=[index,done,chart,hits,$('player').value].join('|');
  const entries=done?s.after:s.before;
  if(lastKey!==key){
    if(rink.dataset.scene!==index+'-'+chart){setCourt(s);rink.dataset.scene=index+'-'+chart}
    lastKey=key;
    $('hits').setAttribute('aria-pressed',hits);
    $('back').disabled=hits?index===misses[0].number:!index;
    $('forward').disabled=hits?index===misses.at(-1).number:index===scenes.length-1;
    const score=done?s.score:scenes[index-1]?.score||[0,0];
    $('board').innerHTML=scoreboard({...g,score,status:s.kind==='Final'?'Final':s.kind==='Halftime'?'Halftime':s.clock,period:s.q});
    $('box').innerHTML=box(g,entries);
    $('player').hidden=!chart;
    $('court').setAttribute('aria-pressed',!chart&&!hits);$('map').setAttribute('aria-pressed',chart);
    if(chart){
      const located=entries.filter(e=>e.spot&&(!$('player').value||e.playerId===$('player').value));
      const made=located.filter(e=>e.made).length;
      motion.innerHTML='';
      marks.innerHTML=plot(located);
      $('story').innerHTML=`<div><h2>${made} of ${located.length} located attempts made</h2><p>● Make &nbsp; × Miss &nbsp; · &nbsp; Includes free throws</p></div>`;
    }else{
      const p=s.play||s.credit;
      const distance=p?.spot?Math.hypot(Math.min(p.spot.x,94-p.spot.x)*c.length/94-c.rim,p.spot.y-25):null;
      const info=[p?.playerName&&name(p),distance!=null&&distance.toFixed(1)+' ft',done&&s.stat&&action(s.stat)+' · '+name(s.stat)].filter(Boolean);
      const title=!done&&s.sample&&s.play?(s.play.value===1?'Free throw':s.play.value+'-point attempt'):s.title;
      $('story').innerHTML=`<div><h2>${safe(title)}</h2><p>${info.length?info.join(' &nbsp; / &nbsp; '):safe(s.caption)}</p></div>`+
        (s.play&&done?`<strong>${s.play.made?'+'+s.play.value:'Miss'}</strong>`:'');
    }
  }
  if(!chart){
    let phase=Math.min(1,Math.max(0,(elapsed-.2)/(s.settle-.2)));
    marks.innerHTML=formation(s,Math.min(1,elapsed/s.duration));
    const sample=s.sample;
    if(sample?.length){
      if(s.play?.sector){
        // Let the viewer inspect the closest sampled frame of an accepted hit.
        const distance=p=>Math.hypot(Math.hypot((94-p[1])*c.length/94-c.rim,p[2]-25)-.75,p[3]-c.height);
        const impact=sample.reduce((a,b)=>distance(a)<distance(b)?a:b);
        const fraction=(impact[0]-sample[0][0])/(sample.at(-1)[0]-sample[0][0]);
        phase=phase<.52?fraction*phase/.52:phase<.8?fraction:fraction+(1-fraction)*(phase-.8)/.2;
      }
      const at=sample[0][0]+(sample.at(-1)[0]-sample[0][0])*phase;
      const visible=sample.filter(p=>p[0]<=at+.001);
      const end=frameAt(sample,at);
      const lost=!end||done&&s.kind==='No score';
      motion.innerHTML=trail(visible.length&&!lost?[...visible,end]:visible)+(lost?'':ball(end.slice(1),at*.18));
      rimFrame(panel,c,'right',s.play,sample,at,done,s.kind);
    }else motion.innerHTML='';
  }
  $('timeline').value=time;
  $('elapsed').textContent=clock(time)+' / '+clock(total);
  $('play').textContent=playing?'Pause':time>=total?'Replay':time===0?'Play game':'Play';
}
function tick(now){
  if(!playing)return;
  if(prior)time=Math.min(total,time+Math.min(150,now-prior)*Number($('speed').value)/1000);
  prior=now;
  if(hits&&time>=scenes[index].start+scenes[index].duration){
    const next=misses.find(s=>s.number>index);
    if(next)time=next.start;
    else{time=scenes[index].start+scenes[index].duration-.01;playing=false}
  }
  if(time>=total)playing=false;
  draw();
  if(playing)requestAnimationFrame(tick);
}
function setTime(t,run=false){
  time=t>total-.051?total:Math.min(total,Math.max(t,0));prior=0;
  const start=!playing&&run;
  playing=run;
  draw();
  if(start)requestAnimationFrame(tick);
}
function jump(i,rimOnly=false){
  chart=false;hits=rimOnly;
  const s=scenes[i];
  if(s)setTime(s.start+(reduce?s.settle:0),!reduce);
}
$('play').onclick=()=>{
  const again=hits&&index===misses.at(-1).number&&elapsed>=scenes[index].duration-.02;
  setTime(again?misses[0].start:time>=total?0:time,!playing);
};
$('back').onclick=()=>hits?jump(misses.findLast(s=>s.number<index)?.number,true):jump(index-1);
$('forward').onclick=()=>hits?jump(misses.find(s=>s.number>index)?.number,true):jump(index+1);
$('timeline').oninput=e=>{hits=false;setTime(+e.target.value)};
$('plays').onclick=e=>{const b=e.target.closest('[data-jump]');if(b)jump(+b.dataset.jump)};
$('quarters').onclick=e=>{if(e.target.dataset.q)jump(scenes.findIndex(s=>s.q===+e.target.dataset.q))};
$('map').onclick=()=>{chart=true;hits=false;setTime(time)};
$('hits').onclick=()=>jump(misses[0].number,true);
$('court').onclick=()=>{chart=hits=false;draw()};
$('player').onchange=draw;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setTime(time)});
const auto=new URLSearchParams(location.search).has('play')&&!reduce;
if(location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('practice')){
  const practice=document.createElement('a');
  practice.textContent='Try a play';
  practice.href='/practice';
  document.querySelector('header div').append(practice);
}
if(new URLSearchParams(location.search).has('rim'))jump(misses[0].number,true);
else setTime(0,auto);
const movie=$('reel'), theater=$('theater');
function screen(at){
  setTime(time);
  if(!theater.open)theater.showModal();
  movie.currentTime=at;
  movie.play().catch(()=>{ /* Native play controls remain available. */ });
}
$('watch').onclick=()=>screen(index===scenes.length-2?24:6*Math.max(0,misses.indexOf(scenes[index])));
$('closeReel').onclick=()=>theater.close();
theater.onclose=()=>movie.pause();
$('chapters').onclick=e=>{if(e.target.dataset.at)screen(Number(e.target.dataset.at))};
movie.ontimeupdate=()=>{
  const chapter=6*Math.min(4,Math.floor(movie.currentTime/6));
  for(const b of $('chapters').children)b.setAttribute('aria-pressed',+b.dataset.at===chapter);
};
if(new URLSearchParams(location.search).has('film')){
  movie.muted=true;
  screen(0);
}

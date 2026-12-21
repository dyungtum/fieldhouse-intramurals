import demo from './demo-game.js';
import {scoreboard,floor,player,ball,trail,elevation,mark,contact,box,safe,name,action} from './live-tracker.js';
const {scenes,result}=demo;
const $=id=>document.getElementById(id);
const g={home:'Lakeside Lightning',away:'Summit Select',clubs:{home:'demo-lightning',away:'demo-select'},opening:{home:0,away:0}};
const c={length:84,width:50,height:10,ft:19,lane:12,rim:5.25,arc:19.75,corner:19.75};
const players={home:['12','4','21','33'],away:['8','11','24','35']};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let time=0,total=0,index=-1,lastKey='',playing=false,chart=false,elapsed=0,prior=0;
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
rink.innerHTML=floor(c);
const marks=rink.querySelector('.lt-marks'), motion=rink.querySelector('.lt-motion');
function formation(s,progress){
  const p=s.play||s.after.at(-1);
  if(s.kind==='Final'||s.kind==='Halftime')return plot(s.after.filter(p=>p.spot));
  const side=s.side||p?.side||'home', jersey=String(s.num||p?.jersey||'?');
  const other=side==='home'?'away':'home', right=s.kind!=='Manual';
  const x=s.side?s.sample?.[0]?.[1]:p?.spot?.x, y=s.side?s.sample?.[0]?.[2]:p?.spot?.y;
  const shooter=[x??70,y??25];
  const list=players[side].filter(n=>n!==jersey).slice(0,3);
  const positions=[[20,5],[9,44],[12,15],[12,34],[27,12],[25,40],[6,23]];
  const occupied=[shooter];
  const advance=reduce?1:Math.sin(progress*Math.PI/2);
  const team=positions.map(([u,v],i)=>{
    const offset=1.7*Math.sin(i*2.3+s.number);
    const xx=u+offset-advance*(i%3+1.1), yy=v+advance*(i%2?-2:2)+offset;
    const pair=right?[94-xx,yy]:[xx,50-yy];
    for(const point of occupied){
      const dx=pair[0]-point[0],dy=pair[1]-point[1],d=Math.hypot(dx,dy);
      if(d<5.4){
        pair[0]=point[0]+(dx||.01)*5.4/Math.max(.01,d);
        pair[1]=point[1]+dy*5.4/Math.max(.01,d);
      }
    }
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
  const key=[index,done,chart,$('player').value].join('|');
  const entries=done?s.after:s.before;
  if(lastKey!==key){
    lastKey=key;
    const score=done?s.score:scenes[index-1]?.score||[0,0];
    $('board').innerHTML=scoreboard({...g,score,status:s.kind==='Final'?'Final':s.kind==='Halftime'?'Halftime':s.clock,period:s.q});
    $('box').innerHTML=box(g,entries);
    $('source').textContent=s.kind==='Camera'?'Camera · right hoop':s.kind==='Manual'?'Scorer · left hoop':s.kind;
    $('source').hidden=chart;$('player').hidden=!chart;
    $('court').setAttribute('aria-pressed',!chart);$('map').setAttribute('aria-pressed',chart);
    if(chart){
      const located=entries.filter(e=>e.spot&&(!$('player').value||e.playerId===$('player').value));
      const made=located.filter(e=>e.made).length;
      motion.innerHTML='';
      marks.innerHTML=plot(located);
      $('story').innerHTML=`<div><h2>${made} of ${located.length} located attempts made</h2><p>● Make &nbsp; × Miss &nbsp; · &nbsp; Includes free throws</p></div>`;
    }else{
      $('story').innerHTML=`<div><h2>${safe(s.title)}</h2><p>${safe(s.caption)}</p>${s.stat?`<small>Scorer · ${action(s.stat)} · ${name(s.stat)}</small>`:''}</div>`+
        (s.play&&!s.play.made?contact(s.play):'');
    }
  }
  if(!chart){
    const phase=Math.min(1,Math.max(0,(elapsed-.2)/(s.settle-.2)));
    marks.innerHTML=formation(s,Math.min(1,elapsed/s.duration));
    const sample=s.sample;
    if(sample?.length){
      const at=sample[0][0]+(sample.at(-1)[0]-sample[0][0])*phase;
      const visible=sample.filter(p=>p[0]<=at+.001);
      const end=visible.at(-1);
      const lost=at-end[0]>85||done&&s.kind==='No score';
      motion.innerHTML=trail(visible)+(lost?'':ball(end.slice(1)))+elevation(sample,at,c.height,true);
    }else motion.innerHTML='';
    if(done&&s.play){
      const x=s.kind==='Manual'?6:88;
      motion.innerHTML+=`<g transform="translate(${x} 5)"><rect x="-4.6" y="-2.7" width="9.2" height="4.8" rx=".8" fill="var(--stadium)"/><text text-anchor="middle" y=".68" font-size="2.75" font-weight="700" fill="white">${s.play.made?'+'+s.play.value:'MISS'}</text></g>`;
    }
  }
  $('timeline').value=time;
  $('elapsed').textContent=clock(time)+' / '+clock(total);
  $('play').textContent=playing?'Pause':time>=total?'Replay':time===0?'Play game':'Play';
}
function tick(now){
  if(!playing)return;
  if(prior)time=Math.min(total,time+Math.min(150,now-prior)*Number($('speed').value)/1000);
  prior=now;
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
function jump(i){
  chart=false;
  const s=scenes[i];
  if(s)setTime(s.start+(reduce?s.settle:0),!reduce);
}
$('play').onclick=()=>setTime(time>=total?0:time,!playing);
$('back').onclick=()=>jump(index-1);
$('forward').onclick=()=>jump(index+1);
$('timeline').oninput=e=>setTime(+e.target.value);
$('plays').onclick=e=>{const b=e.target.closest('[data-jump]');if(b)jump(+b.dataset.jump)};
$('quarters').onclick=e=>{if(e.target.dataset.q)jump(scenes.findIndex(s=>s.q===+e.target.dataset.q))};
$('map').onclick=()=>{chart=true;setTime(time)};
$('court').onclick=()=>{chart=false;draw()};
$('player').onchange=draw;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setTime(time)});
const auto=new URLSearchParams(location.search).has('play')&&!reduce;
if(location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('practice')){
  const practice=document.createElement('a');
  practice.textContent='Try a play';
  practice.href='/practice';
  document.querySelector('header div').append(practice);
}
setTime(0,auto);

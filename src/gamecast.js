// The Gamecast surface shared by game day, the staff tracker and the demo.
// Everything here is drawn from the scorebook. Nothing fills in a missing play.
import {floorHalf,halfPoint,basketball,frameAt} from './court.js';
import {crest,icon} from './identity.js';
import {periodLabel,playerStats,pointsFor,sides,statNames} from './scoring.js';

export const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export const youthCourt={length:94,width:50,rim:5.25,ft:19,lane:16,arc:23.75,corner:22,height:10};
const pct=(m,a)=>a?Math.round(100*m/a)+'%':'–';
const shotName={1:'free throw',2:'2-pointer',3:'3-pointer'};
export const describe=e=>e.type==='shot'?(e.made?'Made ':'Missed ')+shotName[e.value]:
  statNames[e.type]||'Score adjustment '+(e.delta>0?'+':'−')+Math.abs(e.delta);
export const rimLabel=sector=>sector[0].toUpperCase()+sector.slice(1)+' rim';

export function shotDistance(e){
  if(!e.spot)return null;
  const c=e.court||youthCourt,right=e.basket?e.basket==='right':e.spot.x>47;
  return Math.hypot((right?94-e.spot.x:e.spot.x)*c.length/94-c.rim,(e.spot.y-25)*c.width/50);
}
// A miss carries a sector only when the detector resolved the deflection.
export const contactOf=e=>e.contact&&e.contact.made===e.made?e.contact.sector:e.made===false?e.sector||null:null;

// Running score, in recorded order. Voided plays never appear.
export function feed(events,opening={home:0,away:0}){
  const score={...opening},rows=[];
  events.forEach((event,i)=>{
    if(event.voided)return;
    score[event.side]+=pointsFor(event);
    rows.push({event,number:i+1,score:{...score}});
  });
  return rows;
}
export function leadText(score,teams){
  const gap=score.home-score.away;
  return gap?`${teams[gap>0?'home':'away']} by ${Math.abs(gap)}`:`Tied at ${score.home}`;
}

export const jersey=(e,big=false)=>`<span class="gc-shirt ${e.side}${big?' big':''}" aria-hidden="true">${safe(e.jersey===0?'0':e.jersey||'–')}</span>`;

/* ---------- the court ---------- */
// Spread attempts from the same spot so each one can be read and tapped.
function spread(shots,place,gap,box){
  const used=[];
  return shots.map(shot=>{
    const [x,y]=place(shot);
    let at=[x,y];
    for(let k=0;k<160;k++){
      const r=gap*.62*Math.sqrt(k);
      at=[x+r*Math.cos(k*2.4),y+r*Math.sin(k*2.4)];
      if(at[0]>box[0]&&at[0]<box[2]&&at[1]>box[1]&&at[1]<box[3]&&
          used.every(q=>Math.hypot(q[0]-at[0],q[1]-at[1])>=gap))break;
    }
    used.push(at);
    return {shot,at,from:[x,y]};
  });
}
function mark({shot:e,at:[x,y],from},{latest,action,teams}){
  const label=`${e.playerName||teams[e.side]}, ${describe(e).toLowerCase()}, ${periodLabel(e.period)}${latest?', latest shot':''}`;
  const moved=Math.hypot(x-from[0],y-from[1])>.6;
  return `<g class="court-shot ${e.side} ${e.made?'made':'miss'}${latest?' latest':''}" role="button" tabindex="0" ${action(e)} aria-label="${safe(label)}">
    <title>${safe(label)}</title>${moved?`<path class="gc-lead" d="M${from.map(n=>n.toFixed(2)).join(' ')}L${x.toFixed(2)} ${y.toFixed(2)}"/>`:''}
    <g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><circle class="gc-hit" r="2.7"/>${latest?'<circle class="gc-halo" r="2.9"/>':''}
    <circle class="gc-dot" r="${latest?2.05:1.4}"/>${latest?`<text y=".78">${safe(e.jersey||'')}</text>`:
      e.made?'':'<path class="gc-x" d="M-.58 -.58L.58 .58M-.58 .58L.58 -.58"/>'}</g></g>`;
}

export function court({shots,latest,teams,side='',court:c=youthCourt,action=e=>`data-act="gdShotReplay" data-id="${safe(e.id)}"`}){
  const shown=side||latest?.side||'home';
  return `<div class="gc-court" data-show="${shown}">${sides.map(key=>{
    const mine=shots.filter(e=>e.side===key&&e.spot).sort((a,b)=>(b===latest)-(a===latest));
    const spots=spread(mine,e=>halfPoint(e.spot,key,e.court||c,c,e.basket),2.95,[1.6,1.6,c.length/2-1.6,c.width-1.6]);
    return floorHalf(c,key,teams[key],spots.reverse().map(s=>mark(s,{latest:s.shot===latest,action,teams})).join(''));
  }).join('')}</div>`;
}
export const legend=`<div class="gc-legend"><span><i class="made"></i>Made</span><span><i class="miss"></i>Missed</span></div>`;

/* ---------- the current play ---------- */
export function playCard(e,{teams,score,assist,action,clock=''}){
  if(!e)return '';
  const sector=contactOf(e),distance=shotDistance(e),tracked=e.trace?.length>1;
  const facts=[distance!=null&&Math.round(distance)+' ft',assist&&'assist by '+assist.playerName,
    sector&&rimLabel(sector).toLowerCase()+', estimated'].filter(Boolean).join(', ');
  return `<button type="button" class="gc-now ${e.side}${tracked?'':' plain'}" ${action(e)} aria-label="${safe(`${tracked?'Watch':'Open'} ${e.playerName||teams[e.side]}, ${describe(e).toLowerCase()}`)}">
    ${tracked?`<span class="gc-poster" data-poster="${safe(e.id)}:${e.version||0}"><span class="gc-play">${icon('play')}</span></span>`:''}
    <span class="gc-who">${jersey(e,true)}<span><b>${safe(e.playerName||teams[e.side])}</b>
      <span class="gc-what">${describe(e)}${facts?`<span>${safe(facts)}</span>`:''}</span></span></span>
    <span class="gc-then"><strong>${score.home}–${score.away}</strong><span>${[periodLabel(e.period),safe(clock)].filter(Boolean).join(' ')}</span><span>${safe(leadText(score,teams))}</span></span>
    <span class="gc-go">${tracked?'Watch in 3D':'Shot details'}${icon('right')}</span></button>`;
}

// A total that folds away on a phone, where the page is one long column.
const block=(cls,title,body,fold)=>fold?`<details class="gc-block fold ${cls}" data-keep-open><summary><h3>${title}</h3></summary>${body}</details>`:
  `<section class="gc-block ${cls}"><h3>${title}</h3>${body}</section>`;

/* ---------- shooting ---------- */
function zone(e){
  const c=e.court||youthCourt;
  if(e.value===1)return 'Free throws';
  if(e.value===3)return Math.abs(e.spot.y-25)*c.width/50>c.corner-1.2&&Math.min(e.spot.x,94-e.spot.x)*c.length/94<14?'Corner 3s':'Other 3s';
  return shotDistance(e)<5?'At the rim':'Other 2s';
}
export function splits(events,teams,ids,fold){
  const shots=events.filter(e=>e.type==='shot'&&!e.voided);
  const rows=[['Field goals',e=>e.value>1,'main'],['3-pointers',e=>e.value===3],['Free throws',e=>e.value===1]];
  const spots=shots.filter(e=>e.spot);
  for(const label of ['At the rim','Other 2s','Corner 3s'])if(spots.some(e=>zone(e)===label))rows.push([label,e=>e.spot&&zone(e)===label,'area']);
  const cell=(side,test)=>{
    const mine=shots.filter(e=>e.side===side&&test(e)),made=mine.filter(e=>e.made).length;
    return `<td><b>${mine.length?made+'/'+mine.length:'–'}</b><span>${mine.length?pct(made,mine.length):''}</span></td>`;
  };
  return block('gc-splits','Shooting',`<table><thead><tr><th scope="col"><span class="vh">Shot</span></th>${sides.map(s=>
    `<th scope="col">${crest(ids?.[s]||teams[s],teams[s])}<span class="vh">${safe(teams[s])}</span></th>`).join('')}</tr></thead><tbody>${rows.map(([label,test,cls=''])=>
    `<tr class="${cls}"><th scope="row">${label}</th>${sides.map(s=>cell(s,test)).join('')}</tr>`).join('')}</tbody></table>`,fold);
}

// Where tracked misses met the ring. Counts only validated sectors.
export function rimMap(events,action,fold,tip=''){
  const misses=events.filter(e=>e.type==='shot'&&!e.voided&&!e.made&&e.trace?.length>1);
  if(!misses.length)return '';
  const count=Object.fromEntries(['front','right','back','left'].map(s=>[s,misses.filter(e=>contactOf(e)===s).length]));
  const total=Object.values(count).reduce((a,b)=>a+b,0),peak=Math.max(1,...Object.values(count));
  const place={back:[24,-79],right:[92,7],front:[0,103],left:[-92,7]},turn={right:0,front:90,left:180,back:270};
  return block('gc-rim','Where misses hit',`<svg viewBox="-125 -120 250 236" role="img" aria-label="${safe(Object.entries(count).map(([k,n])=>rimLabel(k)+' '+n).join(', '))}">
      <path class="gc-glass" d="M-76 -106H76"/><path class="gc-neck" d="M-5 -106H5V-69H-5Z"/>
      <circle class="gc-ring" r="62"/>${Object.entries(count).map(([k,n])=>n?`<path class="gc-sector" transform="rotate(${turn[k]})" style="--n:${(.45+.55*n/peak).toFixed(2)}" d="M48.9 -38.2A62 62 0 0 1 48.9 38.2"/>`:'').join('')}
      ${Object.entries(count).map(([k,n])=>`<text class="${n?'':'none'}" x="${place[k][0]}" y="${place[k][1]}">${n}</text>`).join('')}
      <text class="gc-total" y="6">${total} of ${misses.length}</text><text class="gc-unit" y="24">located</text></svg>
    <p>Estimated from ball tracking${tip}</p>
    ${total?`<button type="button" class="btn" ${action}>${icon('play')}Watch rim contact</button>`:''}`,fold);
}

export function reels(groups,action,fold){
  const rows=groups.filter(([,items])=>items.some(s=>s.track));
  if(!rows.length)return '';
  return block('gc-reels','Highlights',`<ul>${rows.map(([key,items,who])=>{
    const n=items.filter(s=>s.track).length;
    return `<li><button type="button" ${action(key)}>${who?jersey(who):`<span class="gc-reel-icon">${icon('film')}</span>`}
      <span><b>${safe(who?who.playerName:key)}</b>${who?`<small>${safe(items[0].team)}</small>`:''}</span><span>${n} shot${n===1?'':'s'}</span>${icon('play')}</button></li>`;
  }).join('')}</ul>`,fold);
}

/* ---------- motion on the court ---------- */
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawPlay(layer,e,c,ms){
  const done=ms>=e.trace.at(-1)[0],point=p=>halfPoint({x:p[1],y:p[2]},e.side,e.court||c,c,e.basket);
  const seen=e.trace.filter(p=>p[0]<=ms),now=frameAt(e.trace,ms);
  const line=seen.map((p,i)=>(i&&p[0]-seen[i-1][0]<=85?'L':'M')+point(p).map(n=>n.toFixed(2)).join(' ')).join('');
  layer.innerHTML=`<path class="gc-trail under" d="${line}"/><path class="gc-trail" d="${line}"/>`+
    (now&&!done?basketball(...point(now),.85+now[3]/22,ms*.18):'');
}
export function animate(root,e,c=youthCourt){
  const layer=root.querySelector('.gc-half.'+e.side+' .gc-motion');
  if(!layer||!(e.trace?.length>1))return;
  cancelAnimationFrame(root._frame);
  const first=e.trace[0][0],last=e.trace.at(-1)[0],began=performance.now();
  if(reduced())return drawPlay(layer,e,c,last);
  (function step(now){
    if(!layer.isConnected)return;
    const ms=Math.min(last,first+Math.max(0,now-began)/1.6);
    drawPlay(layer,e,c,ms);
    if(ms<last)root._frame=requestAnimationFrame(step);
  })(began);
}
export const settle=(root,e,c=youthCourt)=>{
  const layer=root.querySelector('.gc-half.'+e.side+' .gc-motion');
  if(layer&&e.trace?.length>1)drawPlay(layer,e,c,e.trace.at(-1)[0]);
};

// One still per tracked shot, rendered from the same data as the replay.
const stills=new Map();
export async function poster(root,item){
  const box=root.querySelector('[data-poster]');
  if(!box||!item?.track)return;
  const key=box.dataset.poster;
  if(!stills.has(key))stills.set(key,(async()=>{
    await new Promise(done=>(window.requestIdleCallback||(fn=>setTimeout(fn,250)))(done,{timeout:1500}));
    const {still}=await import('./replay-video.js');
    return still(item);
  })().catch(()=>null));
  const url=await stills.get(key);
  if(url&&box.isConnected&&box.dataset.poster===key)box.style.backgroundImage=`url(${url})`;
  if(stills.size>24)stills.delete(stills.keys().next().value);
}
export {playerStats};

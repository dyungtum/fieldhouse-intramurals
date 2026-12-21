import {crest} from './identity.js';
import {periodLabel,playerStats,pointsFor,sides} from './scoring.js';
export {scoreboard,floor,player,ball,trail,elevation,mark,contact,box,safe,name,action};

const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const color=side=>sides.includes(side)?'var(--'+side+')':'var(--mut)';
const pct=(m,a)=>a?Math.round(100*m/a)+'%':'—';
const courtDefault={length:94,width:50,rim:5.25,ft:19,lane:12,arc:19.75,corner:19.75,height:10};
const name=p=>p.playerName?`#${safe(p.jersey)} ${safe(p.playerName)}`:'Unassigned';
const action=p=>p.type==='shot'?(p.made?'Made ':'Missed ')+(p.value===1?'free throw':p.value+'-pointer'):
  p.type==='adjustment'?'Score adjustment '+(p.delta>0?'+':'')+p.delta:p.type==='assist'?'Assist':'Rebound';

function scoreboard(g){
  const club=s=>`<div class="lt-club ${s}">${crest(g.clubs?.[s],g[s])}<div><small>${s}</small>${safe(g[s])}</div></div>`;
  return `<div class="lt-score" aria-live="polite">${club('home')}<div class="lt-total">
    <small>${safe(g.status)} · ${periodLabel(g.period)}</small><strong>${g.score.join(' – ')}</strong></div>${club('away')}</div>`;
}

function floor(c){
  const {length:l,width:w,rim:r,ft,lane,arc,corner}=c;
  const half=w/2, edge=Math.min(corner,arc), join=r+Math.sqrt(arc*arc-edge*edge);
  const key=`<g transform="translate(0 ${half})">
    <rect y="${-lane/2}" width="${ft}" height="${lane}" fill="currentColor" fill-opacity=".57"/>
    <path d="M${ft} -6a6 6 0 0 1 0 12"/><path stroke-dasharray=".8 .6" d="M${ft} -6a6 6 0 0 0 0 12"/>
    ${arc?`<path d="M0 -${edge}H${join}A${arc} ${arc} 0 0 1 ${join} ${edge}H0"/>`:''}
    <path d="M${r} -4a4 4 0 0 1 0 8M${r-1.25} -3v6" stroke-width=".34"/>
    <circle cx="${r}" r=".78" stroke="var(--brand)" stroke-width=".38"/>
    ${[7,10,13,16].map(x=>`<path d="M${x} -${lane/2}v-.85M${x} ${lane/2}v.85"/>`).join('')}</g>`;
  return `<svg class="lt-floor" viewBox="-3 -3 100 56" role="img" aria-label="Court from the scorer’s table">
    <defs><pattern id="planks" width="14" height="2" patternUnits="userSpaceOnUse">
      <path d="M0 0h14v1H0Z" fill="white" opacity=".025"/><path d="M0 0v1m6 0v1" stroke="white" stroke-width=".1" opacity=".1"/></pattern></defs>
    <rect width="94" height="50" fill="url(#planks)"/>
    <g transform="scale(${94/l} ${50/w})" fill="none" stroke="var(--on-stadium)" stroke-width=".21">
      <g color="var(--home)">${key}</g><g color="var(--away)" transform="translate(${l} 0) scale(-1 1)">${key}</g>
      <path d="M0 0H${l}V${w}H0ZM${l/2} 0V${w}"/>
      <circle cx="${l/2}" cy="${half}" r="6" fill="var(--stadium)"/></g>
    <image href="/assets/mark.svg" x="43" y="22" width="8" height="6"/>
    <g class="lt-marks"></g><g class="lt-motion"></g></svg>`;
}
const player=(xy,side,label,age=0)=>`<g transform="translate(${xy[0]} ${50-xy[1]})" opacity="${Math.max(.4,1-age/800)}">
  <circle r="2.18" fill="${color(side)}" stroke="white" stroke-width=".25"/>
  <text text-anchor="middle" y=".77" font-size="2.18" font-weight="700" fill="white">${safe(label)}</text></g>`;
function ball([x,y,z]){
  return `<g transform="translate(${x} ${50-y}) scale(${.83+z/28})" fill="var(--brand)">
    <circle r="1.12" stroke="white" stroke-width=".17"/><path d="M-1 0h2M0 -1v2M-.7 -.75Q0 0 -.7 .75M.7 -.75Q0 0 .7 .75" fill="none" stroke="var(--stadium)" stroke-width=".12"/></g>`;
}
function path(points,coords){
  return points.map((p,i)=>(i&&p[0]-points[i-1][0]<=85?'L':'M')+coords(p).join(' ')).join('');
}
function trail(trace){
  return `<path d="${path(trace,p=>[p[1],50-p[2]])}" fill="none" stroke="var(--brand)" stroke-width=".48" stroke-linecap="round"/>`;
}
// The inset plots height against elapsed time, leaving blank spans for occlusions.
function elevation(trace,t,height,right){
  const start=trace[0][0], duration=trace.at(-1)[0]-start;
  const scale=12/Math.max(height+2,...trace.map(p=>p[3]));
  const coords=p=>[2+30*(p[0]-start)/duration,19-scale*p[3]];
  const end=trace.findLast(p=>p[0]<=t);
  const [x,y]=coords(end);
  return `<g class="lt-height" transform="translate(${right?5:55} 5)">
    <rect width="34" height="21" rx="1.2" fill="var(--stadium)" opacity=".94" stroke="var(--on-stadium)" stroke-opacity=".36" stroke-width=".12"/>
    <text x="2" y="3.7" fill="white" font-size="2.1">Ball height</text>
    <text text-anchor="end" x="32" y="3.7" fill="var(--on-stadium)" font-size="2">${((t-start)/1000).toFixed(2)} s</text>
    <path d="M2 ${19-scale*height}H32" stroke="white" stroke-width=".13" stroke-dasharray=".6 .5"/>
    <path d="${path(trace,coords)}" stroke="var(--brand)" stroke-width=".38" fill="none"/>
    ${t-end[0]<85?`<circle cx="${x}" cy="${y}" r=".73" fill="white"/>`:''}
    </g>`;
}
function mark(e){
  const {x,y}=e.spot;
  return `<g transform="translate(${x} ${50-y})" stroke="${color(e.side)}" stroke-width=".54">
    <title>${name(e)} · ${action(e)}</title><circle r="1.28" fill="var(--stadium)"/>
    ${e.made?'<circle r=".5" fill="white" stroke="none"/>':'<path d="M-.6 -.6L.6 .6M-.6 .6L.6 -.6" stroke="white" stroke-width=".3"/>'}</g>`;
}
function contact(e){
  const sector=!e?.made&&e?.sector;
  const xy=({front:[36,59],back:[36,15],left:[14,37],right:[58,37]})[sector];
  return `<div class="lt-rim"><svg viewBox="0 0 72 68" aria-hidden="true">
    <g fill="none" stroke="var(--mut)"><path d="M6 6h60M36 6v9" stroke-width="4"/>
    <circle cx="36" cy="37" r="22" stroke-width="3"/><path stroke-dasharray="3 3" d="M36 15v44M14 37h44"/></g>
    ${xy?`<circle cx="${xy[0]}" cy="${xy[1]}" r="6" fill="var(--brand)" stroke="var(--ink)"/>`:''}</svg>
    <div><small>Rim contact</small><b>${xy?safe(sector)+' · estimate':'Unconfirmed'}</b></div></div>`;
}
function report(rows){
  const stats=playerStats(rows),{1:ft,2:two,3:three}=stats.byValue;
  const m=two.makes+three.makes,a=two.attempts+three.attempts;
  return [stats.points,m+'/'+a,pct(m,a),three.makes+'/'+three.attempts,ft.makes+'/'+ft.attempts,stats.rebounds,stats.assists];
}
function box(g,plays){
  const row=(label,events,cls='')=>`<tr class="${cls}"><th>${label}</th>${report(events).map(n=>`<td>${n}</td>`).join('')}</tr>`;
  return `<section class="lt-box"><h2>Box score</h2><div><table><thead><tr><th>Player</th>
    <th>PTS</th><th>FG</th><th>FG%</th><th>3PT</th><th>FT</th><th>REB</th><th>AST</th></tr></thead>
    <tbody>${sides.map(s=>{
      const team=plays.filter(e=>e.side===s&&e.type!=='adjustment');
      const people=[...new Map(team.map(e=>[e.playerId,e])).values()];
      return row(safe(g[s]),team,'lt-team '+s)+people.map(p=>row(name(p),team.filter(e=>e.playerId===p.playerId))).join('');
    }).join('')}</tbody></table></div>
    ${plays.some(e=>e.type==='adjustment')||g.opening?.home||g.opening?.away?'<small>Player totals exclude opening scores and adjustments.</small>':''}</section>`;
}

export function tracker(root,request){
  let g, key, chosen, chart=false, filter='', timer, playing=false, current, recent=[], following=true;
  const find=s=>root.querySelector(s);
  const shots=()=>g.plays.filter(e=>e.type==='shot'&&e.spot);
  function render(){
    clearTimeout(timer);
    playing=false;
    const score={...g.opening};
    const rows=g.plays.map((p,i)=>{
      score[p.side]+=pointsFor(p);
      return `<button data-index="${i}" aria-pressed="${chosen===i}">
        <span class="lt-number ${p.side}">${safe(p.jersey||'–')}</span>
        <span><b>${p.type==='adjustment'?safe(g[p.side]):name(p)}</b>
        <small>${periodLabel(p.period)} · ${action(p)}${p.sector&&!p.made?' · '+safe(p.sector)+' rim est.':''}</small></span>
        <span>${score.home}–${score.away}</span></button>`;
    });
    const e=g.plays[chosen];
    const trace=e?.trace||[], first=trace[0]?.[0], last=trace.at(-1)?.[0];
    const c=e?.court||g.plays.findLast(p=>p.court)?.court||courtDefault;
    const shooters=[...new Map(shots().filter(p=>p.playerId).map(p=>[p.playerId,p])).values()];
    const visible=shots().filter(p=>!filter||p.playerId===filter);
    const made=visible.filter(p=>p.made).length;
    const dist=e?.spot&&e.court?Math.hypot(Math.min(e.spot.x,94-e.spot.x)*c.length/94-c.rim,(e.spot.y-25)*c.width/50):null;
    root.innerHTML=scoreboard(g)+`<div class="lt-grid"><section class="lt-stage">
      <div class="lt-nav"><button data-tab="play" aria-pressed="${!chart}">Court view</button><button data-tab="map" aria-pressed="${chart}">Shot chart</button>
      ${chart?`<select aria-label="Shooter"><option value="">All shooters</option>${shooters.map(p=>`<option value="${safe(p.playerId)}" ${p.playerId===filter?'selected':''}>${name(p)}</option>`).join('')}</select>`:
      `<button class="lt-latest" data-last ${following?'disabled':''}>${following?'Latest play':'Back to latest'}</button>`}</div>
      ${floor(c)}
      ${chart?`<div class="lt-summary"><b>${made}/${visible.length} · ${pct(made,visible.length)}</b> Located shots · ● Make &nbsp; × Miss</div>`:
        `<div class="lt-caption"><div><b>${e?name(e):'Waiting for the first play'}</b>
        <small>${e?action(e)+(dist!=null?' · '+dist.toFixed(1)+' ft':''):'The scorebook updates automatically.'}</small></div>
        ${e?.type==='shot'?contact(e):''}</div>
        ${trace.length?`<div class="lt-controls"><button class="btn" data-replay>Replay</button>
          <input type="range" aria-label="Replay time" min="${first}" max="${last}" value="${last}"/>
          <output></output></div>`:''}`}
      </section><section class="lt-list"><h2>Play-by-play</h2><div>${rows.reverse().join('')||'<p>Scoring plays will appear here.</p>'}</div></section>
      </div>${box(g,g.plays)}`;
    if(chart){
      find('.lt-marks').innerHTML=visible.map(mark).join('');
      find('select').onchange=ev=>{filter=ev.target.value;render()};
      return;
    }
    const motion=find('.lt-motion');
    if(e?.spot)find('.lt-marks').innerHTML=player([e.spot.x,e.spot.y],e.side,e.jersey||'?');
    if(!trace.length)return;
    const range=find('input'), replay=find('[data-replay]');
    function paint(t){
      const measured=trace.filter(p=>p[0]<=t), end=measured.at(-1);
      const seen=end&&t-end[0]<85;
      motion.innerHTML=trail(measured)+(seen?ball(end.slice(1)):'')+
        elevation(trace,t,c.height,(e.spot?.x??trace[0][1])>47);
      find('output').textContent=seen?end[3].toFixed(1)+' ft high':'Gap';
      range.value=t;
    }
    paint(last);
    range.oninput=()=>{clearTimeout(timer);playing=false;following=false;paint(+range.value);replay.textContent='Replay';find('[data-last]').disabled=false;find('[data-last]').textContent='Back to latest'};
    replay.onclick=()=>{
      if(playing){clearTimeout(timer);playing=false;replay.textContent='Resume';return}
      playing=true;
      replay.textContent='Pause';
      const start=performance.now(), from=+range.value>=last?first:+range.value;
      function tick(){
        const t=Math.min(last,from+(performance.now()-start)/2);
        paint(t);
        if(t<last)timer=setTimeout(tick,30);
        else{playing=false;replay.textContent='Replay'}
      }
      tick();
    };
  }
  root.onclick=ev=>{
    const b=ev.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-index')){
      chosen=+b.dataset.index;chart=false;following=false;
    }else if(b.hasAttribute('data-tab'))chart=b.dataset.tab==='map';
    else if(b.hasAttribute('data-last')){following=true;chosen=g.plays.length-1}
    else return;
    const scroll=find('.lt-list>div').scrollTop;
    render();
    find('.lt-list>div').scrollTop=scroll;
    if(!following&&!chart&&!matchMedia('(prefers-reduced-motion: reduce)').matches)find('[data-replay]')?.click();
  };
  async function poll(){
    const id=current;
    if(id&&!document.hidden&&root.getClientRects().length&&!chart&&following&&!playing){
      const sample=await request(id).catch(()=>({}));
      if(id===current&&!playing&&!chart&&following){
        if(sample.ball||sample.players?.length){
          const now=performance.now();
          recent=recent.filter(p=>now-p[0]<430);
          if(sample.ball)recent.push([now,...sample.ball]);
          find('.lt-marks').innerHTML=sample.players.map(p=>player(p.xy,p.team,p.jersey||'T'+p.id,p.age)).join('');
          find('.lt-motion').innerHTML=trail(recent)+(sample.ball?ball(sample.ball):'');
          find('.lt-floor').dataset.live='true';
        }else if(find('.lt-floor')?.dataset.live)render();
      }
    }
    setTimeout(poll,current?90:600);
  }
  poll();
  return (game,config,version)=>{
    current=game?.plays&&game.id===config.game&&['auto','shadow','review'].includes(config.mode)?game.id:null;
    const next=JSON.stringify([version,game?.id,config.epoch,config.mode,!!game?.plays]);
    if(next===key)return;
    key=next;
    if(!game?.plays){g=null;root.replaceChildren();clearTimeout(timer);return}
    const id=g?.plays[chosen]?.id;
    if(g?.id!==game.id){filter='';following=true;chart=false;recent=[]}
    g=game;
    chosen=following?-1:g.plays.findIndex(p=>p.id===id);
    if(chosen<0){chosen=g.plays.length-1;following=true}
    if(filter&&!shots().some(p=>p.playerId===filter))filter='';
    render();
  };
}

import {evidence,openReplays,shotBook} from './replays.js';
import {floor,basketball,rimPanel,rimFrame,frameAt} from './court.js';
import {crest,icon} from './identity.js';
import {replayTrack} from './replay-track.js';
import {describe,jersey,safe} from './gamecast.js';
import {numberAndName,periodLabel,playerStats,pointsFor,sides} from './scoring.js';
export {scoreboard,floor,player,ball,trail,mark,box,safe,name,action};

const color=side=>sides.includes(side)?'var(--'+side+')':'var(--mut)';
const pct=(m,a)=>a?Math.round(100*m/a)+'%':'—';
const courtDefault={length:94,width:50,rim:5.25,ft:19,lane:12,arc:19.75,corner:19.75,height:10};
const name=p=>p.playerName?safe(numberAndName(p.jersey,p.playerName)):'Unassigned';
const action=describe;

function scoreboard(g){
  const club=s=>`<div class="lt-club ${s}">${crest(g.clubs?.[s]||g[s],g[s])}<div>${safe(g[s])}</div></div>`;
  return `<div class="lt-score" aria-live="polite">${club('home')}<div class="lt-total">
    <small>${safe(g.status)} · ${periodLabel(g.period)}</small><strong>${g.score.join('<i>–</i>')}</strong></div>${club('away')}</div>`;
}

const player=(xy,side,label,age=0)=>`<g transform="translate(${xy[0]} ${50-xy[1]})" opacity="${Math.max(.4,1-age/800)}">
  <circle r="2.15" cy=".15" opacity=".32" fill="var(--stadium)"/>
  <circle r="2.03" fill="${color(side)}" stroke="white" stroke-width=".23"/>
  <text text-anchor="middle" y=".74" font-size="2.1" font-weight="700" fill="white">${safe(label)}</text></g>`;
function ball([x,y,z],angle=0){
  return basketball(x,50-y,.87+z/34,angle);
}
function path(points,coords){
  return points.map((p,i)=>(i&&p[0]-points[i-1][0]<=85?'L':'M')+coords(p).join(' ')).join('');
}
function trail(trace){
  const d=path(trace,p=>[p[1],50-p[2]]);
  return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="var(--stadium)" opacity=".72" stroke-width=".66"/>
    <path d="${d}" stroke="var(--brand)" stroke-width=".4"/></g>`;
}
function mark(e){
  const {x,y}=e.spot;
  return `<g transform="translate(${x} ${50-y})" stroke="${color(e.side)}" stroke-width=".54">
    <title>${name(e)} · ${action(e)}</title><circle r="1.28" fill="var(--stadium)"/>
    ${e.made?'<circle r=".5" fill="white" stroke="none"/>':'<path d="M-.6 -.6L.6 .6M-.6 .6L.6 -.6" stroke="white" stroke-width=".3"/>'}</g>`;
}
function report(rows){
  const stats=playerStats(rows),{1:ft,2:two,3:three}=stats.byValue;
  const m=two.makes+three.makes,a=two.attempts+three.attempts;
  return [stats.points,m+'/'+a,pct(m,a),three.makes+'/'+three.attempts,ft.makes+'/'+ft.attempts,stats.rebounds,stats.assists];
}
function box(g,plays){
  const row=(label,events,cls='')=>`<tr class="${cls}"><th scope="row">${label}</th>${report(events).map(n=>`<td>${n}</td>`).join('')}</tr>`;
  return `<section class="lt-box"><h2>Box score</h2><div><table><thead><tr><th>Player</th>
    <th>PTS</th><th>FG</th><th>FG%</th><th>3PT</th><th>FT</th><th>REB</th><th>AST</th></tr></thead>
    <tbody>${sides.map(s=>{
      const team=plays.filter(e=>e.side===s&&e.type!=='adjustment');
      const people=[...new Map(team.map(e=>[e.playerId,e])).values()];
      return row(`<span>${crest(g.clubs?.[s]||g[s],g[s])}${safe(g[s])}</span>`,team,'lt-team '+s)+people.map(p=>row(name(p),team.filter(e=>e.playerId===p.playerId))).join('');
    }).join('')}</tbody></table></div>
    ${plays.some(e=>e.type==='adjustment')||g.opening?.home||g.opening?.away?'<small>Player totals exclude opening scores and adjustments.</small>':''}</section>`;
}

const facts=e=>{const note=evidence({play:e,track:replayTrack(e)});return note?'. '+safe(note):''};

// While following, show the newest shot. An assist or rebound after it stays in the log.
const newest=plays=>{const at=plays.findLastIndex(p=>p.type==='shot');return at<0?plays.length-1:at};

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
        ${jersey(p)}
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
    const end=!chart&&trace.length?((e.spot?.x??trace[0][1])>47?'right':'left'):'';
    root.innerHTML=scoreboard(g)+`<div class="lt-grid"><section class="lt-stage">
      <div class="lt-nav"><button data-tab="play" aria-pressed="${!chart}">Court view</button><button data-tab="map" aria-pressed="${chart}">Shot chart</button>
      ${chart?`<select aria-label="Shooter"><option value="">All shooters</option>${shooters.map(p=>`<option value="${safe(p.playerId)}" ${p.playerId===filter?'selected':''}>${name(p)}</option>`).join('')}</select>`:
      `<button class="lt-latest" data-last ${following?'disabled':''}>${following?'Latest play':'Back to latest'}</button>`}</div>
      ${end?`<div class="lt-dual">${floor(c,end)}${rimPanel()}</div>`:floor(c)}
      ${chart?`<div class="lt-summary"><div><b>${made} of ${visible.length} made, ${pct(made,visible.length)}</b></div><div class="gc-legend"><span><i class="made"></i>Made</span><span><i class="miss"></i>Missed</span></div>`:
        `<div class="lt-caption"><div><b>${e?name(e):'Waiting for the first play'}</b>
        <small>${e?action(e)+(dist!=null&&e.value!==1?', '+dist.toFixed(1)+' ft':'')+(trace.length?facts(e):''):'The scorebook updates automatically.'}</small></div>
         ${!end&&e?.sector&&!e.made?`<small>${safe(e.sector)} rim, estimated</small>`:''}</div>
        ${trace.length?`<div class="lt-controls"><button class="btn" data-replay>Replay</button>
          <input type="range" aria-label="Replay time" min="${first}" max="${last}" value="${last}"/>
          <output></output><button class="btn" data-reel>${icon('play')}Watch in 3D</button></div>`:''}`}
      </section><section class="lt-list"><h2>Play-by-play</h2><div>${rows.reverse().join('')||'<p>Scoring plays will appear here.</p>'}</div></section>
      </div>${box(g,g.plays)}`;
    if(chart){
      find('.lt-marks').innerHTML=visible.map(mark).join('');
      find('select').onchange=ev=>{filter=ev.target.value;render()};
      return;
    }
    const motion=find('.lt-motion'), dual=find('.lt-dual');
    if(e?.spot)find('.lt-marks').innerHTML=player([e.spot.x,e.spot.y],e.side,e.jersey||'?');
    if(!trace.length)return;
    const range=find('input'), replay=find('[data-replay]');
    function paint(t){
      find('.lt-feed')?.replaceWith(dual);
      const measured=trace.filter(p=>p[0]<=t), endPoint=frameAt(trace,t);
      motion.innerHTML=trail(measured)+(endPoint?ball(endPoint.slice(1),t*.18):'');
      rimFrame(find('.lt-rim'),c,end,e,trace,t,t>=last);
      find('output').textContent=endPoint?'':'Ball out of view';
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
    if(b.hasAttribute('data-reel')){
      const selected=g.plays[chosen],id=g.id;
      const items=shotBook(g.plays,g,g.opening,g.clubs);
      const allowed=()=>g?.id===id&&items.every(s=>g.plays.some(p=>p.id===s.play.id&&p.version===s.play.version&&!p.voided));
      openReplays({items,id:selected.id,allowed,simulation:location.pathname==='/practice'});
      return;
    }
    if(b.hasAttribute('data-index')){
      chosen=+b.dataset.index;chart=false;following=false;
    }else if(b.hasAttribute('data-tab'))chart=b.dataset.tab==='map';
    else if(b.hasAttribute('data-last')){following=true;chosen=newest(g.plays)}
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
          const dual=find('.lt-dual');
          if(dual){
            const feed=document.createElement('div');
            feed.className='lt-feed';
            feed.innerHTML=floor(g.plays[chosen]?.court||courtDefault);
            dual.replaceWith(feed);
          }
          const view=find('.lt-feed')||root;
          view.querySelector('.lt-marks').innerHTML=(sample.players||[]).map(p=>player(p.xy,p.team,p.jersey||'T'+p.id,p.age)).join('');
          view.querySelector('.lt-motion').innerHTML=trail(recent)+(sample.ball?ball(sample.ball):'');
          view.querySelector('.lt-floor').dataset.live='true';
        }else if(find('.lt-floor[data-live]'))render();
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
    if(chosen<0){chosen=newest(g.plays);following=true}
    if(filter&&!shots().some(p=>p.playerId===filter))filter='';
    render();
  };
}

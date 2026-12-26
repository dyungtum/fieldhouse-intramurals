// Replays are derived only from scorebook evidence, never from the score itself.
const sectors = ['front','right','back','left'];
export function replayTrack(shot) {
  const c=shot.court, samples=shot.trace;
  if(shot.voided||shot.type!=='shot'||!Array.isArray(samples)||samples.length<2||samples.length>96||
     !c||![c.width,c.length,c.height,c.rim].every(n=>Number.isFinite(n)&&n>0&&n<=130)||
     c.height>15||c.rim>=c.length/2||!samples.every((p,i)=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)&&
       p[0]>=-3500&&p[0]<=0&&(!i||samples[i-1][0]<p[0])&&p[3]>=0&&p[3]<30))return null;
  const right=shot.basket?shot.basket==='right':samples.at(-1)[1]>47;
  // Right from the shooter's viewpoint, height relative to rim, distance into court.
  const local=([ms,x,y,z])=>[ms,(right?25-y:y-25)*c.width/50,z-c.height,(right?94-x:x)*c.length/94-c.rim];
  const points=samples.map(local);
  const start=points[0][0], stop=points.at(-1)[0];
  const near=p=>Math.hypot(Math.hypot(p[1],p[3])-.75,p[2]);
  const close=points.reduce((a,b)=>near(a)<near(b)?a:b);
  const hit=shot.contact;
  let sector=null, impact=null;
  // The detector can fit the velocity change between adjacent exposures.
  // Validate its location, time and side. Proximity alone is never contact.
  if(hit?.made===shot.made&&sectors.includes(hit.sector)&&Array.isArray(hit.ball)&&
      hit.ball.length===3&&hit.ball.every(Number.isFinite)&&hit.ms>=start&&hit.ms<=stop){
    const p=local([hit.ms,...hit.ball]);
    const i=points.findIndex(q=>q[0]>=hit.ms), b=points[i], a=points[i-1];
    const angle=Math.atan2(p[1],p[3]);
    const agrees=q=>Math.hypot(p[1]-q[1],p[2]-q[2],p[3]-q[3])<.2+.065*Math.abs(p[0]-q[0]);
    if(a&&b&&b[0]-a[0]<=56&&agrees(a)&&agrees(b)&&p[2]>0&&
        Math.abs(near(p)-(c.diameter||.77)/2-.03)<.12&&
        Math.cos(angle-sectors.indexOf(hit.sector)*Math.PI/2)>.85){
      sector=hit.sector;impact=p;
      if(b[0]!==hit.ms)points.splice(i,0,p);
    }
  }else if(!hit&&!shot.made&&sectors.includes(shot.sector)&&near(close)<.8){
    sector=shot.sector;impact=close;
  }
  const focus=impact||close;
  const gaps=points.flatMap((p,i)=>i&&p[0]-points[i-1][0]>85?[[points[i-1][0],p[0]]]:[]);
  const spot=shot.spot&&local([0,shot.spot.x,shot.spot.y,0]);
  const distance=spot?Math.hypot(spot[1],spot[3]):null;
  const at=ms=>{
    if(ms<start||ms>stop)return null;
    const i=points.findIndex(p=>p[0]>=ms);
    if(i<0)return null;
    const b=points[i],a=points[i-1];
    if(!a||b[0]===ms)return b;
    if(b[0]-a[0]>85)return null;
    return b.map((v,k)=>a[k]+(v-a[k])*(ms-a[0])/(b[0]-a[0]));
  };
  const rimVisible=near(close)<1.5;
  // Worked out from where the shooter stood, not seen. The replay draws it as dots.
  const arc=Array.isArray(shot.arc)&&shot.arc.length>=2&&shot.arc.length<40&&
    shot.arc.every((p,i)=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)&&p[3]>=0&&p[3]<40&&
      p[0]>=start-2500&&(!i||p[0]>shot.arc[i-1][0]))&&shot.arc.at(-1).every((v,i)=>v===samples[0][i])?shot.arc.map(local):null;
  // Keep the estimated lead-in out of at(), contact checks and missing frames.
  const estimate=ms=>{
    if(!arc||ms<arc[0][0]||ms>=start)return null;
    const i=arc.findIndex(p=>p[0]>ms),a=arc[i-1],b=arc[i];
    return b.map((v,k)=>a[k]+(v-a[k])*(ms-a[0])/(b[0]-a[0]));
  };
  return {points,arc,estimate,sector,focus:focus[0],impact,at,start,stop,court:c,gaps,distance,spot,rimVisible,right};
}

// The broadcast clock. A wide shot follows the flight, then a cut to the rim slows
// the last approach and holds the contact estimate. Time never runs backward, so
// seeking stays deterministic. A gap passes quickly with no ball drawn.
export function timeline(track,{overview=false}={}) {
  const {start,stop,focus,sector,gaps,rimVisible}=track;
  const cut=rimVisible?Math.max(start,focus-(sector?240:210)):stop;
  const begin=track.arc?.[0][0]??start;
  const segments=[[begin,overview?850:420]];
  if(begin<start)segments.push([start,(start-begin)*1.55]);
  let from=start;
  const run=(to,pace)=>{
    if(to<=from)return;
    segments.push([to,pace*(to-from)]);from=to;
  };
  const stops=[...new Set([...gaps.flat(),cut,focus,stop])].filter(n=>n>start).sort((a,b)=>a-b);
  let impact=null,cutAt=null;
  const length=()=>segments.reduce((n,s)=>n+s[1],0);
  if(cut===start)cutAt=length();
  // Nearest approach alone isn't an impact. Keep rolling unless the
  // detector supplied a sector. Freeze at rim can still seek to this instant.
  const hold=()=>{impact=length();if(sector)segments.push([focus,1900])};
  if(focus===start)hold();
  for(const to of stops){
    const blind=gaps.some(([a,b])=>from>=a&&to<=b),span=to-from;
    const pace=to<=cut?1.75:sector&&to<=focus?5.4:Math.min(3.4,Math.max(1.65,1900/Math.max(1,stop-cut)));
    run(to,blind?Math.min(pace,320/span):pace);
    if(to===cut&&rimVisible)cutAt=length();
    if(to===focus&&impact===null)hold();
  }
  segments.push([stop,850]);
  const duration=length();
  const cuts=overview?[[0,'court'],[850,'wide']]:[[0,'wide']];
  if(cutAt!==null)cuts.push([cutAt,'rim']);
  if(sector)cuts.push([impact+700,'top'],[impact+1900,'rim']);
  function sample(t){
    let at=begin;
    for(const [to,span] of segments){
      // Seeking to an exposure should land on it even at the edge of a gap.
      if(Math.abs(t-span)<1e-7)return to;
      if(span>0&&t<span)return at+(to-at)*Math.max(0,t)/span;
      t-=span;at=to;
    }
    return stop;
  }
  // Clip time at which a recorded moment is first shown. Used to mark the scrubber.
  function when(ms){
    let at=begin,t=0;
    for(const [to,span] of segments){
      if(to>=ms&&to>at)return t+span*Math.max(0,ms-at)/(to-at);
      t+=span;at=to;
    }
    return duration;
  }
  return {duration,sample,impact,when,camera:t=>cuts.findLast(([at])=>t>=at)[1],
    gaps:gaps.map(([a,b])=>[when(a),when(b)])};
}

// Clips back to back, opened by a title card. Shared by Play all, Save and the film renderer.
export function sequence(items,{card=2100}={}) {
  const clips=[];
  let duration=0;
  const add=(length,extra)=>{clips.push({start:duration,length,...extra});duration+=length};
  const shots=items.filter(s=>s.track);
  if(card&&shots.length)add(card,{item:shots[0],card:true});
  for(const item of shots)add(item.timing.duration,{item});
  return {clips,duration,at(time){
    const clip=clips.findLast(c=>time>=c.start)||clips[0],t=Math.min(clip.length,time-clip.start);
    return {...clip,t,index:clips.indexOf(clip),enter:t,leave:clip.length-t};
  }};
}

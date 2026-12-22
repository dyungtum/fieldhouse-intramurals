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
  return {points,sector,focus:focus[0],impact,at,start,stop,court:c,gaps,distance,spot,rimVisible,right};
}

// The broadcast clock holds the impact frame. Seeking remains deterministic.
export function timeline(track) {
  const {start,stop,focus,sector}=track;
  const cut=Math.max(start,focus-160);
  const segments=[[start,300]];
  for(const [a,b] of track.gaps){
    if(b>cut)break;
    segments.push([a,2*(a-segments.at(-1)[0])],[b,Math.min(350,2*(b-a))]);
  }
  segments.push([cut,2*(cut-segments.at(-1)[0])],[focus,6*(focus-cut)]);
  const impact=segments.reduce((n,s)=>n+s[1],0);
  segments.push(
    [focus,sector?1050:300],[stop,Math.min(1700,5*(stop-focus))],[stop,800]);
  const duration=segments.reduce((n,s)=>n+s[1],0);
  function sample(t){
    let from=start;
    for(const [to,length] of segments){
      if(length>0&&t<=length)return from+(to-from)*Math.max(0,t)/length;
      t-=length;from=to;
    }
    return stop;
  }
  return {duration,sample,impact};
}

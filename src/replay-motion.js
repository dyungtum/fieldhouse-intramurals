// Presentation only. Keep the scorebook samples, contact decisions and clock intact.
// Local positions are [time in ms, lateral, height above rim, depth] in feet.
const mix=(a,b,u)=>a+(b-a)*u;
const between=(a,b,t)=>a.map((v,k)=>mix(v,b[k],(t-a[0])/(b[0]-a[0])));
const gap=85;

// Never round off a fitted impact or average an approach with its rebound.
// A low point with both a steep descent and a rise is a bend in the motion,
// not evidence for a sector or a call.
function rebound(a,p,b){
  return p[2]>0&&p[2]<.65&&Math.abs(Math.hypot(p[1],p[3])-.75)<.5&&
    a[2]-p[2]>.007*(p[0]-a[0])&&b[2]-p[2]>.003*(b[0]-p[0]);
}

function steady(run){
  // Downweight isolated stereo jumps before fitting. Use the actual exposure
  // times so a dropped frame doesn't look like an abrupt change of speed.
  const weights=run.map((p,i)=>{
    if(!i||i===run.length-1)return 1;
    const q=between(run[i-1],run[i+1],p[0]);
    const error=Math.hypot(p[1]-q[1],p[2]-q[2],p[3]-q[3]);
    return 1/(1+(error/.22)**2);
  });
  return run.map((p,i)=>{
    if(!i||i===run.length-1)return p;
    // Fit a local velocity in each axis. Remove gravity in free flight.
    // Close to the basket the rim or net can support the ball.
    const gravity=16.087*Math.min(1,Math.max(0,Math.hypot(p[1],p[2],p[3])-1));
    let w=0,x=0,xx=0;
    const y=[0,0,0,0],xy=[0,0,0,0];
    for(const [j,q] of run.entries()){
      const dt=q[0]-p[0];
      if(Math.abs(dt)>160)continue;
      const weight=weights[j]*Math.exp(-.5*(dt/52)**2);
      w+=weight;x+=weight*dt;xx+=weight*dt*dt;
      for(let k=1;k<=3;k++){
        const value=q[k]+(k===2?gravity*(dt/1000)**2:0);
        y[k]+=weight*value;xy[k]+=weight*dt*value;
      }
    }
    const det=w*xx-x*x;
    return det>0?p.map((v,k)=>k?(y[k]*xx-xy[k]*x)/det:v):p;
  });
}

// Monotone cubic interpolation. A shared tangent keeps velocity continuous,
// and a zero tangent at reversals prevents loops beyond the fitted samples.
function curve(points){
  const slopes=points.slice(1).map((p,i)=>p.map((v,k)=>(v-points[i][k])/(p[0]-points[i][0])));
  const tangents=points.map((p,i)=>{
    const a=slopes[i-1],b=slopes[i];
    if(!a||!b)return a||b;
    const left=p[0]-points[i-1][0],right=points[i+1][0]-p[0];
    return a.map((v,k)=>v*b[k]<=0?0:3*(left+right)/((2*right+left)/v+(right+2*left)/b[k]));
  });
  return ms=>{
    const i=points.findIndex(p=>p[0]>=ms),b=points[i],a=points[i-1];
    if(!i||b[0]===ms)return b;
    const span=b[0]-a[0],u=(ms-a[0])/span;
    return a.map((v,k)=>k===0?ms:mix(v,b[k],u*u*(3-2*u))+
      span*u*(1-u)*((1-u)*tangents[i-1][k]-u*tangents[i][k]));
  };
}

export function replayMotion(track){
  const runs=[],pieces=[];
  for(const sample of track.points){
    const p=track.impact?.[0]===sample[0]?track.impact:sample;
    if(!runs.length||p[0]-runs.at(-1).at(-1)[0]>gap)runs.push([]);
    runs.at(-1).push(p);
  }
  for(const run of runs){
    let start=0;
    for(let i=0;i<run.length;i++){
      const p=run[i];
      if(i<run.length-1&&(!i||p!==track.impact&&!rebound(run[i-1],p,run[i+1])))continue;
      pieces.push({from:run[start][0],to:p[0],sample:curve(steady(run.slice(start,i+1)))});
      start=i;
    }
  }
  const lead=track.arc&&curve(track.arc);
  const estimate=ms=>lead&&ms>=track.arc[0][0]&&ms<track.start?lead(ms):null;
  const at=ms=>pieces.find(p=>ms>=p.from&&ms<=p.to)?.sample(ms)??null;
  return {at,estimate,runs};
}

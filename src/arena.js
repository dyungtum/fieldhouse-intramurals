// The court seen from a seat in the stands. Gamecast shows the whole floor and Quick play shows one basket.
// Everything is placed in feet and goes through one camera, so a tracked ball flies at its measured height.
// A shot with no camera track only marks where it was taken. Nothing here invents a flight.
import {basketball,frameAt} from './court.js';

const logo=new URL('../assets/mark.svg',import.meta.url).href;
const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)};
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const n2=v=>v.toFixed(1);

// Home shots of a high school floor when no camera has measured the real one.
export const homeCourt={length:84,width:50,rim:5.25,ft:19,lane:12,arc:19.75,corner:19.75,height:10,diameter:.77};

/* ---------- the camera ---------- */
// `span` is what fills the 1000 unit wide picture. Points are [along the court, across it, height].
function camera(eye,target,left,right){
  const f=unit(minus(target,eye)),r=unit(cross(f,[0,0,1])),u=cross(r,f);
  const raw=p=>{const d=minus(p,eye),z=dot(d,f);return [dot(d,r)/z,-dot(d,u)/z,z]};
  const a=raw(left)[0],b=raw(right)[0],zoom=1000/(b-a),shift=-a*zoom;
  const at=p=>{const [x,y,z]=raw(p);return [x*zoom+shift,y*zoom,zoom/z]};
  // Where a tap on the picture meets the floor.
  const floor=(x,y)=>{
    const ray=f.map((v,i)=>v+r[i]*(x-shift)/zoom-u[i]*y/zoom);
    if(ray[2]>=0)return null;
    const t=-eye[2]/ray[2];
    return [eye[0]+t*ray[0],eye[1]+t*ray[1]];
  };
  return {at,floor};
}
const scenes=new Map();
export function scene(kind,c=homeCourt){
  const key=kind+JSON.stringify(['length','width','rim','ft','lane','arc','corner','height'].map(k=>c[k]));
  if(scenes.has(key))return scenes.get(key);
  const l=c.length,w=c.width,full=kind==='full',reach=Math.min(l/2,Math.max(c.rim+c.arc+9,c.ft+16));
  const cam=full?camera([l/2,-74,50],[l/2,w/2-4,0],[-3,0,0],[l+3,0,0]):
    camera([reach+46,w/2,37],[c.rim+9,w/2,2],[reach,-1.5,0],[reach,w+1.5,0]);
  const top=(full?cam.at([l/2,w+5,17]):cam.at([-4,w/2,17.5]))[1],bottom=cam.at(full?[l/2,-3.4,0]:[reach,w/2,0])[1];
  const made={kind,court:c,full,reach,...cam,box:[0,top,1000,bottom-top]};
  made.under=draw(made);
  scenes.set(key,made);
  if(scenes.size>8)scenes.delete(scenes.keys().next().value);
  return made;
}
const path=(s,points)=>'M'+points.map(p=>s.at(p).slice(0,2).map(n2).join(' ')).join('L');
const ring=(x,y,r,z=0,from=0,to=2*Math.PI,steps=40)=>Array.from({length:steps+1},(_,i)=>{
  const a=from+(to-from)*i/steps;return [x+r*Math.cos(a),y+r*Math.sin(a),z]});

/* ---------- the building and the floor ---------- */
function end(s,flip,side){
  const c=s.court,mid=c.width/2,x=n=>flip?c.length-n:n,turn=a=>flip?Math.PI-a:a;
  const line=(points,cls='')=>`<path class="${cls}" d="${path(s,points.map(([a,b,z=0])=>[x(a),b,z]))}"/>`;
  const curve=(cx,r,from,to,steps)=>ring(x(cx),mid,r,0,turn(from),turn(to),steps);
  const lane=c.lane/2,edge=Math.min(c.corner,c.arc),bend=c.arc?Math.asin(edge/c.arc):0;
  const three=c.arc?[[x(0),mid-edge,0],...curve(c.rim,c.arc,-bend,bend,56),[x(0),mid+edge,0]]:null;
  return `<g class="ar-end ${side}">${three?`<path class="ar-inside" d="${path(s,three)}Z"/>`:''}
    <path class="ar-lane" d="${path(s,[[0,mid-lane],[c.ft,mid-lane],[c.ft,mid+lane],[0,mid+lane]].map(([a,b])=>[x(a),b,0]))}Z"/>
    ${three?`<path d="${path(s,three)}"/>`:''}<path d="${path(s,curve(c.ft,6,-Math.PI/2,Math.PI/2,24))}"/>
    <path class="thin" d="${path(s,curve(c.rim,4,-Math.PI/2,Math.PI/2,18))}"/>
    ${[7,8,11,14].filter(n=>n<c.ft).map(n=>line([[n,mid-lane],[n,mid-lane-.9]],'thin')+line([[n,mid+lane],[n,mid+lane+.9]],'thin')).join('')}</g>`;
}
// The basket stands in front of the players' floor and behind the ball.
function hoop(s,flip){
  const c=s.court,mid=c.width/2,h=c.height,x=n=>flip?c.length-n:n,back=c.rim-1.25;
  const p=(a,b,z)=>[x(a),b,z],shape=(cls,points,close='Z')=>`<path class="${cls}" d="${path(s,points)}${close}"/>`;
  const rim=ring(x(c.rim),mid,.75,h,0,2*Math.PI,28),k=s.at(p(c.rim,mid,h))[2];
  const net=Array.from({length:9},(_,i)=>{
    const a=i*2*Math.PI/8,b=a+.5;
    return `M${[[.75,h,a],[.48,h-1.1,b],[.42,h-1.6,a]].map(([r,z,t])=>s.at([x(c.rim)+r*Math.cos(t),mid+r*Math.sin(t),z]).slice(0,2).map(n2).join(' ')).join('L')}`;
  }).join('');
  return `<g class="ar-hoop" style="--k:${k.toFixed(2)}">
    ${shape('ar-post',[p(-3.4,mid-.5,0),p(-3.4,mid+.5,0),p(-2.6,mid+.35,h-1.2),p(back,mid+.35,h+.2),p(back,mid-.35,h-.6),p(-1.9,mid-.35,h-2.4)])}
    ${shape('ar-glass',[p(back,mid-3,h-1),p(back,mid+3,h-1),p(back,mid+3,h+2.5),p(back,mid-3,h+2.5)])}
    ${shape('ar-square',[p(back,mid-1,h+.1),p(back,mid+1,h+.1),p(back,mid+1,h+1.6),p(back,mid-1,h+1.6)])}
    <path class="ar-net" d="${net}"/><path class="ar-rim" d="${path(s,rim)}Z"/></g>`;
}
function draw(s){
  const c=s.court,l=c.length,w=c.width,mid=w/2,{full,reach}=s,id='ar-'+s.kind,stop=full?l:reach;
  const planks=Array.from({length:Math.floor(w/1.6)},(_,i)=>path(s,[[0,i*1.6,0],[stop,i*1.6,0]])).join('');
  // Every few boards are a little darker, the way a real floor is laid.
  const dark=Array.from({length:Math.floor(w/1.6)},(_,i)=>i*7%5<2?path(s,[[0,i*1.6,0],[stop,i*1.6,0],[stop,Math.min(w,i*1.6+1.6),0],[0,Math.min(w,i*1.6+1.6),0]])+'Z':'').join('');
  const seams=Array.from({length:Math.floor(stop/3)},(_,i)=>{
    const row=(i*17)%Math.floor(w/1.6),y=row*1.6;return path(s,[[3*i+1.2,y,0],[3*i+1.2,Math.min(w,y+1.6),0]]);
  }).join('');
  // Rows of seats behind the far side.
  const seats=Array.from({length:5},(_,row)=>Array.from({length:full?46:34},(_,i)=>{
    const across=(i+(row%2)/2)/(full?46:34),z=5.5+row*2.6;
    const [x,y,k]=s.at(full?[-10+across*(l+20),w+9+row*2.5,z]:[-11-row*2.5,-12+across*(w+24),z]);
    return (i*7+row*13)%9<2?'':`<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(k*.72)}"/>`;
  }).join('')).join('');
  const floor=full?[[0,0,0],[l,0,0],[l,w,0],[0,w,0]]:[[0,0,0],[reach,0,0],[reach,w,0],[0,w,0]];
  const apron=full?[[-3.4,-3.4,0],[l+3.4,-3.4,0],[l+3.4,w+3.4,0],[-3.4,w+3.4,0]]:[[-5,-4,0],[reach,-4,0],[reach,w+4,0],[-5,w+4,0]];
  // The lamps over the floor, and the shine they leave on it.
  const lamps=full?[]:[-2,-1,1,2].map(i=>s.at([-9,mid+i*w*.2,17.2]));
  const shine=(full?[[l*.27,mid],[l*.73,mid]]:[[reach*.62,mid-w*.17],[reach*.62,mid+w*.17]]).map(([a,b])=>{const [x,y]=s.at([a,b,0]);
    return `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${full?210:190}" ry="${full?70:110}" fill="url(#${id}-shine)"/>`}).join('');
  const far=s.at(full?[l/2,w,0]:[0,mid,0])[1],near=s.at(full?[l/2,0,0]:[reach,mid,0])[1];
  return `<defs><linearGradient id="${id}-wood" gradientUnits="userSpaceOnUse" x1="0" y1="${n2(far)}" x2="0" y2="${n2(near)}">
      <stop stop-color="var(--stadium)" stop-opacity=".2"/><stop offset=".5" stop-color="var(--stadium)" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity=".1"/></linearGradient>
      <radialGradient id="${id}-light" cx=".5" cy=".12" r=".75"><stop stop-color="white" stop-opacity=".16"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}-shine"><stop stop-color="white" stop-opacity=".34"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
      <clipPath id="${id}-in"><path d="${path(s,floor)}Z"/></clipPath></defs>
    <rect class="ar-room" x="-200" y="${n2(s.box[1]-200)}" width="1400" height="${n2(s.box[3]+400)}"/>
    <g class="ar-seats">${seats}</g>${lamps.map(([x,y])=>`<circle cx="${n2(x)}" cy="${n2(y)}" r="74" fill="url(#${id}-shine)"/><rect class="ar-lamp" x="${n2(x-24)}" y="${n2(y-5)}" width="48" height="10" rx="5"/>`).join('')}<path class="ar-apron" d="${path(s,apron)}Z"/>
    <g clip-path="url(#${id}-in)"><path class="ar-wood" d="${path(s,floor)}Z"/><path class="ar-dark" d="${dark}"/><path class="ar-planks" d="${planks}${seams}"/>
      <path fill="url(#${id}-wood)" d="${path(s,floor)}Z"/>${shine}<g class="ar-lines">${end(s,false,'home')}${full?end(s,true,'away'):''}
        ${full?`<path d="${path(s,[[l/2,0,0],[l/2,w,0]])}"/>`:''}<path class="ar-center" d="${path(s,ring(l/2,mid,6))}Z"/></g>${full?emblem(s):''}</g>
    <path class="ar-edge" d="${path(s,floor)}${full?'Z':''}"/><rect fill="url(#${id}-light)" x="0" y="${n2(s.box[1])}" width="1000" height="${n2(s.box[3])}"/>`;
}
// The mark lies flat on the center circle, so it is squeezed the way the floor is.
function emblem(s){
  const l=s.court.length/2,mid=s.court.width/2,[x,y,k]=s.at([l,mid,0]),half=(s.at([l,mid-3.2,0])[1]-s.at([l,mid+3.2,0])[1])/2;
  return `<image href="${logo}" preserveAspectRatio="none" x="${n2(x-3.9*k)}" y="${n2(y-half)}" width="${n2(7.8*k)}" height="${n2(2*half)}"/>`;
}
// Team names on the boards along the far side, each over its own basket.
function boards(s,teams){
  const c=s.court,l=c.length,y=c.width+3.4,h=3.1;
  return ['home','away'].map((side,i)=>{
    const from=i?l/2:-3.4,to=i?l+3.4:l/2,[x,base,k]=s.at([(from+to)/2,y,h/2]),name=String(teams[side]||'');
    const size=Math.min(h*.72*k,(to-from)*k*.86/Math.max(6,name.length)/.42);
    return `<path class="ar-board ${side}" d="${path(s,[[from,y,0],[to,y,0],[to,y,h],[from,y,h]])}Z"/><text class="ar-name" x="${n2(x)}" y="${n2(base+size*.35)}" font-size="${n2(size)}">${safe(name)}</text>`;
  }).join('');
}

/* ---------- where things are ---------- */
// A play as [along, across, height] on the picture's court. Teams keep their basket after they switch ends.
export function place(s,point,{side='home',court:from=s.court,basket}={}){
  const c=s.court,[x,y,z=0]=point,far=basket?basket==='right':x>47;
  const along=(far?94-x:x)*from.length/94-from.rim+c.rim,across=((far?50-y:y)-25)*from.width/50;
  return side==='away'&&s.full?[c.length-along,c.width/2-across,z]:[along,c.width/2+across,z];
}
// The other way round: a spot on the picture as the scorebook keeps it, with the basket on the left.
export function spotAt(s,x,y){
  const point=s.floor(x,y);
  if(!point)return null;
  const c=s.court,[along,across]=point;
  if(along<-1||along>s.reach+2||across<-2||across>c.width+2)return null;
  const held=(v,top)=>Math.round(Math.min(top,Math.max(0,v))*10)/10;
  return {x:held(along*94/c.length,94),y:held(across*50/c.width,50)};
}

/* ---------- shots ---------- */
const tracked=e=>Array.isArray(e?.trace)&&e.trace.length>1;
const flight=(s,e)=>e.trace.map(p=>[p[0],...place(s,p.slice(1),e)]);
function disc(s,e,{latest,label,action=''}){
  const spot=place(s,[e.spot.x,e.spot.y],e),[x,y,k]=s.at(spot),r=latest?1.85:1.15;
  const lift=latest?1.5*k:.35*k;
  return `<g class="ar-shot ${e.side||'home'} ${e.made?'made':'miss'}${latest?' latest':''}" ${action}>
    <title>${safe(label)}</title><path class="ar-halo" d="${path(s,ring(spot[0],spot[1],latest?2.5:1.35))}Z"/>
    <circle cx="${n2(x)}" cy="${n2(y-lift)}" r="${n2(r*k)}"/>${latest&&e.jersey?`<text x="${n2(x)}" y="${n2(y-lift+.62*k)}" font-size="${n2(1.9*k)}">${safe(e.jersey)}</text>`:
      e.made?'':`<path class="ar-x" stroke-width="${n2(.3*k)}" d="M${n2(x-.45*k)} ${n2(y-lift-.45*k)}l${n2(.9*k)} ${n2(.9*k)}m0 ${n2(-.9*k)}l${n2(-.9*k)} ${n2(.9*k)}"/>`}</g>`;
}
// Far shots first, so a near one is never hidden behind them.
const near=(s,e)=>s.at(place(s,[e.spot.x,e.spot.y],e))[2];
const order=(s,list)=>[...list].sort((a,b)=>near(s,a)-near(s,b));

/* One picture. `shots` are the marks, `latest` the one drawn large with its flight, `spot` where the next shot is taken from. */
export function arena({kind='half',court:c=homeCourt,shots=[],latest=null,teams=null,spot=null,name='',describe=()=>'',action=()=>''}){
  const s=scene(kind,c),[x,y,w,h]=s.box,marks=order(s,shots.filter(e=>e.spot&&e!==latest));
  const next=spot&&place(s,[spot.x,spot.y],{basket:'left'});
  return `<svg class="arena ${kind}" viewBox="${[x,y,w,h].map(n2).join(' ')}" role="img" aria-label="${safe(name)}" data-arena="${kind}">${s.under}
    ${teams&&s.full?boards(s,teams):''}
    <g class="ar-shots">${marks.map(e=>disc(s,e,{label:describe(e),action:action(e)})).join('')}
      ${next?`<g class="ar-spot"><path d="${path(s,ring(next[0],next[1],2.3))}Z"/><path d="${path(s,ring(next[0],next[1],1))}Z"/></g>`:''}
      ${latest?.spot?disc(s,latest,{latest:true,label:describe(latest),action:action(latest)}):''}</g>
    ${hoop(s,false)}${s.full?hoop(s,true):''}<g class="ar-flight">${tracked(latest)?drawn(s,latest,Infinity):''}</g><g class="ar-live"></g></svg>`;
}
// Only measured samples. A gap in the track stays a gap in the line.
function drawn(s,e,ms){
  const points=flight(s,e).filter(p=>p[0]<=ms),last=e.trace.at(-1)[0];
  if(!points.length)return '';
  const line=flat=>points.map((p,i)=>(i&&p[0]-points[i-1][0]<=85?'L':'M')+s.at([p[1],p[2],flat?0:p[3]]).slice(0,2).map(n2).join(' ')).join('');
  const now=ms<last?frameAt(flight(s,e),ms):null,[bx,by,k]=now?s.at(now.slice(1)):[];
  // Between the shooter and the first sight of the ball near the rim, the flight is worked out. It is dotted, never solid.
  const guess=e.arc?.map(p=>s.at(place(s,p.slice(1),e)).slice(0,2).map(n2).join(' ')).join('L');
  return `${guess?`<path class="ar-guess" d="M${guess}"><title>Estimated flight</title></path>`:''}<path class="ar-shadow" d="${line(true)}"/><path class="ar-arc under" d="${line()}"/><path class="ar-arc" d="${line()}"/>${
    now?basketball(n2(bx),n2(by),n2(k*.62),ms*.18):''}`;
}
const sceneOf=svg=>svg._scene;
// Give a picture that was just put on the page its camera back, so it can move and be tapped.
export function wake(svg,c=homeCourt){svg._scene=scene(svg.dataset.arena,c);return svg}
export function fly(svg,e,{instantly=matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
  const layer=svg?.querySelector('.ar-flight'),s=svg&&sceneOf(svg);
  if(!layer||!s||!tracked(e))return;
  cancelAnimationFrame(svg._frame);
  const first=e.trace[0][0],last=e.trace.at(-1)[0],began=performance.now();
  if(instantly){layer.innerHTML=drawn(s,e,last);return}
  (function step(now){
    if(!layer.isConnected)return;
    const ms=Math.min(last,first+Math.max(0,now-began)/1.5);
    layer.innerHTML=drawn(s,e,ms);
    if(ms<last)svg._frame=requestAnimationFrame(step);
  })(began);
}
// What the cameras see right now: people as rings on the floor and the ball at its measured height.
export function live(svg,sample){
  const s=sceneOf(svg),layer=svg.querySelector('.ar-live');
  const people=(sample?.players||[]).map(p=>`<path class="ar-person" opacity="${Math.max(.3,1-p.age/800)}" d="${path(s,ring(...place(s,p.xy).slice(0,2),1.5))}Z"/>`).join('');
  const ball=sample?.ball&&place(s,sample.ball),[x,y,k]=ball?s.at(ball):[];
  layer.innerHTML=people+(ball?basketball(n2(x),n2(y),n2(k*.62)):'');
}
export function tapped(svg,event){
  const s=sceneOf(svg),box=svg.getBoundingClientRect(),[x,y,w,h]=s.box;
  return spotAt(s,x+(event.clientX-box.left)*w/box.width,y+(event.clientY-box.top)*h/box.height);
}

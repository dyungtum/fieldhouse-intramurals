// Runtime renderer. The hoop is the origin in the track. The scene uses feet.
import * as T from './three.js';

export function createScene(el){
  const render=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false});
  render.shadowMap.enabled=true;
  render.shadowMap.type=T.PCFSoftShadowMap;
  let world;
  return {
    load(track,look={}){
      world?.dispose();
      world=build(render,track,look);
    },
    // shot: {ms, view:'wide'|'rim'|'top', aspect, size, orbit, safe, since}
    paint(shot){
      const width=Math.round(shot.size),height=Math.round(width/shot.aspect);
      if(el.width!==width||el.height!==height)render.setSize(width,height,false);
      world.paint(shot);
    },
    project:point=>world.project(point),
    dispose(){
      world?.dispose();render.dispose();render.forceContextLoss();
    }
  };
}

const pi=Math.PI, tau=2*pi, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{const t=clamp(v);return t*t*(3-2*t)};

// Least-squares parabola through nearby samples, evaluated at one of them. It steadies
// stereo depth jitter in free flight. It never sees across a gap or past the rim contact.
function steady(samples,i){
  const [t]=samples[i],near=[];
  for(const step of [-1,1])for(let j=step<0?i:i+1;samples[j]&&Math.abs(j-i)<6;j+=step)near.push(samples[j]);
  if(near.length<5)return samples[i].slice(1);
  let s0=0,s1=0,s2=0,s3=0,s4=0;
  const y=[[0,0,0],[0,0,0],[0,0,0]];
  for(const p of near){
    const x=(p[0]-t)/100,w=1/(1+x*x),q=x*x;
    s0+=w;s1+=w*x;s2+=w*q;s3+=w*q*x;s4+=w*q*q;
    for(let k=0;k<3;k++){y[k][0]+=w*p[k+1];y[k][1]+=w*p[k+1]*x;y[k][2]+=w*p[k+1]*q}
  }
  const det=s0*(s2*s4-s3*s3)-s1*(s1*s4-s2*s3)+s2*(s1*s3-s2*s2);
  if(Math.abs(det)<1e-6)return samples[i].slice(1);
  return y.map(([a,b,d])=>(a*(s2*s4-s3*s3)-s1*(b*s4-s3*d)+s2*(b*s3-s2*d))/det);
}

function build(render,track,look){
const c=track.court;
const vec=(...args)=>new T.Vector3(...args);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,16/9,.05,220);
const night=0x0b1426,team=look.color||'#1d335c',brand=look.brand||'#ff6236';
scene.background=new T.Color(night);
scene.fog=new T.FogExp2(night,.0085);
const surface=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
const plain=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
const white=surface(0xf5f7fb,{roughness:.5,emissive:0xb8c8e8,emissiveIntensity:.42}),steel=surface(0x6b7a94,{roughness:.32}),pad=surface(0x1a2c4e,{roughness:.8});
const enamel=surface(0xf84917,{roughness:.29}),black=surface(0x13141b);
const floorY=10-c.height;
function mesh(g,m,x=0,y=0,z=0,parent=scene,shadow=true){
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);
  o.castShadow=o.receiveShadow=shadow;
  parent.add(o);
  return o;
}
const box=(x,y,z,w,h,d,m,parent,shadow)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent,shadow);
function tube(points,r,m,parent=scene,loop=false){
  return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),Math.max(16,points.length*2),r,8,loop),m,0,0,0,parent);
}
let seed=271;
const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
function canvas(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d');
}
function texture(ctx){
  const map=new T.CanvasTexture(ctx.canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

// ---- light: one bank over the basket, a cool rim light from behind the glass
scene.add(new T.HemisphereLight(0xf2f6ff,0x8d7a66,1.35));
const key=new T.DirectionalLight(0xfff1dc,2.35);
key.position.set(-9,34,13);key.target.position.set(0,4,8);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:5,far:80});
key.shadow.normalBias=.02;key.shadow.bias=-.0003;
scene.add(key,key.target);
const kicker=new T.DirectionalLight(0xc1ddff,2.6);
kicker.position.set(6,9,-14);scene.add(kicker);

// ---- floor: maple boards, a key in the shooting team's color, lettering on the baseline
const wood=canvas(2048,2048);
wood.scale(32,32);wood.translate(32,10);
const half=c.width/2, line=c.ft-c.rim, lane=c.lane/2, mid=c.length/2-c.rim;
wood.fillStyle='#16294b';wood.fillRect(-32,-10,64,64);
wood.save();wood.beginPath();wood.rect(-half,-c.rim,c.width,64);wood.clip();
for(let x=-half;x<half;x+=.4){
  for(let z=-c.rim-rnd()*6;z<54;){
    const len=3+7*rnd();
    wood.fillStyle='hsl('+(33+rnd()*3)+' 56% '+(65+rnd()*9)+'%)';wood.fillRect(x,z,.41,len);
    wood.lineWidth=.014;wood.strokeStyle='rgba(92,52,24,.2)';wood.strokeRect(x,z,.4,len);
    z+=len;
  }
}
wood.fillStyle=team;wood.fillRect(-lane,-c.rim,c.lane,c.ft);
wood.fillStyle='rgba(8,16,32,.24)';wood.fillRect(-lane,-c.rim,c.lane,c.ft);
wood.restore();
const paint=(style,width,run)=>{wood.strokeStyle=style;wood.lineWidth=width;wood.beginPath();run();wood.stroke()};
const ink='#f6f8fc';
if(c.arc){
  const edge=Math.min(c.corner,c.arc),angle=Math.acos(edge/c.arc);
  paint(ink,.2,()=>{wood.moveTo(-edge,-c.rim);wood.arc(0,0,c.arc,pi-angle,angle,true);wood.lineTo(edge,-c.rim)});
}
paint(ink,.18,()=>wood.rect(-half,-c.rim,c.width,64));
paint(ink,.17,()=>wood.rect(-lane,-c.rim,c.lane,c.ft));
paint(ink,.17,()=>wood.arc(0,line,6,0,pi));
paint(ink,.15,()=>wood.arc(0,0,4,0,pi));
wood.setLineDash([.95,.8]);paint(ink,.15,()=>wood.arc(0,line,6,pi,tau));wood.setLineDash([]);
paint(ink,.18,()=>{wood.moveTo(-half,mid);wood.lineTo(half,mid)});
paint(ink,.18,()=>wood.arc(0,mid,6,0,tau));
// The Fieldhouse bars at midcourt and lettering out of bounds, read from the floor.
wood.fillStyle=brand;
for(const [y,w,x] of [[0,34,10],[12,27,7],[24,12,2]]){
  wood.beginPath();
  const s=.17,X=v=>(22-v)*s*-1,Y=v=>mid+(v-18)*s;
  wood.moveTo(X(x),Y(y));wood.lineTo(X(x+w),Y(y));wood.lineTo(X(x+w-7*(w>20)),Y(y+8));wood.lineTo(X(x-2),Y(y+8));wood.fill();
}
wood.save();wood.translate(0,-c.rim-1.35);wood.textAlign='center';wood.textBaseline='middle';
wood.font='700 2.5px "Barlow Condensed"';wood.fillStyle='rgba(214,226,250,.2)';
for(const x of [-15.5,15.5])wood.fillText('FIELDHOUSE',x,0);
wood.restore();
const pool=wood.createRadialGradient(0,9,6,0,9,40);
pool.addColorStop(0,'rgba(255,244,222,.14)');pool.addColorStop(.42,'rgba(120,80,30,0)');pool.addColorStop(1,'rgba(6,12,26,.62)');
wood.fillStyle=pool;wood.fillRect(-32,-10,64,64);
// Join two regulation halves at the centre stripe. The texture's top edge
// lies ten feet behind the rim and each source pixel covers 1/32 ft.
const halfDepth=mid+10,boards=texture(wood);
boards.repeat.y=halfDepth/64;boards.offset.y=1-boards.repeat.y;
const court=mesh(new T.PlaneGeometry(64,halfDepth),surface(0xffffff,{map:boards,roughness:.6}),0,floorY,mid-halfDepth/2);
court.rotation.x=-pi/2;court.castShadow=false;
const opposite=court.clone();
opposite.rotation.z=pi;opposite.position.z=mid+halfDepth/2;scene.add(opposite);
const slab=mesh(new T.PlaneGeometry(260,260),surface(0x101d36,{roughness:.9}),0,floorY-.04,0);
slab.rotation.x=-pi/2;slab.castShadow=false;

// ---- the gym: a padded wall behind the glass, empty bleachers, a row of lamps
const back=-c.rim-13,wide=74;
const wall=canvas(2048,768);
const fade=wall.createLinearGradient(0,0,0,768);
fade.addColorStop(0,'#0a1222');fade.addColorStop(.6,'#1b2f55');fade.addColorStop(1,'#15264a');
wall.fillStyle=fade;wall.fillRect(0,0,2048,768);
for(let x=0;x<2048;x+=64)for(let y=0;y<560;y+=28){
  wall.fillStyle=`rgba(190,212,255,${(.008+.018*rnd()).toFixed(3)})`;wall.fillRect(x+(y/28%2)*32,y,62,26);
}
wall.fillStyle='#10203f';wall.fillRect(0,566,2048,202);
for(let x=0;x<2048;x+=80){wall.fillStyle='#23396a';wall.fillRect(x+2,574,76,194);wall.fillStyle='rgba(255,255,255,.05)';wall.fillRect(x+2,574,76,5)}
const wash=wall.createRadialGradient(1024,420,40,1024,420,820);
wash.addColorStop(0,'rgba(150,186,255,.3)');wash.addColorStop(1,'rgba(150,186,255,0)');
wall.fillStyle=wash;wall.fillRect(0,0,2048,768);
wall.font='700 128px "Barlow Condensed"';wall.fillStyle='rgba(236,242,255,.2)';wall.textAlign='center';
for(const x of [330,1718])wall.fillText('FIELDHOUSE',x,392);
const far=mesh(new T.PlaneGeometry(wide,27.75),plain(0xffffff,{map:texture(wall),fog:false}),0,floorY+13.8,back,scene,false);
far.castShadow=false;
const endWall=far.clone();endWall.position.z=2*mid-back;endWall.rotation.y=pi;scene.add(endWall);
const stands={};
for(const side of [-1,1]){
  const g=stands[side]=new T.Group();scene.add(g);
  const plank=surface(0x2b4270,{roughness:.7}),riser=surface(0x111d36,{roughness:.95});
  for(let r=0;r<9;r++){
    const x=side*(half+6.5+r*2.3),y=floorY+.9+r*1.25;
    box(x,y-.7,mid,2.3,1.4,c.length+12,riser,g,false);
    box(x-side*.55,y+.1,mid,1.05,.13,c.length+12,plank,g,false);
  }
  const dark=mesh(new T.PlaneGeometry(c.length+30,44),plain(0x0d1830),side*(half+27),floorY+20,mid,g,false);
  dark.rotation.y=-side*pi/2;
}
const halo=canvas(128,128),shine=halo.createRadialGradient(64,64,0,64,64,64);
shine.addColorStop(0,'rgba(226,238,255,.9)');shine.addColorStop(.18,'rgba(190,215,255,.34)');shine.addColorStop(1,'rgba(150,190,255,0)');
halo.fillStyle=shine;halo.fillRect(0,0,128,128);
const haloMap=texture(halo),lamp=plain(0xf3f7ff,{fog:false}),lights=new T.Group();
scene.add(lights);
for(const z of [-9,7,23])for(const x of [-21,-7,7,21]){
  box(x,floorY+25.5,z,3.4,.2,1.5,lamp,lights,false);
  const s=new T.Sprite(new T.SpriteMaterial({map:haloMap,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  s.position.set(x,floorY+25.3,z);s.scale.set(9,9,1);lights.add(s);
}

// ---- competition glass, padded frame, breakaway bracket, rim and net
const basketStart=scene.children.length;
const glass=surface(0xbcd8ff,{transparent:true,opacity:.17,roughness:.12,side:T.DoubleSide,depthWrite:false});
box(0,10.75,-1.29,6,3.5,.08,glass).castShadow=false;
for(const x of [-2.96,2.96])box(x,10.75,-1.25,.1,3.5,.1,white);
for(const h of [9.04,12.46])box(0,h,-1.25,6,.1,.1,white);
for(const x of [-.96,.96])box(x,10.79,-1.236,.15,1.5,.02,white);
for(const h of [10.115,11.465])box(0,h,-1.236,2.07,.15,.02,white);
box(0,8.98,-1.31,6.2,.24,.36,pad);
box(0,10,-6.2,.5,.62,9.6,pad);
box(0,(floorY+10)/2,-11,1.1,10-floorY,1.1,pad);
box(0,9.84,-1.2,.55,.55,.1,enamel);
box(0,9.96,-.97,.39,.07,.46,enamel);
for(const i of [-1,1]){
  tube([vec(i*.18,9.6,-1.16),vec(i*.15,9.77,-.98),vec(i*.14,9.94,-.76)],.04,enamel);
  for(const y of [9.66,10.04]){
    const bolt=mesh(new T.CylinderGeometry(.038,.038,.05,6),steel,i*.19,y,-1.14);
    bolt.rotation.x=pi/2;
  }
}
mesh(new T.TorusGeometry(.75,.034,20,144),enamel,0,10,0).rotation.x=pi/2;
const net=new T.Group();scene.add(net);net.position.y=10;
const polar=(a,r,h)=>vec(r*Math.cos(a),h,r*Math.sin(a));
for(let i=0;i<12;i++){
  const a=tau*i/12;
  mesh(new T.TorusGeometry(.034,.009,8,18),enamel,.75*Math.cos(a),9.96,.75*Math.sin(a)).rotation.y=pi/2-a;
  for(const sign of [-1,1]){
    const points=[.75,.68,.59,.51,.44,.392,.369,.36].map((r,j)=>polar(a+sign*j*pi/12,r,-.067-j*.188));
    tube(points,.0125,white,net);
    for(let k=1;k<points.length;k++){
      if(sign===1)mesh(new T.SphereGeometry(.02,6,5),white,...points[k].toArray(),net);
    }
  }
}

const secondBasket=new T.Group();
for(const part of scene.children.slice(basketStart)){
  const copy=part.clone();
  if(part===net)copy.traverse(o=>{if(o.geometry)o.geometry=o.geometry.clone()});
  secondBasket.add(copy);
}
secondBasket.rotation.y=pi;secondBasket.position.z=2*mid;scene.add(secondBasket);

// ---- ball
const ball=new T.Group();scene.add(ball);
const pebbles=canvas(1024,512);
pebbles.fillStyle='#6b6b6b';pebbles.fillRect(0,0,1024,512);
for(let y=0;y<512;y+=5)for(let x=0;x<1024;x+=5){
  pebbles.fillStyle=rnd()<.4?'#dedede':'#f1f1f1';
  pebbles.beginPath();pebbles.arc(x+y%2*2.5,y,2.12,0,tau);pebbles.fill();
}
const leather=surface(0xe8692a,{roughness:.6,bumpMap:new T.CanvasTexture(pebbles.canvas),bumpScale:.008,emissive:0x501a04,emissiveIntensity:.5});
mesh(new T.SphereGeometry(.39,64,42),leather,0,0,0,ball);
for(const k of [0,1,2,3]){
  const pts=Array.from({length:100},(_,i)=>{
    const a=i*tau/100;
    const b=k<2?k*pi/2:(k===2?1:-1)*(.35+.67*Math.cos(a+.78)**2);
    if(k<2)return vec(Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)).multiplyScalar(.387);
    return vec(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)).multiplyScalar(.387);
  });
  tube(pts,.009,black,ball,true);
}
ball.scale.setScalar((c.diameter||.77)/.78);

// ---- the recorded path. Each unbroken run of observations is its own strand.
const world=p=>vec(p[1],10+p[2],p[3]);
const raw=track.points,runs=[];
raw.forEach((p,i)=>{
  if(!i||p[0]-raw[i-1][0]>85)runs.push([]);
  runs.at(-1).push(p);
});
const smooth=runs.map(run=>{
  const free=run.filter(p=>p[0]<track.focus);
  return run.map((p,i)=>{
    const v=world(p),weight=i<free.length?clamp((Math.hypot(p[1],p[3])-3)/2):0;
    if(!weight)return v;
    const [x,y,z]=steady(free,i);
    return v.lerp(vec(x,10+y,z),weight);
  });
});
const points=smooth.flat();
// Position between two adjacent exposures. The curve is continuous in flight and
// keeps the corner at the contact estimate.
function place(ms){
  const n=runs.findIndex(run=>ms>=run[0][0]&&ms<=run.at(-1)[0]);
  if(n<0)return null;
  const run=runs[n],v=smooth[n],i=Math.max(1,run.findIndex(p=>p[0]>=ms));
  if(run.length<2)return v[0].clone();
  const t0=run[i-1][0],t1=run[i][0],span=t1-t0,u=(ms-t0)/span;
  const slope=j=>{
    const corner=run[j][0]===track.focus;
    const a=corner&&j===i?j-1:corner&&j===i-1?j:Math.max(0,j-1),b=corner&&j===i?j:Math.min(run.length-1,j+1);
    return v[b].clone().sub(v[a]).multiplyScalar(span/(run[b][0]-run[a][0]));
  };
  const u2=u*u,u3=u2*u;
  return v[i-1].clone().multiplyScalar(2*u3-3*u2+1).addScaledVector(slope(i-1),u3-2*u2+u)
    .addScaledVector(v[i],3*u2-2*u3).addScaledVector(slope(i),u3-u2);
}
const STEPS=220,SIDES=8;
const strands=runs.map(run=>{
  const make=(radius,material)=>{
    const g=new T.BufferGeometry(),index=[];
    for(let i=0;i<STEPS-1;i++)for(let k=0;k<SIDES;k++){
      const a=i*SIDES+k,b=i*SIDES+(k+1)%SIDES;
      index.push(a,b,a+SIDES,b,b+SIDES,a+SIDES);
    }
    g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(STEPS*SIDES*3),3));
    const o=mesh(g,material,0,0,0,scene,false);
    o.frustumCulled=false;
    return {o,radius};
  };
  return {from:run[0][0],to:run.at(-1)[0],layers:[
    make(.075,plain(0xff8646,{fog:false})),
    make(.2,plain(0xff6236,{transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending,fog:false}))]};
});
function trace(strand,from,to,scale){
  const a=Math.max(from,strand.from),b=Math.min(to,strand.to),on=b-a>1;
  for(const {o} of strand.layers)o.visible=on;
  if(!on)return;
  const path=[];
  // Rounding beyond the last exposure puts the end of the tube in a gap.
  for(let i=0;i<STEPS;i++)path.push(place(Math.min(b,a+(b-a)*i/(STEPS-1))));
  const ax=vec(),ay=vec(),dir=vec();
  for(const {o,radius} of strand.layers){
    const out=o.geometry.attributes.position;
    for(let i=0;i<STEPS;i++){
      dir.copy(path[Math.min(STEPS-1,i+1)]).sub(path[Math.max(0,i-1)]).normalize();
      ax.crossVectors(dir,Math.abs(dir.y)>.95?vec(1,0,0):vec(0,1,0)).normalize();ay.crossVectors(dir,ax);
      const r=radius*scale*Math.min(1,.12+2.6*i/STEPS);
      for(let k=0;k<SIDES;k++){
        const s=Math.sin(k*tau/SIDES)*r,e=Math.cos(k*tau/SIDES)*r,n=(i*SIDES+k)*3;
        out.array[n]=path[i].x+ax.x*e+ay.x*s;out.array[n+1]=path[i].y+ax.y*e+ay.y*s;out.array[n+2]=path[i].z+ax.z*e+ay.z*s;
      }
    }
    out.needsUpdate=true;
  }
}

// ---- the likely flight before the cameras saw the ball. Dots, because nobody measured it.
let estimate,guide;
if(track.arc){
  const way=new T.CatmullRomCurve3(track.arc.map(world)),count=Math.max(8,Math.round(way.getLength()/.8)),dot=plain(0xffffff,{transparent:true,opacity:.8,fog:false});
  guide=new T.Group();scene.add(guide);
  const bead=new T.SphereGeometry(.075,8,6);
  for(let i=0;i<count;i++)mesh(bead,dot,...way.getPoint(i/count).toArray(),guide,false);
  estimate=ball.clone();
  estimate.children[0].material=leather.clone();
  Object.assign(estimate.children[0].material,{transparent:true,opacity:.75});
  scene.add(estimate);
}

// ---- where the shot was taken: a numbered marker and the measured distance on the floor
const spot=track.spot&&vec(track.spot[1],floorY+.03,track.spot[3]);
if(spot){
  const badge=canvas(256,256);
  badge.beginPath();badge.arc(128,128,118,0,tau);badge.fillStyle=team;badge.fill();
  badge.lineWidth=14;badge.strokeStyle='#fff';badge.stroke();
  badge.fillStyle='#fff';badge.textAlign='center';badge.textBaseline='middle';badge.font='700 150px "Barlow Condensed"';
  badge.fillText(look.jersey??'',128,138);
  const flat=mesh(new T.PlaneGeometry(2.5,2.5),plain(0xffffff,{map:texture(badge),transparent:true,fog:false}),spot.x,spot.y+.01,spot.z,scene,false);
  const turn=Math.atan2(spot.x,spot.z);
  // The number reads upright from the opening camera.
  flat.rotation.set(-pi/2,0,turn+(turn>0?-1:1)*.95);
  const reach=Math.hypot(spot.x,spot.z),stripe=plain(0xffffff,{transparent:true,opacity:.75,fog:false});
  for(let d=1.8;d<reach-.2;d+=1.3){
    const dash=mesh(new T.PlaneGeometry(.13,Math.min(.72,reach-d)),stripe,spot.x*(1-d/reach),spot.y,spot.z*(1-d/reach),scene,false);
    dash.rotation.set(-pi/2,0,turn);
  }
}

// ---- the estimated contact sector: a lit quarter of the rim, never a single point
const sectorAt=track.sector?({front:pi/2,right:0,back:-pi/2,left:pi})[track.sector]:0,reach=pi*.42;
const contact=new T.Group();scene.add(contact);contact.position.y=10;
const lit=(radius,r,m)=>{
  const o=mesh(new T.TorusGeometry(radius,r,16,64,reach),m,0,0,0,contact,false);
  o.rotation.set(pi/2,0,sectorAt-reach/2);
  return o;
};
lit(.75,.05,plain(0xffffff,{fog:false}));
lit(.75,.13,plain(0xff6236,{transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
const fan=mesh(new T.RingGeometry(.86,1.62,64,1,-sectorAt-reach/2,reach),plain(0xff6236,{transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false,fog:false}),0,0,0,contact,false);
fan.rotation.x=-pi/2;
const anchor=polar(sectorAt,.75,10);

const netParts=net.children.map(o=>({o,base:o.geometry.attributes.position.array.slice(),origin:o.position.clone()}));
function sway(position){
  // The net is illustrative. Deflect only with an observed ball inside it.
  const flex=position&&Math.hypot(position.x,position.z)<.87&&position.y<10?
    clamp(Math.min((10-position.y)*1.55,2.3+position.y-10)):0;
  for(const {o,base,origin} of netParts){
    const attr=o.geometry.attributes.position;
    if(!flex&&!o.userData.flex)continue;
    o.userData.flex=flex;
    for(let i=0;i<base.length;i+=3){
      const f=flex*Math.min(1,Math.max(0,-(origin.y+base[i+1]+.067)));
      attr.array[i]=base[i]+f*((position?.x||0)+.15*(base[i]+origin.x));
      attr.array[i+1]=base[i+1]-.12*f;
      attr.array[i+2]=base[i+2]+f*((position?.z||0)+.15*(base[i+2]+origin.z));
    }
    attr.needsUpdate=true;
  }
}

// ---- cameras
const from=spot||points[0],along=Math.atan2(from.x,from.z),side=along>0?-1:1;
const frame=[...points,...(track.arc||[]).map(world),vec(0,8.4,0),vec(-3,12.6,-1.25),vec(3,12.6,-1.25),...(spot?[spot]:[])];
const middle=frame.reduce((m,p)=>m.max(p),vec(-99,-99,-99)).add(frame.reduce((m,p)=>m.min(p),vec(99,99,99))).multiplyScalar(.5);
const up=vec(0,1,0),towards=(az,tilt)=>vec(Math.sin(az)*Math.cos(tilt),Math.sin(tilt),Math.cos(az)*Math.cos(tilt));
const RIM={front:[side*1.05,.42],right:[.95,.44],left:[-.95,.44],back:[side*1.02,.6]}[track.sector]||[side*.72,.2];
function aim(shot){
  const {ms,view,aspect,orbit={},safe={}}=shot;
  const s={top:.1,right:.05,bottom:.1,left:.05,...safe},yaw=orbit.yaw||0,pitch=orbit.pitch||0,zoom=orbit.zoom||1;
  const keepX=1-s.left-s.right,keepY=1-s.top-s.bottom;
  const near=view!=='wide'&&view!=='court';
  camera.aspect=aspect;camera.fov=near?30:36;
  const tan=Math.tan(camera.fov*pi/360),target=vec();
  let dir,range;
  const overview=view==='court'?1-ease(shot.approach||0):0;
  if(!near){
    const go=ease((ms-track.start)/Math.max(1,track.focus-track.start));
    const az=along+side*(aspect<1?.62:1.16)*(1-.09*go)+yaw;
    dir=towards(az,clamp((aspect<1?.3:.27)+.05*go+pitch,.04,1.5));
    target.copy(middle);
    const right=vec().crossVectors(up,dir).normalize(),vertical=vec().crossVectors(dir,right);
    // Centre the shot in the frame, then back off until every observation fits.
    for(let n=0;n<3;n++){
      const across=frame.map(p=>p.clone().sub(target).dot(right)),high=frame.map(p=>p.clone().sub(target).dot(vertical));
      target.addScaledVector(right,(Math.max(...across)+Math.min(...across))/2).addScaledVector(vertical,(Math.max(...high)+Math.min(...high))/2);
    }
    range=Math.max(13,...frame.map(p=>{
      const d=p.clone().sub(target);
      return d.dot(dir)+Math.max((Math.abs(d.dot(right))+.9)/(aspect*keepX),(Math.abs(d.dot(vertical))+.7)/keepY)/tan;
    }))*(1.07-.07*go);
    if(overview){
      const axis=towards((aspect>1?1.29:.25)+yaw,clamp(.74+pitch,.12,1.55));
      const right=vec().crossVectors(up,axis).normalize(),vertical=vec().crossVectors(axis,right);
      let full=0;
      for(const x of [-half,half])for(const z of [-c.length/2,c.length/2])for(const y of [-2,11]){
        const p=vec(x,y,z);
        full=Math.max(full,p.dot(axis)+Math.max(Math.abs(p.dot(right))/(aspect*keepX),Math.abs(p.dot(vertical))/keepY)/tan);
      }
      target.lerp(vec(0,floorY+2,mid),overview);
      dir.lerp(axis,overview).normalize();
      range*=Math.pow(1.04*full/range,overview);
    }
  }else if(view==='top'){
    dir=towards(yaw,clamp(1.5695+pitch,.3,1.5695));
    target.set(0,10,.12);
    range=1.95/(tan*Math.min(aspect*keepX,keepY));
  }else{
    const late=ease((ms-track.focus+260)/520),rest=clamp((shot.since||0)/1900);
    const [az,tilt]=RIM;
    dir=towards(az*(1.12-.12*late)-side*.1*rest+yaw,clamp(tilt+.05*late+pitch,-.35,1.5));
    target.set(0,9.85,-.1);
    const p=place(clamp(ms,track.start,track.stop));
    if(p)target.add(p.sub(target).multiplyScalar(.34).clampLength(0,1.15));
    range=(2.25-.2*late)/(tan*Math.min(aspect*keepX,keepY));
  }
  camera.position.copy(target).addScaledVector(dir,range/zoom);
  camera.lookAt(target);
  // Shift the picture so its centre sits in the clear part of the frame.
  camera.setViewOffset(1000*aspect,1000,500*aspect*(s.right-s.left),500*(s.bottom-s.top),1000*aspect,1000);
  for(const k of [-1,1])stands[k].visible=camera.position.x*k<half+4;
  lights.visible=camera.position.y<floorY+24;
  if(guide)for(const dot of guide.children)dot.scale.setScalar(1+1.65*overview);
  far.visible=camera.position.z>back;
  endWall.visible=camera.position.z<endWall.position.z;
  scene.fog.density=.0085-.006*overview;
  // At the high camera, keep enough depth precision to separate the maple,
  // its foundation and the shooting marker, even on a phone.
  camera.near=Math.max(.05,range/zoom*.02);
  camera.far=Math.max(220,range/zoom+100);
  camera.updateProjectionMatrix();
}
function draw(shot){
  const {ms,view,since=0}=shot,position=place(ms);
  ball.visible=!!position;
  if(estimate){
    const p=track.estimate?.(ms);
    estimate.visible=!!p;
    if(p){estimate.position.copy(world(p));estimate.rotation.set(-(ms-track.start)*.008,.58,.17)}
  }
  if(position){ball.position.copy(position);ball.rotation.set(-(ms-track.start)*.008,.58,.17)}
  sway(position);
  contact.visible=!!track.sector&&ms>=track.focus-.001&&view!=='wide';
  fan.scale.setScalar(.72+.28*ease(since/260));
  fan.material.opacity=view==='top'?.5:.34;
  const tail=view==='wide'?track.start:Math.max(track.start,ms-330);
  for(const strand of strands)trace(strand,tail,ms,view==='wide'?Math.max(.85,Math.min(1.5,Math.hypot(from.x,from.z)/13)):.62);
  aim(shot);
  render.render(scene,camera);
}
return {paint:draw,
  // Frame position (0 to 1) of the contact sector, the shooter's mark or the ball.
  project(name){
    const p=name==='contact'?anchor.clone():name==='spot'?spot?.clone():ball.visible&&ball.position.clone();
    if(!p)return null;
    p.project(camera);
    return p.z<1?{x:(p.x+1)/2,y:(1-p.y)/2}:null;
  },
  dispose(){
    scene.traverse(o=>{
      o.geometry?.dispose();
      if(o.material){o.material.map?.dispose();o.material.bumpMap?.dispose();o.material.dispose()}
    });
    key.shadow.dispose();
  }};
}

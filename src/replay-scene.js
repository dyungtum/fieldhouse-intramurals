// Runtime renderer. The hoop is the origin in the track. The scene uses feet.
import * as T from './three.js';

export function createScene(el){
  const render=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false});
  let world;
  return {
    load(track){
      world?.dispose();
      world=build(render,track);
    },
    paint(ms,view,aspect=16/9,size=1280){
      const width=Math.round(size),height=Math.round(width/aspect);
      if(el.width!==width||el.height!==height)render.setSize(width,height,false);
      world.paint(ms,view,aspect);
    },
    dispose(){
      world?.dispose();render.dispose();render.forceContextLoss();
    }
  };
}
function build(render,track){
const c=track.court;
const pi=Math.PI, tau=2*pi, vec=(...args)=>new T.Vector3(...args);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,16/9,.045,130);

render.shadowMap.enabled=true;
render.shadowMap.type=T.PCFSoftShadowMap;
scene.background=new T.Color(0x0c1628);
scene.fog=new T.FogExp2(0x0c1628,.017);
const surface=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
const plain=color=>new T.MeshBasicMaterial({color});
const white=surface(0xf2f4f8),steel=surface(0x556580,{roughness:.32}),pad=surface(0x101d35);
const enamel=surface(0xf84917,{roughness:.29}),black=surface(0x13141b);
function mesh(g,m,x,y,z,parent=scene){
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);
  o.castShadow=o.receiveShadow=true;
  parent.add(o);
  return o;
}
const box=(x,y,z,w,h,d,m)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
function tube(points,r,m,parent=scene,loop=false){
  return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),Math.max(16,points.length*2),r,8,loop),m,0,0,0,parent);
}
scene.add(new T.HemisphereLight(0xeaf1ff,0x918888,1.04));
const key=new T.DirectionalLight(0xffefd9,2.12);
key.position.set(-7,24,9); key.target.position.set(0,8,0);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:5,far:38});
key.shadow.normalBias=.006;key.shadow.bias=-.00015;
scene.add(key,key.target);
const kicker=new T.DirectionalLight(0xc1ddff,3.8);
kicker.position.set(5,4,-10);scene.add(kicker);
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
// Painted maple boards, viewed from midcourt.
const wood=canvas(1536,1536);
wood.scale(24,24);wood.translate(32,10);
wood.fillStyle='#101d35';wood.fillRect(-32,-10,64,64);
const half=c.width/2, line=c.ft-c.rim, lane=c.lane/2;
for(let x=-half;x<half;x+=.4){
  for(let z=-c.rim;z<c.length/2-c.rim;){
    const len=Math.min(2+8*rnd(),c.length/2-c.rim-z);
    wood.fillStyle='hsl(34 54% '+(61+rnd()*13)+'%)';wood.fillRect(x,z,.4,len);
    wood.lineWidth=.012;wood.strokeStyle='rgba(80,42,20,.24)';wood.strokeRect(x,z,.4,len);
    z+=len;
  }
}
wood.strokeStyle='#142135';wood.lineWidth=.18;
wood.fillStyle='#142135';wood.fillRect(-lane,-c.rim,c.lane,c.ft);
if(c.arc){
  const edge=Math.min(c.corner,c.arc),angle=Math.acos(edge/c.arc);
  wood.beginPath();wood.moveTo(-edge,-c.rim);wood.arc(0,0,c.arc,pi-angle,angle,true);wood.lineTo(edge,-c.rim);wood.stroke();
}
wood.beginPath();wood.arc(0,line,6,0,pi);wood.stroke();
wood.strokeStyle='#e4ebfa';wood.strokeRect(-half,-c.rim,c.width,c.length/2);
wood.strokeRect(-lane,-c.rim,c.lane,c.ft);
wood.beginPath();wood.arc(0,0,4,0,pi);wood.stroke();
wood.setLineDash([.75,.6]);wood.beginPath();wood.arc(0,line,6,pi,tau);wood.stroke();
const court=mesh(new T.PlaneGeometry(64,64),surface(0xffffff,{map:texture(wood)}),0,10-c.height,22);
court.rotation.x=-pi/2;court.castShadow=false;
// A dark, softly lit bowl beyond the baseline keeps the trace readable.
const stands=canvas(2048,1024);
stands.fillStyle='#080f1d';stands.fillRect(0,0,2048,1024);
for(let j=0;j<32;j++)for(let k=0;k<84;k++){
  const x=k*25+j%2*9,y=135+j*23;
  if(k%21<2)continue;
  stands.fillStyle='hsl(216 35% '+(6+rnd()*13)+'%)';
  stands.fillRect(x,y,21,17);
  stands.fillStyle='rgba(178,204,233,.16)';stands.fillRect(x,y,21,1.5);
}
stands.fillStyle='#192d4a';stands.fillRect(0,405,2048,82);
stands.font='700 43px "Barlow Condensed"';stands.fillStyle='#acbbce';
for(let i=0;i<4;i++)stands.fillText('F I E L D H O U S E',130+i*512,461);
stands.fillStyle='#526b8c';stands.fillRect(0,403,2048,3);
for(let i=0;i<4;i++){
  const x=160+i*512;
  const haze=stands.createRadialGradient(x,145,10,x,145,185);
  haze.addColorStop(0,'rgba(162,197,246,.4)');haze.addColorStop(1,'rgba(95,158,242,0)');
  stands.fillStyle=haze;stands.fillRect(x-200,0,400,360);
  stands.fillStyle='#e1efff';
  for(let j=-3;j<=3;j++)stands.fillRect(x+24*j,130,18,9);
}
const arena=new T.MeshBasicMaterial({map:texture(stands),side:T.DoubleSide});
for(let i=0;i<6;i++){
  const a=tau*i/6;
  const wall=mesh(new T.PlaneGeometry(52,26),arena,45*Math.sin(a),11,45*Math.cos(a));
  wall.rotation.y=a+pi;wall.castShadow=false;
}
// Competition glass, padded frame, breakaway bracket, rim, net attachment hooks.
const glass=surface(0xb5d6ff,{transparent:true,opacity:.15,roughness:.22,side:T.DoubleSide,depthWrite:false});
box(0,10.75,-1.29,6,3.5,.08,glass).castShadow=false;
for(const x of [-2.96,2.96])box(x,10.75,-1.25,.08,3.5,.08,white);
for(const h of [9,12.46])box(0,h,-1.25,6,.085,.085,white);
for(const x of [-.96,.96])box(x,10.75,-1.242,.08,1.5,.016,white);
for(const h of [10,11.5])box(0,h,-1.242,2,.08,.016,white);
box(0,9,-1.31,6.16,.19,.33,pad);
box(0,10,-4,.5,.62,5.2,pad);
box(0,9.84,-1.2,.55,.55,.1,enamel);
box(0,9.96,-.97,.39,.07,.46,enamel);
for(const i of [-1,1]){
  tube([vec(i*.18,9.6,-1.16),vec(i*.15,9.77,-.98),vec(i*.14,9.94,-.76)],.04,enamel);
  for(const y of [9.66,10.04]){
    const bolt=mesh(new T.CylinderGeometry(.038,.038,.05,6),steel,i*.19,y,-1.14);
    bolt.rotation.x=pi/2;
  }
}
mesh(new T.TorusGeometry(.75,.032,20,144),enamel,0,10,0).rotation.x=pi/2;
const net=new T.Group();scene.add(net);net.position.y=10;
const polar=(a,r,h)=>vec(r*Math.cos(a),h,r*Math.sin(a));
for(let i=0;i<12;i++){
  const a=tau*i/12;
  mesh(new T.TorusGeometry(.034,.009,8,18),enamel,.75*Math.cos(a),9.96,.75*Math.sin(a)).rotation.y=pi/2-a;
  for(const sign of [-1,1]){
    const points=[.75,.68,.59,.51,.44,.392,.369,.36].map((r,j)=>polar(a+sign*j*pi/12,r,-.067-j*.188));
    tube(points,.0105,white,net);
    for(let k=1;k<points.length;k++){
      if(sign===1)mesh(new T.SphereGeometry(.018,6,5),white,...points[k].toArray(),net);
    }
  }
}
const ball=new T.Group();scene.add(ball);
const pebbles=canvas(1024,512);
pebbles.fillStyle='#6b6b6b';pebbles.fillRect(0,0,1024,512);
for(let y=0;y<512;y+=5)for(let x=0;x<1024;x+=5){
  pebbles.fillStyle=rnd()<.4?'#dedede':'#f1f1f1';
  pebbles.beginPath();pebbles.arc(x+y%2*2.5,y,2.12,0,tau);pebbles.fill();
}
const bump=new T.CanvasTexture(pebbles.canvas);
const leather=surface(0xe16425,{roughness:.64,bumpMap:bump,bumpScale:.008});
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
const highlight=mesh(new T.TorusGeometry(.75,.045,16,44,pi/3),plain(0xffffff),0,10,0);
highlight.rotation.x=pi/2;
const contact=new T.Group();scene.add(contact);
const swatch=mesh(new T.TorusGeometry(1.27,.014,10,64,pi/3),plain(0xff6035),0,10,0,contact);
swatch.rotation.x=pi/2;
const arc=(a,group)=>{group.rotation.z=a-pi/6};

const world=p=>vec(p[1],10+p[2],p[3]);
// Reduce stereo depth jitter on the approach only. Never smooth through a
// dropout, across contact, or in the last four feet near the basket.
const points=track.points.map((p,i,raw)=>{
  const a=raw[i-1],b=raw[i+1],v=world(p);
  if(!a||!b||p[0]-a[0]>55||b[0]-p[0]>55||Math.hypot(p[1],p[3])<4||p[0]>=track.focus)return v;
  return v.lerp(world(a).lerp(world(b),(p[0]-a[0])/(b[0]-a[0])),.6);
});
ball.scale.setScalar((c.diameter||.77)/.78);
const base=track.spot?world(track.spot):points[0];
const along=Math.atan2(base.x,base.z);
const side=along>0?-1:1;
const mid=points.reduce((m,p)=>m.max(p),vec(0,10,0)).add(points.reduce((m,p)=>m.min(p),vec(0,10,0))).multiplyScalar(.5);
const sideAngle=along+side*1.22;
const span=Math.max(6,...points.map(p=>Math.hypot(p.x,p.z)));
const glow=surface(0xff823d,{emissive:0xff6035,emissiveIntensity:.88});
const streak=[];
for(let i=1;i<points.length;i++){
  if(track.points[i][0]-track.points[i-1][0]>85)continue;
  const strand=mesh(new T.CylinderGeometry(.046,.046,1,8),glow,0,0,0);
  strand.castShadow=false;
  streak.push({strand,i});
}
const ghost=mesh(new T.RingGeometry(.66,.78,48),plain(0xff6035),base.x,10-c.height+.035,base.z);
ghost.rotation.x=-pi/2;ghost.visible=!!track.spot;ghost.castShadow=false;
const ringAngle=track.impact?Math.atan2(track.impact[3],track.impact[1]):0;
arc(ringAngle,highlight);arc(ringAngle,swatch);
const netParts=net.children.map(o=>({o,base:o.geometry.attributes.position.array.slice(),origin:o.position.clone()}));
const up=vec(0,1,0);
function paint(ms,view,aspect){
  const p=track.at(ms);
  const i=track.points.findIndex(q=>q[0]>=ms);
  const position=!p?null:i<=0?points[0]:points[i-1].clone().lerp(points[i],
    (ms-track.points[i-1][0])/(track.points[i][0]-track.points[i-1][0]));
  ball.visible=!!position;
  if(position){ball.position.copy(position);ball.rotation.set(-(ms-track.start)*.008,.58,.17)}
  const close=view==='rim'||view==='top'||(view==='auto'&&track.rimVisible&&ms>=track.focus-158);
  const top=view==='top';
  highlight.visible=contact.visible=!!track.sector&&ms>=track.focus-.001;
  for(const {strand,i} of streak){
    const a=points[i-1],b=points[i],start=track.points[i-1][0];
    strand.visible=ms>start&&(!close||ms-start<135);
    if(!strand.visible)continue;
    const end=ms>=track.points[i][0]?b:position;
    if(!end){strand.visible=false;continue}
    const dir=end.clone().sub(a),size=close?.35:Math.min(1,span/12);
    strand.scale.set(size,dir.length(),size);
    strand.position.copy(a).lerp(end,.5);
    if(dir.lengthSq())strand.quaternion.setFromUnitVectors(up,dir.normalize());
  }
  // The net is illustrative. Deflect only with an observed ball inside it.
  const flex=position&&Math.hypot(position.x,position.z)<.87&&position.y<10?
    Math.max(0,Math.min(1,(10-position.y)*1.55,2.3+position.y-10)):0;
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
  camera.aspect=aspect;
  camera.fov=close?34:38;
  const target=vec(0,10,0);
  if(close){
    const pan=Math.min(1,Math.max(0,(ms-track.focus+170)/300));
    const azimuth=top?0:side*(.83-.28*pan);
    const tilt=top?1.569:.37+.14*pan;
    const range=(top?6.9:6.6)*Math.max(1,.95/aspect);
    if(position&&!top){
      const pull=position.clone().sub(target).multiplyScalar(.38).clampLength(0,1.5);
      target.add(pull);
    }
    camera.position.copy(target).add(vec(Math.sin(azimuth)*Math.cos(tilt),Math.sin(tilt),Math.cos(azimuth)*Math.cos(tilt)).multiplyScalar(range));
  }else{
    target.copy(mid);
    const dir=vec(Math.sin(sideAngle),.25,Math.cos(sideAngle)).normalize();
    const right=vec().crossVectors(up,dir).normalize();
    const vertical=vec().crossVectors(dir,right);
    const tan=Math.tan(camera.fov*pi/360);
    const fit=[...points,vec(0,8,0),vec(0,12.5,-1.25)].map(p=>{
      const delta=p.clone().sub(target);
      return delta.dot(dir)+1.23*Math.max((Math.abs(delta.dot(right))+1.1)/aspect,Math.abs(delta.dot(vertical))+.8)/tan;
    });
    camera.position.copy(target).addScaledVector(dir,Math.max(12,...fit));
  }
  camera.lookAt(target);camera.updateProjectionMatrix();
  render.render(scene,camera);
}
return {paint,dispose(){
  scene.traverse(o=>{
    o.geometry?.dispose();
    if(o.material){o.material.map?.dispose();o.material.bumpMap?.dispose();o.material.dispose()}
  });
  key.shadow.dispose();
}};
}

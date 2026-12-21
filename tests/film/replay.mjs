// Studio replay of the synthetic attempts. One world unit is one foot.
import * as T from 'three';
import game from '../../src/demo-game.js';
import {frameAt} from '../../src/court.js';

const pi=Math.PI, tau=2*pi, vec=(...args)=>new T.Vector3(...args);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,16/9,.045,130);
const render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
render.setSize(1920,1080);
render.shadowMap.enabled=true;
render.shadowMap.type=T.PCFSoftShadowMap;
scene.background=new T.Color(0x0c1628);
scene.fog=new T.FogExp2(0x0c1628,.033);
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
scene.add(new T.HemisphereLight(0xeaf1ff,0x918888,1.2));
const key=new T.DirectionalLight(0xffefd9,2.6);
key.position.set(-7,24,9); key.target.position.set(0,8,0);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);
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
const wood=canvas(2560,2560);
wood.scale(40,40);wood.translate(32,10);
wood.fillStyle='#101d35';wood.fillRect(-32,-10,64,64);
for(let x=-25;x<24.99;x+=.4){
  for(let z=-5.25;z<36.75;){
    const len=Math.min(2+8*rnd(),36.75-z);
    wood.fillStyle='hsl(34 54% '+(61+rnd()*13)+'%)';wood.fillRect(x,z,.4,len);
    wood.lineWidth=.012;wood.strokeStyle='rgba(80,42,20,.24)';wood.strokeRect(x,z,.4,len);
    z+=len;
  }
}
wood.strokeStyle='#142135';wood.lineWidth=.18;
wood.fillStyle='#142135';wood.fillRect(-6,-5.25,12,19);
wood.beginPath();wood.moveTo(-19.75,-5.25);wood.arc(0,0,19.75,pi,0,true);wood.lineTo(19.75,-5.25);wood.stroke();
wood.beginPath();wood.arc(0,13.75,6,0,pi);wood.stroke();
wood.strokeStyle='#e4ebfa';wood.strokeRect(-25,-5.25,50,42);
wood.strokeRect(-6,-5.25,12,19);
wood.beginPath();wood.arc(0,0,4,0,pi);wood.stroke();
wood.setLineDash([.75,.6]);wood.beginPath();wood.arc(0,13.75,6,pi,tau);wood.stroke();
const court=mesh(new T.PlaneGeometry(64,64),surface(0xffffff,{map:texture(wood)}),0,0,22);
court.rotation.x=-pi/2;court.castShadow=false;
for(let i=0;i<24;i++){
  const a=tau*i/24;
  const row=new T.Group();scene.add(row);row.rotation.y=a;
  for(let k=0;k<4;k++){
    const lamp=mesh(new T.BoxGeometry(1.65,.2,.26),plain(0x91a4c0),2*(k-1.5),16,-48,row);
    lamp.castShadow=false;
  }
  const seat=mesh(new T.BoxGeometry(13,15,1),pad,0,7,-48,row);
  seat.castShadow=false;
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
const leather=surface(0xe16425,{roughness:.64,bumpMap:bump,bumpScale:.005});
mesh(new T.SphereGeometry(.39,96,64),leather,0,0,0,ball);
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
const ctx=canvas(1920,1080);
const file=new URL('../../assets/',import.meta.url);
for(const [name,src] of [['Barlow','barlow-condensed-700'],['Inter','inter']]){
  const font=new FontFace(name,'url('+file+'fonts/'+src+'.woff2)');
  await font.load();document.fonts.add(font);
}
const mark=new Image();mark.src=file+'mark.svg';await mark.decode();
const shots=game.scenes.filter(s=>s.play?.sector);
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,u)=>a+(b-a)*u;
const position=p=>vec(25-p[2],p[3],(94-p[1])*84/94-5.25);
const dist=p=>{const {x,y,z}=position(p);return Math.hypot(Math.hypot(x,z)-.75,y-10)};
function text(str,x,y,size,font='Inter',color='white',align='left'){
  ctx.fillStyle=color;ctx.textAlign=align;ctx.font=size+'px '+font;
  ctx.fillText(str,x,y);
}
function hud(s,i,t,show){
  const {playerName,jersey,sector,spot}=s.play;
  const range=Math.hypot((94-spot.x)*84/94-5.25,spot.y-25);
  ctx.fillStyle="rgba(12,22,40,.88)";ctx.fillRect(0,0,1920,134);
  ctx.drawImage(mark,82,43,63,51);
  text('FIELDHOUSE',160,87,52,'Barlow');
  text('SHOT ANALYSIS     /     SIMULATION',1835,81,25,'Inter','#d0d8e5','right');
  const navy='#0c1628',accent='#ff6035';
  ctx.fillStyle=navy;ctx.fillRect(0,807,1920,273);
  ctx.fillStyle=accent;ctx.fillRect(80,807,128,7);
  text('Q'+s.q+'    '+s.clock+'     /     '+range.toFixed(1)+' FT',80,889,31,'Inter','#c1ccde');
  text('#'+jersey+'  '+playerName.toUpperCase(),78,1005,94,'Barlow');
  ctx.fillStyle='#334157';ctx.fillRect(810,863,2,150);
  text(show?'ESTIMATED CONTACT':'SLOW MOTION',885,889,31,'Inter','#c1ccde');
  text(show?sector.toUpperCase()+' RIM':'APPROACH',882,1005,94,'Barlow');
  // Persistent shooter-facing key for the rotating 3D perspective.
  const x=1548,y=946;
  ctx.lineWidth=7;ctx.strokeStyle='#8a99ae';
  ctx.beginPath();ctx.moveTo(x-93,y-86);ctx.lineTo(x+93,y-86);ctx.moveTo(x,y-86);ctx.lineTo(x,y-64);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,62,0,tau);ctx.stroke();
  if(show){
    const a=angles[sector];ctx.strokeStyle=accent;ctx.lineWidth=14;
    ctx.beginPath();ctx.arc(x,y,62,a-pi/6,a+pi/6);ctx.stroke();
  }
  text('0'+(i+1)+' / 04',1830,949,34,'Inter','white','right');
  for(let n=0;n<4;n++){
    ctx.fillStyle='#3a475b';ctx.fillRect(1680+n*40,978,32,5);
    ctx.fillStyle=n<i?'white':accent;ctx.fillRect(1680+n*40,978,32*(n<i?1:n===i?t/6:0),5);
  }
}
const angles={front:pi/2,back:-pi/2,left:pi,right:0};
window.frame=(i,t)=>{
  const s=shots[i],a=angles[s.play.sector],sample=s.sample;
  const impact=sample.reduce((p,q)=>dist(p)<dist(q)?p:q)[0];
  // Time the freeze from the closest observation.
  const offset=t<1.8?mix(-215,0,t/1.8):t<4.25?0:mix(0,78,clamp((t-4.25)/1.75));
  const p=frameAt(sample,impact+offset);
  ball.visible=!!p;
  if(p){ball.position.copy(position(p));
    // Contact is localized to a sector, between sampled frames. At the
    // freeze frame seat the illustrated ball against the tube in that sector.
    const nearest=position(sample.find(q=>q[0]===impact));
    const onRim=vec(.75*Math.cos(a),10,.75*Math.sin(a));
    const shift=nearest.clone().sub(onRim);
    shift.multiplyScalar((.422-shift.length())/shift.length());
    ball.position.addScaledVector(shift,1-clamp(Math.abs(offset)/33));
    ball.rotation.set(-offset*.009,.54+offset*.001,.32)}
  const progress=ease(clamp((t-1.1)/3.6));
  const azimuth=mix([1.05,-.42,-1.15,.42][i],[-.48,.64,.36,-.64][i],progress);
  const elevation=mix(.25,1.23,progress);
  const range=6.35+2.5*(1-ease(clamp(t/2)))+.5*progress;
  const focus=vec(0,10.04,0);
  if(p)focus.lerp(ball.position,.56*(1-ease(clamp(t/1.7))));
  if(p)focus.lerp(ball.position,.72*ease(clamp((t-4.25)/1.3)));
  camera.position.copy(focus).add(vec(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation)).multiplyScalar(range));
  camera.lookAt(focus);camera.setViewOffset(1920,1080,0,64,1920,1080);
  highlight.visible=contact.visible=t>=1.8;
  arc(a,highlight);arc(a,swatch);
  render.render(scene,camera);
  ctx.drawImage(render.domElement,0,0);
  hud(s,i,t,t>=1.8);
  return ctx.canvas.toDataURL('image/jpeg',.96).split(',')[1];
};

// Reconstruct the synthetic winning three for the film only. The tracker has
// a gap at the apex. Use a gravity arc, never add those points to the ledger.
const winner=game.scenes.findLast(s=>s.play);
const release=position(winner.sample[0]),flight=1.166;
const vz=-release.z/flight,vy=(10-release.y+16.087*flight*flight)/flight;
function shotAt(dt){
  const t=flight+dt;
  return vec(0,release.y+t*(vy-16.087*t),dt<0?vz*dt:-.68*(1-Math.exp(-dt*27)));
}
const sparks=[];
for(let i=0;i<56;i++){
  const u=i/56,center=shotAt((u-1)*flight);
  const dot=mesh(new T.SphereGeometry(.067,10,8),plain(u<.31||u>.86?0xff6035:0xffdfb5),...center.toArray());
  dot.castShadow=false;sparks.push(dot);
}
// Apply a smooth deformation below the fixed hooks for net displacement.
const netState=net.children.map(o=>({o,base:o.geometry.attributes.position.array.slice(),origin:o.position.clone()}));
function billow(dt){
  const stretch=ease(clamp((dt+.006)/.084))*Math.exp(-Math.max(0,dt-.084)*9);
  const sway=stretch*Math.cos(25*Math.max(0,dt-.084));
  for(const {o,base,origin} of netState){
    const attr=o.geometry.attributes.position;
    for(let i=0;i<base.length;i+=3){
      const f=clamp(-(origin.y+base[i+1]+.067)/1.25);
      attr.array[i]=base[i]+(base[i]+origin.x)*.17*stretch*f;
      attr.array[i+1]=base[i+1]-.18*stretch*f;
      attr.array[i+2]=base[i+2]-.72*sway*f+(base[i+2]+origin.z)*.23*stretch*f;
    }
    attr.needsUpdate=true;
  }
}
const logos=await Promise.all(['bolt','summit'].map(async name=>{
 const im=new Image();im.src=file+name+'.svg';await im.decode();return im;
}));
function gameHud(i,done){
  ctx.fillStyle='#0c1628';ctx.fillRect(0,0,1920,126);
  ctx.drawImage(mark,82,39,63,51);
  text('FIELDHOUSE',160,83,52,'Barlow');
  text('WINTER INVITATIONAL     /     SIMULATION',1836,77,26,'Inter','#c1ccde','right');
  ctx.fillStyle='#0c1628';ctx.fillRect(0,842,1920,238);
  ctx.fillStyle='#ff6035';ctx.fillRect(80,842,126,7);
  text(['FINAL POSSESSION','RECONSTRUCTED FLIGHT','RIM REPLAY'][i],80,916,31,'Inter','#c1ccde');
  text(done?'CHEN WINS IT FROM THREE':'#8  ROBIN CHEN',78,1010,75,'Barlow');
  const x=955;
  for(let k=0;k<2;k++){
    const y=935+k*90;
    ctx.drawImage(logos[k],x,y-62,75,75);
    text(k?'SUMMIT SELECT':'LAKESIDE LIGHTNING',x+94,y,51,'Barlow');
    text(k?done?'18':'15':'17',1550,y,72,'Barlow',k&&done?'#ff936d':'white','right');
  }
  ctx.fillStyle='#334157';ctx.fillRect(1617,884,2,156);
  text('Q4',1735,935,34,'Inter','#c1ccde','center');
  text('0:02',1735,1018,77,'Barlow','white','center');
}
export function winningFrame(i,t){
  scene.fog.density=i===2?.033:.017;
  const dt=i===0?mix(-flight,-.13,clamp(t/4.5)):i===1?mix(-flight,-.02,clamp(t/4.1)):
    t<2.4?mix(-.16,0,t/2.4):mix(0,.29,clamp((t-2.4)/2.7));
  const p=shotAt(dt);
  ball.visible=true;ball.position.copy(p);ball.rotation.set(-dt*8.5,.63,.42);
  billow(dt);
  highlight.visible=contact.visible=false;
  sparks.forEach((dot,j)=>{dot.visible=i===1&&j/56<(flight+dt)/flight-.027});
  const focus=vec(0,10,0);
  camera.fov=33;
  if(i===0){
    const u=ease(clamp(t/4.5));
    camera.position.set(5.7-10*u,9+8*u,30-u*21);
    focus.lerp(p,.84);camera.fov=38-5*u;
  }else if(i===1){
    camera.position.set(29-t*1.1,14.8,10+t*1.28);
    focus.set(0,10,10.8);camera.fov=37;
  }else{
    camera.position.set(5.7-t*.49,11.6+t*.15,3.3+t*.35);
    focus.lerp(p,.27);focus.y=Math.max(9.55,focus.y);
    focus.y-=.13;
  }
  camera.lookAt(focus);camera.setViewOffset(1920,1080,0,56,1920,1080);
  render.render(scene,camera);
  ctx.drawImage(render.domElement,0,0);
  gameHud(i,i===2&&dt>.061);
  return ctx.canvas.toDataURL('image/jpeg',.96).split(',')[1];
}

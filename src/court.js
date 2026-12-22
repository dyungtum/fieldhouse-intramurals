// Court coordinates are normalized to 94 × 50. Rotate the selected basket to
// the top so left and right agree with the detector's shooter-facing sectors.
const ringAngles={front:90,left:180,back:270,right:0};
function wood(){
  let seed=53;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  let result='<rect width="32" height="12" fill="var(--maple)"/>';
  for(let i=0;i<16;i++){
    for(let x=-12*rand(); x<32;){
      const width=6+rand()*9;
      result+=`<rect x="${x}" y="${i*.75}" width="${width}" height=".75"
        fill="${rand()>.55?'white':'var(--stadium)'}" fill-opacity="${rand()*.12}" stroke="var(--stadium)" stroke-opacity=".09" stroke-width=".045"/>`;
      x+=width;
    }
  }
  return `<pattern id="lt-grain" patternUnits="userSpaceOnUse" width="32" height="12">${result}</pattern>`;
}
const boards=wood();
const logo=new URL('../assets/mark.svg',import.meta.url).href;

// One team's half with its basket at the outside edge. Attempts keep their
// distance and side from the shooter's view when teams switch ends.
export function halfPoint({x,y},side,from,c,basket){
  const far=basket?basket==='right':x>47;
  const u=(far?94-x:x)*from.length/94-from.rim+c.rim,v=((far?50-y:y)-25)*from.width/50;
  return side==='home'?[u,c.width/2-v]:[c.length/2-u,c.width/2+v];
}
export function floorHalf(c,side,name,marks=''){
  const {length:l,width:w,rim:r,ft,lane,arc,corner}=c,half=w/2,depth=l/2,apron=6.4,edge=Math.min(corner,arc);
  const join=r+Math.sqrt(Math.max(0,arc*arc-edge*edge)),out=side==='home',id='gc-wood-'+side;
  const size=Math.min(4.4,(w-6)/Math.max(8,name.length)/.43);
  return `<div class="gc-half ${side}" style="--ratio:${((depth+apron)/(w+3)).toFixed(4)}"><svg viewBox="${out?-apron:0} -1.5 ${depth+apron} ${w+3}" role="group" aria-label="${name.replaceAll('"','&quot;').replaceAll('<','&lt;')} shots">
    <defs>${boards.replace('lt-grain',id)}<clipPath id="${id}-in"><rect width="${depth}" height="${w}"/></clipPath></defs>
    <text class="gc-baseline" font-size="${size.toFixed(2)}" transform="translate(${out?-apron/2:depth+apron/2} ${half}) rotate(${out?-90:90})" y="${(size*.35).toFixed(2)}">${name.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>
    <g clip-path="url(#${id}-in)"><rect width="${depth}" height="${w}" fill="url(#${id})"/>
      <g transform="${out?'':`translate(${depth} ${w}) rotate(180)`}"><g transform="translate(0 ${half})" class="gc-lines">
        ${arc?`<path class="gc-inside" d="M0 -${edge}H${join}A${arc} ${arc} 0 0 1 ${join} ${edge}H0"/>`:''}
        <rect class="gc-lane" y="${-lane/2}" width="${ft}" height="${lane}"/>
        <path d="M${ft} -6a6 6 0 0 1 0 12"/><path class="light" stroke-dasharray=".8 .65" d="M${ft} -6a6 6 0 0 0 0 12"/>
        <path class="light" d="M${r-1.25} -4H${r}a4 4 0 0 1 0 8H${r-1.25}"/>
        ${[7,8,11,14].map(x=>`<path class="light" d="M${x} -${lane/2}v-.8M${x} ${lane/2}v.8"/>`).join('')}
        <path class="light board" d="M${r-1.25} -3v6"/><path class="light" d="M${r-1.25} 0h.5"/><circle class="gc-hoop" cx="${r}" r=".75"/>
        <circle class="gc-center" cx="${depth}" r="6"/></g></g>
      <image href="${logo}" x="${(out?depth:0)-4.1}" y="${half-3.4}" width="8.2" height="6.8"/></g>
    <rect class="gc-edge" x="${out?0:-1}" width="${depth+1}" height="${w}"/>
    <g class="gc-motion"></g><g class="gc-marks">${marks}</g></svg></div>`;
}

export function floor(c,end='',marks=''){
  const {length:l,width:w,rim:r,ft,lane,arc,corner}=c;
  const half=w/2, edge=Math.min(corner,arc), join=r+Math.sqrt(arc*arc-edge*edge);
  const basket=`<g transform="translate(0 ${half})" stroke-width=".19">
    <path d="M0 -${edge}H${join}A${arc} ${arc} 0 0 1 ${join} ${edge}H0" fill="white" fill-opacity=".18"/>
    <rect y="${-lane/2}" width="${ft}" height="${lane}" fill="var(--stadium)" fill-opacity=".91"/>
    <path d="M${ft} -6a6 6 0 0 1 0 12"/>
    <g stroke="white"><path stroke-dasharray=".8 .65" d="M${ft} -6a6 6 0 0 0 0 12"/>
      <path d="M${r} -4a4 4 0 0 1 0 8M${r-1.25} -3v6" stroke-width=".3"/>
      <path d="M${r-1.25} 0h.6"/>
      <circle cx="${r}" r=".79" stroke="var(--brand)" stroke-width=".32"/></g>
    ${[7,10,13,16].map(x=>`<path d="M${x} -${lane/2}v-.9M${x} ${lane/2}v.9" stroke-width="${x===7?1:.2}"/>`).join('')}</g>`;
  const group=end==='right'?`matrix(0 -1 1 0 0 ${l})`:end==='left'?`matrix(0 1 -1 0 ${w} 0)`:'';
  const view=end?`-2 -4 ${w+4} ${l/2+6}`:`-2 -2 ${l+4} ${w+4}`;
  const b=end?l/2:l;
  return `<svg class="lt-floor ${end}" viewBox="${view}" role="img" aria-label="${end?'Facing the '+end+' basket':'Court from the scorer’s table'}">
    <defs>${boards}<clipPath id="lt-bounds"><rect width="${end?w:l}" height="${end?b:w}"/></clipPath></defs>
    ${end?`<text class="lt-baseline" x="${half}" y="-1.1" text-anchor="middle" fill="white">FIELDHOUSE</text>`:''}
    <g clip-path="url(#lt-bounds)"><g transform="${group}">
    <rect width="${l}" height="${w}" fill="url(#lt-grain)"/>
    <g stroke="var(--stadium)" fill="none">
      ${basket}<g transform="translate(${l} 0) scale(-1 1)">${basket}</g>
      <path d="M${l/2} 0V${w}" stroke-width=".2"/>
      <circle cx="${l/2}" cy="${half}" r="6" stroke-width=".25" fill="var(--stadium)"/>
      <circle cx="${l/2}" cy="${half}" r="5.43" stroke="white" stroke-width=".13"/></g>
    <g transform="translate(${l/2} ${half}) rotate(${end==='right'?90:end?-90:0})">
      <image href="${logo}" x="-2.6" y="${end?-4.45:-2.15}" width="5.2" height="4.3"/></g>
    </g></g>
    <g transform="${group} scale(${l/94} ${w/50})"><g class="lt-marks" style="--aspect:${94*w/(l*50)}">${marks}</g><g class="lt-motion"></g></g></svg>`;
}

export function basketball(x,y,r,angle=0){
  return `<g transform="translate(${x} ${y}) scale(${r}) rotate(${angle})">
    <circle r="1" fill="var(--brand)" stroke="var(--stadium)" stroke-width=".065"/>
    <path d="M-.88 .38Q.16 1.06 .79 -.59A.97 .97 0 0 1 -.88 .38" fill="var(--stadium)" opacity=".24"/>
    <path d="M-.72 -.51Q-.62 -.72 -.37 -.79" fill="none" stroke="white" opacity=".5" stroke-width=".06" stroke-linecap="round"/>
    <path d="M-1 0H1M0 -1V1M-.65 -.76Q.02 0 -.65 .76M.65 -.76Q-.02 0 .65 .76" fill="none" stroke="var(--stadium)" stroke-width=".063"/></g>`;
}

// Overhead drawing in feet scaled to 80 units per foot. Never infer a hit
// from proximity. Only the worker's validated sector may light up a section.
function mesh(){
  const at=(r,a)=>[r*Math.cos(a),r*Math.sin(a)].join(' ');
  return Array.from({length:12},(_,i)=>{
    const a=i*Math.PI/6;
    return `<g><path d="${[-1,1].map(sign=>[58,48,40,34,30].map((r,j)=>
      (j?'L':'M')+at(r,a+j*sign*Math.PI/12)).join('')).join('')}"/>
      <circle cx="60" r="1.8" transform="rotate(${30*i})"/></g>`;
  }).join('');
}
const net=mesh();
export function rimPanel(){
  return `<aside class="lt-rim">
    <div class="lt-angle">Rim view</div>
    <svg viewBox="-122 -113 244 222" role="img" aria-label="Basket viewed from above, backboard at the top">
      <g fill="none" stroke="var(--on-stadium)">
        <path d="M-105 -99H105" stroke-width="6"/><path d="M-90 -94H90" opacity=".4" stroke-width="2"/>
        <path d="M-17 -94V-86L-10 -61H10L17 -86V-94" fill="var(--brand)" stroke="none"/>
        <path d="M-11 -91V-84L-6 -68H6L11 -84V-91" fill="var(--stadium)" stroke="none" opacity=".65"/>
        <g opacity=".64" stroke-width="1.45" stroke-linejoin="round">${net}</g>
        <circle r="60" stroke="var(--stadium)" stroke-width="10"/>
        <circle r="60" stroke="var(--brand)" stroke-width="6"/>
        <circle r="61" stroke="white" stroke-width="1.1" opacity=".48"/>
      </g>
      <g class="lt-impact"></g>
    </svg>
    <div class="lt-call"><b></b><small></small></div>
  </aside>`;
}

export function frameAt(trace,t){
  const i=trace.findLastIndex(p=>p[0]<=t);
  const p=trace[i],q=trace[i+1];
  if(!p||t-p[0]>85)return null;
  if(!q||q[0]-p[0]>85||q[0]===p[0])return p;
  return p.map((v,j)=>v+(q[j]-v)*(t-p[0])/(q[0]-p[0]));
}

export function rimFrame(panel,c,end,shot,trace,t,done,kind=''){
  const reported=shot?.contact&&shot.contact.made===shot.made?shot.contact.sector:shot?.made===false?shot.sector:null;
  const sector=Object.hasOwn(ringAngles,reported)?reported:null;
  const local=p=>[(end==='right'?25-p[2]:p[2]-25)*c.width/50,
    (end==='right'?94-p[1]:p[1])*c.length/94-c.rim];
  const active=frameAt(trace,t);
  const closest=sector&&trace.reduce((best,p)=>{
    const [x,y]=local(p),d=Math.hypot(Math.hypot(x,y)-.75,p[3]-c.height);
    return d<best.d?{time:p[0],d}:best;
  },{d:Infinity});
  const hit=sector&&(done||t>=(shot?.contact?.ms??closest.time)-.01);
  const label=hit?sector[0].toUpperCase()+sector.slice(1)+' rim':
    !done?'In flight':shot?.made?'Made':shot?'Missed':kind==='Review'?'In review':'No score';
  const note=hit?'Estimated contact':!done?'Tracking shot':shot?.made?'+'+shot.value+(shot.value===1?' point':' points'):
    shot?'Contact unclear':kind==='Review'?'Awaiting scorer':'No attempt recorded';
  const b=panel.querySelector('b'),small=panel.querySelector('small');
  if(b.textContent!==label)b.textContent=label;
  if(small.textContent!==note)small.textContent=note;
  let drawing='';
  if(active&&active[3]>c.height-1){
    const [x,y]=local(active);
    if(Math.hypot(x,y)<2)drawing=basketball(x*80,y*80,40*(c.diameter||.78),t*.18);
  }
  if(hit){
    drawing+=`<g transform="rotate(${ringAngles[sector]})">
      <path d="M52 -30A60 60 0 0 1 52 30" fill="none" stroke="white" stroke-width="9" stroke-linecap="round"/>
      <path d="M68 -39A78 78 0 0 1 68 39" fill="none" stroke="var(--brand)" stroke-width="3" stroke-linecap="round"/>
      <path d="M72 0L86 8V-8Z" fill="white"/></g>`;
  }
  panel.querySelector('.lt-impact').innerHTML=drawing;
}

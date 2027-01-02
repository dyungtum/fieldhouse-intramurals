// Adds synthetic ball tracks to the public sample game, so replays work on the static demo.
// The flight is a plain ballistic model from the sample's own shot spot to the basket.
// It is fictional data for a fictional game. It never touches a real scorebook.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {replayTrack} from '../src/replay-track.js';

const file=fileURLToPath(new URL('../data/prototype.json',import.meta.url));
const court={length:94,width:50,rim:5.25,ft:19,lane:12,arc:19.75,corner:19.75,height:10,diameter:.77};
// Both baskets have a camera. A shot at the left one is worked out as if it were at the right, then turned around.
const misses={'live-shot-5':'back','live-shot-10':'front','live-shot-16':'left','live-shot-26':'right','live-shot-4':'front','live-shot-13':'right','live-shot-23':'left'};
// One track with a hole in it and one that stops early, to show how a replay handles both. Home never plays this early in the game.
const blocked='live-shot-3',cutoff='live-shot-7';
const g=32.17,step=1000/30;
let seed=20;
const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const noise=s=>s*(rnd()+rnd()+rnd()-1.5);
const round=(n,k=2)=>Number(n.toFixed(k));

export function track(shot){
  const from=[25-shot.spot.y,94-shot.spot.x-court.rim],reach=Math.hypot(...from),sector=misses[shot.id]||(shot.made?undefined:['front','left','back','right'][Number(shot.id.split('-').at(-1))%4]);
  // Lateral, depth and height of the ball center when it meets the ring, or the middle of the hoop.
  const end=shot.made?[0,0,10]:{front:[.05,1,10.33],back:[.03,-.55,10.36],left:[-.98,.1,10.34],right:[.98,.12,10.34]}[sector];
  const z0=shot.value===1?7.2:6.9,apex=12.6+reach*.13;
  const up=Math.sqrt(2*g*(apex-z0)),flight=up/g+Math.sqrt(2*(apex-end[2])/g);
  const speed=[0,1].map(i=>(end[i]-from[i])/flight),fall=up-g*flight;
  const after=shot.made?[speed[0]*.12,speed[1]*.12,fall*.55]:
    {front:[.4,4.6,5.4],back:[.5,5.4,6.2],left:[-4.4,1.1,5.2],right:[4.6,.8,5.6]}[sector];
  const at=t=>t<=flight?[from[0]+speed[0]*t,from[1]+speed[1]*t,z0+up*t-g*t*t/2]:
    [end[0]+after[0]*(t-flight),end[1]+after[1]*(t-flight),end[2]+after[2]*(t-flight)-(shot.made?6:g)*(t-flight)**2/2];
  const world=([side,depth,z])=>[94-court.rim-depth,25-side,z];
  const stop=shot.id===cutoff?flight-.3:flight+(shot.made?.24:.56),offset=rnd()*step/1000,trace=[];
  for(let t=offset;t<=stop;t+=step/1000){
    if(shot.id===blocked&&t>flight*.46&&t<flight*.46+.42)continue;
    const calm=Math.abs(t-flight)<.09?.012:.05;
    trace.push([(t-stop)*1000,...world(at(t)).map(v=>v+noise(calm))]);
  }
  const last=trace.at(-1)[0];
  const out={trace:trace.map(([ms,...p])=>[Math.round(ms-last),...p.map(n=>round(n))]),basket:'right',court};
  if(sector)Object.assign(out,{sector,contact:{ms:round((flight-stop)*1000-last,1),ball:world(end).map(n=>round(n,3)),sector,made:false}});
  return out;
}

const turned=([x,y,z])=>[round(94-x,3),round(50-y,3),z];
export function trackAt(shot){
  if(shot.spot.x>=47)return track(shot);
  const out=track({...shot,spot:{x:94-shot.spot.x,y:50-shot.spot.y}});
  out.trace=out.trace.map(([ms,...p])=>[ms,...turned(p)]);
  if(out.contact)out.contact.ball=turned(out.contact.ball);
  return {...out,basket:'left'};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  // Edit in place, one line per field, so the rest of the sample keeps its layout.
  let text=readFileSync(file,'utf8').replace(/^ *"(?:trace|court|basket|sector|contact)": .*\n(?=(?:.*\n){0,24}? *"version")/gm,'');
  // The right basket goes first, so its tracks stay the way they were.
  const shots=JSON.parse(text).collections.games['demo-pool-second'].scoring.events.filter(shot=>shot.type==='shot');
  for(const shot of [...shots.filter(shot=>shot.spot.x>=47),...shots.filter(shot=>shot.spot.x<47)]){
    const extra=trackAt(shot),made=replayTrack({...shot,...extra});
    if(!made||(made.sector||undefined)!==misses[shot.id])throw Error('Unusable track '+shot.id+' '+made?.sector);
    text=text.replace(new RegExp(`^( *)"id": "${shot.id}",\\n`,'m'),(line,pad)=>line+Object.entries(extra).map(([k,v])=>`${pad}"${k}": ${JSON.stringify(v)},\n`).join(''));
  }
  // The end of Cedar Wolves' last game, which a parent of that team sees again on Home. One event is one line there.
  const last='demo-b-1',ending=JSON.parse(text).collections.games[last].scoring.events.filter(shot=>shot.type==='shot').slice(-18).map(shot=>shot.id);
  text=text.split('\n').map(line=>{
    const id=line.match(/^ +\{"id": "(demo-b-1-\d+)"/)?.[1];
    if(!ending.includes(id))return line;
    const {trace:_,basket:_b,court:_c,sector:_s,contact:_k,...shot}=JSON.parse(line.trim().replace(/,$/,'')),extra=trackAt(shot);
    if(!replayTrack({...shot,...extra}))throw Error('Unusable track '+id);
    return line.slice(0,line.indexOf('{'))+JSON.stringify({id,...extra,...shot}).replace('{"id":"','{"id": "')+(line.endsWith(',')?',':'');
  }).join('\n');
  JSON.parse(text);
  writeFileSync(file,text);
}

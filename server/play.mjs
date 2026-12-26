// Quick play on a court unit. Sessions live beside the scorebook and never touch it.
// Anyone paired as staff can start one. The rules are in src/play.js, shared with the browser.
import {requireValue} from './store.mjs';
import {change,counted,create,current as playingNow,fromCamera,lineup,open,over} from '../src/play.js';
import {current,save} from './camera.mjs';

const tracking=['shadow','review','auto'];
const colors={home:'#2262e9',away:'#db334d'};
export function setupPlay(db){
  db.exec('CREATE TABLE IF NOT EXISTS quick (id TEXT PRIMARY KEY, updated INTEGER, data TEXT NOT NULL)');
}
const load=(db,id)=>{const row=db.prepare('SELECT data FROM quick WHERE id=?').get(String(id??''));return row&&JSON.parse(row.data)};
function store(db,s){
  db.prepare('INSERT OR REPLACE INTO quick VALUES (?,?,?)').run(s.id,Date.now(),JSON.stringify(s));
  return s;
}
// Rules throw plain errors. People should read the message, not see a server failure.
const obey=run=>{try{return run()}catch(e){requireValue(false,e.message,409)}};
// A finished game lets go of the cameras. Undoing its last shot picks them up again.
export const playing=(db,c)=>{const s=load(db,c.quick);return !!s&&!s.ended&&!over(s)};
// The clothes of the people on the floor, as someone pointed them out. The cameras use nothing else to tell players apart.
export function looks(db,c){
  const s=load(db,c.quick),on=s&&(s.games?lineup(s,playingNow(s)).map(p=>p.id):s.players.map(p=>p.id));
  return Object.fromEntries((s?.people||s?.players||[]).filter(p=>p.look&&on.includes(p.id)).map(p=>[p.id,p.look]));
}

// A detection becomes a shot only in the session that asked for the cameras.
export function feed(db,c,p){
  const s=load(db,c.quick);
  if(!s||s.ended||!(p.captured>=c.at))return 'dropped';
  // A rebound can arrive just after the game was won. It belongs to a shot that is already on the list.
  if(p.kind==='rebound'){
    try{const next=change(s,{type:'credit',stat:'rebound',shot:p.shot,who:p.who,source:'camera'});if(next!==s)store(db,next);return 'posted'}catch{return 'dropped'}
  }
  if(!open(s))return 'dropped';
  const shot=fromCamera(s,p);
  // Two shots this close together may be one ball seen twice. A person decides.
  if(shot.made!==null&&s.shots.some(e=>e.id!==shot.id&&e.source==='camera'&&Math.abs(new Date(e.at)-p.captured)<1400))
    Object.assign(shot,{guess:shot.made,made:null});
  let next;
  try{next=change(s,shot)}catch{return 'dropped'}
  store(db,next);
  return next.shots.find(e=>e.id===p.id)?.made===null?'review':'posted';
}
// Updates carry only the newest ball track, which the page animates. The 3D replays ask for the rest.
const light=s=>{
  const newest=s.shots.findLast(e=>e.trace);
  return {...s,shots:s.shots.map(e=>{
    if(!e.trace||e===newest)return e;
    const {trace,contact,court,arc,...rest}=e;
    return {...rest,tracked:true};
  })};
};
const watching=(db,id)=>{const c=current(db);return !!c.quick&&c.quick===id&&tracking.includes(c.mode)};

// Only when nobody has used or stopped the cameras since the game finished by itself.
function again(db,id){
  const [now,before]=db.prepare('SELECT config FROM assignments ORDER BY rowid DESC LIMIT 2').all().map(r=>JSON.parse(r.config));
  if(now?.mode==='stop'&&!now.actor&&before?.quick===id&&tracking.includes(before.mode))
    save(db,{...before,epoch:crypto.randomUUID(),at:Date.now()});
}
export async function quick(db,rpc,action,user,input,connected){
  const find=()=>{const s=load(db,input.id);requireValue(s,'This session was deleted.',404);return s};
  const release=id=>{if(watching(db,id))save(db,{epoch:crypto.randomUUID(),mode:'stop',at:Date.now(),actor:user.username})};
  async function unit(){
    const c=current(db),status=await rpc('status').catch(()=>null);
    const busy=tracking.includes(c.mode)&&!c.quick;
    const online=status?status.cameras.filter(x=>x.online).length:0;
    return {connected:!!status,online,ready:!!status?.ready,solo:!!status?.lined,paired:online===2&&!!status.lined?.paired&&status.cameras.every(c=>c.synchronized),dark:!!status?.dark,busy,
      simulated:status?.version==='Simulation',session:c.quick&&tracking.includes(c.mode)?c.quick:null};
  }
  if(action==='list')return {unit:await unit(),sessions:db.prepare('SELECT data FROM quick ORDER BY updated DESC LIMIT 60').all().map(r=>{
    const s=JSON.parse(r.data);return {...s,shots:s.shots.map(({trace,contact,court,spot,arc,...e})=>e)}})};
  if(action==='get'){
    // A final attempt can release the cameras while the status RPC is in
    // flight. Read the session and assignment together after it completes.
    const status=await unit(),s=find();
    return {unit:status,camera:watching(db,s.id),session:input.version===s.version?null:light(s)};
  }
  if(action==='create'){
    const s=obey(()=>create({...input.session,id:crypto.randomUUID(),at:new Date().toISOString(),by:user.username}));
    store(db,s);
    return {session:s};
  }
  if(action==='change'){
    const {type,shot,made,side,value,by,name,on,spot,id,stat,who,look}=input.command||{};
    // A person can add a shot by hand. Only the cameras can add a tracked one.
    const was=find(),next=obey(()=>change(was,{type,shot,made,side,value,by,name,on,spot,id,stat,who,look,at:new Date().toISOString()}));
    store(db,next);
    if(next.ended)release(next.id);
    else if(over(was)&&!over(next))again(db,next.id);
    return {session:light(next)};
  }
  if(action==='delete'){release(input.id);db.prepare('DELETE FROM quick WHERE id=?').run(String(input.id));return {ok:true}}
  if(action==='camera'){
    const s=find();
    if(!input.on){release(s.id);return {camera:false}}
    requireValue(!s.ended,'This session has ended.',409);
    const now=await unit(),c=current(db);
    requireValue(now.connected,'The cameras are not answering. Score by hand for now.',409);
    requireValue(now.ready,'Line up the cameras first. Until then, score by hand.',409);
    requireValue(!now.busy,'The cameras are following a scheduled game. Stop that first.',409);
    requireValue(!now.session||now.session===s.id||input.take===true,'The cameras are counting another quick play.',409);
    if(!watching(db,s.id))save(db,{epoch:crypto.randomUUID(),mode:'review',at:Date.now(),actor:user.username,quick:s.id,previous:c.epoch,
      game:'',team:'unknown',basket:'left',colors:s.shirts||colors,shirts:!!s.shirts,rosters:{home:[],away:[]},
      freeThrow:s.kind==='free',period:1,revision:0});
    return {camera:true};
  }
  // Who the cameras can see, as clothes colors and spots on the floor. Never a picture.
  if(action==='lineup')return {people:watching(db,input.id)?await rpc('lineup',{}).catch(()=>[]):[]};
  if(action==='replay')return {shots:counted(find()).filter(e=>e.trace)};
  if(action==='live'){
    if(!watching(db,input.id))return {};
    const sample=await rpc('telemetry',{}).catch(()=>null);
    return sample?.epoch===current(db).epoch?sample:{};
  }
  requireValue(false,'Not found.',404);
}

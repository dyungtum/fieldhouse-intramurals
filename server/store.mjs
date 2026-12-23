import {collections} from '../src/prototype-store.js';
import {checkBookings} from '../src/tournament-planner.js';
import {isDeepStrictEqual} from 'node:util';

export function requireValue(ok,message='Access denied.',status=403) {
  if(!ok)throw Object.assign(Error(message),{status});
}
export const textField=(s,required=true)=>{
  requireValue(typeof s==='string'&&s.length<=150&&(!required||s.trim()),'Check the form fields.',400);
  return s.trim();
};
export const emailField=s=>{
  requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(textField(s)),'Enter a valid email address.',400);
  return s.trim();
};
export const today=()=>new Date().toLocaleDateString('sv-SE');
export const now=()=>today()+'T'+new Date().toTimeString().slice(0,5);
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
const different=(a,b,keys)=>keys.some(key=>!isDeepStrictEqual(a?.[key],b?.[key]));
export const blank=()=>Object.fromEntries(collections.map(name=>[name,{}]));
export function read(db){
  const row=db.prepare('SELECT * FROM state WHERE id=1').get();
  return row?{version:row.version,data:JSON.parse(row.data)}:{version:0,data:blank()};
}
export function transaction(db,callback){
  db.exec('BEGIN IMMEDIATE');
  try{
    const {data,version}=read(db);
    const value=callback(data,version);
    db.prepare('INSERT OR REPLACE INTO state VALUES (1,?,?)').run(version+1,JSON.stringify(data));
    db.exec('COMMIT');
    return value;
  }catch(e){db.exec('ROLLBACK');throw e}
}
export function snapshot(db,user){
  const {data,version}=read(db);
  const account=user.role?{id:user.username,label:user.name||user.username,role:user.role,workspace:'tour',paired:!!user.name}:null;
  if(user.role==='organizer')return {version,account,data};
  const view=blank();
  for(const t of Object.values(data.tours)){
    if(t.archive)continue;
    const count=Object.values(data.tix).filter(x=>x.tour===t.id).length;
    view.tours[t.id]={...pick(t,['id','sport','name','city','start','end','venues','days','gameLen','buffer','minRest','maxPerDay','guarantee','basis','bracket','bracketStart','tiebreakers','fee','regClose','allowReg','status','tix']),sold:count};
    if(data.sports[t.sport])view.sports[t.sport]=pick(data.sports[t.sport],['id','name','allowTies']);
  }
  for(const name of ['teams','games','leagues','tix'])for(const x of Object.values(data[name])){
    if(!Object.hasOwn(view.tours,x.tour))continue;
    if(name==='tix'&&!user.role&&x.buyer!==user.owner)continue;
    let item=x;
    if(name==='teams'&&x.coach!==user.owner)item=pick(x,['id','tour','league','name','club','pool',...(user.role?['roster']:[])]);
    if(name==='leagues')item=pick(x,['id','name','tour','sport','status','order','noSeason','noPlayoffs','brackets','maxTeams','poolSize','bracket','basis','guarantee','advance','wild']);
    if(name==='games'&&!user.role)item=pick(x,['id','league','tour','home','away','status','when','location','stage','pool','hs','as','round','slot','bracket','hSeed','aSeed','hBye','aBye','cross','forfeit']);
    view[name][x.id]=item;
  }
  return {version,account,owner:user.owner,data:view};
}
export function register(data,user,request){
  const {tour,form,id}=request;
  const event=data.tours[tour],division=data.leagues[form.league];
  requireValue(!user.role&&event&&!event.archive&&event.allowReg&&event.status!=='complete'&&division?.tour===tour&&
    (!event.regClose||event.regClose>=today())&&event.end>=today()&&!Object.values(data.games).some(g=>g.tour===tour),'Registration is closed.',409);
  requireValue(/^[a-z0-9-]{8,60}$/i.test(id)&&!data.teams[id]);
  const others=Object.values(data.teams).filter(team=>team.league===division.id);
  const name=textField(form.name);
  requireValue(!division.maxTeams||others.length<+division.maxTeams,'This division is full.',409);
  requireValue(!others.some(t=>t.name.toLowerCase()===name.toLowerCase()),'Team name already registered.',409);
  requireValue(+request.fee===+event.fee,'The entry fee changed. Refresh to review it.',409);
  requireValue(Array.isArray(form.roster)&&form.roster.length<=50,'Check the roster.',400);
  const roster=form.roster.map(p=>({playerId:crypto.randomUUID(),name:textField(p.name),num:textField(p.num,false)}));
  const numbers=roster.map(p=>p.num).filter(Boolean);
  requireValue(numbers.every(n=>/^\d{1,2}$/.test(n))&&new Set(numbers.map(Number)).size===numbers.length,'Check jersey numbers.',400);
  requireValue(!form.notBefore||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.notBefore),'Check the earliest start time.',400);
  data.teams[id]={id,tour,league:division.id,name,roster,coach:user.owner,club:textField(form.club||'',false),
    email:emailField(form.email),phone:textField(form.phone||'',false),coachName:textField(form.coachName),
    notBefore:form.notBefore||'',entryFee:+event.fee,paid:'',pool:'',members:[],invites:[],requests:[],visibility:'private',created:now()};
}
export function pending(db){
  return db.prepare("SELECT data FROM orders WHERE status='pending'").all().map(row=>JSON.parse(row.data));
}
export function update(db,user,body){
  requireValue(user.role==='organizer'||user.role==='scorekeeper');
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  requireValue(object(body.changes)&&Object.values(body.changes).every(patch=>object(patch)&&
    Object.values(patch).every(row=>row===null||object(row))),'Check the changes and try again.',400);
  transaction(db,(data,version)=>{
    requireValue(body.version===version,'Changes arrived from another device. Refresh and try again.',409);
    const before=structuredClone(data),holds=pending(db);
    for(const [name,patch] of Object.entries(body.changes)){
      requireValue(collections.includes(name));
      for(const [id,next] of Object.entries(patch)){
        requireValue(/^[\w-]+$/.test(id)&&!(id in Object.prototype));
        const old=data[name][id];
        if(user.role==='scorekeeper'){
          const fields=name==='tix'?['admissions','status','usedAt','usedBy','admissionId']:
            name==='games'?['scoring','status','hs','as','home','away','checkins','notes','forfeit','startedAt','endedAt','updatedAt']:[];
          requireValue(old&&next&&fields.length&&data.tours[old.tour]?.status!=='complete'&&
            !different(old,next,[...new Set([...Object.keys(old),...Object.keys(next)])].filter(k=>!fields.includes(k))));
          if(name==='games')for(const side of ['home','away'])if(next[side])requireValue(data.teams[next[side]]?.league===old.league);
        }
        if(name==='teams'&&holds.some(o=>o.team===id))requireValue(next&&!different(old,next,['payments','paid','entryFee','amount','tour']),'Entry checkout is still open.',409);
        if(name==='tours'&&holds.some(o=>o.tour===id))requireValue(next&&!different(old,next,['tix','archive','status']),'Checkout is still open.',409);
        if(next===null)delete data[name][id];
        else data[name][id]={...next,id};
      }
    }
    try{checkBookings(before,data)}catch(e){requireValue(false,e.message,409)}
  });
}

// One isolated store per enrolled court owner. The writer can publish scores
// and issue one-use invitations. Only a linked browser can read the library.
import {change,create,settled} from '../src/play.js';

const cookie='__Host-fh-player',day=86400000;
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(error,status=400)=>json({error},status);
const denied=()=>fail('Open a new profile link from a connected device.',401);
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
const sessionCookie=(value,age=90*86400)=>({'Set-Cookie':cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age});
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const unitActions=['publish','invite'];

export default {
  async fetch(req,env){
    const url=new URL(req.url),action=url.pathname.split('/').at(-1);
    if(url.pathname==='/profile-api/status')return json({service:'fieldhouse-profile-v1'});
    if(!url.pathname.startsWith('/profile-api/'))return fail('Not found',404);
    if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')return fail('Invalid request',403);
    let id,proof;
    if(unitActions.includes(action)){
      const key=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
      if(!key)return denied();
      id=await digest(key);
    }else{
      if(req.headers.get('origin')!==url.origin)return fail('Open Fieldhouse directly.',403);
      if(action==='logout')return json({ok:true},200,sessionCookie('',0));
      const credential=action==='claim'?req.headers.get('x-profile-link'):
        req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
      [id,proof]=credential?.split('.')||[];
      if(!valid(id)||!valid(proof))return denied();
    }
    if(!env.COURT_WRITERS?.split(',').includes(id))return denied();
    if(Number(req.headers.get('content-length'))>1000000)return fail('Session too large',413);
    const input=await req.json().catch(()=>null);
    if(!input||typeof input!=='object')return fail('Invalid request');
    const store=env.PROFILES.get(env.PROFILES.idFromName(id));
    return store.fetch('https://profile.internal/',{method:'POST',body:JSON.stringify({action,id,proof,input})});
  }
};

export class PlayerProfile {
  constructor(state){
    this.sql=state.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, stamp TEXT, body TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS access(key TEXT PRIMARY KEY, kind TEXT, expires INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)');
  }
  async fetch(req){
    const {action,id,proof,input}=await req.json(),now=Date.now();
    const query=(sql,...args)=>this.sql.exec(sql,...args).toArray();
    const get=key=>JSON.parse(query('SELECT body FROM sessions WHERE id=?',key)[0]?.body||'null');
    const save=s=>query('INSERT OR REPLACE INTO sessions VALUES(?,?,?)',s.id,s.at,JSON.stringify(s));
    if(action==='publish'){
      const s=input.session;
      if(!s?.id?.startsWith('court-')||!s.archive||!Array.isArray(s.shots)||s.shots.some(e=>e.clip))return fail('Invalid court session');
      const prior=get(s.id);
      if(!prior||prior.version<=s.version)save(s);
      return json({ok:true});
    }
    if(!unitActions.includes(action)){
      const key=await digest(proof);
      if(action==='claim'){
        const secret=random(),hash=await digest(secret);
        // Consumption and insertion are synchronous. Two tabs cannot use the same link.
        if(!query("DELETE FROM access WHERE key=? AND kind='link' AND expires>? RETURNING key",key,now).length)return denied();
        query("INSERT INTO access VALUES(?,'browser',?)",hash,now+90*day);
        return json({ok:true},200,sessionCookie(id+'.'+secret));
      }
      if(!query("SELECT key FROM access WHERE key=? AND kind='browser' AND expires>?",key,now).length)return denied();
      if(action==='disconnect'){
        query('DELETE FROM access WHERE key=?',key);
        return json({ok:true},200,sessionCookie('',0));
      }
    }
    if(action==='invite'||action==='link'){
      const key=random(),hash=await digest(key);
      query("DELETE FROM access WHERE expires<=? OR kind='link'",now);
      query("INSERT INTO access VALUES(?,'link',?)",hash,now+(action==='invite'?day:10*60000));
      return json({code:id+'.'+key});
    }
    if(action==='rename'){
      const name=String(input.name||'').trim().slice(0,24);
      if(!name)return fail('Enter your name.');
      query("INSERT OR REPLACE INTO settings VALUES('name',?)",name);
      return json({name});
    }
    if(action==='list'){
      const name=query("SELECT value FROM settings WHERE key='name'")[0]?.value||'My court';
      const sessions=query('SELECT body FROM sessions ORDER BY stamp DESC LIMIT 100').map(({body})=>{
        const s=JSON.parse(body);
        return {...s,shots:s.shots.map(({trace,arc,contact,court,...e})=>trace?{...e,tracked:true}:e)};
      });
      return json({name,sessions});
    }
    try{
      if(action==='create'){
        const s=create({...input.session,id:crypto.randomUUID(),by:'player',at:new Date().toISOString()});
        save(s);return json({session:s});
      }
      const s=get(input.id);
      if(!s)return fail('Session not found.',404);
      if(action==='get')return json({session:s});
      if(action==='replay')return json({shots:settled(s).filter(e=>e.trace)});
      if(s.archive)return fail('This session belongs to the court unit.',403);
      if(action==='remove'){query('DELETE FROM sessions WHERE id=?',s.id);return json({ok:true})}
      if(action==='change'){
        const cmd=input.command;
        if(cmd.source==='camera'||cmd.type==='look')return fail('Use the court unit for camera tracking.');
        const next=change(s,{...cmd,at:new Date().toISOString()});
        save(next);return json({session:next});
      }
    }catch{return fail('Check the session and try again.')}
    return fail('Unknown action',404);
  }
}

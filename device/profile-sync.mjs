// Outbound only. Never read a recording, open a camera or write the scorebook.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {practiceSession} from '../server/practice-review.mjs';

const origin='https://fieldhouse.duncany12.workers.dev';
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
export function archive(s){
  // Explicit fields only. In particular, never pass along a staff account,
  // clothing signatures, footage URLs, or other camera metadata.
  const session=pick(s,['kind','at','version','goal','turn','size','to','byTwo','values','format','now','games']);
  for(const key of ['players','people'])if(s[key])session[key]=s[key].map(({id},i)=>({id,name:s[key].length===1?'You':'Player '+(i+1)}));
  if(s.teams)session.teams=s.teams.map(({id,people},i)=>({id,people,name:'Team '+(i+1)}));
  const shots=s.shots.map(e=>pick(e,['id','at','made','source','by','side','game','value','assist','rebound','block',
    'removed','fixed','spot','trace','arc','court','basket','contact','sector']));
  return {...session,id:'court-'+s.id,archive:true,reviewed:!!s.review,inProgress:!s.ended,
    ended:s.ended||shots.at(-1)?.at||s.at,shots};
}

async function run(){
  const dir=process.env.FIELDHOUSE_DATA,review=process.env.FIELDHOUSE_REVIEW_DIR;
  if(!dir||!review)throw Error('Missing court paths');
  const key=(await readFile(join(dir,'profile-writer'),'utf8')).trim();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid court key');
  const call=async(action,body)=>{
    const response=await fetch(origin+'/profile-api/'+action,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(body)});
    if(!response.ok)throw Error('Profile sync returned '+response.status);
    return response.json();
  };
  if(process.argv.includes('--invite')){
    const {code}=await call('invite',{});
    console.log(origin+'/?play=1#connect='+code);
    return;
  }
  const {owner}=JSON.parse(await readFile(join(review,'review.json'),'utf8'));
  if(!owner)throw Error('Missing enrolled owner');
  const db=new DatabaseSync(join(dir,'fieldhouse.sqlite'),{readOnly:true});
  const changed=new Map();
  async function sync(){
    const film=await practiceSession(review,{username:owner});
    const sessions=db.prepare('SELECT data FROM quick ORDER BY updated DESC LIMIT 100').all().map(row=>JSON.parse(row.data));
    for(const s of [film,...sessions]){
      if(!s||s.by!==owner||!s.shots.length||s.shots.some(e=>e.source==='demo'))continue;
      const revision=s.version+'-'+s.at;
      if(changed.get(s.id)===revision)continue;
      await call('publish',{session:archive(s)});
      changed.set(s.id,revision);
    }
  }
  await sync();
  console.log('Court sessions synced',changed.size);
  if(process.argv.includes('--follow')){
    for(;;){
      await new Promise(resolve=>setTimeout(resolve,30000));
      try{await sync()}catch{console.error('Profile sync deferred')}
    }
  }
  db.close();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();

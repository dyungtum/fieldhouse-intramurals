// A simulated home court unit on this computer: a new unit nobody owns, with drawn cameras.
// Run `node tests/home.mjs`, then open the address it prints. POST /sim moves the drawn players.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {openDatabase} from '../server/accounts.mjs';
import {makeServer} from '../server/main.mjs';

export async function home({port=0,env={}}={}){
  const token=randomUUID()+randomUUID();
  const unit=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('home.py',import.meta.url))],
    {env:{...process.env,...env,TRIAL_TOKEN:token},stdio:['pipe','pipe','inherit']});
  const stopped=()=>unit.kill();
  process.on('exit',stopped);
  const [worker]=await Promise.race([once(createInterface({input:unit.stdout}),'line'),once(unit,'exit').then(()=>{throw Error('The simulated cameras stopped.')})]);
  // The server has to know its own address before it starts, so a free port is found first.
  if(!port){const {createServer}=await import('node:net');const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');port=s.address().port;s.close();await once(s,'close')}
  const origin='http://127.0.0.1:'+port,db=openDatabase(':memory:');
  const site=makeServer(db,{PUBLIC_ORIGIN:origin,VISION_PORT:+worker,VISION_TOKEN:token});
  const sim=async body=>{
    const r=await fetch(`http://127.0.0.1:${worker}/sim`,{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(body)});
    const value=await r.json();
    if(!r.ok)throw Error(value.error);
    return value;
  };
  const [fieldhouse]=site.listeners('request');
  site.off('request',fieldhouse);
  site.on('request',async(req,res)=>{
    if(req.url!=='/sim')return fieldhouse(req,res);
    if(req.method!=='POST'||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403);return res.end()}
    let text='';for await(const part of req)text+=part;
    const [status,value]=await sim(JSON.parse(text)).then(v=>[200,v],e=>[400,{error:e.message}]);
    res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value));
  });
  site.listen(port,'127.0.0.1');await once(site,'listening');
  return {origin,db,sim,async close(){process.off('exit',stopped);site.closeAllConnections?.();site.close();unit.stdin.end();unit.kill();db.close()}};
}
if(import.meta.main){
  const unit=await home({port:Number(process.env.HOME_PORT||8790)});
  console.log('Simulated home unit: '+unit.origin);
}

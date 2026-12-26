// Isolated localhost game with its own in-memory Fieldhouse and temporary Python outbox.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {openDatabase,provision,session} from '../server/accounts.mjs';
import {makeServer} from '../server/main.mjs';
import {transaction} from '../server/store.mjs';
import {assign,settings} from '../server/camera.mjs';
import {changeScore} from '../src/scoring.js';
import demo from '../src/demo-game.js';

const game='demo-pool-second', host='127.0.0.1', port=Number(process.env.PRACTICE_PORT||8765);
const origin='http://'+host+':'+port;
const db=openDatabase(':memory:');
// Sample dates are written relative to today, like @today+3T18:00. The browser demo expands them in src/prototype-store.js.
const today=new Date(),pad=n=>String(n).padStart(2,'0');
const sampleDate=(_,value)=>{
  const match=typeof value==='string'&&/^@today([+-]\d+)(T\d{2}:\d{2})?$/.exec(value);
  if(!match)return value;
  const date=new Date(today.getFullYear(),today.getMonth(),today.getDate()+Number(match[1]));
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}${match[2]||''}`;
};
const fixture=JSON.parse(readFileSync(new URL('../data/prototype.json',import.meta.url)),sampleDate).collections;
const username='practice';
provision(db,username,'organizer',randomUUID());
transaction(db,data=>{
  const g=fixture.games[game];
  for(const [key,ids] of Object.entries({games:[game],teams:[g.home,g.away],leagues:[g.league],
    tours:[g.tour],sports:[fixture.tours[g.tour].sport]})){
    for(const id of ids)data[key][id]={...fixture[key][id],id};
  }
  const row=data.games[game];
  data.tours[g.tour].name='Practice · Simulated court';
  row.when=new Date().toISOString().slice(0,16);
  row.location='Simulation only';
  row.hs=row.as=0;
  row.scoring={period:1,events:[],audit:[],opening:{home:0,away:0}};
  if(process.env.PRACTICE_REELS==='1'){
    let selected=row;
    const record=cmd=>{
      selected=changeScore(selected,{id:randomUUID(),actor:username,at:new Date().toISOString(),...cmd});
    };
    for(const scene of demo.scenes){
      if(selected.scoring.period!==scene.q)record({type:'period',period:scene.q});
      if(scene.play)record({...scene.play,period:scene.q,source:scene.sample?'camera':'scorekeeper',trace:scene.sample});
      if(scene.credit)record({...scene.credit,type:'correct',eventId:selected.scoring.events.at(-1).id,
        period:scene.q,version:0,side:'home',value:2,made:true});
      if(scene.stat)record({...scene.stat,period:scene.q,type:'stat',stat:scene.stat.type});
    }
    data.games[game]=selected;
  }
});

const token=randomUUID();
const unit=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('practice.py',import.meta.url)),'--serve'],
  {env:{...process.env,TRIAL_TOKEN:token},stdio:['pipe','pipe','inherit']});
process.on('exit',()=>unit.kill());
const lines=createInterface({input:unit.stdout});
const [workerPort]=await Promise.race([once(lines,'line'),once(unit,'exit').then(()=>{throw Error('Practice worker stopped')})]);
if(!Number.isInteger(+workerPort))throw Error('No practice worker port.');
const site=makeServer(db,{PUBLIC_ORIGIN:origin,VISION_PORT:+workerPort,VISION_TOKEN:token});
const actor={username,role:'organizer'};
const base={game,mode:'auto',team:'home',basket:'right',colors:{home:'#2262e9',away:'#db334d'}};
assign(db,actor,base);
const [fieldhouse]=site.listeners('request');
site.off('request',fieldhouse);
const files={'/practice':['practice.html','text/html; charset=utf-8'],'/practice.js':['practice.js','text/javascript'],
  '/practice.css':['practice.css','text/css']};
site.on('request',async (req,res)=>{
  const fail=(status,error)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({error}))};
  if(req.headers.host!==host+':'+port)return fail(403,'Local practice only.');
  const path=new URL(req.url,origin).pathname;
  if(path==='/gamecast'){
    session(db,req,res,false,username);
    res.writeHead(302,{Location:'/?game='+game+'&section=gamecast'});
    return res.end();
  }
  if(Object.hasOwn(files,path)){
    if(path==='/practice')session(db,req,res,false,username);
    const [file,type]=files[path];
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'"});
    return res.end(readFileSync(new URL(file,import.meta.url)));
  }
  if(path.startsWith('/drill/')){
    if(req.method!=='POST'||req.headers.origin!==origin||session(db,req,res,false).username!==username)
      return fail(403,'Open practice first.');
    try{
      const name=path.slice(7);
      let config=settings(db);
      if(['stop','pause'].includes(config.mode))return fail(409,'Tracking paused. Resume in Game & review.');
      if(name!=='retry'&&!config.quick&&config.freeThrow!==(name==='stripe')){
        assign(db,actor,{...config,previous:config.epoch,freeThrow:name==='stripe'});
        config=settings(db);
      }
      const result=await fetch('http://127.0.0.1:'+workerPort+'/run',{method:'POST',redirect:'error',
        headers:{authorization:'Bearer '+token,'content-type':'application/json'},
        body:JSON.stringify({case:name,config}),signal:AbortSignal.timeout(30000)});
      res.writeHead(result.status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(await result.text());
    }catch{fail(503,'Practice service offline.')}
    return;
  }
  return fieldhouse(req,res);
});
site.listen(port,host,()=>console.log(origin+'/practice'));
unit.on('exit',()=>{site.close();process.exitCode=1});
process.once('SIGINT',()=>{site.close();unit.stdin.end()});

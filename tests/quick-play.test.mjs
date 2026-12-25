// Quick play on a court unit: who may use it, when the cameras count, and when they let go.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase,provision} from '../server/accounts.mjs';
import {makeServer} from '../server/main.mjs';
import {read,transaction} from '../server/store.mjs';
import {assign,current,expire,hold,ingest,settings} from '../server/camera.mjs';

const user={role:'scorekeeper',username:'scorer'};
async function setup(t){
  const db=openDatabase(':memory:'),password=crypto.randomUUID(),state={ready:true,down:false};
  const worker=createServer(async(req,res)=>{
    for await(const _ of req);
    if(state.down)return res.destroy();
    res.end(JSON.stringify(req.url==='/sync'?[]:req.url==='/status'?{ready:state.ready,cameras:[{online:true},{online:true}]}:
      {epoch:current(db).epoch,ball:[10,25,9],players:[]}));
  });
  worker.listen(0,'127.0.0.1');await once(worker,'listening');
  for(const [name,role] of [['director','organizer'],['scorer','scorekeeper']])provision(db,name,role,password);
  const env={PUBLIC_ORIGIN:'http://127.0.0.1',VISION_PORT:worker.address().port,VISION_TOKEN:crypto.randomUUID()},server=makeServer(db,env);
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>{server.close();worker.close();db.close()});
  const url='http://127.0.0.1:'+server.address().port;
  const post=(path,body,cookie='')=>fetch(url+path,{method:'POST',body:JSON.stringify(body),headers:{origin:env.PUBLIC_ORIGIN,'Content-Type':'application/json',cookie}});
  const cookie=(await post('/api/login',{username:'scorer',password})).headers.get('Set-Cookie').split(';')[0];
  const call=async(action,input={},who=cookie)=>{const res=await post('/api/play/'+action,input,who);return {status:res.status,...await res.json()}};
  const begin=async session=>{
    const {session:s}=await call('create',{session});
    assert.equal((await call('camera',{id:s.id,on:true,take:true})).camera,true);
    return s;
  };
  const shot=(more={})=>({id:crypto.randomUUID(),epoch:current(db).epoch,captured:Date.now(),team:'unknown',made:true,jersey:'',spot:{x:14,y:25},points:2,
    confidence:.95,reason:'',trace:[[-100,14,25,8],[0,5,25,10]],...more});
  return {db,state,call,begin,shot,env,url,cookie};
}
function addGame(db){
  transaction(db,d=>{
    d.sports.b={name:'Basketball'};d.tours.cup={id:'cup',name:'Cup',sport:'b'};
    for(const id of ['h','a'])d.teams[id]={id,name:id,tour:'cup',roster:[]};
    d.games.g={id:'g',tour:'cup',home:'h',away:'a',status:'live'};
  });
  return assign(db,user,{game:'g',mode:'auto',team:'home',basket:'right',colors:{home:'#002255',away:'#cc0033'}});
}

test('private practice review requires the session owner, even on clip range requests',async t=>{
  const {url,env,cookie,call}=await setup(t);
  const get=(path,headers={})=>fetch(url+'/review'+path,{headers});
  assert.equal((await get('',{cookie})).status,404);
  const dir=await mkdtemp(join(tmpdir(),'fh-review-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  env.FIELDHOUSE_REVIEW_DIR=dir;
  const save=owner=>writeFile(join(dir,'review.json'),JSON.stringify({owner,shots:[{made:true}]}));
  await save('director');
  const id='film-review';
  assert.equal((await call('get',{id})).status,404);
  assert.equal((await call('list')).sessions.length,0);
  await writeFile(join(dir,'1-left.mp4'),'abcdefgh');
  for(const path of ['','/shots','/1-left.mp4']){
    assert.equal((await get(path)).status,403);
    assert.equal((await get(path,{cookie,range:'bytes=0-1'})).status,403);
  }
  await save('scorer');
  const session=(await call('get',{id})).session;
  assert.equal(session.review,true);
  assert.equal(session.shots[0].made,true);
  assert.equal((await call('list')).sessions[0].id,id);
  assert.equal((await call('replay',{id})).shots[0].clip.number,1);
  for(const action of ['change','delete','camera'])assert.equal((await call(action,{id})).status,409);
  const redirect=await fetch(url+'/review',{headers:{cookie},redirect:'manual'});
  assert.equal(redirect.headers.get('location'),'/?play='+id);
  assert.equal((await get('',{cookie})).status,200);
  assert.deepEqual(await (await get('/shots',{cookie})).json(),[{made:true}]);
  const clip=await get('/1-left.mp4',{cookie,range:'bytes=0-1'});
  assert.equal(clip.status,206);
  assert.equal(clip.headers.get('content-range'),'bytes 0-1/8');
  assert.equal(clip.headers.get('cache-control'),'no-store');
  assert.equal(await clip.text(),'ab');
  assert.equal(await (await get('/1-left.mp4',{cookie,range:'bytes=5-'})).text(),'fgh');
  assert.equal((await get('/1-left.mp4',{cookie,range:'bytes=8-'})).status,416);
  assert.equal((await get('/review.json',{cookie})).status,404);
  assert.equal((await get('/2-left.mp4',{cookie})).status,404);
});
test('only signed-in staff reach Quick play',async t=>{
  const {call}=await setup(t);
  for(const action of ['list','create','get','change','delete','camera','replay','live'])assert.equal((await call(action,{},'')).status,401,action);
  assert.equal((await call('list')).unit.ready,true);
  assert.equal((await call('nothing')).status,404);
});
test('the cameras count for the session that asked, once per shot, and never touch a scorebook',async t=>{
  const {db,call,begin,shot}=await setup(t);
  addGame(db);
  const before=JSON.stringify(read(db).data.games);
  assign(db,user,{mode:'pause',previous:current(db).epoch});
  const s=await begin({kind:'shoot'}),first=shot();
  assert.equal(ingest(db,first),'posted');
  assert.equal(ingest(db,first),'posted');
  // The same ball seen twice, or a ball that left the picture, waits for a person.
  assert.equal(ingest(db,shot({captured:first.captured+600})),'review');
  const unsure=shot({captured:first.captured+9000,confidence:.6,reason:'Check rim crossing'});
  assert.equal(ingest(db,unsure),'review');
  let got=(await call('get',{id:s.id})).session;
  assert.deepEqual(got.shots.map(e=>e.made),[true,null,null]);
  assert.deepEqual(got.shots.map(e=>!!e.trace),[false,false,true],'only the newest ball track travels with an update');
  got=(await call('change',{id:s.id,command:{type:'settle',shot:unsure.id,made:false}})).session;
  assert.equal(got.shots[2].made,false);
  assert.equal((await call('get',{id:s.id,version:got.version})).session,null,'nothing new, nothing sent');
  assert.equal((await call('replay',{id:s.id})).shots.length,3);
  assert.equal((await call('live',{id:s.id})).ball.length,3);
  assert.equal(JSON.stringify(read(db).data.games),before);
});
test('a person cannot pass a typed shot off as a tracked one',async t=>{
  const {call}=await setup(t),{session:s}=await call('create',{session:{kind:'shoot'}});
  const {session}=await call('change',{id:s.id,command:{type:'shot',id:'a',made:true,source:'camera',trace:[[0,1,1,1],[1,1,1,1]]}});
  assert.equal(session.shots[0].source,'hand');
  assert.equal(session.shots[0].trace,undefined);
});
test('without shirt colors a tracked basket asks who scored',async t=>{
  const {db,call,begin,shot}=await setup(t),s=await begin({kind:'game',size:2,to:7});
  const basket=shot();
  assert.equal(ingest(db,basket),'posted');
  const {session}=await call('change',{id:s.id,command:{type:'settle',shot:basket.id,made:true,side:'away',value:1}});
  assert.equal(session.shots[0].side,'away');
  const colored=await begin({kind:'game',shirts:{home:'#002255',away:'#cc0033'}});
  assert.equal(current(db).colors.away,'#cc0033');
  ingest(db,shot({team:'home'}));
  assert.equal((await call('get',{id:colored.id})).session.shots[0].side,'home');
});
test('a scheduled game keeps the cameras, and Quick play gives them back',async t=>{
  const {db,call,begin,shot}=await setup(t);
  const running=addGame(db),{session:s}=await call('create',{session:{kind:'free',goal:5}});
  const refused=await call('camera',{id:s.id,on:true});
  assert.equal(refused.status,409);
  assert.match(refused.error,/scheduled game/);
  assert.equal(current(db).epoch,running.epoch);
  assign(db,user,{mode:'stop',previous:running.epoch});
  await call('camera',{id:s.id,on:true});
  assert.equal(current(db).freeThrow,true);
  const late=shot();
  await call('change',{id:s.id,command:{type:'end'}});
  assert.equal(settings(db).mode,'stop');
  assert.equal(ingest(db,late),'dropped');
  const next=await begin({kind:'shoot'});
  const other=(await call('create',{session:{kind:'shoot'}})).session;
  assert.equal((await call('camera',{id:other.id,on:true})).status,409);
  assert.equal((await call('camera',{id:other.id,on:true,take:true})).camera,true);
  assert.equal((await call('get',{id:next.id})).camera,false);
  // Pausing from the court page lets go completely: there is no game to resume.
  assign(db,user,{mode:'pause',previous:current(db).epoch});
  assert.equal(current(db).mode,'stop');
  assert.equal((await call('delete',{id:other.id})).ok,true);
  assert.equal((await call('get',{id:other.id})).status,404);
});
test('a session left open overnight, or finished by its last shot, stops the cameras',async t=>{
  const {db,begin,shot}=await setup(t);
  await begin({kind:'shoot'});
  expire(db,Date.now()+7*3600000);
  assert.equal(current(db).mode,'stop');
  await begin({kind:'free',goal:5});
  const at=Date.now();
  for(let i=0;i<6;i++)ingest(db,shot({points:1,captured:at+i*3000}));
  hold(db);
  assert.equal(settings(db).quick?JSON.parse(db.prepare('SELECT data FROM quick ORDER BY updated DESC').get().data).shots.length:5,5);
});
test('a finished game frees the cameras, and undoing its last shot takes them back',async t=>{
  const {db,call,begin,shot}=await setup(t),s=await begin({kind:'free',goal:5}),at=Date.now();
  for(let i=0;i<5;i++)ingest(db,shot({points:1,captured:at+i*3000}));
  hold(db);
  assert.equal((await call('list')).unit.session,null);
  const undo=async()=>{const {session}=await call('get',{id:s.id});return call('change',{id:s.id,command:{type:'remove',shot:session.shots.findLast(e=>!e.removed).id}})};
  await undo();
  assert.equal((await call('get',{id:s.id})).camera,true);
  assert.equal(ingest(db,shot({points:1,captured:Date.now()+90000})),'posted');
  // Somebody else started playing, so the cameras stay with them.
  hold(db);
  const other=await begin({kind:'shoot'});
  await undo();
  assert.equal((await call('list')).unit.session,other.id);
});
test('cameras that are off or not lined up are refused in plain words',async t=>{
  const {state,call}=await setup(t),{session:s}=await call('create',{session:{kind:'shoot'}});
  state.ready=false;
  assert.match((await call('camera',{id:s.id,on:true})).error,/Line up the cameras/);
  state.down=true;
  assert.equal((await call('list')).unit.connected,false);
  assert.match((await call('camera',{id:s.id,on:true})).error,/not answering/);
});
test('named players send their clothes colors to the cameras, and rebounds come back',async t=>{
  const {db,call,begin,shot}=await setup(t),s=await begin({kind:'game',size:1,to:7,teams:[{players:['Ann']},{players:['Bo']}]});
  assert.deepEqual(settings(db).looks,{});
  const look=[[120,130,140],[60,128,128]];
  await call('change',{id:s.id,command:{type:'look',id:'p1',look}});
  assert.deepEqual(settings(db).looks,{p1:look});
  const miss=shot({made:false,who:'p1'});
  assert.equal(ingest(db,miss),'posted');
  const rebound={id:crypto.randomUUID(),kind:'rebound',shot:miss.id,epoch:miss.epoch,who:'p2',captured:Date.now(),confidence:.8};
  assert.equal(ingest(db,rebound),'posted');
  assert.equal(ingest(db,{...rebound,id:crypto.randomUUID(),shot:'gone'}),'dropped');
  const got=(await call('get',{id:s.id})).session.shots;
  assert.deepEqual([got.length,got[0].by,got[0].rebound],[1,'p1','p2']);
  assert.deepEqual((await call('lineup',{id:s.id})).people.length??0,0);
});

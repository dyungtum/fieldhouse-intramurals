import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {openDatabase,provision} from '../server/accounts.mjs';
import {makeServer} from '../server/main.mjs';
import {read,transaction,snapshot} from '../server/store.mjs';
import {changeScore,playerStats} from '../src/scoring.js';
import {setupCamera,settings,current,assign,ingest,review,undo,hold,expire,dashboard,mark,unmark,bridge} from '../server/camera.mjs';

const user={role:'scorekeeper',username:'scorer'};
function setup(t,mode='auto'){
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  setupCamera(db);
  transaction(db,d=>{
    d.sports.b={name:'Basketball'};
    d.tours.cup={id:'cup',name:'Cup',sport:'b'};
    d.teams.h={id:'h',name:'Home',tour:'cup',roster:[{name:'Example',num:'12',playerId:'shooter'}]};
    d.teams.a={id:'a',name:'Away',tour:'cup',roster:[]};
    d.games.g={id:'g',tour:'cup',home:'h',away:'a',status:'live'};
  });
  const input={game:'g',mode,team:'home',basket:'right',colors:{home:'#002255',away:'#cc0033'}};
  const c=assign(db,user,input);
  const event={id:crypto.randomUUID(),epoch:c.epoch,captured:Date.now(),team:'home',made:true,jersey:'12',
    spot:{x:70.5,y:12},points:3,confidence:.95,revision:0,verified:true};
  return {db,input,event,game:()=>read(db).data.games.g};
}

test('one receipt, one score, corrections and void survive retransmission',t=>{
  const {db,event,game}=setup(t);
  assert.equal(ingest(db,event),'posted');
  assert.equal(ingest(db,event),'posted');
  assert.equal(game().hs,3);
  const [shot]=game().scoring.events;
  assert.equal(shot.playerId,'shooter');
  assert.equal(playerStats([shot]).points,3);
  assert.deepEqual(shot.spot,event.spot);
  assert.equal(snapshot(db,{}).data.games.g.scoring,undefined);
  for(const [version,type] of ['correct','void'].entries()){
    transaction(db,d=>d.games.g=changeScore(d.games.g,{id:crypto.randomUUID(),eventId:shot.id,version,
      actor:'staff',at:'now',type,side:'away',playerId:null,value:2,made:false,period:1}));
    ingest(db,event);
    assert.equal(game().hs,0);
    assert.equal(game().scoring.events.length,1);
  }
  assert.equal(game().scoring.events[0].voided,true);
});
test('unidentified shooter is a team shot, second detection requires review',t=>{
  const {db,event,game}=setup(t);
  ingest(db,{...event,jersey:'05'});
  assert.equal(game().scoring.events[0].playerId,null);
  assert.equal(ingest(db,{...event,id:crypto.randomUUID(),revision:1}),'review');
  assert.equal(game().hs,3);
});
test('pause, halftime and old assignments fence delayed shots',t=>{
  const {db,input,event,game}=setup(t);
  const p=assign(db,user,{previous:event.epoch,mode:'pause'});
  assert.throws(()=>assign(db,user,{...input,previous:event.epoch}),/changed/);
  assign(db,user,{...input,team:'away',previous:p.epoch});
  assert.equal(ingest(db,event),'review');
  assert.equal(game().scoring,undefined);
  const {version}=read(db);
  review(db,user,{id:event.id,version,team:'home',points:2,made:true});
  assert.equal(game().hs,2);
  assert.throws(()=>review(db,user,{id:event.id,version,dismiss:true}),/no longer/);
  assert.equal(ingest(db,event),'accepted');
  transaction(db,d=>d.games.g.scoring.period=2);
  assert.equal(settings(db).mode,'pause');
});
test('uncertain or stale events cannot change official totals',t=>{
  for(const patch of [{captured:Date.now()-5000},{revision:4},{team:'away'},{made:null},{points:null},{verified:false},{confidence:.89}]){
    const {db,event,game}=setup(t);
    assert.equal(ingest(db,{...event,...patch}),'review');
    review(db,user,{id:event.id,dismiss:true});
    assert.equal(ingest(db,event),'dismissed');
    assert.equal(game().scoring,undefined);
  }
});
test('comparison mode only compares against manual marks',t=>{
  const {db,event,game}=setup(t,'shadow');
  mark(db,event);
  assert.equal(ingest(db,event),'shadow');
  assert.throws(()=>review(db,user,event),/no longer/);
  assert.equal(game().scoring,undefined);
  assert.deepEqual(dashboard(db,'g').metrics.attribution,[1,1]);
});

test('temporary setup is TLS and address bound, expires for open sessions and ends on rotation',async t=>{
  const {authenticate,provisionSetup,provision,session}=await import('../server/accounts.mjs');
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  const password=crypto.randomUUID().slice(0,6),address='192.0.2.22';
  const req={socket:{encrypted:true,remoteAddress:address},headers:{}};
  provisionSetup(db,'operator','organizer',password,address);
  assert.throws(()=>provisionSetup(db,'operator','organizer',password,address),/exists/);
  assert.ok(authenticate(db,'operator',password,req));
  assert.equal(authenticate(db,'operator',password,{...req,socket:{encrypted:true,remoteAddress:'192.0.2.23'}}),false);
  assert.equal(authenticate(db,'operator',password,{...req,socket:{remoteAddress:address}}),false);
  assert.equal(authenticate(db,'operator',password,{...req,headers:{forwarded:'for='+address}}),false);
  const res={setHeader:(name,cookie)=>{req.headers.cookie=cookie.split(';')[0]}};
  session(db,req,res,true,'operator');
  assert.equal(session(db,req,res,true).role,'organizer');
  db.exec('UPDATE setup_access SET until=0');
  assert.equal(session(db,req,res,true).role,undefined);
  assert.equal(authenticate(db,'operator',password,req),false);
  const replacement=crypto.randomUUID();
  provision(db,'operator','organizer',replacement);
  assert.ok(authenticate(db,'operator',replacement));
  assert.equal(authenticate(db,'operator',password,req),false);
  assert.throws(()=>provision(db,'operator','organizer',password),/14 characters/);
});

test('remembering a staff account requires permanent credentials, HTTPS and opt-in',async t=>{
  const {provisionSetup,provision,session}=await import('../server/accounts.mjs');
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  const req={socket:{encrypted:true,remoteAddress:'192.0.2.5'},headers:{}};
  let cookie;
  const res={setHeader:(key,value)=>{cookie=value;req.headers.cookie=value.split(';')[0]}};
  provisionSetup(db,'operator','organizer',crypto.randomUUID(),req.socket.remoteAddress);
  session(db,req,res,true,'operator',true);
  assert.match(cookie,/Max-Age=43200;/);
  provision(db,'operator','organizer',crypto.randomUUID());
  session(db,req,res,true,'operator');
  assert.match(cookie,/Max-Age=43200;/);
  session(db,req,res,false,'operator',true);
  assert.match(cookie,/Max-Age=43200;/);
  session(db,req,res,true,'operator',true);
  assert.match(cookie,/Max-Age=2592000; HttpOnly; SameSite=Lax; Secure/);
  assert.equal(session(db,req,res,true).role,'organizer');
  provision(db,'operator','organizer',crypto.randomUUID());
  assert.equal(session(db,req,res,true).role,undefined);
});

const score=(db,command)=>transaction(db,d=>{d.games.g=changeScore(d.games.g,{id:crypto.randomUUID(),actor:'staff',at:new Date().toISOString(),...command})});
const manual=(db,extra={})=>score(db,{type:'shot',side:'home',playerId:null,value:2,made:true,period:1,...extra});
const until=async check=>{for(let i=0;i<200;i++){const v=check();if(v)return v;await new Promise(r=>setTimeout(r,25))}throw Error('Timed out')};

test('an automatic pause sticks after a period is corrected or a final game reopens',t=>{
  for(const [away,back] of [[{type:'period',period:2},{type:'period',period:1}],[{type:'status',status:'final'},{type:'status',status:'live'}]]){
    const {db,event,game,input}=setup(t);
    manual(db);
    score(db,away);
    assert.equal(hold(db).mode,'pause');
    score(db,back);
    assert.equal(settings(db).mode,'pause');
    assert.equal(ingest(db,{...event,revision:3}),'review');
    assert.equal(game().hs,2);
    const paused=current(db);
    assert.equal(paused.policy,'auto');
    assert.deepEqual(paused.colors,input.colors);
    assert.equal(assign(db,user,{...input,previous:paused.epoch}).reason,undefined);
    assert.equal(settings(db).mode,'auto');
  }
});
test('pausing always wins, repeats are harmless and a stop keeps the setup',t=>{
  const {db,input,event}=setup(t);
  const next=assign(db,user,{...input,team:'away',previous:event.epoch});
  const paused=assign(db,user,{mode:'pause',previous:event.epoch});
  assert.equal(paused.team,'away');
  assert.equal(assign(db,user,{mode:'pause',previous:next.epoch}).epoch,paused.epoch);
  const stopped=assign(db,user,{mode:'stop'});
  assert.deepEqual(stopped.colors,input.colors);
  assert.equal(assign(db,user,{mode:'pause'}).mode,'stop');
  assert.equal(settings(db).epoch,stopped.epoch);
  assert.deepEqual(dashboard(db,'g').setup.colors,input.colors);
  assert.throws(()=>assign(db,user,{...input,team:'unknown',previous:stopped.epoch}),/attacking team/);
});
test('a unit that restarts the next day waits for staff, a quick restart carries on',t=>{
  const {db}=setup(t);
  expire(db);
  assert.equal(settings(db).mode,'auto');
  expire(db,Date.now()+7*3600000);
  assert.equal(settings(db).mode,'pause');
  assert.equal(settings(db).hold,'restart');
});
test('review compares its own scorebook and catches a shot entered by hand',t=>{
  const {db,event,game}=setup(t,'review');
  const second={...event,id:crypto.randomUUID(),captured:event.captured-5000};
  ingest(db,event);ingest(db,second);
  let view=dashboard(db,'g');
  const revision=()=>dashboard(db,'g').games[0].revision;
  const call={team:'home',points:2,made:true};
  // A ticket scan or another court changes the shared version, not this book.
  transaction(db,d=>{d.tix.x={id:'x'}});
  review(db,user,{...call,id:event.id,revision:view.games[0].revision});
  assert.equal(game().hs,2);
  manual(db,{at:new Date(second.captured+3000).toISOString()});
  assert.throws(()=>review(db,user,{...call,id:second.id,revision:view.games[0].revision}),/already entered/);
  view=dashboard(db,'g');
  assert.equal(view.history.find(p=>p.id===second.id).near.after,3);
  assert.equal(view.history[0].trace,undefined);
  review(db,user,{id:second.id,dismiss:true});
  assert.throws(()=>review(db,user,{...call,id:second.id,revision:revision()}),/no longer/);
  assert.equal(game().hs,4);
});
test('undo voids the official play once, and the shot can be recorded again',t=>{
  const {db,event,game}=setup(t);
  assert.equal(ingest(db,event),'posted');
  undo(db,user,event);
  assert.equal(game().hs,0);
  assert.throws(()=>undo(db,user,event),/already back/);
  assert.equal(ingest(db,event),'review');
  const revision=()=>dashboard(db,'g').games[0].revision;
  review(db,user,{id:event.id,team:'away',points:2,made:true,revision:revision()});
  assert.deepEqual([game().hs,game().as],[0,2]);
  assert.equal(new Set(game().scoring.events.map(e=>e.id)).size,2);
  assert.equal(dashboard(db,'g').history[0].team,'away');
  const shot=game().scoring.events.at(-1);
  score(db,{type:'void',eventId:shot.id,version:0});
  assert.equal(dashboard(db,'g').history[0].changed,'removed');
  assert.throws(()=>undo(db,user,event),/changed in the scorebook/);
  const other={...event,id:crypto.randomUUID(),captured:event.captured-9000};
  ingest(db,other);
  review(db,user,{id:other.id,dismiss:true});
  undo(db,user,other);
  assert.equal(dashboard(db,'g').history.find(p=>p.id===other.id).decision,'review');
  // A final that an undo would tie stays as it is, with a reason.
  review(db,user,{id:other.id,team:'home',points:2,made:true,revision:revision()});
  score(db,{type:'status',status:'final'});
  assert.throws(()=>undo(db,user,other),e=>e.status===409&&/tied/.test(e.message));
  assert.equal(game().hs,2);
});
test('reordered, late and simultaneous detections wait with a reason',t=>{
  const {db,event,game}=setup(t);
  const at=event.captured;
  const send=patch=>{const id=crypto.randomUUID();const d=ingest(db,{...event,id,...patch});return [d,dashboard(db,'g').history.find(p=>p.id===id).why]};
  assert.deepEqual(send({}),['posted','']);
  assert.deepEqual(send({revision:1}),['review','close']);
  assert.deepEqual(send({captured:at-60000,revision:1}),['review','settings']);
  manual(db);
  assert.deepEqual(send({revision:1}),['review','scorebook']);
  assert.equal(game().hs,5);
  assign(db,user,{mode:'pause'});
  assert.deepEqual(send({captured:at-1}),['review','settings']);
  assert.equal(game().hs,5);
});
test('a comparison mark can be taken back',t=>{
  const {db,event}=setup(t,'shadow');
  const {id}=mark(db,event);
  unmark(db,{id});
  assert.throws(()=>unmark(db,{id}),/already removed/);
  assert.deepEqual(dashboard(db,'g').metrics.makes,[0,0]);
});

// A stand-in outbox with the same contract as device/worker.py: 25 rows, oldest first, kept until acknowledged.
async function outbox(t,queue,status={}){
  const seen=[],state={down:false,dropAcks:0,...status};
  const server=createServer(async(req,res)=>{
    let text='';for await(const part of req)text+=part;
    const body=JSON.parse(text);
    seen.push([req.url,body]);
    if(state.down)return res.destroy();
    if(req.url!=='/sync')return res.end(JSON.stringify(req.url==='/status'?{ready:true,canPost:true,cameras:[{online:true},{online:true}]}:{ok:true}));
    if(body.ack.length&&state.dropAcks-->0)return res.destroy();
    for(const id of body.ack){const i=queue.findIndex(e=>e?.id===id);if(i>=0)queue.splice(i,1)}
    res.end(JSON.stringify(queue.slice(0,25)));
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>server.close());
  return {port:server.address().port,seen,state};
}
test('bad rows cannot block the outbox, and lost acknowledgements never score twice',async t=>{
  const {db,event,game}=setup(t);
  const bad=Array.from({length:30},(_,i)=>i%2?{...event,id:crypto.randomUUID(),epoch:'gone'}:{id:'broken-'+i});
  const queue=[...bad,event];
  const unit=await outbox(t,queue);
  const link=bridge(db,{VISION_PORT:unit.port,VISION_TOKEN:'t'});
  t.after(link.close);
  await until(()=>!queue.length);
  assert.equal(game().hs,3);
  unit.state.dropAcks=2;
  queue.push(event);
  await until(()=>!queue.length);
  assert.equal(game().scoring.events.length,1);
  const view=await link.handle('dashboard',user,{game:'g'});
  assert.equal(view.rejected.count,30);
  assert.equal(view.history.length,1);
});
test('a dropped worker reconnects with the current assignment',async t=>{
  const {db,event,game}=setup(t);
  const queue=[],unit=await outbox(t,queue,{down:true});
  const link=bridge(db,{VISION_PORT:unit.port,VISION_TOKEN:'t'});
  t.after(link.close);
  await until(()=>unit.seen.length);
  assert.equal((await link.handle('dashboard',user,{})).connected,false);
  await assert.rejects(link.handle('assign',user,{mode:'review'}),/line up the cameras/);
  score(db,{type:'period',period:2});
  queue.push(event);
  unit.state.down=false;
  await until(()=>!queue.length);
  assert.equal(unit.seen.findLast(([url])=>url==='/sync')[1].config.mode,'pause');
  assert.equal(game().scoring.events.length,0);
  assert.equal(dashboard(db,'g').history[0].decision,'review');
});

test('every camera action checks the session, role, body and size',async t=>{
  const {db,event}=setup(t,'review');
  ingest(db,event);
  const unit=await outbox(t,[]);
  const password=crypto.randomUUID();
  provision(db,'director','organizer',password);provision(db,'scorer','scorekeeper',password);
  const env={PUBLIC_ORIGIN:'http://127.0.0.1',VISION_PORT:unit.port,VISION_TOKEN:crypto.randomUUID()};
  const server=makeServer(db,env);
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const post=(path,body,cookie='',headers={})=>fetch(url+path,{method:'POST',body:typeof body==='string'?body:JSON.stringify(body),
    headers:{origin:env.PUBLIC_ORIGIN,'Content-Type':'application/json',cookie,...headers}});
  const login=async username=>(await post('/api/login',{username,password})).headers.get('Set-Cookie').split(';')[0];
  const scorer=await login('scorer'),director=await login('director');
  const guest=(await fetch(url+'/api/state')).headers.get('Set-Cookie').split(';')[0];
  const actions=['dashboard','assign','review','undo','mark','unmark','telemetry','status','frame','calibrate','benchmark','restart'];
  const before=JSON.stringify(read(db).data.games.g);
  for(const action of actions)for(const cookie of ['',guest]){
    const res=await post('/api/camera/'+action,{},cookie);
    assert.equal(res.status,401,action);
    assert.match((await res.json()).error,/Sign in/);
  }
  assert.equal(JSON.stringify(read(db).data.games.g),before);
  for(const action of ['calibrate','benchmark','restart'])
    assert.equal((await post('/api/camera/'+action,{action:'save',i:0},scorer)).status,403,action);
  assert.equal((await post('/api/camera/restart',{},director)).status,409);
  assert.equal((await post('/api/camera/assign',{mode:'pause'},scorer)).status,200);
  assert.equal((await post('/api/camera/calibrate',{action:'wipe'},director)).status,400);
  assert.equal((await post('/api/camera/calibrate',{action:'pose',i:7},director)).status,400);
  assert.equal((await post('/api/camera/calibrate',{action:'pose',i:1},director)).status,200);
  assert.equal((await post('/api/camera/sync',{ack:[event.id]},director)).status,404);
  assert.equal((await post('/api/camera/review',{id:event.id,dismiss:true},scorer,{origin:'https://elsewhere.test'})).status,403);
  for(const body of ['','null','[]','"x"','{'])assert.equal((await post('/api/camera/dashboard',body,scorer)).status,400,body);
  assert.equal((await post('/api/update',{version:read(db).version,changes:null},scorer)).status,400);
  const odd=[{},{game:{}},{id:{}},{id:[1],dismiss:true},{game:'__proto__',mode:'auto'},{mode:{}},{i:'0'},{mode:'review',colors:null}];
  for(const action of actions.filter(a=>a!=='restart'&&a!=='benchmark'))for(const body of odd){
    const {status}=await post('/api/camera/'+action,body,director);
    assert.ok(status<500,action+' '+JSON.stringify(body)+' '+status);
  }
  const big=await post('/api/camera/dashboard',{game:'x'.repeat(300_000)},scorer);
  assert.equal(big.status,413);
  assert.match((await big.json()).error,/too large/);
  assert.equal((await fetch(url+'/device',{headers:{cookie:scorer}})).status,200);
  const page=await fetch(url+'/device',{headers:{cookie:guest}});
  assert.equal(page.status,403);
  assert.match(await page.text(),/Staff sign-in needed/);
  // Public state never carries detections, players or tracking controls.
  const open=await (await fetch(url+'/api/state',{headers:{cookie:guest}})).text();
  assert.doesNotMatch(open,/Example|scoring|epoch|jersey|confidence/);
  db.exec('UPDATE sessions SET expires=0');
  assert.equal((await post('/api/camera/dashboard',{},scorer)).status,401);
});

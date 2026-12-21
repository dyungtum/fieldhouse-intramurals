import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase} from '../server/accounts.mjs';
import {read,transaction,snapshot} from '../server/store.mjs';
import {changeScore,playerStats} from '../src/scoring.js';
import {setupCamera,settings,assign,ingest,review,dashboard,mark} from '../server/camera.mjs';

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

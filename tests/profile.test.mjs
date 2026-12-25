import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import worker,{PlayerProfile} from '../server/profile-worker.mjs';
import {archive} from '../device/profile-sync.mjs';
import {create,change} from '../src/play.js';

const origin='https://test.example';
function fixture(){
  const stores=new Map(),writer='1'.repeat(64);
  const env={COURT_WRITERS:createHash('sha256').update(writer).digest('hex'),PROFILES:{
    idFromName:name=>name,get(id){
      if(!stores.has(id)){
        const db=new DatabaseSync(':memory:');
        const sql={exec:(stmt,...args)=>{
          const rows=db.prepare(stmt).all(...args);
          return {toArray:()=>rows};
        }};
        const profile=new PlayerProfile({storage:{sql}});
        stores.set(id,{fetch:(url,init)=>profile.fetch(new Request(url,init))});
      }
      return stores.get(id);
    }
  }};
  const call=(action,data={},headers={})=>worker.fetch(new Request(origin+'/profile-api/'+action,{
    method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(data)}),env);
  const publish=(action,data)=>call(action,data,{authorization:'Bearer '+writer});
  const claim=code=>call('claim',{}, {'x-profile-link':code});
  const cookie=res=>({cookie:res.headers.get('set-cookie').split(';')[0]});
  return {call,publish,claim,cookie};
}
test('a linked profile is private, invites are single use and sign-out revokes one browser',async()=>{
  const {call,publish,claim,cookie}=fixture();
  assert.equal((await call('list')).status,401);
  assert.equal((await call('invite')).status,401);
  assert.equal((await publish('list')).status,401);
  const {code}=await (await publish('invite')).json();
  const results=await Promise.all([claim(code),claim(code)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);
  const first=cookie(results.find(r=>r.ok));
  assert.equal((await call('list',{},{...first,origin:'https://other.example'})).status,403);
  assert.equal((await call('publish',{},first)).status,401);
  const next=await (await call('link',{},first)).json(),second=cookie(await claim(next.code));
  const s=await (await call('create',{session:{kind:'free'}},first)).json();
  assert.ok(s.session.id);
  await call('change',{id:s.session.id,command:{type:'shot',made:true,id:'one'}},first);
  assert.equal((await (await call('list',{},second)).json()).sessions[0].shots.length,1);
  await call('disconnect',{},first);
  assert.equal((await call('list',{},first)).status,401);
  assert.equal((await call('list',{},second)).status,200);
});
test('court copies are read only, omit private camera data and refresh in place',async()=>{
  const {call,publish,claim,cookie}=fixture();
  const {code}=await (await publish('invite')).json(),browser=cookie(await claim(code));
  let s=create({kind:'free',at:'2026-01-01',id:'session-1',by:'private-owner',players:['private-name']});
  s=change(s,{type:'shot',made:true,id:'one',at:'2026-01-01'});
  s.players[0].look={top:'private-shirt'};
  s.shots[0].clip={camera:'private-camera'};
  s.shots[0].trace=[[-50,20,25,10],[0,19,25,9]];
  const session=archive(s);
  assert.ok(!JSON.stringify(session).includes('private-'));
  for(const version of [1,2,1])assert.equal((await publish('publish',{session:{...session,version}})).status,200);
  const {sessions}=await (await call('list',{},browser)).json();
  assert.equal(sessions.length,1);assert.equal(sessions[0].version,2);
  assert.equal(sessions[0].shots[0].tracked,true);
  const {id}=session;
  assert.equal((await call('remove',{id},browser)).status,403);
  assert.equal((await call('change',{id,command:{type:'end'}},browser)).status,403);
  assert.deepEqual((await (await call('replay',{id},browser)).json()).shots[0].trace,s.shots[0].trace);
});

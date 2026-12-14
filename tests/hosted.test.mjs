import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {openDatabase,provision} from '../server/accounts.mjs';
import {makeServer} from '../server/main.mjs';
import {checkout,webhook} from '../server/checkout.mjs';
import {read,transaction,snapshot,update,register} from '../server/store.mjs';

const owner={owner:crypto.randomUUID()};
const env={PUBLIC_ORIGIN:'http://127.0.0.1',STRIPE_SECRET_KEY:'test',STRIPE_DESTINATION:'acct_test',STRIPE_WEBHOOK_SECRET:crypto.randomUUID()};
const ticket={tour:'cup',quantity:2,name:'Test Fan',email:'guest@example.test',price:10};
const entry={tour:'cup',id:'testteam1',fee:40,form:{league:'div',name:'East',coachName:'Coach',email:'coach@example.test',roster:[{name:'Player',num:'2'}]}};
function setup(t){
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  transaction(db,d=>{
    d.tours.cup={id:'cup',name:'Cup',allowReg:true,end:'2099-12-31',fee:40,tix:{price:10,cap:2,on:true}};
    d.leagues.div={id:'div',tour:'cup',maxTeams:2};
    register(d,owner,entry);
  });
  return db;
}
function sign(raw){
  const timestamp=Math.floor(Date.now()/1000);
  return 't='+timestamp+',v1='+createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(timestamp+'.'+raw).digest('hex');
}
function event(id,total=2200,type='checkout.session.completed'){
  return JSON.stringify({type,data:{object:{client_reference_id:id,metadata:{fieldhouse_order:id},payment_status:'paid',currency:'usd',amount_total:total}}});
}
const stripe=async()=>Response.json({url:'https://checkout.stripe.com/c/pay/test'});
test('guest registration is private and staff changes use current revisions',t=>{
  const db=setup(t);
  const other=snapshot(db,{owner:'other'});
  assert.equal(other.data.teams.testteam1.email,undefined);
  assert.equal(other.data.teams.testteam1.roster,undefined);
  assert.equal(snapshot(db,owner).data.teams.testteam1.roster[0].name,'Player');
  assert.throws(()=>transaction(db,d=>register(d,owner,{...entry,id:'testteam2'})),/already/);
  const change={version:other.version,changes:{tours:{cup:null}}};
  assert.throws(()=>update(db,owner,change),/denied/);
  assert.throws(()=>update(db,{role:'scorekeeper'},change),/denied/);
  assert.throws(()=>update(db,{role:'organizer'},{...change,version:0}),/another device/);
});
test('only staff passwords create signed-in sessions and logout invalidates the old cookie',async t=>{
  const db=setup(t);
  const pw=crypto.randomUUID();
  provision(db,'organizer','organizer',pw);
  const server=makeServer(db,env);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const login=(password,origin=env.PUBLIC_ORIGIN)=>fetch(url+'/api/login',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({username:'organizer',password})});
  assert.equal((await login(pw,'https://elsewhere.test')).status,403);
  assert.equal((await login('organizer1')).status,401);
  const res=await login(pw);
  assert.equal(res.status,200);
  const cookie=res.headers.get('Set-Cookie').split(';')[0];
  const state=async()=>await (await fetch(url+'/api/state?signin=organizer',{headers:{cookie}})).json();
  assert.equal((await state()).account.role,'organizer');
  assert.equal((await fetch(url+'/server/main.mjs')).status,404);
  await fetch(url+'/api/logout',{method:'POST',headers:{origin:env.PUBLIC_ORIGIN,'Content-Type':'application/json',cookie},body:'{}'});
  assert.equal((await state()).account,null);
});
test('admissions reserve inventory, use the displayed fee and require an authentic, matching payment',async t=>{
  const db=setup(t);
  await assert.rejects(checkout(db,owner,ticket,{}),/not connected/);
  await assert.rejects(checkout(db,owner,{...ticket,price:0},env,stripe),/price/);
  let id;
  await checkout(db,owner,ticket,env,async(url,{body})=>{
    assert.equal(body.get('payment_intent_data[transfer_data][destination]'),env.STRIPE_DESTINATION);
    assert.equal(body.get('payment_intent_data[application_fee_amount]'),'200');
    assert.equal(body.get('line_items[0][price_data][unit_amount]'),'1100');
    id=body.get('client_reference_id');
    return stripe();
  });
  await assert.rejects(checkout(db,owner,ticket,env,stripe),/enough/);
  const raw=event(id),wrong=event(id,500);
  await assert.rejects(webhook(db,raw,'',env),/denied/);
  await assert.rejects(webhook(db,wrong,sign(wrong),env),/denied/);
  assert.equal(Object.keys(read(db).data.tix).length,0);
  const delivery={...env,RESEND_API_KEY:'test',TICKET_FROM:'sender@example.test'};
  const mail=async(url,options)=>{
    assert.equal(url,'https://api.resend.com/emails');
    assert.equal(options.headers['Idempotency-Key'],id);
    assert.match(JSON.parse(options.body).text,/[A-Z0-9]{4}-[A-Z0-9]{4}/);
    return Response.json({});
  };
  await webhook(db,raw,sign(raw),delivery,mail);
  await webhook(db,raw,sign(raw),delivery,mail);
  assert.equal(Object.keys(snapshot(db,owner).data.tix).length,2);
  assert.equal(Object.keys(snapshot(db,{owner:'other'}).data.tix).length,0);
});
test('expired checkout releases capacity and paid entry fees are credited exactly once',async t=>{
  const db=setup(t);
  await checkout(db,owner,ticket,env,stripe);
  const first=db.prepare('SELECT id FROM orders').get().id;
  const expired=event(first,2200,'checkout.session.expired');
  await webhook(db,expired,sign(expired),env);
  await checkout(db,owner,ticket,env,stripe);
  const form={team:entry.id,tour:'cup',price:40};
  await assert.rejects(checkout(db,{owner:'other'},form,env,stripe),/denied/);
  let id;
  await checkout(db,owner,form,env,async(url,{body})=>{
    assert.equal(body.get('payment_intent_data[application_fee_amount]'),null);
    id=body.get('client_reference_id');
    return stripe();
  });
  await assert.rejects(checkout(db,owner,form,env,stripe),/already open/);
  const paid=event(id,4000);
  for(let i=0;i<2;i++)await webhook(db,paid,sign(paid),env);
  const team=read(db).data.teams[entry.id];
  assert.equal(team.payments.length,1);
  assert.equal(team.payments[0].amount,40);
  assert.equal(team.paid,'card');
});

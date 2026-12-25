import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {openDatabase,provision,provisionSetup,session} from '../server/accounts.mjs';
import {addable,claimed,fresh,issue,sameNetwork,unitName,unitPlace} from '../server/pairing.mjs';
import {transaction} from '../server/store.mjs';
import {makeServer} from '../server/main.mjs';

const pw=()=>crypto.randomUUID();
async function setup(t,{staff=true}={}){
  const db=openDatabase(':memory:'),view={codes:[],seen:false,online:2};
  const password=pw();
  if(staff){provision(db,'director','organizer',password);provision(db,'scorer','scorekeeper',password)}
  const unit=createServer(async(req,res)=>{for await(const _ of req);res.end(JSON.stringify(req.url==='/scan'?view:req.url==='/shown'?{proofs:view.proofs||[]}:[]))});
  unit.listen(0,'127.0.0.1');await once(unit,'listening');
  const env={PUBLIC_ORIGIN:'http://127.0.0.1',VISION_PORT:unit.address().port,VISION_TOKEN:pw()};
  const server=makeServer(db,env);
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>{server.close();unit.close();unit.closeAllConnections();server.closeAllConnections()});
  const url='http://127.0.0.1:'+server.address().port;
  // A browser that keeps its cookie.
  const browser=()=>{
    let cookie='';
    const go=async(path,body,headers={})=>{
      const res=await fetch(url+path,{redirect:'manual',method:body?'POST':'GET',body:body&&JSON.stringify(body),
        headers:{origin:env.PUBLIC_ORIGIN,'Content-Type':'application/json',cookie,...headers}});
      cookie=res.headers.get('Set-Cookie')?.split(';')[0]||cookie;
      return {status:res.status,location:res.headers.get('Location'),body:await res.json().catch(()=>null)};
    };
    go.account=async()=>(await go('/api/state')).body.account;
    return go;
  };
  const login=async username=>{const b=browser();assert.equal((await b('/api/login',{username,password})).status,200);return b};
  return {db,view,browser,login,password};
}

test('an organizer adds a phone with a code that works once and carries only its own role',async t=>{
  const {db,browser,login}=await setup(t),director=await login('director'),phone=browser();
  const {code,role}=(await director('/api/pair/invite',{role:'scorekeeper'})).body;
  assert.match(code,/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.equal(role,'scorekeeper');
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM pairing').all()).includes(code.replace('-','')),'only a hash is stored');
  // Lower case, spaces and look-alike letters are fine.
  const typed=' '+code.toLowerCase().replace('-',' ').replaceAll('0','o').replaceAll('1','l');
  assert.deepEqual((await phone('/api/pair/check',{code:typed})).body,{kind:'device',role:'scorekeeper',unit:'Court unit',place:'gym'});
  assert.equal((await phone('/api/pair/finish',{code:typed,name:'  '})).status,400);
  assert.equal((await phone('/api/pair/finish',{code:typed,name:'Front table iPad',kind:'tablet',role:'organizer',username:'director'})).status,200);
  const account=await phone.account();
  assert.deepEqual([account.id,account.label,account.role,account.paired],['front-table-ipad','Front table iPad','scorekeeper',true]);
  assert.equal((await browser()('/api/pair/finish',{code,name:'Second'})).status,404);
  const list=(await director('/api/pair/list',{})).body;
  assert.deepEqual(list.devices.map(d=>[d.name,d.kind,d.role,d.maker]),[['Front table iPad','tablet','scorekeeper','director']]);
  assert.deepEqual(list.accounts.map(a=>a.username),['director','scorer']);
});

test('only organizers manage devices, and only from this site',async t=>{
  const {browser,login}=await setup(t),scorer=await login('scorer'),director=await login('director');
  for(const action of ['list','invite','cancel','rename','remove'])for(const who of [browser(),scorer])
    assert.equal((await who('/api/pair/'+action,{role:'organizer',username:'director',name:'x'})).status,403,action);
  assert.equal((await director('/api/pair/invite',{role:'organizer'},{origin:'https://elsewhere.test'})).status,403);
  assert.equal((await director('/api/pair/invite',{role:'owner'})).status,400);
  assert.equal((await director('/api/pair/anything',{})).status,404);
});

test('removing a device or signing it out ends its session and its pending codes',async t=>{
  const {db,browser,login}=await setup(t),director=await login('director'),phone=browser(),third=browser();
  const invite=async(from,role)=>(await from('/api/pair/invite',{role})).body.code;
  await phone('/api/pair/finish',{code:await invite(director,'organizer'),name:'Phone'});
  const waiting=await invite(phone,'organizer');
  assert.equal((await phone('/api/pair/remove',{username:'phone'})).status,409,'not itself');
  assert.equal((await phone('/api/pair/remove',{username:'director'})).status,409,'the last password organizer stays');
  assert.equal((await director('/api/pair/remove',{username:'phone'})).status,200);
  assert.equal(await phone.account(),null);
  assert.equal((await third('/api/pair/finish',{code:waiting,name:'Third'})).status,404);
  assert.equal((await director('/api/pair/remove',{username:'phone'})).status,404);
  // A later device never takes over a removed one's name in the scorebook history.
  await phone('/api/pair/finish',{code:await invite(director,'scorekeeper'),name:'Phone'});
  assert.equal((await phone.account()).id,'phone-2');
  await phone('/api/logout',{});
  assert.equal(db.prepare('SELECT COUNT(*) n FROM devices').get().n,0);
  // A password account stays when it signs out.
  await director('/api/logout',{});
  assert.ok(db.prepare("SELECT 1 FROM staff WHERE username='director'").get());
});

test('codes expire, a new one replaces the last, and guessing is slowed down',async t=>{
  const {db,browser,login}=await setup(t),director=await login('director'),phone=browser();
  const first=(await director('/api/pair/invite',{role:'scorekeeper'})).body.code;
  const second=(await director('/api/pair/invite',{role:'scorekeeper'})).body.code;
  assert.equal((await phone('/api/pair/check',{code:first})).status,404);
  assert.equal((await phone('/api/pair/check',{code:second})).status,200);
  db.prepare('UPDATE pairing SET until=?').run(Date.now()-1);
  assert.equal((await phone('/api/pair/check',{code:second})).status,404);
  let last;
  for(let n=0;n<9;n++)last=await phone('/api/pair/check',{code:'0000-000'+n});
  assert.equal(last.status,429);
});

test('a new unit is claimed only by the browser whose code its cameras see',async t=>{
  const {db,view,browser}=await setup(t,{staff:false}),owner=browser(),other=browser();
  assert.equal((await owner('/')).location,'/pair');
  assert.deepEqual((await owner('/api/unit')).body,{name:'Court unit',place:'gym',claimed:false,fresh:true,open:true,cameras:true});
  assert.equal((await owner('/api/pair/look',{})).status,410);
  const {token}=(await owner('/api/pair/begin',{})).body;
  await other('/api/pair/begin',{});
  assert.deepEqual((await owner('/api/pair/look',{})).body,{seen:false,online:2});
  Object.assign(view,{codes:[token],seen:true});
  assert.equal((await other('/api/pair/look',{})).body.code,undefined);
  const {code}=(await owner('/api/pair/look',{})).body;
  assert.equal((await owner('/api/pair/look',{})).status,410,'one use');
  assert.equal((await owner('/api/pair/finish',{code,username:'coach',password:'short'})).status,400);
  assert.equal((await owner('/api/pair/finish',{code,username:'coach',password:pw(),unit:'Main gym'})).status,200);
  assert.equal((await owner.account()).role,'organizer');
  assert.deepEqual((await owner('/api/unit')).body,{name:'Main gym',place:'gym',claimed:true,fresh:false,open:false,cameras:true});
  assert.equal((await owner('/')).status,200);
  for(const path of ['begin','look'])assert.equal((await other('/api/pair/'+path,{})).status,409,'closed once claimed');
  assert.ok(claimed(db));
});

test('one tap adds a new unit at home, once, and a password sign-in can follow',async t=>{
  const {db,browser}=await setup(t,{staff:false}),owner=browser(),late=browser();
  // Something passed along by another server may come from anywhere.
  assert.equal((await owner('/api/unit',null,{'x-forwarded-for':'203.0.113.9'})).body.open,false);
  assert.equal((await owner('/api/pair/add',{name:'Phone'},{'x-forwarded-for':'203.0.113.9'})).status,409);
  assert.equal((await owner('/api/pair/add',{name:'Phone'},{origin:'https://elsewhere.test'})).status,403);
  assert.deepEqual((await owner('/api/pair/add',{name:'My phone',kind:'phone'})).body,{unit:'Home hoop'});
  const account=await owner.account();
  assert.deepEqual([account.role,account.label,account.paired],['organizer','My phone',true]);
  const unit=(await late('/api/unit')).body;
  assert.deepEqual([unit.place,unit.claimed,unit.open],['home',true,false]);
  assert.match((await late('/api/pair/add',{name:'Late'})).body.error,/already added/);
  // A phone can be lost, so its owner can add a password too.
  const password=pw();
  assert.equal((await late('/api/pair/login',{username:'sam',password})).status,403);
  assert.equal((await owner('/api/pair/login',{username:'sam',password:'short'})).status,400);
  assert.equal((await owner('/api/pair/login',{username:'sam',password})).status,200);
  assert.equal((await owner('/api/pair/login',{username:'Sam',password})).status,409);
  assert.equal((await late('/api/login',{username:'sam',password})).status,200);
});

test('a hoop whose only phone is gone can be added again',async t=>{
  const {db,browser}=await setup(t,{staff:false}),owner=browser(),next=browser();
  await owner('/api/pair/add',{name:'Phone'});
  assert.ok(claimed(db));
  db.prepare('UPDATE sessions SET expires=?').run(Date.now()-1);
  assert.ok(!claimed(db));
  assert.equal((await next('/api/unit')).body.open,true);
  assert.equal((await next('/api/pair/add',{name:'Phone'})).status,200);
  assert.equal((await next.account()).role,'organizer');
  assert.equal(await owner.account(),null);
});

test('adding with one tap needs the same home network and a unit that just powered up',()=>{
  const home={wlan0:[{address:'192.168.4.20',cidr:'192.168.4.20/24',family:'IPv4',internal:false},
    {address:'fd12:3456:789a:1::5',cidr:'fd12:3456:789a:1::5/64',family:'IPv6',internal:false}],
    tun0:[{address:'100.80.1.2',cidr:'100.80.1.2/32',family:'IPv4',internal:false}]};
  for(const ip of ['192.168.4.7','::ffff:192.168.4.7','fd12:3456:789a:1::9','127.0.0.1'])assert.ok(sameNetwork(ip,home),ip);
  for(const ip of ['192.168.5.7','203.0.113.9','100.80.1.3','fd12:3456:789a:2::9','','nonsense',undefined])assert.ok(!sameNetwork(ip,home),String(ip));
  const db=openDatabase(':memory:');
  assert.ok(addable(db,'127.0.0.1',Date.now()));
  assert.ok(!addable(db,'127.0.0.1',Date.now()-86400001),'closes after a day');
  provision(db,'director','organizer',pw());
  assert.ok(!addable(db,'127.0.0.1',Date.now()),'closes once owned');
});

test('expired setup accounts leave a unit unclaimed and are cleared by the new owner',async t=>{
  const {db,browser}=await setup(t,{staff:false});
  provisionSetup(db,'installer','organizer',pw(),'127.0.0.1');
  assert.ok(claimed(db));
  db.prepare('UPDATE setup_access SET until=?').run(Date.now()-1);
  assert.ok(!claimed(db));
  const {code}=issue(db,{kind:'owner',role:'organizer'}),owner=browser();
  assert.equal((await owner('/api/pair/finish',{code,username:'installer',password:pw()})).status,200);
  assert.deepEqual(db.prepare('SELECT username FROM staff').all().map(r=>r.username),['installer']);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM setup_access').get().n,0);
});

test('a setup code cannot take over a working login',async t=>{
  const {db,browser}=await setup(t);
  const {code}=issue(db,{kind:'owner',role:'organizer'});
  assert.equal((await browser()('/api/pair/finish',{code,username:'Director',password:pw()})).status,409);
});

test('a paired device in use renews its sign-in and an idle one runs out',()=>{
  const db=openDatabase(':memory:'),headers={},day=86400000;
  provision(db,'ipad','scorekeeper',pw());
  db.prepare('INSERT INTO devices VALUES (?,?,?,?,?,?,?)').run('ipad','iPad','tablet',0,0,'director','x');
  const res={setHeader:(name,value)=>{headers[name]=value}},req={headers:{},socket:{encrypted:true,remoteAddress:'10.0.0.9'}};
  session(db,req,res,true,'ipad',true);
  req.headers.cookie=headers['Set-Cookie'].split(';')[0];delete headers['Set-Cookie'];
  db.prepare('UPDATE sessions SET expires=?').run(Date.now()+5*day);
  assert.equal(session(db,req,res,true).username,'ipad');
  assert.match(headers['Set-Cookie'],/Max-Age=2592000; HttpOnly; SameSite=Lax; Secure$/);
  assert.ok(db.prepare('SELECT expires FROM sessions').get().expires>Date.now()+29*day);
  db.prepare('UPDATE sessions SET expires=?').run(Date.now()-1);
  assert.equal(session(db,req,res,true).username,undefined);
});

test('finishing setup shuts out everyone else who started it',async t=>{
  const {db,view,browser}=await setup(t,{staff:false}),owner=browser(),late=browser(),codes=[];
  for(const who of [late,owner]){
    Object.assign(view,{codes:[(await who('/api/pair/begin',{})).body.token],seen:true});
    codes.push((await who('/api/pair/look',{})).body.code);
  }
  assert.equal((await owner('/api/pair/finish',{code:codes[1],username:'coach',password:pw()})).status,200);
  assert.equal((await late('/api/pair/finish',{code:codes[0],username:'late',password:pw()})).status,404);
  assert.deepEqual(db.prepare('SELECT username FROM staff').all().map(r=>r.username),['coach']);
});

test('a unit with a scorebook never opens itself to the next person beside it',async t=>{
  const {db,browser}=await setup(t,{staff:false}),guest=browser();
  assert.ok(fresh(db));
  transaction(db,data=>{data.tours.t={id:'t',name:'Winter'}});
  assert.ok(!fresh(db));
  assert.equal((await guest('/')).status,200);
  assert.match((await guest('/api/pair/begin',{})).body.error,/setup code/);
  const {code}=issue(db,{kind:'owner',role:'organizer'});
  assert.equal((await guest('/api/pair/finish',{code,username:'camera',password:pw()})).status,400);
  assert.equal((await guest('/api/pair/finish',{code,username:'coach',password:pw()})).status,200);
});

test('device names never collide with the names of automatic shots, and pairing again replaces the old entry',async t=>{
  const {browser,login}=await setup(t),director=await login('director'),phone=browser();
  const pair=async(name,role='scorekeeper')=>phone('/api/pair/finish',{code:(await director('/api/pair/invite',{role})).body.code,name});
  await pair('Camera');
  assert.equal((await phone.account()).id,'camera-2');
  await pair('記録係');
  assert.equal((await phone.account()).id,'paired-device');
  assert.deepEqual((await director('/api/pair/list',{})).body.devices.map(d=>d.name),['記録係']);
});

test('the phone that put a unit on the Wi-Fi claims it without showing a second code',async t=>{
  const {view,browser}=await setup(t,{staff:false}),phone=browser(),other=browser(),key='0123456789abcdef'.repeat(2);
  const proof=createHash('sha256').update(key).digest('hex').slice(0,20);
  assert.equal((await phone('/api/pair/wifi',{key})).status,404,'the cameras have not seen it');
  view.proofs=[proof];
  // Somebody who photographed the code has the proof, not the key.
  for(const guess of [proof,'f'.repeat(32),undefined])assert.equal((await other('/api/pair/wifi',{key:guess})).status,404);
  const {code}=(await phone('/api/pair/wifi',{key})).body;
  assert.equal((await phone('/api/pair/finish',{code,place:'home',unit:'Driveway',username:'sam',password:pw()})).status,200);
  assert.equal((await phone('/api/pair/wifi',{key})).status,409,'closed once claimed');
});

test('a unit set up at home says so to the app and to every phone that joins',async t=>{
  const {db,browser}=await setup(t,{staff:false}),owner=browser(),phone=browser();
  const {code}=issue(db,{kind:'owner',role:'organizer'});
  assert.equal((await owner('/api/pair/finish',{code,place:'home',unit:'Driveway',username:'sam',password:pw()})).status,200);
  assert.equal((await owner('/api/unit')).body.place,'home');
  assert.equal((await owner('/api/pair/rename',{name:'Backyard'})).body.place,'home','a new name keeps the place');
  const invite=(await owner('/api/pair/invite',{role:'scorekeeper'})).body;
  assert.deepEqual((await phone('/api/pair/check',{code:invite.code})).body,{kind:'device',role:'scorekeeper',unit:'Backyard',place:'home'});
});

test('a database from before homes had their own setup still opens, as a gym',()=>{
  const path=join(mkdtempSync(join(tmpdir(),'fieldhouse-')),'old.sqlite'),old=new DatabaseSync(path);
  old.exec("CREATE TABLE unit (id INTEGER PRIMARY KEY, name TEXT); INSERT INTO unit VALUES (1,'Court 1')");
  old.close();
  for(let i=0;i<2;i++){
    const db=openDatabase(path);
    assert.equal(unitName(db),'Court 1');assert.equal(unitPlace(db),'gym');
    db.close();
  }
});

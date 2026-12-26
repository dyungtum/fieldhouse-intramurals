// Pairing codes, paired phones and tablets, and first-time setup of a court unit.
// Codes are random, single use and short lived. Only their hashes are stored.
import {randomBytes,createHash} from 'node:crypto';
import {BlockList,isIP} from 'node:net';
import {networkInterfaces} from 'node:os';
import {provision,openDatabase,reserved} from './accounts.mjs';
import {read,requireValue} from './store.mjs';

const minute=60000,roles=['scorekeeper','organizer'],kinds=['phone','tablet','computer'];
const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const random=length=>[...randomBytes(length)].map(b=>alphabet[b&31]).join('');
const hash=s=>createHash('sha256').update(s).digest('hex');
// People read O for 0 and I or L for 1, so all of them count.
const normal=code=>typeof code==='string'&&code.length<40?code.toUpperCase().replace(/[^0-9A-Z]/g,'').replaceAll('O','0').replace(/[IL]/g,'1'):'';
const line=(value,limit)=>typeof value==='string'?value.replace(/[\p{C}\s]+/gu,' ').trim().slice(0,limit):'';
export const unitName=db=>db.prepare('SELECT name FROM unit WHERE id=1').get()?.name||'Court unit';
// A unit at someone's house opens on Quick play and leaves out the words for staff.
export const unitPlace=db=>db.prepare('SELECT place FROM unit WHERE id=1').get()?.place==='home'?'home':'gym';

function atomic(db,run){
  db.exec('BEGIN IMMEDIATE');
  try{const value=run();db.exec('COMMIT');return value}
  catch(e){db.exec('ROLLBACK');throw e}
}
// A unit is claimed while some organizer could still sign in. A paired phone has no password,
// so once its own session is gone it no longer counts.
export const claimed=db=>!!db.prepare(`SELECT 1 FROM staff LEFT JOIN setup_access USING(username)
  WHERE role='organizer' AND (until IS NULL OR until>?) AND (username NOT IN (SELECT username FROM devices)
    OR username IN (SELECT username FROM sessions WHERE expires>?))`).get(Date.now(),Date.now());

// Only an empty unit opens itself to whoever stands next to it. One that lost its last organizer but
// still holds a scorebook needs a setup code from someone who can reach the unit itself.
export const fresh=db=>!claimed(db)&&Object.values(read(db).data).every(rows=>!Object.keys(rows).length);

export function issue(db,{kind,role,by=null,minutes=10}){
  requireValue(['owner','device'].includes(kind)&&roles.includes(role),'Choose scorekeeper or organizer.',400);
  const code=random(8),id=crypto.randomUUID(),until=Date.now()+minutes*minute;
  db.prepare('DELETE FROM pairing WHERE until<=? OR maker=?').run(Date.now(),by);
  db.prepare('INSERT INTO pairing VALUES (?,?,?,?,?,?)').run(hash(code),id,kind,role,by,until);
  return {id,code:code.slice(0,4)+'-'+code.slice(4),role,until};
}
function find(db,code){
  const row=db.prepare('SELECT * FROM pairing WHERE hash=? AND until>?').get(hash(normal(code)),Date.now());
  requireValue(row,'That code has expired or was already used. Ask for a new one.',404);
  // Someone who lost access cannot let others in with a code made earlier.
  requireValue(row.kind==='owner'||db.prepare("SELECT 1 FROM staff WHERE username=? AND role='organizer'").get(row.maker),
    'That code has expired or was already used. Ask for a new one.',404);
  return row;
}
export function check(db,code){
  const {kind,role}=find(db,code);
  return {kind,role,unit:unitName(db),place:unitPlace(db)};
}
// The device name doubles as the account name, so the scorebook's history says who changed a score.
function accountName(db,name){
  const base=(name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'paired-device').slice(0,30).padEnd(3,'0');
  const taken=db.prepare('SELECT 1 FROM staff WHERE username=? COLLATE NOCASE UNION SELECT 1 FROM retired WHERE username=? COLLATE NOCASE');
  for(let n=1;;n++){
    const username=n===1?base:base+'-'+n;
    if(!reserved.includes(username)&&!taken.get(username,username))return username;
  }
}
export function finish(db,input){
  const now=Date.now();
  return atomic(db,()=>{
    const pass=find(db,input.code);
    let username;
    if(pass.kind==='owner'){
      username=line(input.username,60);
      requireValue(/^[a-z0-9_-]{3,40}$/i.test(username),'Use 3 to 40 letters, numbers, hyphens or underscores for the username.',400);
      requireValue(!reserved.includes(username.toLowerCase()),'That username is reserved. Choose another.',400);
      requireValue(typeof input.password==='string'&&input.password.length>=14&&input.password.length<500,'Use a password with at least 14 characters.',400);
      // Temporary setup accounts that ran out have no further use.
      for(const {username:old} of db.prepare('SELECT username FROM setup_access WHERE until<=?').all(now))drop(db,old);
      requireValue(!db.prepare('SELECT 1 FROM staff WHERE username=? COLLATE NOCASE').get(username),'That username is taken. Choose another.',409);
      provision(db,username,'organizer',input.password);
      const name=line(input.unit,40);
      if(name)rename(db,name);
      db.prepare('INSERT INTO unit(id,place) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET place=excluded.place').run(input.place==='home'?'home':'gym');
      // Anyone else who started setting up this unit is too late.
      db.prepare("DELETE FROM pairing WHERE kind='owner'").run();
    }else{
      const name=line(input.name,40);
      requireValue(name,'Name this device so others can recognize it.',400);
      username=accountName(db,name);
      // Nobody knows this password. The device signs in with its own session only.
      provision(db,username,pass.role,randomBytes(32).toString('hex'));
      db.prepare('INSERT INTO devices VALUES (?,?,?,?,?,?,?)').run(username,name,kinds.includes(input.kind)?input.kind:'phone',now,now,pass.maker,pass.id);
    }
    db.prepare('DELETE FROM pairing WHERE hash=?').run(pass.hash);
    return {username,kind:pass.kind,role:pass.role};
  });
}
// One tap adds a new unit, for people on the same home network. It is open for a day after the unit
// powers up, and only while nobody owns it. Unplugging the unit opens it again.
const openFor=86400000;
export function addable(db,address,since,forwarded=false){
  return Date.now()-since<openFor&&!forwarded&&sameNetwork(address)&&fresh(db);
}
export function sameNetwork(address='',interfaces=networkInterfaces()){
  const ip=address.replace(/^::ffff:(?=\d+\.)/i,'').replace(/%.*$/,''),v=isIP(ip);
  if(!v)return false;
  if(ip==='127.0.0.1'||ip==='::1')return true;
  // The address has to be on a network this unit is plugged into. A route through a tunnel or the internet is not.
  return Object.values(interfaces).flat().some(({address:own,cidr,internal,family})=>{
    if(internal||family!=='IPv'+v||!cidr)return false;
    const bits=+cidr.split('/')[1];
    if(v===4&&(bits<16||bits>30||!/^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(own))||v===6&&bits!==64)return false;
    const list=new BlockList();list.addSubnet(own,bits,'ipv'+v);
    return list.check(ip,'ipv'+v);
  });
}
export function add(db,input){
  const now=Date.now();
  return atomic(db,()=>{
    requireValue(fresh(db),'Someone already added this hoop. Ask them to add your phone.',409);
    const name=line(input.name,40)||'Phone',username=accountName(db,name);
    provision(db,username,'organizer',randomBytes(32).toString('hex'));
    db.prepare('INSERT INTO devices VALUES (?,?,?,?,?,?,?)').run(username,name,kinds.includes(input.kind)?input.kind:'phone',now,now,null,null);
    rename(db,line(input.unit,40)||'Home hoop');
    db.prepare("UPDATE unit SET place='home' WHERE id=1").run();
    db.prepare("DELETE FROM pairing WHERE kind='owner'").run();
    return {username,unit:unitName(db)};
  });
}
// A way back in when the phone that added the unit is lost.
export function addLogin(db,input){
  const username=line(input.username,60);
  requireValue(/^[a-z0-9_-]{3,40}$/i.test(username)&&!reserved.includes(username.toLowerCase()),'Use 3 to 40 letters, numbers, hyphens or underscores for the username.',400);
  requireValue(typeof input.password==='string'&&input.password.length>=14&&input.password.length<500,'Use a password with at least 14 characters.',400);
  atomic(db,()=>{
    requireValue(!db.prepare('SELECT 1 FROM staff WHERE username=? COLLATE NOCASE').get(username),'That username is taken. Choose another.',409);
    provision(db,username,'organizer',input.password);
  });
}
function drop(db,username){
  if(db.prepare('SELECT 1 FROM devices WHERE username=?').get(username))
    db.prepare('INSERT OR IGNORE INTO retired VALUES (?)').run(username);
  for(const table of ['sessions','setup_access','devices','staff'])db.prepare(`DELETE FROM ${table} WHERE username=?`).run(username);
  db.prepare('DELETE FROM pairing WHERE maker=?').run(username);
}
export function unpair(db,user,username){
  requireValue(typeof username==='string'&&db.prepare('SELECT 1 FROM staff WHERE username=?').get(username),'That device was already removed.',404);
  requireValue(username!==user.username,'You are using this one now. Sign out instead.',409);
  // Phones get lost. Someone must always be able to get back in with a password.
  const owners=access(db,user).accounts.filter(a=>a.role==='organizer'&&!a.temporary);
  requireValue(owners.length!==1||owners[0].username!==username,'This is the only organizer with a password. Add another before removing it.',409);
  atomic(db,()=>drop(db,username));
}
// A paired device has no password, so signing out unpairs it.
export function leave(db,username){
  if(username&&db.prepare('SELECT 1 FROM devices WHERE username=?').get(username))atomic(db,()=>drop(db,username));
}
export function rename(db,value){
  const name=line(value,40);
  requireValue(name,'Enter a name for this unit.',400);
  db.prepare('INSERT INTO unit(id,name) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name').run(name);
}
export function access(db,user){
  const now=Date.now();
  return {unit:unitName(db),place:unitPlace(db),you:user.username,
    devices:db.prepare('SELECT username,name,kind,role,added,seen,maker,invite FROM devices JOIN staff USING(username) ORDER BY added DESC').all(),
    accounts:db.prepare(`SELECT username,role,until FROM staff LEFT JOIN setup_access USING(username)
      WHERE username NOT IN (SELECT username FROM devices) ORDER BY username`).all()
      .map(a=>({username:a.username,role:a.role,temporary:a.until!=null,expired:a.until!=null&&a.until<=now}))};
}

// Proof of presence for a unit nobody owns yet. The browser shows a random QR code and the unit's own
// cameras have to see it. Each code belongs to the browser that asked for it.
export function presence(db,camera){
  const claims=new Map();
  const open=()=>{
    requireValue(camera,'This server has no court cameras. Use a setup code.',409);
    requireValue(fresh(db),claimed(db)?'This unit is already set up. Ask an organizer to add this device.':
      'This unit already holds a scorebook. Use a setup code.',409);
  };
  return {
    begin(owner,address){
      open();
      const now=Date.now();
      for(const [key,claim] of claims)if(claim.until<=now)claims.delete(key);
      claims.delete(owner);
      // One address keeps three codes at most, so it cannot use up everyone's places.
      const mine=[...claims].filter(([,claim])=>claim.address===address);
      if(mine.length>2)claims.delete(mine[0][0]);
      requireValue(claims.size<500,'Too many people are setting up this unit. Try again in a few minutes.',429);
      const token='FH'+random(16),until=now+5*minute;
      claims.set(owner,{hash:hash(token),until,address});
      return {token,until};
    },
    async look(owner){
      open();
      const claim=claims.get(owner);
      requireValue(claim&&claim.until>Date.now(),'This code has expired. Show a new one.',410);
      const {codes,seen,online}=await camera.scan();
      open();
      if(!codes.some(text=>hash(text)===claim.hash)||claims.get(owner)!==claim)return {seen,online};
      claims.delete(owner);
      return {seen:true,online,code:issue(db,{kind:'owner',role:'organizer',minutes:15}).code};
    },
    // The phone that put this unit on the Wi-Fi already showed it a code. That code held a hash of this key.
    async wifi(key){
      open();
      const proof=typeof key==='string'&&/^[0-9a-f]{32}$/.test(key)&&hash(key).slice(0,20);
      const seen=proof&&(await camera.shown()).includes(proof);
      open();
      requireValue(seen,'Show the unit a code to go on.',404);
      return {code:issue(db,{kind:'owner',role:'organizer',minutes:15}).code};
    },
  };
}

// Run on the unit itself: node server/pairing.mjs prints a setup code for a new organizer.
if(import.meta.main){
  const db=openDatabase(process.env.FIELDHOUSE_DB);
  const {code}=issue(db,{kind:'owner',role:'organizer',minutes:30});
  console.log(process.env.PUBLIC_ORIGIN+'/pair#'+code);
  db.close();
}

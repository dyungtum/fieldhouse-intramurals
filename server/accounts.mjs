import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS staff (username TEXT PRIMARY KEY, role TEXT, salt TEXT, digest BLOB);
    CREATE TABLE IF NOT EXISTS setup_access (username TEXT PRIMARY KEY, address TEXT, until INTEGER, salt TEXT, digest BLOB);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, username TEXT, owner TEXT, expires INTEGER);
    CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, version INTEGER, data TEXT);
    CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, status TEXT, created INTEGER, data TEXT);
  `);
  return db;
}
export function provision(db,username,role,password) {
  if (!/^[a-z0-9_-]{3,40}$/i.test(username) || !['organizer','scorekeeper'].includes(role) || !(password?.length>=14))
    throw Error('Supply a username, organizer or scorekeeper, and a password of at least 14 characters.');
  const salt=randomBytes(24).toString('hex');
  db.prepare('INSERT OR REPLACE INTO staff VALUES (?,?,?,?)').run(username,role,salt,scryptSync(password,salt,64));
  db.prepare('DELETE FROM sessions WHERE username=?').run(username);
  db.prepare('DELETE FROM setup_access WHERE username=?').run(username);
}
// Local console only. Never replace an existing account or expose this operation over HTTP.
export function provisionSetup(db,username,role,password,address) {
  if(!address||!password)throw Error('Missing setup address or passphrase.');
  db.exec('BEGIN IMMEDIATE');
  try{
    if(db.prepare('SELECT 1 FROM staff WHERE username=?').get(username))throw Error('Account already exists.');
    provision(db,username,role,randomBytes(32).toString('hex'));
    const salt=randomBytes(24).toString('hex');
    db.prepare('INSERT INTO setup_access VALUES (?,?,?,?,?)')
      .run(username,address,Date.now()+12*3600000,salt,scryptSync(password,salt,64));
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e}
}
function setupAccess(db,username,req) {
  const setup=db.prepare('SELECT * FROM setup_access WHERE username=?').get(username);
  if(!setup)return null;
  if(!req?.socket?.encrypted||req.socket.remoteAddress!==setup.address||setup.until<=Date.now()||
    req.headers.forwarded||req.headers['x-forwarded-for'])return false;
  return setup;
}
export function authenticate(db,username,password,req) {
  const row=db.prepare('SELECT * FROM staff WHERE username=?').get(username);
  const access=setupAccess(db,username,req)??row;
  const digest=scryptSync(password,access?.salt||'invalid',64);
  return !!(row&&access&&timingSafeEqual(access.digest,digest));
}
const hash=s=>createHash('sha256').update(s).digest('hex');
export function session(db,req,res,secure,login,remember=false) {
  const token=req.headers.cookie?.match(/(?:^|; )fh=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
  const row=db.prepare('SELECT username,owner,role FROM sessions LEFT JOIN staff USING(username) WHERE hash=? AND expires>?').get(hash(token),Date.now());
  if(row&&login===undefined&&(!row.username||setupAccess(db,row.username,req)!==false))return row;
  const trusted=secure&&remember===true&&login&&setupAccess(db,login,req)==null;
  const fresh=randomBytes(32).toString('hex'),owner=crypto.randomUUID(),seconds=login&&!trusted?43200:2592000;
  db.prepare('DELETE FROM sessions WHERE hash=? OR expires<=?').run(hash(token),Date.now());
  db.prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(hash(fresh),login||null,owner,Date.now()+seconds*1000);
  res.setHeader('Set-Cookie',`fh=${fresh}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure?'; Secure':''}`);
  return {owner};
}

if(import.meta.main){
  const db=openDatabase(process.env.FIELDHOUSE_DB);
  provision(db,process.argv[2],process.argv[3],process.env.STAFF_PASSWORD);
  db.close();
}

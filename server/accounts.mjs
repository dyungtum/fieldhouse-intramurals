import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS staff (username TEXT PRIMARY KEY, role TEXT, salt TEXT, digest BLOB);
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
}
export function authenticate(db,username,password) {
  const row=db.prepare('SELECT * FROM staff WHERE username=?').get(username);
  const digest=scryptSync(password,row?.salt||'invalid',64);
  return row&&timingSafeEqual(row.digest,digest);
}
const hash=s=>createHash('sha256').update(s).digest('hex');
export function session(db,req,res,secure,login) {
  const token=req.headers.cookie?.match(/(?:^|; )fh=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
  const row=db.prepare('SELECT username,owner,role FROM sessions LEFT JOIN staff USING(username) WHERE hash=? AND expires>?').get(hash(token),Date.now());
  if(row&&login===undefined)return row;
  const fresh=randomBytes(32).toString('hex'),owner=crypto.randomUUID(),seconds=login?43200:2592000;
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

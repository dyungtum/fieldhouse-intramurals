import {read,transaction,requireValue} from './store.mjs';
import {changeScore,rosterFor,scoringState,sides} from '../src/scoring.js';

export function setupCamera(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS assignments (
      epoch TEXT PRIMARY KEY, config TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS detections (
      id TEXT PRIMARY KEY, game TEXT, epoch TEXT, captured INTEGER,
      payload TEXT NOT NULL, decision TEXT, actor TEXT, decided INTEGER
    );
    CREATE INDEX IF NOT EXISTS byGame ON detections(game,captured);
    CREATE TABLE IF NOT EXISTS truth (
      id TEXT PRIMARY KEY, epoch TEXT, captured INTEGER, payload TEXT
    );
  `);
}

const parse=row=>row&&JSON.parse(row.config);
export const current=db=>parse(db.prepare('SELECT config FROM assignments ORDER BY rowid DESC LIMIT 1').get())||{mode:'stop'};
const valid=(ok,msg)=>requireValue(ok,msg,400);
const eligible=(data,g)=>{
  const t=data.tours[g?.tour],sport=data.leagues[g?.league]?.sport||t?.sport;
  return t&&!t.archive&&t.status!=='complete'&&/^basketball$/i.test(data.sports[sport]?.name?.trim())&&
    sides.every(s=>data.teams[g[s]]?.tour===t.id)&&g.home!==g.away;
};
const matches=(data,g,c)=>eligible(data,g)&&sides.every(s=>g[s]===c[s])&&g.status==='live';
function numbers(data,g){
  return Object.fromEntries(sides.map(s=>[s,rosterFor(data.teams[g[s]]).map(p=>String(p.number)).filter(Boolean)]));
}
export function assign(db,user,input){
  const {data}=read(db),g=data.games[input.game],previous=current(db);
  requireValue((input.previous||null)===(previous.epoch||null),'Controls changed. Reload before continuing.',409);
  const {mode,team,basket,freeThrow,colors}=input;
  valid(['stop','pause','shadow','review','auto'].includes(mode),'Choose a tracking mode.');
  let config={epoch:crypto.randomUUID(),mode,at:Date.now(),actor:user.username};
  if(mode==='pause')config={...previous,...config};
  if(!['stop','pause'].includes(mode)){
    valid(eligible(data,g)&&g.status==='live','Open this basketball game for scoring first.');
    valid([...sides,'unknown'].includes(team)&&['left','right'].includes(basket),'Choose the attacking team and basket.');
    valid(sides.every(s=>/^#[0-9a-f]{6}$/i.test(colors?.[s])),'Choose uniform colors.');
    Object.assign(config,{game:g.id,home:g.home,away:g.away,team,basket,colors,freeThrow:freeThrow===true,period:scoringState(g).period});
  }
  db.prepare('INSERT INTO assignments VALUES (?,?)').run(config.epoch,JSON.stringify(config));
  return config;
}

export function settings(db){
  const c=current(db);
  if(!['auto','review','shadow'].includes(c.mode))return c;
  const {data}=read(db),g=data.games[c.game];
  if(!matches(data,g,c)||scoringState(g).period!==c.period)return {...c,mode:'pause',reason:'Confirm the period and attacking team.'};
  return {...c,rosters:numbers(data,g),revision:scoringState(g).audit.length};
}

function post(data,c,p,actor){
  const g=data.games[c.game];
  requireValue(matches(data,g,c),'Check the matchup and reopen the game before reviewing.',409);
  valid(sides.includes(p.team)&&[1,2,3].includes(p.points)&&typeof p.made==='boolean','Choose a team, value and outcome.');
  const roster=rosterFor(data.teams[g[p.team]]).filter(x=>p.jersey&&String(x.number)===p.jersey);
  const shooter=roster.length===1?roster[0]:null;
  data.games[g.id]=changeScore(g,{id:'vision-'+p.id,actor,at:new Date(p.captured).toISOString(),source:'camera',
    type:'shot',period:c.period,side:p.team,value:p.points,made:p.made,spot:p.spot,
    trace:p.trace,sector:p.sector,contact:p.contact,court:p.court,basket:c.basket,
    playerId:shooter?.id??null,playerName:shooter?.name||'',jersey:shooter?.number||''});
}

const assignment=(db,epoch)=>parse(db.prepare('SELECT config FROM assignments WHERE epoch=?').get(epoch));
export function ingest(db,p){
  valid(typeof p.id==='string'&&/^[a-f0-9-]{32,36}$/.test(p.id),'Invalid detection ID.');
  const old=db.prepare('SELECT decision FROM detections WHERE id=?').get(p.id);
  if(old)return old.decision;
  const c=assignment(db,p.epoch);
  valid(['auto','shadow','review'].includes(c?.mode)&&Number.isSafeInteger(p.captured)&&
    Number.isFinite(p.confidence)&&p.confidence>=0&&p.confidence<=1,'Invalid detection.');
  valid(!p.spot||Number.isFinite(p.spot.x)&&Number.isFinite(p.spot.y)&&p.spot.x>=0&&p.spot.x<=94&&p.spot.y>=0&&p.spot.y<=50,'Invalid location.');
  const now=Date.now(),state=settings(db);
  const recent=db.prepare('SELECT 1 FROM detections WHERE game=? AND captured BETWEEN ? AND ?').get(c.game,p.captured-1400,p.captured+1400);
  const automatic=state.epoch===c.epoch&&state.mode==='auto'&&p.verified===true&&p.confidence>=0.9&&
    p.revision===state.revision&&p.team===c.team&&sides.includes(c.team)&&typeof p.made==='boolean'&&
    (c.freeThrow?p.points===1:[2,3].includes(p.points))&&p.captured>=c.at&&now>=p.captured&&now-p.captured<2500&&!recent;
  const decision=c.mode==='shadow'?'shadow':automatic?'posted':'review';
  const save=()=>db.prepare('INSERT INTO detections VALUES (?,?,?,?,?,?,?,?)')
    .run(p.id,c.game,c.epoch,p.captured,JSON.stringify(p),decision,'device',now);
  // A receipt and its official shot must survive a crash together.
  if(automatic)transaction(db,data=>{post(data,c,p,'camera');save()});
  else save();
  return decision;
}

export function review(db,user,input){
  const row=db.prepare("SELECT * FROM detections WHERE id=? AND decision='review'").get(input.id);
  requireValue(row,'This detection is no longer waiting for review.',409);
  const c=assignment(db,row.epoch),p=JSON.parse(row.payload);
  const finish=decision=>db.prepare('UPDATE detections SET decision=?,actor=?,decided=? WHERE id=?')
    .run(decision,user.username,Date.now(),p.id);
  if(input.dismiss)return finish('dismissed');
  transaction(db,(data,version)=>{
    requireValue(version===input.version,'Game changed. Check the score before accepting.',409);
    post(data,c,{...p,team:input.team,points:input.points,made:input.made,jersey:input.jersey},user.username);
    finish('accepted');
  });
}

export function mark(db,input){
  const c=settings(db);
  valid(c.mode==='shadow'&&input.epoch===c.epoch&&typeof input.made==='boolean','Start a comparison session first.');
  db.prepare('INSERT INTO truth VALUES (?,?,?,?)').run(crypto.randomUUID(),c.epoch,Date.now(),
    JSON.stringify({made:input.made,jersey:String(input.jersey||'').slice(0,2),team:c.team}));
}

export function compare(actual,predictions){
  const pending=new Set(predictions);
  const result={makes:[0,0],misses:[0,0],jersey:[0,0],attribution:[0,0],falsePositives:0,duplicates:0};
  for(const a of actual){
    const score=a.made?result.makes:result.misses;
    score[1]++;
    const distance=p=>Math.abs(p.captured-a.captured);
    const p=[...pending].filter(x=>distance(x)<=2500).sort((x,y)=>distance(x)-distance(y))[0];
    if(p){pending.delete(p);if(p.made===a.made)score[0]++}
    if(a.jersey){
      result.jersey[1]++;result.attribution[1]++;
      if(p?.jersey===a.jersey){result.jersey[0]++;if(p.team===a.team&&sides.includes(a.team))result.attribution[0]++}
    }
  }
  for(const p of pending){
    if(actual.some(a=>Math.abs(a.captured-p.captured)<=1400))result.duplicates++;
    else result.falsePositives++;
  }
  return result;
}

export function dashboard(db,game){
  const {data,version}=read(db),config=settings(db);
  const games=Object.values(data.games).filter(g=>eligible(data,g)).map(g=>({
    id:g.id,tour:data.tours[g.tour].name,when:g.when,status:g.status,period:scoringState(g).period,
    home:data.teams[g.home].name,away:data.teams[g.away].name,score:[g.hs||0,g.as||0],rosters:numbers(data,g)
  }));
  const id=game||config.game||'';
  const rows=db.prepare(`SELECT * FROM detections WHERE game=? AND
    (decision='review' OR id IN (SELECT id FROM detections WHERE game=? ORDER BY captured DESC LIMIT 40))
    ORDER BY captured DESC`).all(id,id);
  const history=rows.map(r=>({...JSON.parse(r.payload),decision:r.decision,period:assignment(db,r.epoch).period,
    latency:r.decision==='posted'?r.decided-r.captured:null}));
  const last=db.prepare("SELECT epoch FROM assignments WHERE json_extract(config,'$.game')=? AND json_extract(config,'$.mode')='shadow' ORDER BY rowid DESC LIMIT 1").get(id);
  let metrics;
  if(last){
    const list=table=>db.prepare('SELECT captured,payload FROM '+table+' WHERE epoch=? ORDER BY captured').all(last.epoch)
      .map(r=>({...JSON.parse(r.payload),captured:r.captured}));
    metrics=compare(list('truth'),list('detections'));
  }
  const selected=games.find(g=>g.id===id);
  if(selected){
    const game=data.games[id], {opening,events}=scoringState(game);
    selected.clubs={home:game.home,away:game.away};
    selected.opening=opening;
    selected.plays=events.filter(e=>!e.voided);
  }
  return {games,config,version,history,metrics};
}

// Only the server knows the local worker credential. Never expose the loopback port to the LAN.
export function bridge(db,env){
  setupCamera(db);
  let ack=[],connected=false,error='',closed=false;
  async function rpc(action,input={}){
    const res=await fetch('http://127.0.0.1:'+(env.VISION_PORT||8791)+'/'+action,{
      method:'POST',headers:{authorization:'Bearer '+env.VISION_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify(input),signal:AbortSignal.timeout(action==='calibrate'?30000:3000),redirect:'error'
    });
    if(res.status===400)requireValue(false,(await res.json()).error,400);
    requireValue(res.ok,'Camera service unavailable.',503);
    return action==='frame'?Buffer.from(await res.arrayBuffer()):res.json();
  }
  async function tick(){
    try{
      const batch=await rpc('sync',{ack,config:settings(db)});
      ack=[];connected=true;error='';
      for(const p of batch){
        try{ingest(db,p);ack.push(p.id)}
        catch(e){error=e.status?e.message:'Unable to commit detection.'}
      }
    }catch{connected=false;error='Camera service offline.'}
    if(!closed)setTimeout(tick,connected?200:1500).unref();
  }
  tick();
  return {close:()=>{closed=true},async handle(action,user,input){
    if(action==='dashboard')return {...dashboard(db,input.game),connected,error};
    if(action==='assign'){
      if(['shadow','review','auto'].includes(input.mode)){
        const unit=await rpc('status').catch(()=>null);
        requireValue(unit?.ready,'Connect and calibrate both cameras first.',409);
        if(input.mode==='auto')requireValue(unit.canPost&&unit.cameras.every(c=>c.online),
          'Check both cameras, synchronization and calibration approval.',409);
      }
      return assign(db,user,input);
    }
    if(action==='review'){review(db,user,input);return {ok:true}}
    if(action==='mark'){mark(db,input);return {ok:true}}
    if(action==='telemetry'){
      const sample=await rpc(action,{}).catch(()=>null);
      if(!sample?.epoch)return {};
      const c=settings(db);
      return sample.epoch===c.epoch&&input.game===c.game&&['shadow','auto','review'].includes(c.mode)?sample:{};
    }
    requireValue(['status','frame','calibrate','benchmark','restart'].includes(action),'Unknown camera action.',404);
    if(['calibrate','restart','benchmark'].includes(action)){
      requireValue(user.role==='organizer','Sign in as organizer.');
      requireValue(['stop','pause'].includes(current(db).mode),'Pause tracking before changing the device.',409);
    }
    return rpc(action,input).catch(e=>{if(e.status)throw e;requireValue(false,'Camera service unavailable.',503)});
  }};
}

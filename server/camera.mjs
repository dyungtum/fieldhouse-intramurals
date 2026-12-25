import {read,transaction,requireValue} from './store.mjs';
import {changeScore,rosterFor,scoringState,sides} from '../src/scoring.js';
import {feed,looks,playing,quick,setupPlay} from './play.mjs';

const tracking=['shadow','review','auto'];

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
    CREATE TABLE IF NOT EXISTS rejected (
      id TEXT PRIMARY KEY, reason TEXT, received INTEGER
    );
  `);
  setupPlay(db);
}

const parse=row=>row&&JSON.parse(row.config);
export function current(db){
  const c=parse(db.prepare('SELECT config FROM assignments ORDER BY rowid DESC LIMIT 1').get())||{mode:'stop'};
  // Assignments saved by an earlier version have no separate policy.
  return tracking.includes(c.mode)?{policy:c.mode,...c}:c;
}
const valid=(ok,msg)=>requireValue(ok,msg,400);
const eligible=(data,g)=>{
  const t=data.tours[g?.tour],sport=data.leagues[g?.league]?.sport||t?.sport;
  return t&&!t.archive&&t.status!=='complete'&&/^basketball$/i.test(data.sports[sport]?.name?.trim())&&
    sides.every(s=>data.teams[g[s]]?.tour===t.id)&&g.home!==g.away;
};
const matches=(data,g,c)=>eligible(data,g)&&sides.every(s=>g[s]===c[s])&&g.status==='live';
// Scorebook rules throw plain errors. Staff should see the message, not a server failure.
function score(g,command){
  try{return changeScore(g,command)}catch(e){requireValue(false,e.message,409)}
}
function numbers(data,g){
  return Object.fromEntries(sides.map(s=>[s,rosterFor(data.teams[g[s]]).map(p=>String(p.number)).filter(Boolean)]));
}
export function save(db,config){
  db.prepare('INSERT INTO assignments VALUES (?,?)').run(config.epoch,JSON.stringify(config));
  return config;
}
export function assign(db,user,input){
  const {data}=read(db),g=data.games[input.game],previous=current(db);
  const {mode,team,basket,freeThrow,colors}=input;
  valid(['stop','pause',...tracking].includes(mode),'Choose a tracking mode.');
  const stamp={epoch:crypto.randomUUID(),mode,at:Date.now(),actor:user.username};
  if(!tracking.includes(mode)){
    // Pausing is always safe, so it wins over a change another person made a moment ago.
    // A repeated tap keeps the current assignment, and nothing can pause a stopped unit.
    if(previous.mode===mode||previous.mode==='stop')return previous;
    // Quick play has nothing to resume. It lets go of the cameras.
    if(previous.quick)return save(db,{...stamp,mode:'stop'});
    const {reason,hold,...kept}=previous;
    return save(db,{...kept,...stamp});
  }
  requireValue((input.previous||null)===(previous.epoch||null),'Someone else changed tracking. Check the settings and try again.',409);
  valid(eligible(data,g)&&g.status==='live','Open this basketball game for scoring first.');
  valid([...sides,'unknown'].includes(team)&&['left','right'].includes(basket),'Choose the attacking team and basket.');
  valid(mode!=='auto'||sides.includes(team),'Choose the attacking team before posting shots.');
  valid(sides.every(s=>/^#[0-9a-f]{6}$/i.test(colors?.[s])),'Choose uniform colors.');
  // Keep only named fields. The policy outlives a pause so resuming never changes how shots are handled.
  return save(db,{...stamp,policy:mode,game:g.id,home:g.home,away:g.away,team,basket,
    colors:{home:colors.home,away:colors.away},freeThrow:freeThrow===true,period:scoringState(g).period});
}

export function settings(db){
  const c=current(db);
  if(!tracking.includes(c.mode))return c;
  if(c.quick)return playing(db,c)?{...c,looks:looks(db,c)}:{...c,mode:'stop',reason:'Quick play ended.'};
  const {data}=read(db),g=data.games[c.game];
  const held=(hold,reason)=>({...c,mode:'pause',hold,reason});
  if(!eligible(data,g)||sides.some(s=>g[s]!==c[s]))return held('matchup','The matchup changed. Choose the game again.');
  if(g.status!=='live')return held('status','The game is not open for scoring.');
  if(scoringState(g).period!==c.period)return held('period','The period changed. Confirm the attacking team.');
  return {...c,rosters:numbers(data,g),revision:scoringState(g).audit.length};
}

// Make an automatic pause stick. Without this, a period correction or a reopened game
// would restart scoring with nobody confirming who attacks the monitored basket.
export function hold(db){
  const state=settings(db);
  if(state.quick&&state.mode==='stop')return save(db,{epoch:crypto.randomUUID(),mode:'stop',at:Date.now(),actor:''});
  if(state.mode==='pause'&&tracking.includes(current(db).mode))
    return save(db,{...state,epoch:crypto.randomUUID(),at:Date.now(),actor:''});
  return state;
}

// A unit left running overnight must not resume an old game when it powers up.
export function expire(db,now=Date.now()){
  const c=current(db);
  if(c.quick&&!(now-c.at<6*3600000))return save(db,{epoch:crypto.randomUUID(),mode:'stop',at:now,actor:''});
  if(tracking.includes(c.mode)&&!(now-c.at<6*3600000))
    save(db,{...c,epoch:crypto.randomUUID(),mode:'pause',at:now,actor:'',hold:'restart',
      reason:'The unit restarted long after this game was set up. Confirm the game.'});
}

// Undoing a shot and recording it again needs a second play, so later attempts are numbered.
const plays=(g,id)=>scoringState(g).audit.filter(a=>a.type==='shot'&&(a.commandId===id||String(a.commandId).startsWith(id+'.')));
function post(data,c,p,actor){
  const g=data.games[c.game];
  requireValue(matches(data,g,c),'Check the matchup and reopen the game before reviewing.',409);
  valid(sides.includes(p.team)&&[1,2,3].includes(p.points)&&typeof p.made==='boolean','Choose a team, value and outcome.');
  const roster=rosterFor(data.teams[g[p.team]]).filter(x=>p.jersey&&String(x.number)===p.jersey);
  const shooter=roster.length===1?roster[0]:null;
  // An automatic retry keeps its original ID, so the scorebook ignores a repeat.
  const id='vision-'+p.id,earlier=actor==='camera'?0:plays(g,id).length;
  data.games[g.id]=score(g,{id:id+(earlier?'.'+(earlier+1):''),actor,at:new Date(p.captured).toISOString(),source:'camera',
    type:'shot',period:c.period,side:p.team,value:p.points,made:p.made,spot:p.spot,
    trace:p.trace,sector:p.sector,contact:p.contact,court:p.court,basket:c.basket,
    playerId:shooter?.id??null,playerName:shooter?.name||'',jersey:shooter?.number||''});
}

const assignment=(db,epoch)=>parse(db.prepare('SELECT config FROM assignments WHERE epoch=?').get(epoch));
export function ingest(db,p){
  valid(typeof p?.id==='string'&&/^[a-f0-9-]{32,36}$/.test(p.id),'Invalid detection ID.');
  const old=db.prepare('SELECT decision FROM detections WHERE id=?').get(p.id);
  if(old)return old.decision;
  const c=assignment(db,typeof p.epoch==='string'?p.epoch:'');
  valid(c,'This detection belongs to an unknown tracking session.');
  valid(tracking.includes(c.mode)&&Number.isSafeInteger(p.captured)&&
    Number.isFinite(p.confidence)&&p.confidence>=0&&p.confidence<=1,'Invalid detection.');
  valid(!p.spot||Number.isFinite(p.spot.x)&&Number.isFinite(p.spot.y)&&p.spot.x>=0&&p.spot.x<=94&&p.spot.y>=0&&p.spot.y<=50,'Invalid location.');
  valid(JSON.stringify(p).length<60000,'Detection too large.');
  if(c.quick)return feed(db,c,p);
  const now=Date.now(),state=settings(db);
  const recent=db.prepare('SELECT 1 FROM detections WHERE game=? AND captured BETWEEN ? AND ?').get(c.game,p.captured-1400,p.captured+1400);
  // The first failed check tells the reviewer what to look for.
  let why=c.mode!=='auto'?'':state.epoch!==c.epoch||state.mode!=='auto'||!(p.captured>=c.at)?'settings':
    !(now>=p.captured&&now-p.captured<2500)?'late':p.revision!==state.revision?'scorebook':recent?'close':
    p.verified===true&&p.confidence>=0.9&&p.team===c.team&&sides.includes(c.team)&&typeof p.made==='boolean'&&
      (c.freeThrow?p.points===1:[2,3].includes(p.points))?null:'uncertain';
  const record=decision=>{
    db.prepare('INSERT INTO detections VALUES (?,?,?,?,?,?,?,?)')
      .run(p.id,c.game,c.epoch,p.captured,JSON.stringify({...p,why:why||''}),decision,'device',now);
    return decision;
  };
  if(c.mode==='shadow')return record('shadow');
  if(why===null)try{
    // A receipt and its official shot must survive a crash together.
    return transaction(db,data=>{post(data,c,p,'camera');return record('posted')});
  }catch(e){
    if(!e.status)throw e;
    why='uncertain';
  }
  return record('review');
}

export function review(db,user,input){
  const row=db.prepare("SELECT * FROM detections WHERE id=? AND decision='review'").get(String(input.id));
  requireValue(row,'This shot is no longer waiting for review.',409);
  const c=assignment(db,row.epoch),p=JSON.parse(row.payload);
  const finish=decision=>db.prepare('UPDATE detections SET decision=?,actor=?,decided=? WHERE id=?')
    .run(decision,user.username,Date.now(),p.id);
  if(input.dismiss)return finish('dismissed');
  transaction(db,(data,version)=>{
    // Compare this game's book only. Ticket scans and other courts also change the shared version.
    const g=data.games[c.game];
    requireValue(input.revision===undefined?version===input.version:g&&input.revision===scoringState(g).audit.length,
      'The scorebook changed. Check that this shot was not already entered, then record it.',409);
    post(data,c,{...p,team:input.team,points:input.points,made:input.made,jersey:input.jersey},user.username);
    finish('accepted');
  });
}

// Put a decided shot back in the queue. An official play is voided, never deleted.
export function undo(db,user,input){
  const row=db.prepare("SELECT * FROM detections WHERE id=? AND decision IN ('posted','accepted','dismissed')").get(String(input.id));
  requireValue(row,'This shot is already back in review.',409);
  const reopen=()=>db.prepare("UPDATE detections SET decision='review',actor=?,decided=? WHERE id=?").run(user.username,Date.now(),row.id);
  if(row.decision==='dismissed')return reopen();
  transaction(db,data=>{
    const g=data.games[row.game],id=g&&plays(g,'vision-'+row.id).at(-1)?.commandId;
    const play=g&&scoringState(g).events.find(e=>e.id===id);
    requireValue(play&&!play.voided&&!play.version,'This play was changed in the scorebook. Correct it there.',409);
    data.games[g.id]=score(g,{id:crypto.randomUUID(),type:'void',eventId:id,version:play.version,
      actor:user.username,at:new Date().toISOString()});
    reopen();
  });
}

export function mark(db,input){
  const c=settings(db);
  valid(c.mode==='shadow'&&input.epoch===c.epoch&&typeof input.made==='boolean','Start a comparison session first.');
  const id=crypto.randomUUID();
  db.prepare('INSERT INTO truth VALUES (?,?,?,?)').run(id,c.epoch,Date.now(),
    JSON.stringify({made:input.made,jersey:String(input.jersey||'').slice(0,2),team:c.team}));
  return {id};
}
export function unmark(db,input){
  const {changes}=db.prepare('DELETE FROM truth WHERE id=? AND epoch=?').run(String(input.id),current(db).epoch||'');
  requireValue(changes,'This mark was already removed.',409);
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

// A hand entry close to a detection is often the same shot. Show it on the closest
// detection it fits, and leave the decision to the reviewer.
function nearby(entries,shots){
  const found=new Map();
  for(const e of entries){
    const gap=p=>Math.abs(Date.parse(e.at)-p.captured);
    const [p]=shots.filter(p=>gap(p)<15000&&(!sides.includes(p.team)||p.team===e.side)&&
      (!p.jersey||!e.jersey||p.jersey===String(e.jersey))&&(p.decision==='review'||!!p.made===e.made)).sort((a,b)=>gap(a)-gap(b));
    if(p)found.set(p.id,{side:e.side,jersey:e.jersey,value:e.value,made:e.made,after:Math.round((Date.parse(e.at)-p.captured)/1000)});
  }
  return found;
}
export function dashboard(db,game){
  const {data,version}=read(db),config=settings(db);
  const games=Object.values(data.games).filter(g=>eligible(data,g)).map(g=>({
    id:g.id,tour:data.tours[g.tour].name,when:g.when,location:g.location,status:g.status,period:scoringState(g).period,
    home:data.teams[g.home].name,away:data.teams[g.away].name,score:[g.hs||0,g.as||0],
    revision:scoringState(g).audit.length,rosters:numbers(data,g)
  }));
  const id=typeof game==='string'&&game||config.game||'';
  const rows=db.prepare(`SELECT * FROM detections WHERE game=? AND
    (decision='review' OR id IN (SELECT id FROM detections WHERE game=? ORDER BY captured DESC LIMIT 40))
    ORDER BY captured DESC`).all(id,id);
  const book=data.games[id]?scoringState(data.games[id]):{events:[],audit:[]};
  const manual=book.events.filter(e=>e.type==='shot'&&!e.voided&&e.source!=='camera');
  const history=rows.map(r=>{
    // The list needs the call, not up to 96 ball samples per row on every poll.
    const {trace,contact,court,...p}=JSON.parse(r.payload);
    const uid=['posted','accepted'].includes(r.decision)&&plays(data.games[id],'vision-'+r.id).at(-1)?.commandId;
    const play=uid&&book.events.find(e=>e.id===uid);
    return {...p,...(play&&{team:play.side,points:play.value,made:play.made,jersey:play.jersey}),
      decision:r.decision,actor:r.actor,decided:r.decided,period:assignment(db,r.epoch).period,
      changed:play?play.voided?'removed':play.version?'edited':'':'',
      latency:r.decision==='posted'?r.decided-r.captured:null};
  });
  for(const decided of [false,true]){
    const near=nearby(manual,history.filter(p=>decided?['posted','accepted'].includes(p.decision)&&!p.changed:p.decision==='review'));
    for(const [uid,entry] of near)history.find(p=>p.id===uid).near=entry;
  }
  const latest=where=>db.prepare(`SELECT config FROM assignments WHERE json_extract(config,'$.game')=? AND ${where} ORDER BY rowid DESC LIMIT 1`).get(id);
  const last=parse(latest("json_extract(config,'$.mode')='shadow'"));
  let metrics;
  if(last){
    const list=table=>db.prepare('SELECT captured,payload FROM '+table+' WHERE epoch=? ORDER BY captured').all(last.epoch)
      .map(r=>({...JSON.parse(r.payload),captured:r.captured}));
    metrics=compare(list('truth'),list('detections'));
  }
  const selected=games.find(g=>g.id===id);
  if(selected){
    const game=data.games[id];
    selected.clubs={home:game.home,away:game.away};
    selected.opening=book.opening;
    selected.plays=book.events.filter(e=>!e.voided);
    selected.players=Object.fromEntries(sides.map(s=>[s,rosterFor(data.teams[game[s]]).map(p=>({number:String(p.number||''),name:p.name}))]));
  }
  const rejected=db.prepare('SELECT COUNT(*) AS count,MAX(received) AS at FROM rejected').get();
  // The last setup for this game brings back its colors after a stop or a page reload.
  return {games,config,version,history,metrics,setup:parse(latest('1')),rejected,now:Date.now()};
}

// Only the server knows the local worker credential. Never expose the loopback port to the LAN.
export function bridge(db,env){
  setupCamera(db);
  let ack=[],connected=false,error='',closed=false;
  expire(db);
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
      const batch=await rpc('sync',{ack,config:hold(db)});
      if(closed)return;
      ack=[];connected=true;error='';
      for(const p of batch){
        try{ingest(db,p);ack.push(p.id)}
        catch(e){
          error=e.status?e.message:'Unable to commit detection.';
          // Invalid input can never succeed. Note it and let it go, or 25 bad rows
          // at the head of the outbox would block every shot behind them.
          if(e.status===400&&typeof p?.id==='string'){
            db.prepare('INSERT OR IGNORE INTO rejected VALUES (?,?,?)').run(p.id.slice(0,80),e.message,Date.now());
            ack.push(p.id);
          }
        }
      }
    }catch{connected=false;error='Camera service offline.'}
    if(!closed)setTimeout(tick,connected?200:1500).unref();
  }
  tick();
  // Reads setup codes held up to the cameras. No picture leaves the camera service.
  // Everyone waiting shares one look, so no browser can crowd out another.
  let looking;
  const scan=()=>looking??=rpc('scan').finally(()=>{looking=null}).catch(e=>{if(e.status)throw e;requireValue(false,'The cameras are not answering. Check that the unit has finished starting.',503)});
  // Proofs from the Wi-Fi codes this unit joined with. A unit that never needed one has none.
  const shown=()=>rpc('shown').then(r=>r.proofs||[]).catch(()=>[]);
  return {close:()=>{closed=true},scan,shown,play:(action,user,input)=>quick(db,rpc,action,user,input,connected),async handle(action,user,input){
    if(action==='dashboard'){
      hold(db);
      return {...dashboard(db,input.game),connected,error};
    }
    if(action==='assign'){
      if(tracking.includes(input.mode)){
        const unit=await rpc('status').catch(()=>null);
        requireValue(unit?.ready,'Connect and line up the cameras first.',409);
        if(input.mode==='auto')requireValue(unit.canPost&&unit.cameras.every(c=>c.online),
          'Check both cameras, synchronization and calibration approval.',409);
      }
      hold(db);
      return assign(db,user,input);
    }
    if(action==='review'){review(db,user,input);return {ok:true}}
    if(action==='undo'){undo(db,user,input);return {ok:true}}
    if(action==='mark')return mark(db,input);
    if(action==='unmark'){unmark(db,input);return {ok:true}}
    if(action==='telemetry'){
      const sample=await rpc(action,{}).catch(()=>null);
      if(!sample?.epoch)return {};
      const c=settings(db);
      return sample.epoch===c.epoch&&input.game===c.game&&tracking.includes(c.mode)?sample:{};
    }
    requireValue(['status','frame','calibrate','benchmark','restart'].includes(action),'Unknown camera action.',404);
    if(['calibrate','restart','benchmark'].includes(action)){
      requireValue(user.role==='organizer','Only an organizer can change the device.');
      requireValue(input.action==='progress'||!tracking.includes(hold(db).mode),'Pause tracking before changing the device.',409);
    }
    if(action==='calibrate')valid(['auto','progress','height','hint','sample','clear','lens','pose','preview','save','load','delete'].includes(input.action),'Unknown calibration step.');
    if(action==='frame'||input.i!==undefined)valid([0,1].includes(input.i),'Choose camera 1 or 2.');
    return rpc(action,input).catch(e=>{if(e.status)throw e;requireValue(false,'Camera service unavailable.',503)});
  }};
}

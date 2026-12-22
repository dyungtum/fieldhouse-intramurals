// Run from the repository root. Every mutation is isolated in a disposable SQLite database.
// The clock advances between possessions so duplicate protection uses game-like spacing.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {readFileSync,writeFileSync} from 'node:fs';
import {openDatabase} from '../server/accounts.mjs';
import {transaction,read,snapshot} from '../server/store.mjs';
import {setupCamera,assign,settings,ingest,review} from '../server/camera.mjs';
import {changeScore,rosterFor,scoreFor} from '../src/scoring.js';

const db=openDatabase(':memory:');
setupCamera(db);
const user={role:'scorekeeper',username:'practice'};
const fixture=JSON.parse(readFileSync('data/prototype.json')).collections;
const sides=['home','away'], id='demo-pool-second';
const teams=sides.map(s=>fixture.games[id][s]);
const roster=teams.map(team=>rosterFor({...fixture.teams[team],id:team}));
const start=Date.UTC(2026,0,10,20);
let now=start;
const wall=Date.now;
Date.now=()=>now;
transaction(db,d=>{
  d.sports.b={name:'Basketball'};
  d.tours.cup={id:'cup',name:'Winter Invitational',sport:'b'};
  for(const team of teams)d.teams[team]={...fixture.teams[team],tour:'cup',id:team};
  d.games[id]={id,tour:'cup',home:teams[0],away:teams[1],status:'live',hs:0,as:0,
    scoring:{opening:{home:0,away:0},period:1,events:[],audit:[]}};
});
const game=()=>read(db).data.games[id];
let serial=0;
const score=cmd=>transaction(db,d=>{d.games[id]=changeScore(d.games[id],{
  id:'book-'+(++serial),actor:'practice',at:new Date(now).toISOString(),period:d.games[id].scoring.period,...cmd})});
const player=(side,number)=>{
  const person=roster[sides.indexOf(side)].find(p=>p.number===String(number));
  return {playerName:person.name,playerId:person.id,jersey:person.number};
};
const worker=spawn(process.env.PYTHON||'python',['tests/showcase.py'],{stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:worker.stdout})[Symbol.asyncIterator]();
const scenes=[];
let raw,frames=0,paired=0,duplicates=0,reviews=0,automatic=0;
const totals=()=>[game().hs,game().as];
const push=(clock,title,caption,extra={})=>{
  const g=game(),events=g.scoring.events;
  const event=events.at(-1);
  const item={q:g.scoring.period,clock,title,caption,score:totals(),...extra};
  if(event&&event.version!==0&&extra.corrected)item.credit=player(event.side,event.jersey);
  else if(event&&extra.add){
    const {id,type,side,playerName,playerId,jersey,value,made,spot,sector,contact,basket,court}=event;
    item.play={id,type,side,playerName,playerId,jersey,value,made,spot,sector,contact,basket,court};
  }
  // The scorer records these stats. The camera does not infer them.
  const manual={'5:42':['home',21,'assist'],'3:38':['home',33,'rebound'],
    '0:12':['away',8,'assist'],'4:20':['away',24,'rebound'],'5:31':['away',11,'assist'],
    '3:04':['away',35,'rebound'],'0:06':['home',12,'assist'],'5:27':['home',4,'rebound'],
    '0:02':['away',24,'assist']}[clock];
  if(manual&&item.play){
    const [side,number,stat]=manual;
    score({type:'stat',side,stat,...player(side,number),source:'scorekeeper'});
    const row=game().scoring.events.at(-1);
    item.stat={side,type:row.type,playerName:row.playerName,playerId:row.playerId,jersey:row.jersey};
  }
  scenes.push(item);
  now+=8000;
};
function quarter(n){
  if(n>1){
    score({type:'period',period:n});
    assert.equal(settings(db).mode,'pause');
  }
  const old=settings(db);
  assign(db,user,{game:id,mode:'auto',team:n<3?'home':'away',basket:'right',
    colors:{home:'#2262e9',away:'#db334d'},previous:old.epoch});
}
function other(clock,num,value,spot){
  const side=settings(db).team==='home'?'away':'home';
  const p=player(side,num);
  score({type:'shot',source:'scorekeeper',side,...p,spot:{x:spot[0],y:spot[1]},made:true,value});
  push(clock,p.playerName+' scores '+value,'The scorekeeper records the opposite basket. Both ends share one scorebook.',{kind:'Manual',add:true});
}
async function camera(clock,kind,num,title,caption,options={}){
  const current=settings(db);
  const team=current.team;
  if(current.freeThrow!==(kind==='stripe'))
    assign(db,user,{...current,previous:current.epoch,freeThrow:kind==='stripe'});
  const config=settings(db);
  config.rosters[team]=[String(num),...config.rosters[team].filter(n=>n!==String(num))];
  worker.stdin.write(JSON.stringify({config,case:kind,phase:(scenes.length%8)/8})+'\n');
  const result=await lines.next();
  assert.ok(!result.done,'Simulation stopped');
  const response=JSON.parse(result.value);
  frames+=response.frames;paired+=response.stereo;
  const before=totals();
  const evidence={paired:response.stereo,frames:response.frames};
  if(['blocked','pass','rebound'].includes(kind)){
    assert.equal(response.events.length,0);
    push(clock,title,caption,{kind:'No score',sample:response.sample,side:team,num,...evidence});
    return;
  }
  assert.equal(response.events.length,1,kind);
  raw={...response.events[0],captured:now,id:(scenes.length+1).toString(16).padStart(32,'0')};
  assert.equal(raw.team,team);
  assert.equal(raw.jersey,kind==='unassigned'?null:String(num));
  if(['left','right','front','back'].includes(kind))assert.equal(raw.sector,kind);
  const status=ingest(db,raw);
  if(status==='review'){
    reviews++;
    assert.deepEqual(totals(),before);
    push(clock,'Held for review',options.review||'The outcome needs a scorekeeper. The score stays put.',{
      kind:'Review',sample:response.sample,side:team,num,...evidence});
    review(db,user,{id:raw.id,version:read(db).version,team,jersey:raw.jersey,
      points:options.points||raw.points,made:options.made??raw.made});
  }else{
    assert.equal(status,'posted');
    assert.ok(!options.review,'Expected a review for '+kind);
    automatic++;
  }
  const shot=game().scoring.events.at(-1);
  assert.equal(shot.made,!['front','back','left','right','miss'].includes(kind));
  assert.equal(shot.value,kind==='stripe'?1:kind==='three'?3:2);
  const after=totals();
  ingest(db,raw);duplicates++;
  assert.deepEqual(totals(),after);
  push(clock,title,caption,{kind:status==='review'?'Confirmed':'Camera',sample:shot.trace||response.sample,add:true,...evidence});
}
try{
  quarter(1);
  await camera('5:42','three',12,'Ellis opens from deep','Two cameras see one shot. The measured release is beyond the arc. Three points go to #12.');
  other('4:50',8,2,[12,19]);
  await camera('3:38','front',4,'Short off the front','The ball changes direction near the front of the ring. A miss counts toward attempts.');
  await camera('2:58','pass',21,'Pass across the lane','The ball stays below the rim. No attempt is added.');
  await camera('1:23','unassigned',4,'Basket without a number','Two points count for Lakeside. The shooter is still unassigned.');
  const shot=game().scoring.events.at(-1);
  assert.equal(shot.playerId,null);
  score({type:'correct',eventId:shot.id,version:0,side:'home',...player('home',4),made:true,value:2});
  ingest(db,raw);duplicates++;
  assert.equal(game().scoring.events.at(-1).jersey,'4');
  push('1:23','Credit goes to Jordan Vale','The scorer assigns #4. A retry of the original detection leaves the correction and score intact.',{kind:'Correction',corrected:true});
  other('0:12',11,3,[26,39]);
  assert.deepEqual(totals(),[5,5]);
  quarter(2);
  await camera('5:15','stripe',21,'Reed at the stripe','Free throw mode is on. One point counts for the make.');
  await camera('4:20','left',12,'Off the left rim','The scorer confirms a miss. The left-side marker is an estimate from the change in direction.');
  other('2:45',24,2,[15,31]);
  await camera('1:31','boundary',33,'Two for Devin Park','The scorer confirms a two. The shot appears on the chart.',{points:2,review:'The release is too close to the line to decide the value. The scorer checks the feet.'});
  await camera('0:24','blocked',12,'Both views blocked','The ball disappears at the hoop. No automatic score is awarded. The scorer watches for a missed play.');
  assert.deepEqual(totals(),[8,7]);
  quarter(3);
  push('6:00','Teams switch ends','Period changes pause tracking. The scorer confirms Summit now attacks the monitored basket.',{kind:'Halftime'});
  await camera('5:31','three',8,'Chen takes the lead','Summit now attacks the right basket. The same unit credits #8 for three.');
  other('4:19',4,2,[17,16]);
  await camera('3:04','back',24,'Long off the back','Three observations before contact and three after can resolve a bounce between frames.');
  await camera('1:54','single',11,'The scorer confirms two','One official basket is recorded after review.',{made:true,points:2,review:'One view is missing near the rim. A single camera cannot verify a score.'});
  other('0:06',21,3,[24,10]);
  assert.deepEqual(totals(),[13,12]);
  quarter(4);
  await camera('5:27','right',35,'Lane catches the right rim','A measured deflection and exit outside the basket indicate a miss.');
  other('4:09',33,2,[9,29]);
  await camera('2:50','two',24,'Hayes cuts the lead to one','Both views agree on the ball crossing the rim and clearing the net.');
  await camera('1:13','stripe',11,'All square','Grant ties it with a free throw. The scorekeeper switches back to field goals.');
  other('0:17',12,2,[20,34]);
  await camera('0:02','three',8,'Chen wins it from three','One shot, two views, one point of separation. The final shot is credited to #8.');
  assert.deepEqual(totals(),[17,18]);
  score({type:'status',status:'final'});
  assert.equal(settings(db).mode,'pause');
  assert.equal(snapshot(db,{}).data.games[id].scoring,undefined);
  push('0:00','Summit takes the final','Select any play to replay it, or open the shot chart and box score.',{kind:'Final'});
  const plays=game().scoring.events.filter(e=>e.type==='shot').length;
  const result={frames,paired,automatic,reviews,duplicates,score:totals(),plays};
  assert.equal(plays,20);
  assert.equal(game().scoring.events.length-plays,9);
  assert.deepEqual(scoreFor(game().scoring),{home:17,away:18});
  if(process.argv[2])writeFileSync(process.argv[2],'export default '+JSON.stringify({result,scenes})+';\n');
  console.log(JSON.stringify(result));
}finally{
  worker.stdin.end();db.close();Date.now=wall;
  if(worker.exitCode===null)await once(worker,'exit');
}

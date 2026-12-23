// The rules of Quick play: shoot around, free throws, a pickup game and a mini tournament.
// The browser and the court unit run this same file, so a shot counts the same way in both places.
// A session is a plain list of shots. Every number on the screen is worked out from that list.
import {COURT,shotExtras} from './scoring.js';

export const kinds={
  shoot:{name:'Shoot around',icon:'court'},free:{name:'Free throws',icon:'rim'},
  game:{name:'Pickup game',icon:'people'},cup:{name:'Mini tournament',icon:'trophy'},
};
export const sides=['home','away'];
const need=(ok,message)=>{if(!ok)throw Error(message)};
const cleanName=(value,fallback)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,24)||fallback;
const pick=(value,list,fallback)=>list.includes(value)?value:fallback;

/* ---------- starting ---------- */
export function create({id,kind,at,by='',players=[],goal,teams=[],size,to,byTwo=false,values,format,shirts=null}){
  need(Object.hasOwn(kinds,kind)&&id&&at,'Choose what to play.');
  const s={id:String(id),kind,at,by,ended:null,version:1,shots:[]};
  if(kind==='shoot'||kind==='free'){
    const names=players.length?players.slice(0,8):['You'];
    s.players=names.map((name,i)=>({id:'p'+(i+1),name:cleanName(name,'Player '+(i+1))}));
    s.turn='p1';
    if(kind==='free')s.goal=pick(goal,[0,5,10,25,50,100],10);
    return s;
  }
  const cup=kind==='cup',list=teams.slice(0,8);
  while(list.length<(cup?3:2))list.push('');
  s.teams=(cup?list:list.slice(0,2)).map((name,i)=>({id:'t'+(i+1),name:cleanName(name,cup?'Team '+(i+1):['Blue','Red'][i])}));
  Object.assign(s,{size:pick(size,[1,2,3,4,5],2),to:pick(to,[7,11,15,21],11),byTwo:byTwo===true,
    values:values?.[0]===2?[2,3]:[1,2],shirts:shirts&&sides.every(k=>/^#[0-9a-f]{6}$/i.test(shirts[k]))?{home:shirts.home,away:shirts.away}:null});
  if(cup){s.format=pick(format,['knockout','everyone'],'knockout');s.games=(s.format==='everyone'?everyone:knockout)(s.teams.map(t=>t.id));s.now=null}
  else{s.games=[{id:'g1',home:'t1',away:'t2'}];s.now='g1'}
  return s;
}
// What a person picked, so "Play again" starts the same thing.
export function settings(s){
  const {kind,goal,size,to,byTwo,values,format,shirts}=s;
  return {kind,goal,size,to,byTwo,values,format,shirts,players:s.players?.map(p=>p.name),teams:s.teams?.map(t=>t.name)};
}
function everyone(ids){
  const list=ids.length%2?[...ids,null]:[...ids],n=list.length,games=[];
  for(let round=1;round<n;round++){
    for(let i=0;i<n/2;i++){
      const pair=[list[i],list[n-1-i]];
      if(pair[0]&&pair[1])games.push({id:'g'+(games.length+1),round,home:pair[round%2],away:pair[1-round%2]});
    }
    list.splice(1,0,list.pop());
  }
  return games;
}
// The first names on the list get the byes. A side is a team, or the winner of an earlier game.
function knockout(ids){
  let size=2;
  while(size<ids.length)size*=2;
  let order=[1];
  while(order.length<size)order=order.flatMap(n=>[n,order.length*2+1-n]);
  let slots=order.map(n=>ids[n-1]||null),round=1;
  const games=[];
  while(slots.length>1){
    const next=[];
    for(let i=0;i<slots.length;i+=2){
      const [a,b]=[slots[i],slots[i+1]];
      if(!a||!b){next.push(a||b);continue}
      const g={id:'g'+(games.length+1),round,left:slots.length/2,home:a,away:b};
      games.push(g);next.push({winner:g.id});
    }
    slots=next;round++;
  }
  return games;
}

/* ---------- reading ---------- */
export const counted=s=>s.shots.filter(e=>!e.removed);
const isGame=s=>!!s.games;
// A camera shot that a person still has to settle.
export const unsettled=(s,e)=>!e.removed&&(e.made===null||isGame(s)&&e.made&&(!e.side||!e.value));
export const waiting=s=>s.shots.filter(e=>unsettled(s,e));
export const settled=s=>s.shots.filter(e=>!e.removed&&!unsettled(s,e));
export function tally(shots){
  let makes=0,streak=0,best=0;
  for(const e of shots){if(e.made){makes++;best=Math.max(best,++streak)}else streak=0}
  return {makes,attempts:shots.length,streak,best,pct:shots.length?Math.round(100*makes/shots.length):null};
}
export const mine=(s,by)=>settled(s).filter(e=>e.by===by);
export const team=(s,id)=>s.teams.find(t=>t.id===id);
export function sideOf(s,ref){return typeof ref==='string'?ref:ref?winner(s,s.games.find(g=>g.id===ref.winner)):null}
export function score(s,g){
  const total={home:0,away:0};
  for(const e of settled(s))if(e.game===g.id&&e.made)total[e.side]+=e.value;
  return total;
}
export function winner(s,g){
  const {home,away}=score(s,g),lead=Math.abs(home-away);
  return Math.max(home,away)>=s.to&&lead>=(s.byTwo?2:1)?sideOf(s,home>away?g.home:g.away):null;
}
export const current=s=>s.games?.find(g=>g.id===s.now)||null;
export const upNext=s=>s.games.find(g=>!winner(s,g)&&sideOf(s,g.home)&&sideOf(s,g.away))||null;
export function standings(s){
  const rows=new Map(s.teams.map((t,i)=>[t.id,{...t,seed:i,wins:0,losses:0,points:0,against:0}]));
  const beat=new Set();
  for(const g of s.games){
    const won=winner(s,g);
    if(!won)continue;
    const total=score(s,g);
    for(const [side,other] of [sides,[...sides].reverse()]){
      const id=sideOf(s,g[side]),row=rows.get(id);
      row.points+=total[side];row.against+=total[other];
      if(id===won){row.wins++;beat.add(id+'>'+sideOf(s,g[other]))}else row.losses++;
    }
  }
  const list=[...rows.values()];
  // Two level teams: the one that won their game. More than two: point difference.
  const level=wins=>list.filter(r=>r.wins===wins).length;
  return list.sort((a,b)=>b.wins-a.wins||(level(a.wins)===2?beat.has(b.id+'>'+a.id)-beat.has(a.id+'>'+b.id):0)||
    (b.points-b.against)-(a.points-a.against)||b.points-a.points||a.seed-b.seed);
}
export function champion(s){
  if(s.kind!=='cup'||s.games.some(g=>!winner(s,g)))return null;
  return s.format==='knockout'?winner(s,s.games.at(-1)):standings(s)[0].id;
}
export const roundName=g=>g.left===1?'Final':g.left===2?'Semifinal':g.left===4?'Quarterfinal':'Round '+g.round;
// Nothing left to play. A person can still undo the last shot.
export function over(s){
  if(s.kind==='free')return s.goal>0&&s.players.every(p=>mine(s,p.id).length>=s.goal);
  if(s.kind==='game')return !!winner(s,s.games[0]);
  return s.kind==='cup'&&!!champion(s);
}
export const open=s=>!s.ended&&!over(s)&&(!isGame(s)||!!current(s)&&!winner(s,current(s)));
export function summary(s){
  if(s.kind==='game'){const g=s.games[0],t=score(s,g);return `${team(s,'t1').name} ${t.home}, ${team(s,'t2').name} ${t.away}`}
  if(s.kind==='cup'){const won=champion(s);return won?team(s,won).name+' won':`${s.games.filter(g=>winner(s,g)).length} of ${s.games.length} games played`}
  if(s.players.length>1)return s.players.map(p=>{const t=tally(mine(s,p.id));return `${p.name} ${t.makes}/${t.attempts}`}).join(', ');
  const t=tally(settled(s));
  return t.attempts?`${t.makes} of ${t.attempts}, ${t.pct}%`:'No shots yet';
}

/* ---------- the floor ---------- */
export function range(spot,c){
  const far=spot.x>COURT.length/2,x=(far?COURT.length-spot.x:spot.x)*c.length/COURT.length,across=Math.abs(spot.y-COURT.width/2)*c.width/COURT.width;
  return {feet:Math.hypot(x-c.rim,across),across,deep:Math.max(x-c.rim,0)};
}
export function valueAt(spot,c){
  if(!c.arc)return 2;
  const {across,deep}=range(spot,c);
  return Math.hypot(deep,across)>c.arc||across>c.corner?3:2;
}
export function zone(e,c){
  if(e.value===1)return 'Free throws';
  if(!e.spot)return null;
  const {feet}=range(e.spot,e.court||c);
  return valueAt(e.spot,e.court||c)===3?'Threes':feet<6?'At the rim':feet<15?'Short range':'Long twos';
}

/* ---------- changing ---------- */
export function change(session,cmd){
  const s={...session,shots:[...session.shots]};
  const find=()=>{const i=s.shots.findIndex(e=>e.id===cmd.shot);need(i>=0,'That shot is no longer here.');return i};
  const done=()=>({...s,version:session.version+1});
  switch(cmd.type){
    case 'shot':{
      // The same shot sent twice counts once.
      if(s.shots.some(e=>e.id===cmd.id))return session;
      need(cmd.id&&cmd.at&&(typeof cmd.made==='boolean'||cmd.made===null),'Choose made or missed.');
      need(!s.ended,'This session has ended.');
      need(open(session),isGame(s)?'Start the next game first.':'Every shot is taken. Start again to keep shooting.');
      const camera=cmd.source==='camera'||cmd.source==='demo';
      const e={id:String(cmd.id),at:cmd.at,made:cmd.made,source:camera?cmd.source:'hand',
        ...shotExtras({...cmd,type:'shot',source:camera?'camera':undefined}),...(camera&&typeof cmd.guess==='boolean'?{guess:cmd.guess}:{})};
      e.source=camera?cmd.source:'hand';
      if(isGame(s)){
        e.game=s.now;e.side=pick(cmd.side,sides,null);
        // In a game the line decides between the two values. A shot near it is left for a person.
        e.value=pick(cmd.value,s.values,null);
      }else{
        e.by=s.players.some(p=>p.id===cmd.by)?cmd.by:s.turn;
        e.value=s.kind==='free'?1:pick(cmd.value,[2,3],2);
      }
      need(camera||!unsettled(s,e),'Choose who scored.');
      s.shots.push(e);
      return turn(done());
    }
    case 'settle':{
      const i=find(),e={...s.shots[i]};
      if(cmd.made!==undefined){need(typeof cmd.made==='boolean','Choose made or missed.');e.made=cmd.made}
      if(isGame(s)){
        if(cmd.side!==undefined)e.side=pick(cmd.side,sides,null);
        if(cmd.value!==undefined)e.value=pick(cmd.value,s.values,null);
        need(!e.made||e.side&&e.value,'Choose who scored.');
      }else if(cmd.by!==undefined){need(s.players.some(p=>p.id===cmd.by),'Choose a player.');e.by=cmd.by}
      if(s.kind==='shoot'&&cmd.value!==undefined)e.value=pick(cmd.value,[2,3],e.value);
      e.fixed=true;s.shots[i]=e;
      return turn(done());
    }
    case 'remove':{
      const i=find();
      s.shots[i]={...s.shots[i],removed:cmd.on!==false};
      // Undo gives the ball back to whoever took that shot.
      if(s.players&&i===s.shots.length-1)s.turn=s.shots[i].by;
      const g=s.games?.find(g=>g.id===s.shots[i].game);
      // Taking back the winning basket opens that game again, unless a later one already used its result.
      if(g&&s.now!==g.id&&!winner(s,g)){need(!s.shots.some(e=>!e.removed&&s.games.findIndex(x=>x.id===e.game)>s.games.indexOf(g)),'A later game has started. Undo its shots first.');s.now=g.id}
      return turn(done());
    }
    case 'turn':need(s.players?.some(p=>p.id===cmd.by),'Choose a player.');s.turn=cmd.by;return done();
    case 'player':{
      need(s.players&&s.players.length<8,'Up to 8 people can shoot together.');
      const next='p'+(s.players.length+1);
      s.players=[...s.players,{id:next,name:cleanName(cmd.name,'Player '+next.slice(1))}];
      if(s.kind==='shoot'||mine(s,s.turn).length>=s.goal&&s.goal)s.turn=next;
      return done();
    }
    case 'rename':{
      const list=s.players?'players':'teams';
      need(s[list].some(x=>x.id===cmd.id),'That name is no longer here.');
      s[list]=s[list].map(x=>x.id===cmd.id?{...x,name:cleanName(cmd.name,x.name)}:x);
      return done();
    }
    case 'next':{
      need(s.kind==='cup','There is no next game.');
      const g=current(s);
      need(!g||winner(s,g),'Finish this game first.');
      const next=upNext(s);
      need(next,'Every game is played.');
      s.now=next.id;
      return done();
    }
    case 'end':if(s.ended)return session;s.ended=cmd.at;return done();
    case 'resume':s.ended=null;return done();
    default:throw Error('Unknown Quick play action.');
  }
}
// With a set number of shots, the next person steps up when the last one is finished.
function turn(s){
  if(s.kind!=='free'||!s.goal||mine(s,s.turn).length<s.goal)return s;
  const at=s.players.findIndex(p=>p.id===s.turn),order=[...s.players.slice(at+1),...s.players.slice(0,at)];
  const next=order.find(p=>mine(s,p.id).length<s.goal);
  return next?{...s,turn:next.id}:s;
}

/* ---------- the cameras ---------- */
// A shot counts by itself only when both cameras followed the ball through or past the rim.
// Otherwise it waits with a question, and the cameras' guess is never used as the answer.
export function fromCamera(s,p,source='camera'){
  const sure=typeof p.made==='boolean'&&!/rim crossing/.test(p.reason||'')&&p.confidence>=.9;
  const line=[2,3].indexOf(p.points);
  return {type:'shot',id:p.id,at:new Date(p.captured).toISOString(),source,made:sure?p.made:null,guess:sure?undefined:p.made,
    value:s.values?s.values[line]:p.points||(p.spot?valueAt(p.spot,p.court||{length:94,width:50,rim:5.25,arc:0}):2),side:s.shirts?p.team:undefined,
    spot:p.spot,trace:p.trace,sector:p.sector,contact:p.contact,court:p.court,basket:p.basket};
}

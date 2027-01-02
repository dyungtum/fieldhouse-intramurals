// Gives the demo team a winter league season: three games with every play, and four still to come. It also fills in the
// plays its teammates were missing in two tournament games, so those add up to their final scores.
// Cedar Wolves play three games in the same league.
// It is fictional data for fictional players, and it can be run again without adding anything twice.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const file=fileURLToPath(new URL('../data/prototype.json',import.meta.url));
const tour='demo-metro-league',league='demo-metro-open',ours='demo-metro-lightning';
let seed=368;
const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=list=>list[Math.floor(rnd()*list.length)],round=n=>Math.round(n*10)/10;
const crew=(id,names)=>names.map(([num,name],i)=>({num,name,playerId:`${id}-${i+1}`}));
const clubs={
  'demo-metro-hawks':['Harbor Hawks',[['3','Emery Nash'],['14','Rory Blake'],['22','Jules Carter'],['40','Kit Mercer']]],
  'demo-metro-bulls':['Northside Bulls',[['5','Reese Alden'],['11','Micah Dunn'],['25','Avery Stone'],['34','Logan Pike']]],
  'demo-metro-comets':['Bayview Comets',[['2','Quinn Abbott'],['13','Sky Porter'],['24','Dana Wells'],['42','Toby Lane']]],
  'demo-metro-waves':['Metro Waves',[['6','Jamie Cross'],['15','Peyton Hale'],['23','Corey Finch'],['31','Blake Rowe']]],
};
const played=[['demo-metro-1',-21,'18:30','demo-metro-hawks','home',46,39],['demo-metro-2',-14,'10:00','demo-metro-bulls','away',41,45],['demo-metro-3',-7,'18:30','demo-metro-comets','home',54,48]];
// Their coach has an account in the demo, so a parent can ask to join this team.
const wolves='demo-metro-wolves',hunts=[['demo-metro-8',-20,'11:00','demo-metro-waves','home',50,44],['demo-metro-9',-13,'18:30','demo-metro-hawks','away',39,42],['demo-metro-10',-6,'10:00','demo-metro-bulls','home',57,49]];
const coming=[['demo-metro-4',8,'18:30','demo-metro-waves','away'],['demo-metro-5',15,'10:00','demo-metro-bulls','home'],['demo-metro-6',22,'18:30','demo-metro-comets','away'],['demo-metro-7',29,'11:00','demo-metro-hawks','away']];
const day=n=>`@today${n<0?'-':'+'}${Math.abs(n)}`;

// Where people shoot from, as [distance, angle], and how often it goes in.
const spots=[{value:2,from:()=>[1.5+rnd()*4,rnd()*160-80],rate:.58},{value:2,from:()=>[7+rnd()*9,rnd()*140-70],rate:.42},{value:3,from:()=>[20.8+rnd()*2.6,rnd()*150-75],rate:.35}];
function shot(kind,right){
  const [far,angle]=kind.from(),a=angle*Math.PI/180,x=5.25+far*Math.cos(a),y=Math.min(48.5,Math.max(1.5,25+far*Math.sin(a)));
  return {x:round(right?94-Math.max(1,x):Math.max(1,x)),y:round(y)};
}
// One side's shots, adding up to exactly its final score.
function plan(roster,points){
  const weights=[.36,.27,.21,.16].slice(4-roster.length),all=weights.reduce((a,b)=>a+b),out=[];
  let left=points;
  while(left>0){
    const kind=pick([0,0,1,1,2]),line=spots[kind],who=(n=>{let i=0;while(i<roster.length-1&&(n-=weights[i])>0)i++;return roster[i]})(rnd()*all);
    if(left===1||rnd()<.12){const made=rnd()<.72;out.push({who,value:1,made,spot:null});if(made)left--;continue}
    const made=line.value<=left&&rnd()<line.rate;
    out.push({who,value:line.value,made,line});
    if(made)left-=line.value;
  }
  return out;
}
function plays(id,home,away,hs,as,when){
  const sides=[['home',home,plan(home,hs)],['away',away,plan(away,as)]],mixed=[];
  const [one,two]=sides.map(([side,roster,list])=>list.map(item=>({...item,side,roster})));
  for(let i=0;i<Math.max(one.length,two.length);i++)for(const item of [one[i],two[i]])if(item)mixed.push(item);
  const events=[],person=p=>({playerId:p.playerId,playerName:p.name,jersey:p.num}),start=Number(when.slice(-5,-3))*60+Number(when.slice(-2));
  mixed.forEach((item,i)=>{
    const period=Math.min(4,1+Math.floor(i/mixed.length*4)),minute=start+5+Math.floor(i/mixed.length*58),at=`${when.slice(0,-5)}${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
    const right=(item.side==='home')===(period<3),rest={period,at,actor:'demo-scorekeeper',version:0},other=item.side==='home'?'away':'home';
    events.push({id:`${id}-${events.length+1}`,type:'shot',side:item.side,...person(item.who),value:item.value,made:item.made,spot:item.value===1?{x:right?75:19,y:25}:shot(item.line,right),source:'camera',...rest});
    if(item.made&&item.value>1&&rnd()<.55)events.push({id:`${id}-${events.length+1}`,type:'assist',side:item.side,...person(pick(item.roster.filter(p=>p!==item.who))),...rest});
    if(!item.made&&item.value>1){const own=rnd()<.25;events.push({id:`${id}-${events.length+1}`,type:'rebound',side:own?item.side:other,...person(pick(own?item.roster:item.side==='home'?away:home)),...rest})}
  });
  return events;
}

const text=readFileSync(file,'utf8'),data=JSON.parse(text),{teams}=data.collections,club=teams['demo-lightning'];
const team=(name,roster)=>({name,league,visibility:'public',members:[],invites:[],requests:[],created:day(-35)+'T09:00',sample:true,tour,club:name.split(' ')[0],coach:'demo-user',coachName:'Demo Organizer',roster});
const added={
  tours:{[tour]:{name:'Metro Winter League',sport:'demo-basketball',start:day(-21),end:day(29),sample:true,archive:true,allowReg:false,city:'Sample City',status:''}},
  leagues:{[league]:{...data.collections.leagues['demo-invitational-open'],name:'Open division',tour}},
  teams:{[ours]:team(club.name,club.roster),[wolves]:team(teams['demo-wolves'].name,teams['demo-wolves'].roster),...Object.fromEntries(Object.entries(clubs).map(([id,[name,names]])=>[id,team(name,crew(id,names))]))},
  games:{},
};
const pair=(them,side,us=ours)=>side==='home'?{home:us,away:them}:{home:them,away:us};
let before;
for(const [id,n,time,them,side,us,they] of [...played,...hunts]){
  // Their games draw their own numbers, so the other team's stay as they were.
  if(id===hunts[0][0]){before=seed;seed=46}
  const cedar=hunts.some(game=>game[0]===id),match=pair(them,side,cedar?wolves:ours),when=`${day(n)}T${time}`,hs=side==='home'?us:they,as=side==='home'?they:us;
  added.games[id]={league,tour,...match,when,location:side==='home'?`${cedar?'Cedar':'Lakeside'} Gym · Court 1`:`${clubs[them][0].split(' ')[0]} Gym · Court 1`,stage:'pool',status:'final',officials:['demo-user'],checkins:[],sample:true,hs,as,
    scoring:{version:2,opening:{home:0,away:0},period:4,audit:[],events:plays(id,added.teams[match.home].roster,added.teams[match.away].roster,hs,as,when)}};
}
seed=before;
for(const [id,n,time,them,side] of coming)added.games[id]={league,tour,...pair(them,side),when:`${day(n)}T${time}`,location:side==='home'?'Lakeside Gym · Court 1':`${clubs[them][0].split(' ')[0]} Gym · Court 1`,stage:'pool',status:'scheduled',officials:['demo-user'],checkins:[],sample:true};

// Each record goes on one line at the end of its collection, so the rest of the file keeps its layout.
let out=text;
for(const [name,records] of Object.entries(added)){
  out=out.replace(new RegExp(`,\\n {6}"demo-metro-[^"]+": \\{.*\\}(?=,?\\n)`,'g'),line=>Object.keys(records).some(id=>line.startsWith(`,\n      "${id}":`))?'':line);
  const from=out.indexOf(`\n    "${name}": {`),end=out.indexOf('\n    }',from);
  out=out.slice(0,end)+Object.entries(records).map(([id,record])=>`,\n      "${id}": ${JSON.stringify(record)}`).join('')+out.slice(end);
}

// Alex's own plays in these two games stay as they are. Everything his teammates scored before the book opened gets plays.
for(const [id,club] of [['demo-pool-result','demo-lightning'],['demo-invitational-final','demo-archive-lightning']]){
  const from=out.indexOf(`\n      "${id}": {`),to=out.indexOf('\n      }',from);
  let record=out.slice(from,to);
  const game=data.collections.games[id],kept=game.scoring.events.filter(event=>!event.id.startsWith(`${id}-fill-`));
  const points=game.hs-kept.filter(event=>event.type==='shot'&&event.side==='home'&&event.made).reduce((sum,event)=>sum+event.value,0);
  const made=plays(`${id}-fill`,teams[club].roster.slice(1),teams[game.away].roster,points,0,game.when).filter(event=>event.side==='home');
  const events=[...kept,...made].map((event,i)=>[event,i]).sort(([a,i],[b,j])=>a.period-b.period||i-j).map(([event])=>event);
  const start=record.indexOf('"events": [')+10;let depth=0,stop=start;
  do{const c=record[stop++];if(c==='[')depth++;if(c===']')depth--}while(depth);
  record=record.slice(0,start)+`[\n${events.map(event=>'            '+JSON.stringify(event)).join(',\n')}\n          ]`+record.slice(stop);
  record=record.replace(/("opening": \{\s*"home": )\d+/,'$10');
  out=out.slice(0,from)+record+out.slice(to);
}
JSON.parse(out);
writeFileSync(file,out);

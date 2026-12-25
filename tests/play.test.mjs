import test from 'node:test';
import assert from 'node:assert/strict';
import {boxScore,champion,championName,change,create,current,fromCamera,mine,open,over,places,score,settled,settings,sideOf,standings,summary,tally,upNext,valueAt,waiting,winner} from '../src/play.js';
import demo from '../src/quick-demo.js';

let n=0;
const at='2026-12-22T18:00:00.000Z';
const start=input=>create({id:'s'+ ++n,at,...input});
const shoot=(s,made,more={})=>change(s,{type:'shot',id:'x'+ ++n,at,made,...more});
const court={length:84,width:50,rim:5.25,ft:19,lane:12,arc:19.75,corner:19.75,height:10};

test('shoot around counts makes, streaks and distance, and takes shots back',()=>{
  let s=start({kind:'shoot'});
  for(const made of [true,true,false,true])s=shoot(s,made,{value:3,spot:{x:30,y:25}});
  assert.deepEqual(tally(settled(s)),{makes:3,attempts:4,streak:1,best:2,pct:75});
  const last=s.shots.at(-1).id,was=s;
  assert.equal(change(s,{...s.shots.at(-1),type:'shot'}),s,'the same shot twice counts once');
  s=change(s,{type:'remove',shot:last});
  assert.equal(tally(settled(s)).attempts,3);
  s=change(s,{type:'remove',shot:last,on:false});
  assert.equal(tally(settled(s)).makes,3);
  assert.equal(was.shots.at(-1).removed,undefined,'an earlier copy never changes');
  s=change(s,{type:'end',at});
  assert.throws(()=>shoot(s,true),/ended/);
  assert.equal(open(change(s,{type:'resume'})),true);
  assert.equal(summary(s),'3 of 4, 75%');
});
test('threes start past the line, and a court without a line has none',()=>{
  assert.equal(valueAt({x:10,y:25},court),2);
  assert.equal(valueAt({x:30.5,y:25},court),3);
  assert.equal(valueAt({x:4,y:2},court),3);
  assert.equal(valueAt({x:30.5,y:25},{...court,arc:0}),2);
});
test('free throws pass the ball on after each set and finish by themselves',()=>{
  let s=start({kind:'free',goal:5,players:['Sam','Alex']});
  for(let i=0;i<5;i++)s=shoot(s,i<3);
  assert.equal(s.turn,'p2');
  assert.equal(tally(mine(s,'p1')).makes,3);
  s=change(s,{type:'remove',shot:s.shots.at(-1).id});
  assert.equal(s.turn,'p1','undo gives the ball back');
  s=shoot(s,true);
  for(let i=0;i<5;i++)s=shoot(s,false);
  assert.equal(over(s),true);
  assert.throws(()=>shoot(s,true),/Every shot/);
  assert.equal(s.shots.every(e=>e.value===1),true);
  assert.equal(summary(s),'Sam 4/5, Alex 0/5');
});
test('a pickup game ends at the target, by two when asked',()=>{
  let s=start({kind:'game',to:7,byTwo:true,teams:['Red shirts','']});
  assert.deepEqual(s.teams.map(t=>t.name),['Red shirts','Red']);
  const add=(side,value)=>{s=shoot(s,true,{side,value})};
  for(let i=0;i<3;i++){add('home',2);add('away',2)}
  add('home',1);
  assert.equal(winner(s,s.games[0]),null,'7 to 6 is not enough');
  add('home',1);
  assert.deepEqual(score(s,s.games[0]),{home:8,away:6});
  assert.equal(winner(s,s.games[0]),'t1');
  assert.throws(()=>add('away',1),/next game|taken/);
  s=change(s,{type:'remove',shot:s.shots.at(-1).id});
  assert.equal(open(s),true);
  assert.throws(()=>shoot(s,true,{value:1}),/who scored/);
  assert.throws(()=>shoot(s,true,{side:'home',value:3}),/who scored/,'only the values this game uses');
  assert.deepEqual(settings(s).teams,['Red shirts','Red']);
});
const play=(s,home=true)=>{
  s=change(s,{type:'next'});
  while(!winner(s,current(s)))s=shoot(s,true,{side:home?'home':'away',value:2});
  return s;
};
test('knockout: byes go to the first names and one team is left',()=>{
  for(let count=3;count<=8;count++){
    let s=start({kind:'cup',to:7,teams:Array.from({length:count},(_,i)=>'T'+(i+1))}),games=0;
    assert.equal(s.games.length,count-1);
    assert.throws(()=>shoot(s,true,{side:'home',value:1}),/next game/);
    while(upNext(s)){s=play(s,games++%2===0);assert.ok(games<20)}
    assert.equal(over(s),true);
    assert.ok(champion(s));
    assert.throws(()=>change(s,{type:'next'}),/Every game/);
  }
  const five=start({kind:'cup',teams:['a','b','c','d','e']});
  assert.deepEqual([five.games[0].home,five.games[0].away],['t4','t5']);
  assert.equal(sideOf(five,five.games.at(-1).home),null);
});
test('undoing a final basket reopens that game until a later one has shots',()=>{
  let s=start({kind:'cup',to:7,teams:['a','b','c','d']});
  s=play(s);
  const last=s.shots.at(-1).id,first=s.now;
  s=change(s,{type:'next'});
  const undone=change(s,{type:'remove',shot:last});
  assert.equal(undone.now,first);
  s=shoot(s,true,{side:'home',value:1});
  assert.throws(()=>change(s,{type:'remove',shot:last}),/later game/);
});
test('everyone plays everyone once, and the table picks the winner',()=>{
  for(let count=3;count<=6;count++){
    let s=start({kind:'cup',format:'everyone',to:7,teams:Array.from({length:count},(_,i)=>'T'+(i+1))});
    assert.equal(s.games.length,count*(count-1)/2);
    assert.equal(new Set(s.games.map(g=>[g.home,g.away].sort().join())).size,s.games.length);
    while(upNext(s)){
      s=change(s,{type:'next'});
      const strong=s.games.find(g=>g.id===s.now).home==='t2'?'home':s.games.find(g=>g.id===s.now).away==='t2'?'away':'home';
      while(!winner(s,current(s)))s=shoot(s,true,{side:strong,value:1});
    }
    assert.equal(champion(s),'t2');
    assert.equal(standings(s)[0].wins,count-1);
  }
});
test('the cameras count only what they followed through the rim',()=>{
  let s=start({kind:'shoot'});
  const event=(more={})=>({id:crypto.randomUUID(),captured:Date.parse(at),confidence:.95,reason:'',...demo.shots[0],...more});
  s=change(s,fromCamera(s,event()));
  assert.equal(s.shots[0].made,true);
  assert.ok(s.shots[0].trace.length>1);
  s=change(s,fromCamera(s,event({reason:'Check rim crossing'})));
  s=change(s,fromCamera(s,event({confidence:.6})));
  s=change(s,fromCamera(s,event({made:null})));
  assert.equal(waiting(s).length,3);
  assert.equal(tally(settled(s)).attempts,1,'a guess never scores');
  assert.equal(s.shots[1].guess,true);
  s=change(s,{type:'settle',shot:s.shots[1].id,made:false});
  assert.deepEqual(tally(settled(s)),{makes:1,attempts:2,streak:0,best:1,pct:50});
  // A shot from an unclear spot still counts. Only its location is missing.
  s=change(s,fromCamera(s,event({reason:'Check release location',spot:undefined,points:undefined})));
  assert.equal(s.shots.at(-1).made,true);
});
test('in a game a camera basket waits for a team unless shirts name it',()=>{
  let s=start({kind:'game',shirts:null});
  const event=more=>({id:crypto.randomUUID(),captured:Date.parse(at),confidence:.95,reason:'',points:3,made:true,team:'home',...more});
  s=change(s,fromCamera(s,event()));
  assert.equal(waiting(s).length,1);
  s=change(s,{type:'settle',shot:s.shots[0].id,made:true,side:'away',value:2});
  assert.deepEqual(score(s,s.games[0]),{home:0,away:2});
  s=change(s,fromCamera(s,event({made:false})));
  assert.equal(waiting(s).length,0,'nobody has to name the team on a miss');
  let shirts=start({kind:'game',shirts:{home:'#2262e9',away:'#db334d'}});
  shirts=change(shirts,fromCamera(shirts,event()));
  assert.deepEqual(score(shirts,shirts.games[0]),{home:2,away:0});
});
test('demo shots are simulated tracks the rules accept',()=>{
  assert.ok(demo.shots.length>=18&&demo.free.length>=6);
  let s=start({kind:'shoot'});
  for(const [i,shot] of demo.shots.entries())s=change(s,fromCamera(s,{...shot,id:'d'+i,captured:Date.parse(at)},'demo'));
  assert.ok(s.shots.every(e=>e.source==='demo'&&e.trace));
  assert.ok(waiting(s).length>=1&&waiting(s).length<=3,'some shots ask a question');
});

const twoOnTwo=(more={})=>start({kind:'game',size:2,to:7,teams:[{players:['Ann','Bo']},{players:['Cy','Di']}],...more});
test('names on a team keep points, rebounds, assists and blocks for each player',()=>{
  let s=twoOnTwo();
  assert.deepEqual(s.teams.map(t=>t.name),['Ann & Bo','Cy & Di']);
  const go=cmd=>{s=change(s,cmd)},shot=(id,by,made,value=2)=>go({type:'shot',id,at:'2026-01-01T00:00:00Z',by,made,value});
  shot('a','p1',true);go({type:'credit',shot:'a',stat:'assist',who:'p2'});
  shot('b','p3',false,1);go({type:'credit',shot:'b',stat:'rebound',who:'p2'});go({type:'credit',shot:'b',stat:'block',who:'p1'});
  shot('c','p4',true,1);
  const rows=Object.fromEntries(boxScore(s,s.games[0]).map(r=>[r.name,r]));
  assert.deepEqual([rows.Ann.points,rows.Ann.blocks,rows.Bo.rebounds,rows.Bo.assists,rows.Cy.shots,rows.Cy.points,rows.Di.points],[2,1,1,1,1,0,1]);
  assert.deepEqual(score(s,s.games[0]),{home:2,away:1});
  // Stats that cannot happen are refused in words.
  assert.throws(()=>go({type:'credit',shot:'a',stat:'assist',who:'p3'}),/teammate/);
  assert.throws(()=>go({type:'credit',shot:'a',stat:'rebound',who:'p3'}),/missed/);
  assert.throws(()=>go({type:'credit',shot:'b',stat:'block',who:'p4'}),/other team/);
  // The camera fills in what nobody said yet, and never changes what someone did.
  go({type:'credit',shot:'b',stat:'rebound',who:'p4',source:'camera'});
  assert.equal(s.shots[1].rebound,'p2');
  go({type:'credit',shot:'b',stat:'rebound',who:'p2'});
  assert.equal(s.shots[1].rebound,null,'the same tap takes it back');
  go({type:'credit',shot:'b',stat:'rebound',who:'p4',source:'camera'});
  assert.equal(s.shots[1].rebound,null,'and the camera leaves it that way');
  // Giving the basket to someone else moves the points and drops an assist that no longer fits.
  go({type:'settle',shot:'a',by:'p2'});
  assert.equal(boxScore(s).find(r=>r.name==='Bo').points,2);
  assert.equal(s.shots[0].assist,undefined);
  go({type:'rename',id:'p1',name:'Anna'});
  assert.equal(s.teams[0].name,'Anna & Bo');
});
test('four players rotate partners, and the winner is a person',()=>{
  let s=start({kind:'cup',format:'rotate',to:7,players:['Ann','Bo','Cy','Di']}),n=0;
  const pairs=s.games.map(g=>[g.home,g.away].map(id=>s.teams.find(t=>t.id===id).people.join('')).sort().join(' '));
  assert.deepEqual(pairs,['p1p2 p3p4','p1p3 p2p4','p1p4 p2p3']);
  for(let game=0;game<3;game++){
    s=change(s,{type:'next'});
    for(let i=0;i<4;i++)s=change(s,{type:'shot',id:'s'+n++,at:'2026-01-01T00:00:00Z',by:'p1',made:true,value:2});
  }
  assert.ok(over(s));
  assert.equal(championName(s),'Ann');
  assert.deepEqual(places(s).map(r=>[r.name,r.wins]),[['Ann',3],['Bo',1],['Cy',1],['Di',1]]);
  assert.throws(()=>start({kind:'cup',format:'rotate',players:['Ann','Bo','Cy']}),/four players/);
  assert.deepEqual(start(settings(s)).teams,s.teams);
});
test('a camera names the shooter only by who is in this game',()=>{
  let s=twoOnTwo();
  const seen=who=>fromCamera(s,{id:'x'+who,captured:Date.now(),made:true,points:2,confidence:.97,reason:'',trace:null,team:'unknown',who});
  s=change(s,seen('p3'));
  assert.deepEqual([s.shots[0].by,s.shots[0].side],['p3','away']);
  s=change(s,{...seen('p9'),at:'2026-01-01T00:00:00Z'});
  assert.equal(s.shots[1].by,undefined);
  assert.equal(waiting(s).length,1,'nobody is guessed, a person taps the name');
  const look=[[120,130,140],null];
  s=change(s,{type:'look',id:'p1',look});
  assert.deepEqual(s.people[0].look,look);
  assert.throws(()=>change(s,{type:'look',id:'p1',look:[null,null]}),/could not be read/);
  assert.throws(()=>change(s,{type:'look',id:'p1',look:['a photo',null]}),/could not be read/);
});

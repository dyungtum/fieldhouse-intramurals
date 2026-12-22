import test from 'node:test';
import assert from 'node:assert/strict';
import {checkBookings, estGames, feasibility, groupAgenda, nextGameFor, poolTarget, reservations, restorePlaces, targetPairs} from '../src/tournament-planner.js';

test('pool targets and estimates agree with the selected guarantee',()=>{
  const t={bracket:'all',basis:'total',guarantee:3};
  assert.equal(estGames(t,8,4),8+7);
  assert.equal(estGames({...t,bracket:'gold'},8,4),8+6);
  assert.equal(estGames({...t,basis:'pool'},8,4),12+7);
  assert.equal(poolTarget({...t,bracket:'top2'}),3);
  assert.equal(estGames({...t,bracket:'only'},5,4),4);
  assert.equal(estGames({...t,bracket:'only'},1,4),0);
});
test('balanced opponent draw meets targets without duplicates, including odd pools',()=>{
  for(let n=2;n<=30;n++)for(let k=1;k<n;k++){
    const ids=Array.from({length:n},(_,i)=>i);
    const pairs=targetPairs(ids,k);
    assert.equal(pairs.length,Math.ceil(n*k/2));
    assert.equal(new Set(pairs.map(([a,b])=>[a,b].sort().join(','))).size,pairs.length);
    for(const id of ids)assert.ok(pairs.filter(p=>p.includes(id)).length>=k);
  }
});
test('days, rest, and playoff paths constrain individual teams',()=>{
  const t={gameLen:60,maxPerDay:2,guarantee:5,days:Array(2).fill({start:'09:00',end:'14:00'})};
  assert.match(feasibility(t,[])[0],/At most 4/);
  assert.match(feasibility({...t,minRest:300},[])[0],/At most 2/);
  assert.match(feasibility({...t,bracket:'only'},[{name:'A',maxTeams:17}])[0],/5 bracket rounds/);
});
test('different tournament durations, buffers, names and coaches are checked atomically',()=>{
  const tours={a:{id:'a',name:'Classic',gameLen:45,buffer:10},b:{id:'b',gameLen:30}};
  const teams={x:{email:'Coach@example.org'},y:{email:'coach@example.org'}};
  const g={id:'1',tour:'a',home:'x',when:'2027-01-01T08:00',location:'Gym · A'};
  const check=reservations(tours,[g],teams);
  assert.match(check(tours.b,'2027-01-01T08:50','gym  · a'),/Classic/);
  assert.match(check(tours.b,'2027-01-01T07:45','gym · b','y'),/coach/);
  assert.equal(check(tours.b,'2027-01-01T08:55','Gym · A'),undefined);
  const before={tours,games:{1:g},teams};
  const after={...before,games:{1:g,2:{...g,id:'2',tour:'b'}}};
  assert.throws(()=>checkBookings(before,after),/booked/);
  assert.doesNotThrow(()=>checkBookings(after,after));
});
test('a day of games is grouped by what people need first, and only overdue games ask for a result',()=>{
  const now='2027-01-09T12:00';
  const at=(id,when,extra={})=>({id,when,home:'a',away:'b',status:'scheduled',...extra});
  const games=[
    at('final','2027-01-09T08:00',{status:'final'}),
    at('overdue','2027-01-09T11:10'),
    at('playing','2027-01-09T11:11'),
    at('undecided','2027-01-09T09:00',{away:''}),
    at('live','2027-01-09T11:30',{status:'live'}),
    at('forfeit','2027-01-09T09:00',{status:'forfeit'}),
    at('untimed',''),
  ];
  assert.deepEqual(groupAgenda(games,now,50).map(({key,games})=>[key,games.map(g=>g.id)]),[
    ['live',['live']],['result',['overdue']],['next',['playing','undecided','untimed']],['done',['final','forfeit']],
  ]);
  assert.deepEqual(groupAgenda([],now),[]);
});
test('a team’s next game is the live one, then the soonest not yet over, then one without a time',()=>{
  const now='2027-01-09T12:00',mine=new Set(['a']);
  const untimed={id:'untimed',home:'a',away:'c'},missed={id:'missed',home:'a',away:'b',when:'2027-01-09T09:00'};
  const later={id:'later',home:'c',away:'a',when:'2027-01-09T15:00'},soon={id:'soon',home:'a',away:'d',when:'2027-01-09T11:30'};
  const live={id:'live',home:'a',away:'b',when:'2027-01-09T16:00',status:'live'},other={id:'other',home:'x',away:'y',when:'2027-01-09T12:05'};
  const next=games=>nextGameFor(mine,games,now,50)?.id;
  assert.equal(next([untimed,missed,later,soon,live,other]),'live');
  assert.equal(next([untimed,missed,later,soon,other]),'soon');
  assert.equal(next([untimed,missed,later]),'later');
  assert.equal(next([untimed,missed]),'untimed');
  assert.equal(next([missed,other,{...later,status:'final'}]),undefined);
});
test('undoing a move restores the earlier place and never overwrites a later change',()=>{
  const place=(when,location)=>({when,location}),old=place('2027-01-09T09:00','Gym · Court 1'),moved=place('2027-01-09T10:00','Gym · Court 2');
  const records={g:{id:'g',status:'scheduled',notes:'keep',...moved,previousSchedule:old}};
  const after=new Map([['g',records.g]]);
  assert.deepEqual(restorePlaces(records,[{id:'g',...old}],after),{g:{id:'g',status:'scheduled',notes:'keep',...old}});
  // A game that had already moved once goes back to showing that earlier move.
  const first=place('2027-01-09T08:00','Gym · Court 3');
  assert.deepEqual(restorePlaces(records,[{id:'g',...old,previousSchedule:first}],after).g.previousSchedule,first);
  for(const changed of [{status:'live'},{status:'final'},{when:'2027-01-09T11:00'},{location:'Gym · Court 4'}]){
    assert.throws(()=>restorePlaces({g:{...records.g,...changed}},[{id:'g',...old}],after),/can’t be undone/);
  }
  assert.throws(()=>restorePlaces({},[{id:'g',...old}],after),/can’t be undone/);
});

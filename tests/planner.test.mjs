import test from 'node:test';
import assert from 'node:assert/strict';
import {checkBookings, estGames, feasibility, poolTarget, reservations, targetPairs} from '../src/tournament-planner.js';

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

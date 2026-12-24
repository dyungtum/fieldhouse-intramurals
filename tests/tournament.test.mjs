import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeScore, leadSummary, playerLines, scoreProgression, scoreSnapshot, scoringEvents } from '../src/scoring.js';
import { tournamentTotals, statsPanel } from '../src/tournament-stats.js';
import { serviceFee, ticketCode } from '../src/tickets.js';

const teams = { blue: { name: 'Blue' }, red: { name: 'Red' } };
const game = { home:'blue', away:'red', status:'live', hs:0, as:0 };
const rebound = { type:'stat', stat:'rebound', id:'a', playerId:'p', playerName:'Test Player',
  jersey:'12', side:'home', period:1, actor:'staff', at:'2026-12-11T12:00' };
const shot = { ...rebound, type:'shot', id:'b', made:true, value:2 };

test('rebounds and assists can be reassigned, corrected and removed without scoring points', () => {
  const start = changeScore(game,rebound);
  assert.equal(changeScore(start,rebound),start);
  assert.equal(playerLines(start,'home',[])[0].rebounds,1);
  const edit = { ...rebound, id:'c', type:'correctStat', stat:'assist', side:'away', eventId:'a',
    playerId:'p2', playerName:'Other Player', jersey:'4', version:0 };
  const changed = changeScore(start,edit);
  assert.deepEqual(scoreSnapshot(changed),scoreSnapshot(game));
  assert.deepEqual(scoreProgression(changed),scoreProgression(game));
  assert.deepEqual(playerLines(changed,'home',[]),[]);
  assert.equal(playerLines(changed,'away',[])[0].assists,1);
  assert.equal(changed.scoring.audit.at(-1).before.type,'rebound');
  assert.equal(changed.scoring.audit.at(-1).after.playerId,'p2');
  assert.throws(()=>changeScore(changed,{...edit,id:'d'}),/play changed/);
  const removed = changeScore(changed,{ ...edit, type:'void', version:1, id:'e' });
  assert.deepEqual(scoringEvents(removed),[]);
  assert.deepEqual(scoreSnapshot(removed),scoreSnapshot(game));
});

test('stats require a valid player, category and live game and cannot replace shots', () => {
  for (const patch of [{playerId:null},{stat:'points'},{period:0},{side:'third'}]) {
    assert.throws(()=>changeScore(game,{...rebound,...patch}),/rostered player/);
  }
  assert.throws(()=>changeScore({...game,status:'final'},rebound),/Open the game/);
  assert.throws(()=>changeScore(changeScore(game,shot),{...rebound,type:'correctStat',eventId:'b',version:0}),/rebound or assist/);
});

test('tournament records use finals, live stats count once per player per game, forfeits exclude plays', () => {
  const live = changeScore(changeScore(game,shot),rebound);
  const final = { ...live, status:'final' };
  const result = tournamentTotals([live,final,{...final,status:'forfeit',forfeit:'blue'},
    {...game,status:'scheduled'}],teams,true);
  assert.equal(result.finals,2);
  assert.equal(result.live,1);
  assert.equal(result.partial,false);
  assert.deepEqual(result.clubs[0],{ id:'blue',name:'Blue',wins:1,losses:1,ties:0,games:1,own:2,against:0,points:4,rebounds:2,assists:0 });
  assert.deepEqual(result.players,[{id:'p',team:'blue',name:'Test Player',number:'12',games:2,points:4,assists:0,rebounds:2}]);
});

test('manual results preserve official scores, and public stats omit all player lines', () => {
  const games = [changeScore(game,shot),{ ...game, status:'final', hs:33, as:33 }];
  const totals = tournamentTotals(games,teams,false);
  assert.equal(totals.clubs[0].points,35);
  assert.equal(totals.clubs[0].ties,1);
  assert.equal(totals.partial,true);
  assert.deepEqual(totals.players,[]);
  assert.doesNotMatch(statsPanel(games,teams,false,String,false),/Test Player/);
  assert.match(statsPanel(games,teams,true,String,true),/Test Player/);
});

test('rebounds and assists appear only when a scorekeeper recorded some', () => {
  const typed = [{ ...game, status:'final', hs:33, as:30 }];
  assert.match(statsPanel(typed,teams,false,String,false),/Points/);
  assert.doesNotMatch(statsPanel(typed,teams,false,String,false),/Rebounds|Assists/);
  const scored = [changeScore(changeScore(game,shot),rebound)];
  assert.match(statsPanel(scored,teams,false,String,false),/Rebounds[\s\S]*Assists/);
});

test('ticket quotes round the percentage per admission and leave free tickets free', () => {
  assert.equal(serviceFee(0),0);
  assert.equal(serviceFee(10),1);
  assert.equal(serviceFee(4.09),0.70);
  assert.equal(serviceFee(4.10),0.71);
});

test('scanner accepts only complete Fieldhouse QR codes from the ticket alphabet', () => {
  assert.equal(ticketCode('FH-ABCD-2345'),'ABCD-2345');
  for (const value of [null,'ABCD-2345','FH-ABCD-234','FH-ABCD-2345x','FH-01IL-ABCD','https://example.org/FH-ABCD-2345']) {
    assert.equal(ticketCode(value),'');
  }
});

test('game flow separates ties from changes of lead and excludes the opening tie',()=>{
  const series=[[0,0],[2,0],[2,2],[4,2],[4,5],[4,7],[7,7],[9,7]];
  const points=series.map(([home,away])=>({home,away}));
  assert.deepEqual(leadSummary(points),{changes:2,ties:2,largest:{home:2,away:3}});
  assert.deepEqual(leadSummary(points.slice(0,2)),{changes:0,ties:0,largest:{home:2,away:0}});
});

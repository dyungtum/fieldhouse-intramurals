import test from 'node:test';
import assert from 'node:assert/strict';
import { teamReport, teamStatsPanel } from '../src/tournament-stats.js';

const teams = {
  a: {id: 'a', name: 'Hawks', roster: [{playerId: 'p1', name: 'Ana', num: '4'}, {playerId: 'p2', name: 'Bea', num: '7'}]},
  b: {id: 'b', name: 'Wolves', roster: []},
};
const play = (side, playerId, extra) => ({id: Math.random() + '', side, playerId, playerName: playerId, jersey: '4', period: 1, ...extra});
const games = [
  {id: 'g1', home: 'a', away: 'b', status: 'final', hs: 5, as: 2, when: '2027-01-01T08:00', scoring: {opening: {home: 0, away: 0}, period: 4, audit: [], events: [
    play('home', 'p1', {type: 'shot', value: 3, made: true}), play('home', 'p1', {type: 'shot', value: 2, made: false}), play('home', 'p1', {type: 'shot', value: 2, made: true}),
    play('home', 'p1', {type: 'rebound'}), play('home', 'p1', {type: 'rebound', voided: true}), play('away', 'x', {type: 'shot', value: 2, made: true})]}},
  {id: 'g2', home: 'b', away: 'a', status: 'final', hs: 40, as: 31, when: '2027-01-01T10:00'},
  {id: 'g3', home: 'a', away: 'b', status: 'scheduled', when: '2027-01-01T12:00'},
];
test('a team report averages points over every final and shooting over recorded games', () => {
  const report = teamReport(games, teams, 'a', true);
  assert.deepEqual(report.record, [1, 1, 0]);
  assert.equal(report.averages.points, 18);
  assert.equal(report.averages.against, 21);
  assert.equal(report.tracked, 1);
  assert.equal(report.averages.rebounds, 1);
  assert.deepEqual(report.shooting.byValue[2], {makes: 1, attempts: 2});
});
test('players show recorded lines, and rostered players without stats stay listed', () => {
  const [first, second] = teamReport(games, teams, 'a', true).players;
  assert.deepEqual([first.name, first.points, first.rebounds, first.games.length], ['Ana', 5, 1, 1]);
  assert.deepEqual([second.name, second.points, second.games.length], ['Bea', 0, 0]);
});
test('player names stay hidden from people without access', () => {
  assert.equal(teamReport(games, teams, 'a', false).players.length, 0);
  const html = teamStatsPanel(games, teams, 'a', false, String);
  assert.doesNotMatch(html, /Ana|Bea/);
});

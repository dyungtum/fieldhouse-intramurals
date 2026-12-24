import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { hideNames, numberAndName, rosterFor, scoringEvents } from '../src/scoring.js';
import { tournamentTotals } from '../src/tournament-stats.js';

const team = (id, name) => ({ id, name: id, tour: 't', roster: [{ playerId: `${id}-1`, num: '12', name }, { num: '', name: 'No Number' }] });
const teams = { us: team('us', 'Alex Ellis'), them: team('them', 'Sam Secret') };
const shot = (side, id, name) => ({ id: `${side}-shot`, type: 'shot', side, playerId: `${id}-1`, playerName: name, jersey: '12', value: 2, made: true, period: 1 });
const game = { id: 'g', home: 'us', away: 'them', status: 'final', hs: 2, as: 2,
  scoring: { version: 2, period: 1, opening: { home: 0, away: 0 }, audit: [], events: [shot('home', 'us', 'Alex Ellis'), shot('away', 'them', 'Sam Secret')] } };
afterEach(() => hideNames(() => false));

test('opposing players show as jersey numbers in rosters, plays and totals', () => {
  hideNames(id => id === 'them');
  assert.deepEqual(rosterFor(teams.them).map(player => player.name), ['#12', 'Player']);
  assert.deepEqual(rosterFor(teams.us).map(player => player.name), ['Alex Ellis', 'No Number']);
  assert.deepEqual(scoringEvents(game).map(event => event.playerName), ['Alex Ellis', '#12']);
  const totals = JSON.stringify(tournamentTotals([game], teams, true).players);
  assert.ok(totals.includes('Alex Ellis') && !totals.includes('Sam Secret'));
});
test('hiding a name never changes the player’s id or the saved game', () => {
  const ids = rosterFor(teams.them).map(player => player.id);
  hideNames(() => true);
  assert.deepEqual(rosterFor(teams.them).map(player => player.id), ids);
  scoringEvents(game);
  assert.equal(game.scoring.events[1].playerName, 'Sam Secret');
});
test('a number is never shown twice', () => {
  assert.equal(numberAndName('12', '#12'), '#12');
  assert.equal(numberAndName('12', 'Alex Ellis'), '#12 Alex Ellis');
  assert.equal(numberAndName('', 'Alex Ellis'), 'Alex Ellis');
});

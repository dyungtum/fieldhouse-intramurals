import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { authenticateDemo, canScore, canSeeTournamentStats } from '../src/demo-auth.js';
import { changeScore, periodScores, playerLines, rosterFor, scoreFor, scoreProgression, scoreSnapshot, scoringEvents, scoringState, shootingStats } from '../src/scoring.js';

const actor = 'demo-scorekeeper';
const at = '2026-12-11T12:00';
const game = { status: 'live', home: 'lightning', away: 'select', hs: 18, as: 13 };
const firstShot = {
  id: 'play-1', type: 'shot', actor, at, side: 'home', playerId: 'alex', playerName: 'Alex Ellis',
  jersey: '12', value: 3, made: true, period: 2,
};

test('a made or missed shot updates the team and player line together', () => {
  let scored = changeScore(game, firstShot);
  scored = changeScore(scored, { ...firstShot, id: 'play-2', made: false, value: 2 });
  assert.equal(scored.hs, 21);
  assert.equal(scored.as, 13);
  assert.deepEqual(shootingStats(scoringEvents(scored)), {
    points: 3, makes: 1, attempts: 2,
    byValue: { 1: { makes: 0, attempts: 0 }, 2: { makes: 0, attempts: 1 }, 3: { makes: 1, attempts: 1 } },
  });
  assert.equal(game.hs, 18);
});

test('reattribution changes the two player lines and keeps the same team score', () => {
  const scored = changeScore(game, firstShot);
  const corrected = changeScore(scored, {
    ...firstShot, id: 'edit-1', type: 'correct', eventId: firstShot.id, version: 0,
    playerId: 'jordan', playerName: 'Jordan Vale', jersey: '4',
  });
  const roster = [{ id: 'alex', name: 'Alex Ellis', number: '12' }, { id: 'jordan', name: 'Jordan Vale', number: '4' }];
  assert.deepEqual(playerLines(corrected, 'home', roster).map(player => [player.id, player.points]),
    [['jordan', 3], ['alex', 0]]);
  assert.equal(corrected.hs, scored.hs);
  assert.equal(corrected.scoring.audit.at(-1).before.playerId, 'alex');
  assert.equal(corrected.scoring.audit.at(-1).after.playerId, 'jordan');
  assert.throws(() => changeScore(corrected, {
    ...firstShot, id: 'stale-edit', type: 'correct', eventId: firstShot.id, version: 0,
  }), /play changed/);
});

test('team shots count immediately and can be attributed later', () => {
  const teamShot = { ...firstShot, playerId: null, playerName: '', jersey: '' };
  const scored = changeScore(game, teamShot);
  assert.equal(scored.hs, 21);
  assert.equal(scoringEvents(scored).length, 1);
  assert.deepEqual(playerLines(scored, 'home', []), []);
  const attributed = changeScore(scored, {
    ...firstShot, id: 'attribute-play', type: 'correct', eventId: teamShot.id, version: 0,
  });
  assert.equal(attributed.hs, 21);
  assert.equal(playerLines(attributed, 'home', [])[0].points, 3);
});

test('changing the team or voiding a shot recalculates the affected scores', () => {
  const scored = changeScore(game, firstShot);
  const moved = changeScore(scored, {
    ...firstShot, id: 'move-1', type: 'correct', eventId: firstShot.id, version: 0,
    side: 'away', playerId: 'robin', playerName: 'Robin Chen',
  });
  assert.deepEqual([moved.hs, moved.as], [18, 16]);
  assert.throws(() => changeScore(moved, { id: 'stale-void', type: 'void', eventId: firstShot.id, version: 0, actor, at }),
    /Cancel and reopen the play before removing it/);
  const removed = changeScore(moved, { id: 'void-1', type: 'void', eventId: firstShot.id, version: 1, actor, at });
  assert.deepEqual([removed.hs, removed.as], [18, 13]);
  assert.equal(scoringEvents(removed).length, 0);
  assert.equal(removed.scoring.audit.at(-1).after.voided, true);
});

test('score adjustments preserve player points and require a reason', () => {
  const scored = changeScore(game, firstShot);
  const command = { id: 'adjust-1', type: 'adjustment', side: 'home', target: 24, reason: 'Official table correction', actor, at };
  const adjusted = changeScore(scored, command);
  assert.equal(adjusted.hs, 24);
  assert.equal(shootingStats(scoringEvents(adjusted)).points, 3);
  assert.equal(adjusted.scoring.events.at(-1).delta, 3);
  assert.throws(() => changeScore({ ...game, status: 'scheduled' }, command), /Start the game/);
  assert.throws(() => changeScore(scored, { ...command, reason: ' ' }), /reason/);
  assert.throws(() => changeScore(scored, { ...command, target: -1 }), /valid team score/);
});

test('stale adjustments and final confirmations require review after a score changes', () => {
  const baseline = scoreSnapshot(game);
  const scored = changeScore(game, firstShot);
  const adjustment = {
    id: 'adjust-after-play', type: 'adjustment', side: 'home', target: 17, expected: { home: baseline.home },
    reason: 'Remove one opening point', actor, at,
  };
  const finish = { id: 'finish-after-play', type: 'status', status: 'final', expected: baseline, actor, at };
  assert.throws(() => changeScore(scored, adjustment), /The score changed/);
  assert.throws(() => changeScore(scored, finish), /score or game status changed/);
  assert.equal(scored.status, 'live');
  assert.equal(scored.hs, 21);
  const reviewed = changeScore(scored, { ...adjustment, target: 20, expected: { home: 21 } });
  assert.equal(reviewed.scoring.events.at(-1).delta, -1);
  assert.equal(changeScore(reviewed, { ...finish, expected: scoreSnapshot(reviewed) }).status, 'final');
});

test('replayed commands do not count twice and a final game can be reopened', () => {
  const scored = changeScore(game, firstShot);
  assert.equal(changeScore(scored, firstShot), scored);
  const final = changeScore(scored, { id: 'final', type: 'status', status: 'final', actor, at });
  assert.throws(() => changeScore(final, { ...firstShot, id: 'late' }), /Open the game/);
  const reopened = changeScore(final, { id: 'reopen', type: 'status', status: 'live', actor, at });
  assert.equal(changeScore(reopened, { ...firstShot, id: 'late' }).hs, 24);
  assert.throws(() => changeScore({ ...game, hs: 13 }, { id: 'tie', type: 'status', status: 'final', actor, at }), /Record overtime or correct the score before finishing/);
});

test('a tracked forfeit records the forfeiting team without losing the play log', () => {
  const scored = changeScore(game, firstShot);
  const command = { id: 'forfeit', type: 'forfeit', side: 'away', reason: 'The away team withdrew', actor, at };
  assert.throws(() => changeScore(scored, { ...command, expected: scoreSnapshot(game) }), /score or game status changed/);
  assert.throws(() => changeScore(scored, { ...command, reason: ' ' }), /enter a reason/i);
  const forfeited = changeScore(scored, { ...command, expected: scoreSnapshot(scored) });
  assert.equal(forfeited.status, 'forfeit');
  assert.equal(forfeited.forfeit, 'select');
  assert.deepEqual([forfeited.hs, forfeited.as], [null, null]);
  assert.deepEqual(scoringEvents(forfeited), scoringEvents(scored));
  assert.deepEqual(forfeited.scoring.audit.at(-1).after, {
    status: 'forfeit', forfeitingTeam: 'select', reason: 'The away team withdrew',
  });
  assert.equal(changeScore(forfeited, command), forfeited);
  assert.throws(() => changeScore(forfeited, { ...firstShot, id: 'late' }), /Reopen the forfeited game/);
  const reopened = changeScore(forfeited, { id: 'reverse-forfeit', type: 'status', status: 'live', actor, at });
  assert.equal(reopened.forfeit, null);
  assert.deepEqual([reopened.hs, reopened.as], [21, 13]);
});

test('the same fixture and score cannot authorize a forfeit after reseeding changes the teams', () => {
  const original = { ...game, status: 'scheduled', hs: null, as: null };
  const reseeded = { ...original, home: 'storm' };
  assert.deepEqual(scoreSnapshot(original), scoreSnapshot(reseeded));
  const command = {
    id: 'stale-forfeit', type: 'forfeit', side: 'home', reason: 'Lightning withdrew', actor, at,
    expected: scoreSnapshot(original), matchup: { home: original.home, away: original.away },
  };
  assert.throws(() => changeScore(reseeded, command), /The teams changed/);
  assert.equal(changeScore(original, command).forfeit, 'lightning');
});

test('the public fixtures have matching scores and preserve a linked player across tournaments', () => {
  const { collections } = JSON.parse(readFileSync(new URL('../data/prototype.json', import.meta.url)));
  for (const current of Object.values(collections.games).filter(row => row.scoring)) {
    assert.deepEqual(scoreFor(scoringState(current)), { home: current.hs, away: current.as });
    for (const event of scoringEvents(current)) {
      if (event.type !== 'shot') continue;
      if (event.playerId === null) {
        assert.equal(event.playerName, '');
        continue;
      }
      const teamId = current[event.side];
      assert(rosterFor({ ...collections.teams[teamId], id: teamId }).some(player => player.id === event.playerId));
    }
  }
  const parent = authenticateDemo('parent', 'parent1');
  const guest = authenticateDemo('guest', 'guest1');
  const keeper = authenticateDemo('scorekeeper', 'scorekeeper1');
  assert.equal(authenticateDemo('scorekeeper', 'incorrect'), null);
  assert.equal(canScore(keeper), true);
  assert.equal(canScore(guest), false);
  assert.equal(canSeeTournamentStats(null, 'demo-hoops-classic'), false);
  assert.equal(canSeeTournamentStats(guest, 'demo-hoops-classic'), true);
  assert.equal(canSeeTournamentStats(parent, 'demo-autumn-invitational'), false);
  const childId = parent.children[0];
  const history = Object.values(collections.games).filter(row => scoringEvents(row).some(event => event.playerId === childId));
  assert.equal(new Set(history.map(row => row.tour)).size, 2);
  const tournament = 'demo-hoops-classic';
  const poolGames = Object.values(collections.games).filter(game => game.tour === tournament && game.stage === 'pool');
  const teams = Object.entries(collections.teams).filter(([, team]) => team.tour === tournament);
  for (const [id] of teams) {
    assert(poolGames.filter(game => game.home === id || game.away === id).length >= collections.tours[tournament].guarantee);
  }
});

test('the line score distinguishes future quarters and retains opening points', () => {
  const scored = changeScore(game, firstShot);
  assert.deepEqual(periodScores(scored), {
    opening: { home: 18, away: 13 },
    periods: [
      { period: 1, home: 0, away: 0 },
      { period: 2, home: 3, away: 0 },
      { period: 3, home: null, away: null },
      { period: 4, home: null, away: null },
    ],
    adjustments: { home: 0, away: 0 },
  });
});

test('the sample league has playable rosters and eligible check-ins on its recorded result', () => {
  const { collections } = JSON.parse(readFileSync(new URL('../data/prototype.json', import.meta.url)));
  const league = collections.leagues['demo-open-basketball'];
  const minimum = collections.sports[league.sport].minToPlay;
  assert.equal(league.requireCheckin, true);
  for (const game of Object.values(collections.games).filter(row => row.league === 'demo-open-basketball')) {
    const [home, away] = [game.home, game.away].map(id => collections.teams[id]);
    for (const team of [home, away]) {
      assert(new Set(team.members).size >= minimum);
      assert(team.members.every(id => collections.people[id]?.name));
      if (game.status === 'final') assert(team.members.filter(id => game.checkins.includes(id)).length >= minimum);
    }
    assert(home.members.every(id => !away.members.includes(id)));
  }
});

test('team total corrections keep quarter points separate from adjustments', () => {
  const scored = changeScore(game, firstShot);
  const corrected = changeScore(scored, {
    id: 'adjust-to-zero', type: 'adjustment', side: 'home', target: 0, reason: 'Official score correction', actor, at,
  });
  const line = periodScores(corrected);
  assert.equal(corrected.hs, 0);
  assert.deepEqual(line.periods, periodScores(scored).periods);
  assert.deepEqual(line.adjustments, { home: -21, away: 0 });
});

test('public game flow includes only recorded score changes and no player data', () => {
  const scored = changeScore(game, firstShot);
  const latest = changeScore(scored, { ...firstShot, id: 'play-2', made: false });
  const adjusted = { ...latest, scoring: { ...latest.scoring, events: [
    ...latest.scoring.events, { ...firstShot, voided: true }, { type: 'adjustment', side: 'away', period: 2, delta: -1 },
  ] } };
  assert.deepEqual(scoreProgression(adjusted), [
    { home: 18, away: 13, period: 0 },
    { home: 21, away: 13, period: 2 },
    { home: 21, away: 12, period: 2 },
  ]);
});

test('camera plays keep a court spot and source, and bad spots are rejected', () => {
  const base = { id: 'cam-1', type: 'shot', actor, at, side: 'home', playerId: 'alex', playerName: 'Alex Ellis',
    jersey: '12', value: 3, made: true, period: 1 };
  const scored = changeScore(game, { ...base, spot: { x: 70.04, y: 9 }, source: 'camera' });
  const shot = scoringEvents(scored)[0];
  assert.deepEqual(shot.spot, { x: 70, y: 9 });
  assert.equal(shot.source, 'camera');
  const corrected = changeScore(scored, { ...base, id: 'fix-1', type: 'correct', eventId: shot.id, version: 0, made: false });
  assert.deepEqual(scoringEvents(corrected)[0].spot, { x: 70, y: 9 }, 'a correction without a spot keeps the old one');
  const plain = scoringEvents(changeScore(game, { ...base, id: 'hand-1' }))[0];
  assert.equal(plain.spot, undefined);
  assert.throws(() => changeScore(game, { ...base, id: 'bad-1', spot: { x: 120, y: 9 } }), /x from 0 to 94/);
  assert.throws(() => changeScore(game, { ...base, id: 'bad-2', source: 'drone' }), /camera or scorekeeper/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createGameDay } from '../src/game-day.js';
import { demoAccounts } from '../src/demo-auth.js';

function gameDay(t, role) {
  const { collections: records } = JSON.parse(readFileSync(new URL('../data/prototype.json', import.meta.url)));
  for (const collection of Object.values(records)) {
    for (const [id, row] of Object.entries(collection)) row.id = id;
  }
  const browser = {
    location: { href: 'https://example.test/' },
    matchMedia: () => ({ matches: false }),
    document: { getElementById: () => null }
  };
  for (const [key, value] of Object.entries(browser)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
  }
  return createGameDay({
    records, account: () => demoAccounts.find(account => account.role === role),
    visible: () => true, publishedGame: () => true, publishedTournament: () => true,
    usingSavedSchedule: () => false, viewTitle: () => 'Game day', formatDate: String,
    gameCards: games => games.map(game => game.id).join(' '),
    esc: String, draw: () => {}, closeDialog: () => {}
  });
}

test('visitors can explore scoring plays without seeing the most recent shooter', t => {
  const html = gameDay(t).view();
  assert.match(html, /Previous scoring play/);
  assert.match(html, /Last score · Q2/);
  assert.match(html, /Summit Select scored 3/);
  assert.match(html, /Next scoring play" aria-disabled="true"/);
  assert.doesNotMatch(html, /Ellis|Vale|Missed 3-pointer/);
  const rail = html.slice(html.indexOf('Other games'));
  assert.match(rail, /demo-pool-result/);
  assert.doesNotMatch(rail, /demo-pool-second/);
});

test('the public lead chart identifies ties and leaders without exposing individual players', t => {
  const day = gameDay(t);
  assert.match(day.view(), /<polyline/);
  day.actions.gdFlow({id: 'lead'});
  const chart = day.view();
  assert.match(chart, /Start · 0–0 · Tied/);
  assert.match(chart, /Q2 · 22–20 · Lakeside Lightning \+2/);
  assert.match(chart, /<rect class="away"/);
  assert.doesNotMatch(chart, /Alex Ellis/);
  day.open('demo-pool-result');
  assert.match(day.view(), /<polyline/);
});

test('player history labels each stat and keeps previous tournaments separate', t => {
  const day = gameDay(t, 'parent');
  day.actions.gdHistory({id: 'demo-pool-second'});
  const report = day.history();
  const header = report.match(/<thead>(.*?)<\/thead>/s)[1];
  assert.equal((header.match(/<th /g) || []).length, 5);
  assert.match(header, /Period.*PTS.*REB.*AST.*Shots/s);
  assert.match(report, /data-child-points>8</);
  const recent = [...report.matchAll(/data-b="recent" data-id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(recent, ['demo-invitational-final', 'demo-pool-result', 'demo-pool-second']);
  assert.equal((report.match(/class="shot-marks".*?<\/span>/gs).join('').match(/<i class="(hit|miss)">/g) || []).length, 6);
  day.actions.gdHistory({id: 'demo-invitational-final'});
  assert.match(day.history(), /data-child-points>9</);
});

test('a tournament guest cannot open a linked player report', t => {
  assert.doesNotMatch(gameDay(t, 'guest').history(), /Alex Ellis|player-recent/);
});

test('the scorekeeper remembers each team’s shooter and ignores stale jersey shortcuts', t => {
  const day = gameDay(t, 'scorekeeper');
  day.open('demo-pool-second');
  day.actions.gdJersey({id: 'demo-athlete-alex', side: 'home'});
  const selected = () => {
    const [, id, side] = day.view().match(/data-act="gdJersey" data-id="([^"]+)" data-side="(home|away)"\s+aria-pressed="true"/);
    return `${side}:${id}`;
  };
  assert.equal(selected(), 'home:demo-athlete-alex');
  day.actions.gdSwitchShooter({id: 'away'});
  const away = selected();
  assert.match(away, /^away:/);
  day.actions.gdJersey({id: 'demo-athlete-alex', side: 'home'});
  assert.equal(selected(), away);
  day.actions.gdSwitchShooter({id: 'home'});
  assert.equal(selected(), 'home:demo-athlete-alex');
});

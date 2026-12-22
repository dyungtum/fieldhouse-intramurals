import test from 'node:test';
import assert from 'node:assert/strict';
import { NEW_TIEBREAKERS, rankRows, tieOrder } from '../src/standings.js';

// games: [winner, loser, winner points, loser points]
function table(names, games) {
  const rows = Object.fromEntries(names.map(name => [name, {t: {id: name, name}, w: 0, l: 0, pf: 0, pa: 0, gp: 0, vs: {}}]));
  for (const [win, lose, high, low] of games) {
    const a = rows[win], b = rows[lose];
    a.w++; b.l++; a.gp++; b.gp++; a.pf += high; a.pa += low; b.pf += low; b.pa += high;
    const x = a.vs[lose] ||= {w: 0, l: 0, gp: 0}, y = b.vs[win] ||= {w: 0, l: 0, gp: 0};
    x.w++; x.gp++; y.l++; y.gp++;
  }
  return Object.values(rows).map(row => ({...row, pct: row.gp ? row.w / row.gp : 0, diff: row.pf - row.pa}));
}
const order = (rows, rules) => rankRows(rows, rules).map(row => row.t.id).join('');

// A and B are both 2-1. B beat A; A has the better differential; B scored more; A allowed fewer.
const two = table(['A', 'B', 'C', 'D'], [['B', 'A', 60, 58], ['A', 'C', 50, 20], ['A', 'D', 40, 30], ['C', 'B', 70, 60], ['B', 'D', 65, 60], ['C', 'D', 41, 40]]);
test('the first tiebreaker in the list decides', () => {
  const pair = two.filter(row => 'AB'.includes(row.t.id));
  assert.equal(order(pair, ['h2h', 'diff', 'pa', 'pf']), 'BA');
  assert.equal(order(pair, ['diff', 'h2h', 'pa', 'pf']), 'AB');
  assert.equal(order(pair, ['pf', 'diff', 'pa', 'h2h']), 'BA');
  assert.equal(order(pair, ['pa', 'pf', 'diff', 'h2h']), 'AB');
});
test('record always comes before tiebreakers', () => {
  assert.equal(order(two, ['pf', 'diff', 'pa', 'h2h']).at(-1), 'D');
});
test('a three-way circle moves down the list, one tiebreaker at a time', () => {
  // A beat B, B beat C, C beat A. A has the best differential. B and C are level on it,
  // so the next one decides: B scored more, C allowed fewer.
  const rows = table(['A', 'B', 'C'], [['A', 'B', 50, 40], ['B', 'C', 45, 41], ['C', 'A', 42, 40]]);
  rows.find(row => row.t.id === 'C').diff = -6; rows.find(row => row.t.id === 'B').diff = -6;
  assert.equal(order(rows, ['h2h', 'diff', 'pf', 'pa']), 'ABC');
  assert.equal(order(rows, ['h2h', 'diff', 'pa', 'pf']), 'ACB');
});
test('head-to-head is skipped for teams that never met', () => {
  const rows = table(['A', 'B', 'C', 'D'], [['A', 'C', 50, 40], ['B', 'D', 50, 30]]).filter(row => 'AB'.includes(row.t.id));
  assert.equal(order(rows, ['h2h', 'diff', 'pa', 'pf']), 'BA');
});
test('teams level on everything are flagged as tied', () => {
  const rows = rankRows(table(['B', 'A'], []), tieOrder({}));
  assert.deepEqual(rows.map(row => [row.t.id, row.tied]), [['A', true], ['B', true]]);
});
test('older tournaments keep their order, and saved orders are cleaned up', () => {
  assert.deepEqual(tieOrder({}), ['diff', 'pf', 'pa', 'h2h']);
  assert.deepEqual(tieOrder({tiebreakers: ['pf', 'nope', 'pf', 'h2h']}), ['pf', 'h2h', 'diff', 'pa']);
  assert.deepEqual(NEW_TIEBREAKERS, ['h2h', 'diff', 'pf', 'pa']);
});

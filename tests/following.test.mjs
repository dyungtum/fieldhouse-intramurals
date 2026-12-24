import test from 'node:test';
import assert from 'node:assert/strict';
import { followTeam, followingStore, pickPlayer, unfollowTeam } from '../src/following.js';

const fake = (data = {}) => ({ data, getItem: key => data[key] ?? null, setItem(key, value) { data[key] = value; }, removeItem(key) { delete data[key]; } });

test('a fan can follow several teams and pick one player on each', () => {
  let list = followTeam(followTeam(followTeam([], 'a'), 'b'), 'a');
  assert.deepEqual(list.map(item => item.team), ['a', 'b']);
  list = pickPlayer(list, 'b', 'p1');
  assert.equal(list[1].player, 'p1');
  assert.equal(pickPlayer(list, 'b', 'p1')[1].player, '');
  assert.deepEqual(pickPlayer([], 'c', 'p2'), [{ team: 'c', player: 'p2' }]);
  assert.deepEqual(unfollowTeam(list, 'a').map(item => item.team), ['b']);
});
test('each account keeps its own teams, and a visitor’s teams move to the account they sign in with', () => {
  const storage = fake(), store = followingStore(() => storage);
  store.write('', [{ team: 'a', player: 'p1' }, { team: 'b', player: '' }]);
  store.write('gran', [{ team: 'b', player: 'p9' }]);
  store.signIn('gran');
  assert.deepEqual(store.read('gran'), [{ team: 'b', player: 'p9' }, { team: 'a', player: 'p1' }]);
  assert.deepEqual(store.read(''), []);
  assert.deepEqual(followingStore(() => storage).read('gran').length, 2);
  assert.deepEqual(store.read('someone-else'), []);
});
test('damaged or blocked storage starts empty instead of breaking the page', () => {
  assert.deepEqual(followingStore(() => fake({ 'fieldhouse-following:x': '{"a":1' })).read('x'), []);
  const blocked = followingStore(() => { throw new Error('blocked'); });
  blocked.write('x', [{ team: 'a', player: '' }]);
  assert.equal(blocked.read('x').length, 1);
});

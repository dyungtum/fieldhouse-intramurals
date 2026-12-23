import test from 'node:test';
import assert from 'node:assert/strict';
import { openHostedStore } from '../src/hosted-store.js';

const organizer = { id: 'organizer', role: 'organizer', label: 'Organizer' };
const state = (version, account = organizer) => ({ version, owner: account ? 'staff' : 'visitor', account, data: { teams: { t1: { id: 't1', name: 'East' } }, games: {}, tours: {} } });
const json = (value, status = 200) => new Response(JSON.stringify(value), { status });

// A page with only what the store touches. `answer` stands in for the server.
async function open(t, answer) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const page = { draft: false, reloads: 0, errors: [], saved: new Map(), answer };
  const globals = {
    fetch: async (path, options) => page.answer(path.replace('/api/', ''), options.body && JSON.parse(options.body)),
    document: { hidden: false, querySelector: selector => selector.startsWith('#modal') && page.draft ? {} : null },
    location: { reload: () => { page.reloads++; }, assign: () => {} },
    sessionStorage: { getItem: k => page.saved.get(k) ?? null, setItem: (k, v) => page.saved.set(k, v), removeItem: k => page.saved.delete(k) },
  };
  for (const [name, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => before ? Object.defineProperty(globalThis, name, before) : delete globalThis[name]);
  }
  page.start = () => openHostedStore(() => {}, error => page.errors.push(error.message));
  page.poll = async () => { t.mock.timers.tick(5000); for (let i = 0; i < 10; i++) await new Promise(setImmediate); };
  page.store = await page.start();
  return page;
}

test('a lost connection reads as saved data and recovers', async t => {
  const page = await open(t, async () => json(state(1)));
  const loaded = page.store.scheduleUpdatedAt;
  assert.ok(Number.isFinite(Date.parse(loaded)));
  page.answer = async () => { throw new TypeError('Failed to fetch'); };
  await page.poll();
  await page.poll();
  assert.equal(page.store.usingSavedSchedule, true);
  assert.equal(page.store.scheduleUpdatedAt, loaded);
  assert.deepEqual(page.errors, ['Can’t reach Fieldhouse. Check the connection and try again.']);
  await assert.rejects(page.store.set('teams', 't1', { name: 'West' }), error => error.offline === true && /Can’t reach Fieldhouse/.test(error.message));
  page.answer = async () => json(state(1));
  await page.poll();
  assert.equal(page.store.usingSavedSchedule, false);
});

test('a proxy error page never reaches people as a parsing error', async t => {
  const page = await open(t, async () => json(state(1)));
  page.answer = async () => new Response('<html>Bad gateway</html>', { status: 502 });
  await assert.rejects(page.store.login('organizer', 'password'), /isn’t responding/);
  page.answer = async () => json({ error: 'Incorrect username or password.' }, 401);
  await assert.rejects(page.store.login('organizer', 'wrong'), error => !error.offline && /Incorrect/.test(error.message));
});

test('an ended session keeps an open form and then asks for a new sign-in', async t => {
  const page = await open(t, async () => json(state(1)));
  page.draft = true;
  page.answer = async () => json(state(2, null));
  await page.poll();
  await page.poll();
  assert.equal(page.reloads, 0);
  assert.equal(page.errors.length, 1);
  assert.match(page.errors[0], /signed out/);
  await assert.rejects(page.store.set('teams', 't1', { name: 'West' }), /Sign in again/);
  page.draft = false;
  await page.poll();
  assert.equal(page.reloads, 1);
  assert.equal((await page.start()).sessionEnded, true);
  assert.equal((await page.start()).sessionEnded, false);
});

test('signing out on purpose is not reported as an ended session', async t => {
  const page = await open(t, async () => json(state(1)));
  page.answer = async path => json(path === 'logout' ? {} : state(2, null));
  await page.store.logout();
  await page.poll();
  assert.equal(page.reloads, 0);
  assert.equal(page.saved.size, 0);
});

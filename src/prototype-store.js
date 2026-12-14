import { checkBookings } from './tournament-planner.js';
export const collections = [
  'roles', 'people', 'sports', 'leagues', 'teams', 'games', 'incidents',
  'fa', 'waivers', 'quizzes', 'tours', 'tix', 'settings',
];

const databaseName = 'fieldhouse-prototype-v1';
const seedUrl = new URL('../data/prototype.json', import.meta.url);
const sampleReset = 'published-samples-reset';

function todayParts() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth(), now.getDate()];
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionComplete(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error || new Error('The browser could not save your changes.'));
  });
}

async function openDatabase() {
  const request = indexedDB.open(databaseName, 1);
  request.onupgradeneeded = () => {
    for (const name of ['changes', 'files', 'metadata']) request.result.createObjectStore(name);
  };
  const database = await requestResult(request);
  database.onversionchange = () => database.close();
  return database;
}

async function getSampleDate(database) {
  const transaction = database.transaction('metadata', 'readwrite');
  const complete = transactionComplete(transaction);
  const metadata = transaction.objectStore('metadata');
  const getDate = requestResult(metadata.get('sampleDate')).then(date => {
    if (date) return date;
    const dateParts = todayParts();
    metadata.put(dateParts, 'sampleDate');
    return dateParts;
  });
  const [date] = await Promise.all([getDate, complete]);
  return date;
}

function expandSampleDate(value, dateParts) {
  if (typeof value !== 'string') return value;
  const match = /^@today([+-]\d+)(T\d{2}:\d{2})?$/.exec(value);
  if (!match) return value;
  const [year, month, day] = dateParts;
  const date = new Date(year, month, day + Number(match[1]));
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}${match[2] || ''}`;
}

async function fetchSeed(dateParts, timeout) {
  const response = await fetch(seedUrl, { cache: 'no-cache', signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error(`Could not load the sample data (HTTP ${response.status}).`);
  const seed = JSON.parse(await response.text(), (_, value) => expandSampleDate(value, dateParts));
  if (seed?.version !== 1 || !seed.collections?.people?.['demo-user'] ||
      !['sports', 'leagues', 'teams', 'games', 'tours'].every(name => {
        const records = seed.collections[name];
        return records && typeof records === 'object' && !Array.isArray(records);
      })) {
    throw new Error('The sample data file is missing required collections.');
  }
  return seed.collections;
}

async function readSavedSeed(metadata) {
  const [seed, updatedAt] = await Promise.all([
    requestResult(metadata.get('seed-v1')),
    requestResult(metadata.get('seedUpdatedAt')),
  ]);
  return { seed, updatedAt };
}

async function loadSeed(database) {
  const cachedSeed = () => readSavedSeed(database.transaction('metadata').objectStore('metadata'));
  const dateParts = await getSampleDate(database);
  const cached = await cachedSeed();
  let seed;
  try {
    seed = await fetchSeed(dateParts, cached.seed ? 4000 : 15000);
  } catch (error) {
    if (!cached.seed) throw error;
    const latest = await cachedSeed().catch(() => cached);
    return { ...(latest.seed ? latest : cached), usingSavedSchedule: true };
  }

  const updatedAt = new Date().toISOString();
  const transaction = database.transaction('metadata', 'readwrite');
  const complete = transactionComplete(transaction);
  const metadata = transaction.objectStore('metadata');
  const update = requestResult(metadata.get('sampleDate')).then(current => {
    // A reset may have occurred while the published file was loading.
    if (current?.join() !== dateParts.join()) return readSavedSeed(metadata);
    metadata.put(seed, 'seed-v1');
    metadata.put(updatedAt, 'seedUpdatedAt');
    return { seed, updatedAt };
  });
  // A failed cache write should not prevent the current schedule from opening.
  const [latest] = await Promise.all([update, complete]).catch(() => []);
  return { ...(latest?.seed ? latest : { seed, updatedAt }), usingSavedSchedule: false };
}

export async function openPrototypeStore(onChange, onError) {
  const database = await openDatabase();
  let seed, updatedAt, usingSavedSchedule;
  try {
    ({ seed, updatedAt, usingSavedSchedule } = await loadSeed(database));
  } catch (error) {
    database.close();
    throw error;
  }

  function recordsFor(collection, changes) {
    const records = { ...seed[collection] };
    for (const [id, data] of Object.entries(changes)) {
      if (data === null) delete records[id];
      else records[id] = data;
    }
    const entries = Object.entries(records).map(([id, data]) => [id, { ...structuredClone(data), id }]);
    return Object.fromEntries(entries);
  }

  function publish(collection, changes) {
    onChange(collection, recordsFor(collection, changes));
  }

  async function refreshMany(names, nextSeed) {
    const fromReset = nextSeed === sampleReset;
    const transaction = database.transaction(fromReset ? ['changes', 'metadata'] : 'changes');
    const changes = transaction.objectStore('changes');
    const [snapshots, replacement] = await Promise.all([
      Promise.all(names.map(name => requestResult(changes.get(name)))),
      fromReset ? readSavedSeed(transaction.objectStore('metadata')) : nextSeed,
    ]);
    if (replacement?.seed) ({ seed, updatedAt } = replacement);
    if (nextSeed && !fromReset) usingSavedSchedule = nextSeed.usingSavedSchedule;
    names.forEach((name, index) => publish(name, snapshots[index] || {}));
  }

  function refresh(collection) {
    return refreshMany([collection]);
  }

  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(databaseName) : null;
  if (channel) channel.onmessage = ({ data }) => {
    if (data === sampleReset) {
      refreshMany(collections, sampleReset).catch(onError);
      return;
    }
    const names = Array.isArray(data) ? data : [data];
    if (names.length && names.every(name => collections.includes(name))) refreshMany(names).catch(onError);
  };
  try {
    await refreshMany(collections);
  } catch (error) {
    channel?.close();
    database.close();
    throw error;
  }

  async function writeChanges(names, transform, reset) {
    const transaction = database.transaction(reset ? ['changes', 'metadata'] : 'changes', 'readwrite');
    const complete = transactionComplete(transaction);
    const store = transaction.objectStore('changes');
    const dependencies=['games','tours','teams'];
    const scheduling=!reset&&dependencies.some(name=>names.includes(name));
    if(scheduling)names=[...new Set([...names,...dependencies])];
    const reads = names.map(name => requestResult(store.get(name)));
    const update = Promise.all(reads).then(previous => {
      try {
        const current = Object.fromEntries(names.map((name, index) => [name, previous[index] || {}]));
        const changes = transform(current);
        if(scheduling&&dependencies.some(name=>changes[name])){
          const state=source=>Object.fromEntries(dependencies.map(name=>[name,recordsFor(name,source[name])]));
          checkBookings(state(current),state({...current,...changes}));
        }
        for (const [name, next] of Object.entries(changes)) store.put(next, name);
        if (!reset) return Object.entries(changes);
        const metadata = transaction.objectStore('metadata');
        metadata.put(reset.seed, 'seed-v1');
        metadata.put(reset.updatedAt, 'seedUpdatedAt');
        metadata.put(reset.date, 'sampleDate');
        return Object.entries({ ...current, ...changes });
      } catch (error) {
        transaction.abort();
        throw error;
      }
    });
    const [changes] = await Promise.all([update, complete]);
    if (reset) {
      ({ seed, updatedAt } = reset);
      usingSavedSchedule = false;
    }
    for (const [name, next] of changes) publish(name, next);
    if (changes.length) {
      const updated = changes.map(([name]) => name);
      channel?.postMessage(reset ? sampleReset : updated.length === 1 ? updated[0] : updated);
    }
  }

  function change(collection, id, transform) {
    return writeChanges([collection], snapshots => {
      const changes = snapshots[collection];
      const record = Object.hasOwn(changes, id) ? changes[id] : seed[collection]?.[id];
      return { [collection]: { ...changes, [id]: transform(record) } };
    });
  }

  async function writeFile(operation) {
    const transaction = database.transaction('files', 'readwrite');
    await Promise.all([requestResult(operation(transaction.objectStore('files'))), transactionComplete(transaction)]);
  }

  function restoreSamples() {
    return writeChanges(collections, snapshots => {
      const restored = {};
      for (const [name, previous] of Object.entries(snapshots)) {
        const missing = Object.keys(previous).filter(id => previous[id] === null && seed[name]?.[id]?.sample);
        if (!missing.length) continue;
        const next = { ...previous };
        for (const id of missing) delete next[id];
        restored[name] = next;
      }
      return restored;
    });
  }

  async function resetSamples(sampleRemovals) {
    const date = todayParts();
    let latest;
    try {
      latest = await fetchSeed(date, 5000);
    } catch {
      throw new Error('Couldn’t load the published samples. Check your connection and try again.');
    }
    return writeChanges(collections, snapshots => {
      const records = Object.fromEntries(collections.map(name => [name, recordsFor(name, snapshots[name])]));
      const removed = sampleRemovals(records);
      const changes = {};
      for (const [name, previous] of Object.entries(snapshots)) {
        const removals = removed[name] || {};
        const next = { ...previous, ...removals };
        for (const id of Object.keys(next)) {
          if (next[id] === null && latest[name]?.[id]?.sample) delete next[id];
        }
        if (Object.keys(removals).length || Object.keys(next).length !== Object.keys(previous).length) changes[name] = next;
      }
      return changes;
    }, { seed: latest, date, updatedAt: new Date().toISOString() });
  }

  return {
    get usingSavedSchedule() { return usingSavedSchedule; },
    get scheduleUpdatedAt() { return updatedAt; },
    retrySeed: async () => refreshMany(collections, await loadSeed(database)),
    refresh,
    refreshMany,
    restoreSamples,
    resetSamples,
    hasPublishedTournament: id => Object.hasOwn(seed.tours, id),
    hasPublishedMatchup(game) {
      const published = seed.games[game.id];
      return Boolean(published?.home && published.away && seed.teams[published.home] && seed.teams[published.away] &&
        published.tour === game.tour && published.home === game.home && published.away === game.away);
    },
    editMany: (collection, transform, dependencies = []) => writeChanges([collection, ...dependencies], snapshots => ({
      [collection]: { ...snapshots[collection], ...transform(recordsFor(collection, snapshots[collection]), Object.fromEntries(
        dependencies.map(name => [name, recordsFor(name, snapshots[name])])
      )) },
    })),
    editCollections: (names, transform) => writeChanges(names, snapshots => {
      const records = Object.fromEntries(names.map(name => [name, recordsFor(name, snapshots[name])]));
      return Object.fromEntries(Object.entries(transform(records)).map(([name, changes]) => [
        name, { ...snapshots[name], ...changes },
      ]));
    }),
    set: (collection, id, record) => change(collection, id, () => record),
    edit: (collection, id, transform) => change(collection, id, record => {
      if (!record) throw new Error('This record was removed. Reload the view and try again.');
      return transform(record);
    }),
    update: (collection, id, patch) => change(collection, id, record => {
      if (!record) throw new Error('This record was removed. Reload the view and try again.');
      return { ...record, ...patch };
    }),
    remove: (collection, id) => change(collection, id, () => null),
    saveFile: (id, file) => writeFile(files => files.put(file, id)),
    getFile: id => requestResult(database.transaction('files').objectStore('files').get(id)),
    removeFile: id => writeFile(files => files.delete(id)),
  };
}

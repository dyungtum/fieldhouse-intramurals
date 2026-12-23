// Pool standings order. Teams rank by record first; the tournament's tiebreakers settle equal records, top to bottom.
export const TIEBREAKERS = {
  h2h: {label: 'Head-to-head', short: 'head-to-head', note: 'Who won when the tied teams played each other'},
  diff: {label: 'Point differential', short: 'point differential', note: 'Points scored minus points allowed'},
  pf: {label: 'Points for', short: 'most points for', note: 'Most points scored ranks higher'},
  pa: {label: 'Points against', short: 'fewest points against', note: 'Fewest points allowed ranks higher'},
};
export const NEW_TIEBREAKERS = ['h2h', 'diff', 'pf', 'pa'];
// Tournaments saved before this setting existed keep the order they were played under.
const ORIGINAL_TIEBREAKERS = ['diff', 'pf', 'pa', 'h2h'];

export function tieOrder(tour) {
  const saved = Array.isArray(tour?.tiebreakers) ? [...new Set(tour.tiebreakers)].filter(rule => Object.hasOwn(TIEBREAKERS, rule)) : [];
  return saved.length ? saved : [...ORIGINAL_TIEBREAKERS];
}
export const tieText = tour => tieOrder(tour).map(rule => TIEBREAKERS[rule].short).join(', then ');

// Teams from different pools may have played a different number of games, so `across` compares points per game.
const each = (rows, across, value) => rows.map(row => value(row) / (across && row.gp || 1));
const scores = {
  diff: (rows, across) => each(rows, across, row => row.diff),
  pa: (rows, across) => each(rows, across, row => -row.pa),
  pf: (rows, across) => each(rows, across, row => row.pf),
  // Only fair when every tied team has played every other one.
  h2h: rows => rows.every(row => rows.every(other => other === row || row.vs?.[other.t.id]))
    ? rows.map(row => rows.reduce((sum, other) => {
      const met = other === row ? null : row.vs[other.t.id];
      return met ? sum + (met.w - met.l) / met.gp : sum;
    }, 0)) : null,
};
function split(rows, values) {
  const groups = new Map();
  rows.forEach((row, i) => groups.set(values[i], [...(groups.get(values[i]) || []), row]));
  return [...groups].sort((a, b) => b[0] - a[0]).map(([, group]) => group);
}
function settle(rows, rules, across) {
  if (rows.length < 2) return rows.map(row => ({...row, tied: false}));
  for (const [i, rule] of rules.entries()) {
    const values = scores[rule](rows, across), groups = values ? split(rows, values) : [];
    // Teams that are still level move on to the next tiebreaker in the list.
    if (groups.length > 1) return groups.flatMap(group => settle(group, rules.slice(i + 1), across));
  }
  return [...rows].sort((a, b) => a.t.name.localeCompare(b.t.name)).map(row => ({...row, tied: true}));
}
export const rankRows = (rows, rules, across = false) => split(rows, rows.map(row => row.pct))
  .flatMap(group => across ? [group] : split(group, group.map(row => row.w)))
  .flatMap(group => settle(group, rules, across));
// Bracket order: every pool winner, then every second-place team, and so on. `places` is how many teams each pool sends.
// After those come the wild cards: the best team still waiting in any pool, one at a time, so nobody passes a team
// that finished ahead of them in their own pool. `tied` marks a team that no tiebreaker could separate.
export function advanceOrder(pools, rules, places = Infinity) {
  const out = [], longest = Math.max(0, ...pools.map(pool => pool.length));
  const add = (group, wild) => {
    const level = new Set(group.filter(row => row.tied).map(row => row.t.id));
    return rankRows(group, rules, true).map(row => ({...row, tied: row.tied || level.has(row.t.id), wild}));
  };
  for (let place = 0; place < Math.min(places, longest); place++) out.push(...add(pools.map(pool => pool[place]).filter(Boolean), false));
  const waiting = pools.map(pool => pool.slice(places)).filter(pool => pool.length);
  while (waiting.some(pool => pool.length)) {
    const next = add(waiting.map(pool => pool[0]).filter(Boolean), pools.length > 1)[0];
    out.push(next);
    waiting.find(pool => pool[0]?.t.id === next.t.id).shift();
  }
  return out;
}

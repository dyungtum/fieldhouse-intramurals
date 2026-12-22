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
  const base = saved.length ? NEW_TIEBREAKERS : ORIGINAL_TIEBREAKERS;
  return [...saved, ...base.filter(rule => !saved.includes(rule))];
}
export const tieText = tour => tieOrder(tour).map(rule => TIEBREAKERS[rule].short).join(', then ');

const scores = {
  diff: rows => rows.map(row => row.diff),
  pa: rows => rows.map(row => -row.pa),
  pf: rows => rows.map(row => row.pf),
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
function settle(rows, rules) {
  if (rows.length < 2) return rows.map(row => ({...row, tied: false}));
  for (const [i, rule] of rules.entries()) {
    const values = scores[rule](rows), groups = values ? split(rows, values) : [];
    // Teams that are still level move on to the next tiebreaker in the list.
    if (groups.length > 1) return groups.flatMap(group => settle(group, rules.slice(i + 1)));
  }
  return [...rows].sort((a, b) => a.t.name.localeCompare(b.t.name)).map(row => ({...row, tied: true}));
}
export const rankRows = (rows, rules) => split(rows, rows.map(row => row.pct))
  .flatMap(group => split(group, group.map(row => row.w)))
  .flatMap(group => settle(group, rules));

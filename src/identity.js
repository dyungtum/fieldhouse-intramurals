import { teamColor, teamLogo } from './team-logos.js';

// Small, stroke-based controls. The text or the parent button provides the name.
const paths = {
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
  overview: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M10 9v12"/>',
  stats: '<path d="M4 20v-7m8 7V4m8 16V9"/>',
  timeline: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0m0-15a3.5 3.5 0 0 1 0 7m2 2a6 6 0 0 1 4 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  scan: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M3 12h18"/>',
  ticket: '<path d="M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6V5Zm12 0v2m0 4v2m0 4v2"/>',
  family: '<circle cx="9" cy="7" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 7m2 4q4 1 4 6"/>',
  whistle: '<circle cx="9" cy="14" r="3"/><path d="M9 7a7 7 0 1 0 7 7l6-2V7h-6v2h-2V7Z"/>',
  user: '<circle cx="12" cy="7.5" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
  games: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-14 5h2m4 0h4"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H2q0 7 6 7m9-7h5q0 7-6 7m-4 2v6m-5 1h10"/>',
  court: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 5v14M2 9h3v6H2m20-6h-3v6h3"/><circle cx="12" cy="12" r="2.8"/>',
  share: '<path d="M12 15V3m-5 5 5-5 5 5M6 11H4v10h16V11h-2"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v1"/>',
  play: '<path d="M7 4.5v15L19.5 12 7 4.5Z"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  prev: '<path d="M18.5 5v14L8.5 12l10-7ZM5 5v14"/>',
  next: '<path d="M5.5 5v14l10-7-10-7ZM19 5v14"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16m8-16v16M3 9.3h5M3 14.7h5m8-5.4h5m-5 5.4h5"/>',
  rim: '<path d="M7 14H3V3h18v11h-4"/><path d="M6 12h12M8 12l2 9h4l2-9m-6.8 4.5h5.6"/>',
  expand: '<path d="M9 3H3v6m0-6 7 7m5 11h6v-6m0 6-7-7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  tablet: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  computer: '<rect x="4" y="4" width="16" height="11.5" rx="2"/><path d="M2 19.5h20"/>',
  camera: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 11 6-3.5v9l-6-3.5"/>',
  home: '<path d="m3 11 9-8 9 8M5.5 9.5V21h13V9.5M10 21v-6h4v6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.7 3.5M6 6.700C3.500 8.500 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4.500-1.100M3 3l18 18M9.900 9.900a3 3 0 0 0 4.200 4.200"/>',
  wifi: '<path d="M2.500 9.500a14 14 0 0 1 19 0M6 13a9 9 0 0 1 12 0m-8.700 3.300a4 4 0 0 1 5.400 0"/><circle cx="12" cy="19" r=".8" fill="currentColor"/>',
  gear: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  filter: '<path d="M3 6h18M7 12h10M10.5 18h3"/>',
  more: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="M4 20h4L20 8l-4-4L4 16v4Zm9-13 4 4"/>',
};

export const icon = (key, more = '') => `<svg class="ui-icon${more && ' ' + more}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]}</svg>`;

// Keep the same club identity on the board, in results and in the schedule.
// The sample clubs have their own artwork; every other team gets a default logo from its name.
const clubs = new Map([
  ['demo-lightning', 'bolt'], ['demo-archive-lightning', 'bolt'],
  ['demo-select', 'summit'], ['demo-storm', 'storm'],
  ['demo-rush', 'rush'], ['demo-archive-rush', 'rush'],
]);
// Pages may sit in a subfolder or import this module from another folder, so resolve art next to it.
// A module inlined as a data: URI has no usable base. The single-file packager swaps the fallback path for embedded art.
function clubArt(club) {
  try { return new URL('../assets/' + club + '.svg', import.meta.url).href; }
  catch { return `./assets/${club}.svg`; }
}
const clubColors = { bolt: '#1f63e0', summit: '#c0203a', storm: '#6a3fc4', rush: '#0b8a72' };
let nameOf = () => '';
export const setTeamNames = lookup => { nameOf = lookup; };
// Each game is lit in its two teams' colors. When both are the same, the away team turns slate.
const colorOf = id => clubColors[clubs.get(id)] || (id && teamColor(nameOf(id))) || '#48566e';
export function matchColors(home, away) {
  const first = colorOf(home), second = colorOf(away);
  return `--c1:${first};--c2:${first === second ? '#48566e' : second}`;
}
// A team that isn't saved yet, while its name is being typed.
export const nameColors = name => `--c1:${name ? teamColor(name) : '#48566e'}`;
export function arenaMark(id) {
  const club = clubs.get(id), name = nameOf(id);
  return `<span class="arena-mark" aria-hidden="true">${club ? `<img src="${clubArt(club)}" alt="">` : name ? teamLogo(name, '') : ''}</span>`;
}
export function crest(id, name) {
  const club = clubs.get(id);
  if (club) return `<img class="club" alt="" src="${clubArt(club)}" width="24" height="24">`;
  // An open bracket spot ("Seed 1", "Winner of Game 3") isn't a team yet, so it gets a blank badge.
  if (!id) return name ? '<svg class="club team-logo open-spot" viewBox="0 0 100 100" width="24" height="24" aria-hidden="true"><path d="M50 7 86 17v32c0 21-14 35-36 43-22-8-36-22-36-43V17Z"/></svg>' : '';
  const label = name || nameOf(id);
  return label ? teamLogo(label) : '';
}

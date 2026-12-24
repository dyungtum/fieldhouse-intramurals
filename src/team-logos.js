// Default team logos, drawn from the team's name until teams can upload their own.
// A mascot word picks the symbol ("Harbor Wolves" gets a paw). Any other name gets its own initials,
// so a logo never shows a letter or animal that doesn't belong to the team.
const line = (d, width) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const symbols = {
  bolt: '<path d="M60 8 24 55h20l-8 37 40-51H54Z"/>',
  flame: '<path d="M54 6c3 17 26 27 26 53a30 30 0 0 1-60 2c0-14 9-20 12-32 5 4 8 9 9 15 9-10 15-23 13-38Z"/><path class="tone" d="M50 88a15 15 0 0 1-15-15c0-10 9-14 13-24 10 7 17 14 17 24a15 15 0 0 1-15 15Z"/>',
  twister: line('M16 20h68M24 36h54M34 52h36M42 68h22M48 84h9', 9),
  peak: '<path d="M4 82 38 20l15 26 10-14 33 50Z"/><path class="tone" d="m38 20-15 28 9-4 6 7 7-8 8 3Z"/>',
  star: '<path d="m62 8 9 20 22 2-17 15 5 22-19-12-19 12 5-22-17-15 22-2Z"/>' + line('M8 92 32 68M8 68l14-14M32 92l14-14', 7),
  paw: '<path d="M50 48c14 0 29 16 29 29 0 11-10 13-17 10-8-3-16-3-24 0-7 3-17 1-17-10 0-13 15-29 29-29Z"/><ellipse cx="17" cy="44" rx="9" ry="13" transform="rotate(-18 17 44)"/><ellipse cx="38" cy="25" rx="10" ry="15"/><ellipse cx="62" cy="25" rx="10" ry="15"/><ellipse cx="83" cy="44" rx="9" ry="13" transform="rotate(18 83 44)"/>',
  bird: '<path d="M50 30c3-8 10-9 15-5l-6 6c14 0 28-7 37-19 0 20-9 35-24 41l-8 1c-2 7-5 11-8 16l9 18-15-8-15 8 9-18c-3-5-6-9-8-16l-8-1C13 47 4 32 4 12c9 12 23 19 37 19 2-3 5-3 9-1Z"/>',
  plane: '<path d="M50 4c5 0 8 8 8 16v16l38 23v11L58 58v18l12 10v8l-20-6-20 6v-8l12-10V58L4 70V59l38-23V20c0-8 3-16 8-16Z"/>',
  rocket: '<path d="M50 2c17 13 22 32 20 52l12 14v16L64 74H36L18 84V68l12-14C28 34 33 15 50 2Z"/><circle class="tone" cx="50" cy="36" r="9"/><path class="tone" d="M40 78h20L50 98Z"/>',
  helmet: '<path d="M50 6c27 0 40 19 40 41 0 18-7 35-19 47L58 86V60l17-7c3-8-2-12-9-12H55v47H45V41H34c-7 0-12 4-9 12l17 7v26l-13 8C17 82 10 65 10 47 10 25 23 6 50 6Z"/>',
  snake: line('M16 87h66M26 71h48M36 55h26', 13) + line('M62 55c14-2 12-18 2-24-6-4-8-8-6-13', 12) + '<path d="M44 14C48 2 66 0 78 9l12 8-14 8c-14 6-30 2-32-11Z"/><circle class="tone" cx="66" cy="13" r="3.6"/>' + line('m90 17 8-3m-8 3 8 4', 3),
  crown: '<path d="m8 26 22 19L50 12l20 33 22-19-9 46H17Z"/><path d="M17 79h66v10H17Z"/>',
  horns: '<path d="M10 8c-2 20 8 28 24 28h32c16 0 26-8 24-28 14 24 4 44-16 48l-8 28-16 12-16-12-8-28C6 52-4 32 10 8Z"/><path class="tone" d="m36 54 10 6-7 5Zm28 0-10 6 7 5Z"/>',
  fin: '<path d="M10 72C30 64 38 18 80 6 68 30 70 54 90 72Z"/>' + line('M6 88q11-10 22 0t22 0 22 0 22 0', 7),
  waves: line('M8 30q14-14 28 0t28 0 28 0M8 52q14-14 28 0t28 0 28 0M8 74q14-14 28 0t28 0 28 0', 9),
  sun: '<circle cx="50" cy="50" r="22"/>' + line('M50 6v12M50 82v12M6 50h12M82 50h12M19 19l8 8M73 73l8 8M81 19l-8 8M27 73l-8 8', 8),
  ball: '<circle cx="50" cy="50" r="42"/><path class="lines" d="M50 8v84M8 50h84M20 20q26 30 0 60M80 20q-26 30 0 60"/>',
};
const mascots = {
  bolt: 'lightning bolt thunder thunderbolt voltage shock charger surge electric',
  flame: 'blaze fire flame heat inferno phoenix dragon ember burn torch firebird',
  twister: 'storm tornado cyclone hurricane twister whirlwind typhoon',
  peak: 'summit mountain peak mountaineer avalanche alpine nugget',
  star: 'comet star allstar meteor galaxy shootingstar cosmo',
  paw: 'wolf wolves wolfpack timberwolves bulldog panther tiger lion bear wildcat cougar husky huskies jaguar bobcat leopard cheetah grizzly grizzlies bruin puma lynx dawg dog cub',
  bird: 'hawk falcon eagle owl raven cardinal skyhawk seahawk redhawk bluejay thunderbird osprey',
  plane: 'jet flyer aviator pilot ace',
  rocket: 'rocket missile',
  helmet: 'knight spartan warrior gladiator trojan titan crusader centurion lancer viking raider',
  snake: 'viper cobra rattler python mamba snake rattlesnake diamondback copperhead',
  crown: 'king royal queen monarch prince dynasty crown regal',
  horns: 'bull ram buck longhorn mustang bison buffalo stag',
  fin: 'shark barracuda marlin',
  waves: 'wave tide surf tsunami riptide current',
  sun: 'sun sunshine solar',
  ball: 'hoop hooper baller basketball swish bucket net',
};
const symbolFor = new Map(Object.entries(mascots).flatMap(([symbol, words]) => words.split(' ').map(word => [word, symbol])));
// Main color, darker edge and light detail. Orange stays reserved for the main action.
const colors = [
  ['#1f5fd0', '#0b2350', '#a9d0ff'], ['#0b8a72', '#063d36', '#a5f0dc'], ['#6a3fc4', '#2a1660', '#d5c2ff'],
  ['#b3263a', '#4d0d1b', '#ffc0c8'], ['#b98200', '#4a3000', '#ffe59a'], ['#0b7f9c', '#073845', '#a8e9f8'],
  ['#3e7a24', '#17330d', '#cdf0b2'], ['#a02f7c', '#451036', '#ffc1ea'], ['#48566e', '#1a2233', '#cdd8ea'],
];
const hash = text => { let value = 7; for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) >>> 0; return (value ^ value >>> 9) >>> 0; };

// The team's own color, for the light behind its crest.
export const teamColor = name => colors[hash(String(name).trim().toLowerCase()) % colors.length][0];

export function teamSymbol(name) {
  // The mascot is normally the last word, so read the name from the end.
  for (const word of String(name).toLowerCase().replace(/['’]/g, '').match(/[a-z]+/g)?.reverse() || []) {
    const symbol = symbolFor.get(word) || symbolFor.get(word.replace(/s$/, ''));
    if (symbol) return symbol;
  }
  return '';
}
export const teamInitials = name => {
  // Skip age groups such as 14U, so "14U Metro Elite" is ME.
  const words = String(name).match(/[\p{L}\p{N}]+/gu) || [], main = words.filter(word => !/^\d+u?$/i.test(word));
  return (main.length ? main : words).slice(0, 2).map(word => [...word][0]).join('').toUpperCase();
};
export function teamLogo(name, className = 'club') {
  const [fill, edge, light] = colors[hash(String(name).trim().toLowerCase()) % colors.length];
  const symbol = teamSymbol(name), initials = teamInitials(name);
  const art = symbol
    ? `<g class="logo-art" transform="translate(21.5 18) scale(.57)" style="--edge:${edge};--light:${light}">${symbols[symbol]}</g>`
    : `<text x="50" y="${initials.length > 1 ? 62 : 65}" text-anchor="middle" font-size="${initials.length > 1 ? 45 : 54}">${initials.replace(/[&<>]/g, '')}</text>`;
  return `<svg class="${className} team-logo" viewBox="0 0 100 100" width="24" height="24" aria-hidden="true">
    <path fill="${edge}" stroke="#fff" stroke-width="3" d="M50 3 90 14v35c0 23-16 39-40 48C26 88 10 72 10 49V14Z"/>
    <path fill="${fill}" d="M50 11 82 20v29c0 18-12 31-32 39-20-8-32-21-32-39V20Z"/>${art}</svg>`;
}

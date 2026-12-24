// Default team logos, drawn from the team's name until teams can upload their own.
// A mascot word picks the symbol ("Harbor Wolves" gets a wolf). Any other name gets its own initials,
// so a logo never shows a letter or animal that doesn't belong to the team.
//
// Every symbol is drawn on 100 by 100 in flat facets, lit from the left. `out` is its outline, which gets the
// team's dark edge. The letters stand for the team's tones: W white, L accent, M accent in shadow, E edge, F field.
const face = (tone, d) => `<path fill="${tone}" d="${d}"/>`;
const flip = art => `<g transform="matrix(-1 0 0 1 100 0)">${art}</g>`;
const line = (tone, width, d) => `<path fill="none" stroke="${tone}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
// Half a face, then the same half mirrored and one tone darker.
const shade = { W: 'L', L: 'M', E: 'E', F: 'F' };
const mirror = parts => parts.map(([tone, d]) => face(tone, d)).join('') + flip(parts.map(([tone, d]) => face(shade[tone], d)).join(''));
const half = (out, parts, extra = '') => ({ out: `<path d="${out}"/>${flip(`<path d="${out}"/>`)}`, art: mirror(parts) + extra });
const whole = (out, art) => ({ out: `<path d="${out}"/>`, art });
const turn = (degrees, { out, art }) => ({ out: `<g transform="rotate(${degrees} 50 50)">${out}</g>`, art: `<g transform="rotate(${degrees} 50 50)">${art}</g>` });
const point = (radius, step, steps, x = 50, y = 50) => { const angle = Math.PI * 2 * step / steps - Math.PI / 2; return `${(x + radius * Math.cos(angle)).toFixed(1)} ${(y + radius * Math.sin(angle)).toFixed(1)}`; };
const starFacets = (x, y, big, small) => Array.from({ length: 10 }, (_, i) => face(i % 2 ? 'L' : 'W', `M${x} ${y}L${point(i % 2 ? small : big, i, 10, x, y)}L${point(i % 2 ? big : small, i + 1, 10, x, y)}Z`)).join('');
const starOut = (x, y, big, small) => 'M' + Array.from({ length: 10 }, (_, i) => point(i % 2 ? small : big, i, 10, x, y)).join('L') + 'Z';

const symbols = {
  bolt: whole('M62 0 16 56h24L30 100 84 38H57Z', face('W', 'M62 0 16 56h24L30 100 84 38H57Z') + face('L', 'M84 38 30 100l17-52Z')),
  flame: whole('M52 2c4 18 34 30 34 60a36 36 0 0 1-72 2c0-18 12-26 14-42 8 4 12 10 13 18C50 30 56 18 52 2Z',
    face('W', 'M52 2c4 18 34 30 34 60a36 36 0 0 1-72 2c0-18 12-26 14-42 8 4 12 10 13 18C50 30 56 18 52 2Z') + face('L', 'M52 2c4 18 34 30 34 60a36 36 0 0 1-36 36c30-14 26-46 2-60 3-10 4-22 0-36Z') + face('E', 'M50 92a19 19 0 0 1-19-19c0-13 12-18 17-32 12 9 21 19 21 32a19 19 0 0 1-19 19Z')),
  twister: whole('M8 12c26-14 66-12 86 2-2 12-10 18-20 22 4 8-2 16-12 19 4 8-2 14-9 16 2 9-1 18-7 29-4-9-14-18-13-29-9-5-13-12-9-20C11 45 4 30 8 12Z',
    face('W', 'M8 12c26-14 66-12 86 2-22 12-62 12-86-2Z') + face('L', 'M94 14c-2 12-10 18-20 22-22 6-44 2-58-6C12 25 8 20 8 12c24 14 64 14 86 2Z') + face('W', 'M20 34c14 7 36 8 54 2 4 8-2 16-12 19-14 3-28 0-38-6-3-4-5-10-4-15Z') + face('L', 'M27 51c10 5 22 7 35 4 4 8-2 14-9 16-8 1-15 0-20-3-5-4-8-10-6-17Z') + face('W', 'M33 69c6 3 13 3 20 2 2 9-1 18-7 29-4-9-14-18-13-31Z')),
  peak: whole('M2 88 38 14l14 26 12-16 34 64Z',
    face('W', 'M2 88 38 14v26l-9 12 9 36Z') + face('L', 'M38 14l22 74H38l-9-36 9-12Z') + face('W', 'M64 24 52 40l8 22 8-14Z') + face('M', 'M64 24l34 64H60l-4-16 12-24Z') + face('E', 'M2 88l24-22 12 10 16-14 14 16 12-8 18 18Z')),
  star: whole(starOut(58, 42, 42, 19), line('E', 22, 'M42 54 12 90') + line('E', 18, 'M30 46 4 74M54 68 38 94') + line('L', 9, 'M42 54 12 90') + line('W', 6, 'M30 46 4 74M54 68 38 94') + `<g stroke="E" stroke-width="7" stroke-linejoin="round">${face('E', starOut(58, 42, 42, 19))}</g>` + starFacets(58, 42, 42, 19)),
  wolf: half('M50 30 40 26 20 0l-6 36L2 56l12 2-2 14 14 2 10 14 14 12Z',
    [['W', 'M50 30 40 26 20 0l-6 36L2 56l12 2-2 14 14 2 10 14 14 12Z'], ['E', 'M22 12 35 29 21 40Z'], ['L', 'M14 36 2 56l12 2-2 14 14 2 6-14-12-6Z'], ['L', 'M50 30l-9 14 9 22Z'], ['E', 'M20 47l20 8 2 9-14-4Z'], ['L', 'M36 72l-10 2 10 14 14 12V88Z'], ['E', 'M39 74h11v13Z']]),
  cat: half('M50 20 36 18 26 4 12 8l3 24-9 20 8 24 16 14 20 8Z',
    [['W', 'M50 20 36 18 26 4 12 8l3 24-9 20 8 24 16 14 20 8Z'], ['E', 'M24 11 18 13l2 16 11-9Z'], ['E', 'M50 20l-7 0 7 20ZM36 21l-6 6 14 10Z'], ['E', 'M6 52l16 2-14 5ZM9 63l14-1-10 9Z'], ['E', 'M18 40l22 9 2 8-15-4Z'], ['L', 'M42 57 28 72l2 18 20 8V72Z'], ['E', 'M37 66h13v14Z'], ['E', 'M50 80l-3 0-11 6 14-1Z']]),
  bear: half('M50 16H37C36 2 10 2 10 21c0 7 3 11 7 14L8 54l6 20 18 18 18 6Z',
    [['W', 'M50 16H37C36 2 10 2 10 21c0 7 3 11 7 14L8 54l6 20 18 18 18 6Z'], ['E', 'M30 15c-4-6-13-3-12 6 0 4 2 6 4 7Z'], ['L', 'M8 54l6 20 18 18-4-28Z'], ['E', 'M24 43l16 6v7l-14-4Z'], ['L', 'M50 54H40L28 64l4 28 18 6Z'], ['E', 'M36 63h14v14c-8 0-13-7-14-14ZM50 77h-2v8H36c4 5 9 5 14 4Z']]),
  paw: whole('M50 44c18 0 36 20 36 36 0 14-14 16-22 12-9-4-19-4-28 0-8 4-22 2-22-12 0-16 18-36 36-36Z',
    '<g stroke="E" stroke-width="9" fill="E"><ellipse cx="13" cy="42" rx="10" ry="15" transform="rotate(-20 13 42)"/><ellipse cx="36" cy="20" rx="11" ry="17"/><ellipse cx="64" cy="20" rx="11" ry="17"/><ellipse cx="87" cy="42" rx="10" ry="15" transform="rotate(20 87 42)"/></g><g fill="W"><ellipse cx="13" cy="42" rx="10" ry="15" transform="rotate(-20 13 42)"/><ellipse cx="36" cy="20" rx="11" ry="17"/></g><g fill="L"><ellipse cx="64" cy="20" rx="11" ry="17"/><ellipse cx="87" cy="42" rx="10" ry="15" transform="rotate(20 87 42)"/></g>' + face('W', 'M50 44c18 0 36 20 36 36 0 14-14 16-22 12-9-4-19-4-28 0-8 4-22 2-22-12 0-16 18-36 36-36Z') + face('L', 'M50 44c18 0 36 20 36 36 0 14-14 16-22 12-5-2-9-3-14-3Z')),
  bird: half('M50 14 42 18l-2 16L-4 6c0 12 3 20 9 27l-6 1c3 9 9 14 17 17l-4 3c6 7 14 9 22 8l-4 6 8 3-10 21 14-6 8 12Z',
    [['W', 'M40 34-4 6c0 12 3 20 9 27l-6 1c3 9 9 14 17 17l-4 3c6 7 14 9 22 8l-4 6 8 3 12-14Z'], ['L', 'M5 33l33 12-32-1c-3-3-5-6-7-10ZM16 51l24 2-18 5c-4-1-7-2-10-4Z'], ['W', 'M50 14 42 18l-4 26 12 34Z'], ['L', 'M38 71l-10 21 14-6 8 12V66Z'], ['E', 'M41 24l7 3v5l-6-3Z']], face('F', 'M45 31h10l-1 8-4 8-4-8Z') + face('L', 'M46 32h8l-1 6-3 5-3-5Z')),
  plane: turn(42, half('M50 0C42 4 41 14 41 24v12L0 62v13l41-13v18L27 90v9l23-6Z',
    [['W', 'M50 0C42 4 41 14 41 24v12L0 62v13l41-13v18L27 90v9l23-6Z'], ['L', 'M41 48 0 70v5l41-13ZM41 80 27 94v5l23-6Z'], ['E', 'M50 14l-5 8 5 5Z']])),
  rocket: turn(40, half('M50 0C35 12 30 30 31 48L15 66l3 24 16-12h16Z',
    [['W', 'M50 0C35 12 30 30 31 48l3 30h16Z'], ['L', 'M31 48 15 66l3 24 16-12Z'], ['E', 'M50 26a11 11 0 0 0 0 22ZM34 70h16v5H34Z']], face('L', 'M50 31a6 6 0 0 0 0 12 6 6 0 0 0 0-12Z') + `<g stroke="E" stroke-width="7" stroke-linejoin="round">${face('E', 'M39 82h22L50 104Z')}</g>` + face('L', 'M39 82h22L50 104Z') + face('W', 'M45 82h10l-5 12Z'))),
  helmet: half('M50 0C38 0 28 6 24 14 14 24 10 38 11 54l4 32 19 14 5-22-3-6h7l7 10Z',
    [['W', 'M50 14C28 14 12 30 11 54l4 32 19 14 5-22-15-22 18 2 4 8 4 4Z'], ['F', 'M50 0C38 0 28 6 24 14l2 8c8-6 15-8 24-8Z'], ['L', 'M11 54l4 32 19 14 5-22-10-15Z'], ['E', 'M22 50l20 4 4 9v30l-6-8-1-7-15-22Z'], ['L', 'M50 18l-5 34 5 34Z']]),
  snake: half('M50 2 32 6 12 28 2 52l14 14 14 2 4 32 10-24h6Z',
    [['W', 'M50 2 32 6 12 28 2 52l14 14 20 2 14 8Z'], ['L', 'M12 28 2 52l14 14 14 2 6-6-16-10Z'], ['L', 'M50 2 42 4l-6 22 14 30Z'], ['E', 'M14 38l26 14-2 10-14-4Z'], ['W', 'M28 66l6 34 10-24-6-10Z'], ['E', 'M50 66l-10-4-2 8 6 8h6Z'], ['E', 'M46 55l-4-3v5Z'], ['F', 'M32 12l6-3-3 13-9 5ZM22 24l-7 11 10 3 4-8Z']], line('E', 9, 'M50 72v15m0 0-6 9m6-9 6 9') + line('L', 4, 'M50 72v15m0 0-6 9m6-9 6 9')),
  crown: whole('M50 6 66 38 96 20 86 90H14L4 20 34 38Z',
    face('W', 'M50 6 34 38 50 70Z') + face('L', 'M50 6l16 32L50 70Z') + face('W', 'M4 20l30 18 16 32H11Z') + face('L', 'M4 20l7 50h12Z') + face('W', 'M66 38 50 70h27Z') + face('L', 'M96 20 66 38l11 32h12Z') + face('E', 'M10 70h80v6H10Z') + face('W', 'M12 76h38v14H14Z') + face('L', 'M50 76h38l-2 14H50Z') + face('F', 'M50 77l6 6-6 6-6-6ZM29 78l5 5-5 5-5-5ZM71 78l5 5-5 5-5-5Z')),
  horns: half('M50 32H36C20 30 12 20 12 0-4 16-4 44 20 50L6 58l18 6 8 24 18 12Z',
    [['W', 'M36 32C20 30 12 20 12 0-4 16-4 44 22 50h14Z'], ['L', 'M12 0C-4 16-4 44 22 50l10-6C10 40 4 22 12 0Z'], ['L', 'M22 50 6 58l18 6Z'], ['W', 'M50 32H36L20 50l4 14 8 24 18 12Z'], ['L', 'M20 50l4 14 8 24 4-22Z'], ['E', 'M27 52l15 8-2 7-9-4Z'], ['L', 'M50 72l-12 4-6 12 18 12Z'], ['E', 'M46 82l-8-1 2 7Z'], ['L', 'M50 32h-6l6 24Z']]),
  fin: whole('M6 78C32 66 38 18 90 0 74 28 76 54 96 78Z',
    face('W', 'M6 78C32 66 38 18 90 0 74 28 76 54 96 78Z') + face('L', 'M90 0C74 28 76 54 96 78H72C58 52 64 24 90 0Z') + face('E', 'M46 44l14 4-16 3ZM40 54l18 4-20 3Z') + line('E', 20, 'M4 86q11.500-9 23 0t23 0 23 0 23 0') + line('W', 9, 'M4 86q11.500-9 23 0t23 0 23 0 23 0')),
  waves: whole('M0 88C2 40 32 8 66 12c24 3 34 24 24 40-6-10-18-14-28-8-10 7-5 20 9 22 11 2 21-2 29-8v30Z',
    face('W', 'M0 88C2 40 32 8 66 12c24 3 34 24 24 40-6-10-18-14-28-8-10 7-5 20 9 22 11 2 21-2 29-8v30Z') + face('L', 'M22 88C14 58 34 26 62 26c12 0 22 6 28 26-6-10-18-14-28-8-10 7-5 20 9 22 11 2 21-2 29-8v30Z') + face('E', 'M44 88c-8-22 0-40 14-44-8 8-6 20 13 22 11 2 21-2 29-8v10c-14 8-30 8-40 0 4 10 20 16 40 12v8Z')),
  sun: { out: Array.from({ length: 12 }, (_, i) => `<path d="M${point(50, i, 12)}L${point(24, i + .75, 12)}L${point(24, i - .75, 12)}Z"/>`).join(''), art: Array.from({ length: 12 }, (_, i) => face('W', `M50 50L${point(26, i - .75, 12)}L${point(50, i, 12)}Z`) + face('L', `M50 50L${point(50, i, 12)}L${point(26, i + .75, 12)}Z`)).join('') + '<circle cx="50" cy="50" r="25" fill="E"/><circle cx="50" cy="50" r="20" fill="W"/>' + face('L', 'M50 30a20 20 0 0 1 0 40c8-10 8-30 0-40Z') },
  ball: whole('M50 4a46 46 0 1 1 0 92 46 46 0 1 1 0-92Z', '<circle cx="50" cy="50" r="46" fill="W"/>' + face('L', 'M72 10a46 46 0 0 1-54 73C52 84 82 50 72 10Z') + line('E', 6, 'M50 4v92M4 50h92M18 17q30 33 0 66M82 17q-30 33 0 66')),
};
const mascots = {
  bolt: 'lightning bolt thunder thunderbolt voltage shock charger surge electric',
  flame: 'blaze fire flame heat inferno phoenix dragon ember burn torch firebird',
  twister: 'storm tornado cyclone hurricane twister whirlwind typhoon',
  peak: 'summit mountain peak mountaineer avalanche alpine nugget',
  star: 'comet star allstar meteor galaxy shootingstar cosmo',
  wolf: 'wolf wolves wolfpack timberwolves husky huskies coyote',
  cat: 'panther tiger lion wildcat cougar jaguar bobcat leopard cheetah puma lynx',
  bear: 'bear grizzly grizzlies bruin cub',
  paw: 'bulldog dawg dog',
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
  ball: 'hoop hooper baller basketball swish bucket',
};
const symbolFor = new Map(Object.entries(mascots).flatMap(([symbol, words]) => words.split(' ').map(word => [word, symbol])));
// Field, dark edge, accent and the accent in shadow. Orange stays reserved for the main action.
const colors = [
  ['#1f5fd0', '#0a1f49', '#a9d0ff', '#6f9fe6'], ['#0b7f6d', '#04312b', '#ffd873', '#d9a738'], ['#1f3f7c', '#0a1a38', '#9fe0ff', '#5fa9d8'],
  ['#b3263a', '#450b17', '#ffcfae', '#e29a78'], ['#5f35b8', '#23104b', '#ffd45e', '#d99f1e'], ['#0b7f9c', '#06303c', '#b5f1ff', '#6cc3da'],
  ['#2f7a3a', '#0f2f16', '#d3ecc0', '#94c37c'], ['#96256d', '#3e0c2d', '#ffc6e9', '#dc84ba'], ['#45546f', '#161f31', '#ffd873', '#d9a738'],
];
const hash = text => { let value = 7; for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) >>> 0; return (value ^ value >>> 9) >>> 0; };
const pick = name => hash(String(name).trim().toLowerCase());

// The team's own color, for the light behind its crest.
export const teamColor = name => colors[pick(name) % colors.length][0];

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
// The badge behind the symbol: its outer edge, its field, and the half of the field in shadow.
const badges = {
  shield: ['M50 3 91 13v35c0 24-16 40-41 49C25 88 9 72 9 48V13Z', 'M50 10 84 18.500v29.500c0 19-12 32-34 41-22-9-34-22-34-41V18.500Z', 'M50 10 84 18.500v29.500c0 19-12 32-34 41Z'],
  round: ['M50 3a47 47 0 1 1 0 94 47 47 0 1 1 0-94Z', 'M50 10a40 40 0 1 1 0 80 40 40 0 1 1 0-80Z', 'M50 10a40 40 0 1 1 0 80Z'],
  hex: ['M50 2 92 25v50L50 98 8 75V25Z', 'M50 10 85 29v42L50 90 15 71V29Z', 'M50 10 85 29v42L50 90Z'],
};
const badgeFor = { fin: 'round', waves: 'round', ball: 'round', sun: 'round', star: 'round', rocket: 'round', plane: 'round', twister: 'round', horns: 'hex', snake: 'hex', bear: 'hex', helmet: 'hex', paw: 'hex' };
// Each symbol is drawn once per color, then reused.
const drawn = new Map();
function symbolArt(symbol, row) {
  const key = symbol + row;
  if (!drawn.has(key)) {
    const [F, E, L, M] = colors[row], tones = { W: '#fff', L, M, E, F }, { out, art } = symbols[symbol];
    const ink = art.replace(/(fill|stroke)="([WLMEF])"/g, (_, what, tone) => `${what}="${tones[tone]}"`);
    drawn.set(key, [`<g fill="#fff" stroke="#fff" stroke-width="15" stroke-linejoin="round">${out}</g>`, `<g fill="${E}" stroke="${E}" stroke-width="8" stroke-linejoin="round">${out}</g><g fill="${L}">${out}</g>${ink}`]);
  }
  return drawn.get(key);
}
export function teamLogo(name, className = 'club') {
  const value = pick(name), row = value % colors.length, [fill, edge, light] = colors[row];
  const symbol = teamSymbol(name), initials = teamInitials(name), [outer, inner, shadow] = badges[symbol ? badgeFor[symbol] || 'shield' : ['shield', 'round', 'hex'][(value >>> 4) % 3]];
  const at = 'transform="translate(15 13) scale(.7)"', art = symbol && symbolArt(symbol, row);
  return `<svg class="${className} team-logo" viewBox="0 0 100 100" width="24" height="24" aria-hidden="true">
    ${art ? `<g ${at}>${art[0]}</g>` : ''}<path fill="${edge}" stroke="#fff" stroke-width="3" d="${outer}"/><path fill="${fill}" d="${inner}"/><path fill="${edge}" opacity=".3" d="${shadow}"/>${art
    ? `<g ${at}>${art[1]}</g>`
    : `<text x="50" y="${initials.length > 1 ? 67 : 70}" text-anchor="middle" font-size="${initials.length > 1 ? 52 : 62}" stroke="${edge}" style="--light:${light}">${initials.replace(/[&<>]/g, '')}</text>`}</svg>`;
}

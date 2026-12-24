// The stage: one game as a broadcast scoreboard. Two solid fields in the teams' colors, cut at the slant of the
// Fieldhouse mark. Home opens with it and every game page is headed by it.
import { arenaMark, crest, matchColors } from './identity.js';
const esc = text => String(text ?? '').replace(/[&<>"']/g, letter => `&#${letter.charCodeAt(0)};`);

export const stageArt = (home, away) => `<div class="stage-art" aria-hidden="true"><i class="one">${arenaMark(home)}</i><i class="two">${arenaMark(away)}</i></div>`;
export const stageStyle = matchColors;

/* `home` and `away` are {id, name, note, score, lost}. `note` is a team's record. Without scores the middle shows `when`
   and `day`. `state` is trusted markup, such as Q2 or Final. */
export function stageMatch({ home, away, state = '', live = false, when = '', day = '' }) {
  const soon = home.score === undefined;
  // The longest word of the two names sets the size of both, so they match and a word never breaks in two.
  const wide = word => [...word.toUpperCase()].reduce((sum, letter) => sum + (/[IJ1.']/.test(letter) ? .25 : /[MW]/.test(letter) ? .62 : .46), 0);
  const word = Math.max(2, ...`${home.name} ${away.name}`.split(/[\s-]+/).map(wide)).toFixed(2);
  const long = Math.max(home.name.length, away.name.length) > 22;
  // How much of the game has been played, one bar for each quarter.
  const quarter = live && +(/\bQ([1-4])\b/.exec(state)?.[1] || 0);
  const played = quarter ? `<span class="stage-quarters" aria-hidden="true">${[1, 2, 3, 4].map(n => `<i${n < quarter ? ' class="done"' : n === quarter ? ' class="now"' : ''}></i>`).join('')}</span>` : '';
  const side = (key, { id, name, note, score, lost }) => `<div class="stage-side ${key}${lost ? ' lost' : ''}${long ? ' long' : ''}">${crest(id, name)}
      <div class="stage-name" style="--word:${word}"><b>${esc(name)}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>${soon ? '' : `<strong data-score="${key}" role="group" aria-label="${esc(name)} score">${esc(score)}</strong>`}</div>`;
  return `<div class="stage-match${soon ? ' soon' : ''}">${stageArt(home.id, away.id)}${side('home', home)}
    <div class="stage-mid">${soon ? `<strong>${esc(when)}</strong><span>${esc(day)}</span>` : `<span class="stage-state">${live ? '<i class="live-dot"></i>' : ''}${state}</span>${played}`}</div>${side('away', away)}</div>`;
}

// The stage: one game, lit in its two teams' colors. Home opens with it and every game page is headed by it.
import { arenaMark, crest, matchColors } from './identity.js';
const esc = text => String(text ?? '').replace(/[&<>"']/g, letter => `&#${letter.charCodeAt(0)};`);

export const stageArt = (home, away, photo = true) => `<div class="stage-art" aria-hidden="true"><i class="stage-light"></i>${photo ? '<i class="stage-photo"></i>' : ''}${arenaMark(home)}${arenaMark(away)}</div>`;
export const stageStyle = matchColors;

/* `home` and `away` are {id, name, score, lost}. Without scores the middle shows `when` and `day`.
   `state` is trusted markup, such as Q2 or Final. */
export function stageMatch({ home, away, state = '', live = false, when = '', day = '' }) {
  const team = ({ id, name, lost }) => `<div class="stage-team${lost ? ' lost' : ''}">${crest(id, name)}<b>${esc(name)}</b></div>`;
  const points = (side, { name, score, lost }) => `<strong data-score="${side}"${lost ? ' class="lost"' : ''} role="group" aria-label="${esc(name)} score">${esc(score)}</strong>`;
  const middle = home.score === undefined ? `<div class="stage-time"><strong>${esc(when)}</strong><span>${esc(day)}</span></div>`
    : `<div class="stage-score">${points('home', home)}<span class="stage-state">${live ? '<i class="live-dot"></i>' : ''}${state}</span>${points('away', away)}</div>`;
  return `<div class="stage-match">${team(home)}${middle}${team(away)}</div>`;
}

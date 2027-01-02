// Under the demo game on a visitor's Home: everything one game adds up to, for a player and a team, and then a whole season.
// One demo player is followed all the way through. Every number comes from the scorebook, like on the real pages.
import { crest, matchColors } from './identity.js';
import { periodLabel, playerStats, rosterFor, scoringEvents, scoringState } from './scoring.js';
import { fieldGoals, playerGames, totalOf } from './player-season.js';
import { shotPicture } from './player-page.js';
import { onChart, zoneMap } from './shot-map.js';
import { calm } from './motion.js';

const spans = { game: 'One game', season: 'Whole season' };
const lines = [['points', 'Points'], ['rebounds', 'Rebounds'], ['assists', 'Assists']];
const placed = rows => rows.flatMap(row => row.events.filter(event => event.type === 'shot' && event.spot && event.value > 1));
const last = list => list.at(-1);
const isPlay = event => event.type === 'shot' || event.type === 'rebound' || event.type === 'assist';

// The player with the most to show: at least three finished games, each with shots on the floor.
// `prefer` is the name of the team to follow, when it has a player like that.
export function seasonStory(records, visible, prefer = '') {
  let best = null;
  for (const team of Object.values(records.teams)) {
    if (!team.tour || !Object.values(records.games).some(game => (game.home === team.id || game.away === team.id) && visible(game))) continue;
    for (const { id } of rosterFor(team)) {
      const games = playerGames(records, team.id, id, visible), shots = placed(games).length;
      if (games.length < 3 || games.some(row => placed([row]).length < 5) || games.at(-1).team !== team.id || best && (best.first > (team.name === prefer) || best.first === (team.name === prefer) && best.shots >= shots)) continue;
      best = { id, team, games, shots, first: team.name === prefer };
    }
  }
  if (!best) return null;
  const { team, games } = best, player = rosterFor(team).find(item => item.id === best.id);
  const mates = rosterFor(team).map(mate => ({ ...mate, games: playerGames(records, team.id, mate.id, visible) })).filter(mate => mate.games.length);
  const ours = games.map(row => ({ ...row, events: scoringEvents(row.game).filter(event => event.side === row.side && isPlay(event)) }));
  // The phone shows the demo's live game, or else the last one played.
  const sample = Object.values(records.games).filter(game => records.tours[game.tour]?.sample && scoringEvents(game).some(event => event.playerName));
  const live = sample.find(game => game.status === 'live') || last(games).game;
  // One game to look at closely: the one with the most of their shots on the floor.
  const pick = games.reduce((most, row) => placed([row]).length >= placed([most]).length ? row : most);
  return { player, team, games, ours, mates, live, pick, opponent: id => records.teams[id]?.name || '' };
}

// A parent's own team, and their player once the coach has said yes. Without one, the team itself takes the big card.
export function teamStory(records, team, visible, kid = '') {
  const mates = rosterFor(team).map(mate => ({ ...mate, games: playerGames(records, team.id, mate.id, visible) })).filter(mate => mate.games.length);
  const ours = [...new Map(mates.flatMap(mate => mate.games).map(row => [row.game.id, row])).values()].sort((a, b) => String(a.game.when).localeCompare(String(b.game.when)))
    .map(row => ({ ...row, events: scoringEvents(row.game).filter(event => event.side === row.side && isPlay(event)) }));
  if (!ours.length) return null;
  const player = mates.find(mate => mate.id === kid) || null, games = player?.games || ours.map(row => ({ ...row, points: row.own }));
  return { own: true, player, team, games, ours, mates, pick: last(games), opponent: id => records.teams[id]?.name || '' };
}

// Kept outside the page, so a redraw never turns it back or plays it again.
// The demo game above it is one game, so this opens on the season.
let span = 'season';
const arrived = new Set();

const num = (key, value, places = 0, unit = '') => `<span data-hz="${key}" data-value="${value}" data-places="${places}" data-unit="${unit}">${value.toFixed(places)}${unit}</span>`;
const rate = ({ makes, attempts }) => attempts ? makes / attempts : 0;
const bars = (key, line) => `<ul class="hz-bars">${[['Field goals', fieldGoals(line)], ['3-pointers', line.byValue[3]], ['Free throws', line.byValue[1]]].filter(([, shots]) => shots.attempts).map(([label, shots], i) =>
  `<li><span>${label}</span><b>${num(`${key}-rate-${i}`, Math.round(rate(shots) * 100), 0, '%')}</b><i aria-hidden="true"><i style="--w:${rate(shots).toFixed(3)}"></i></i></li>`).join('')}</ul>`;

// A phone with the game on it: the score, and the last few plays as they came in.
function phone(game, name, esc) {
  const plays = scoringEvents(game).filter(event => event.playerName && ['shot', 'rebound'].includes(event.type)).slice(-3).reverse(), made = { 1: 'a free throw', 2: 'a 2', 3: 'a 3' };
  return `<div class="hz-phone"><p>${crest(game.home, name(game.home))}<b>${game.hs ?? 0}</b><small>${game.status === 'live' ? `<i class="live-dot"></i>${esc(periodLabel(scoringState(game).period))}` : 'Final'}</small><b>${game.as ?? 0}</b>${crest(game.away, name(game.away))}</p>
    <ol>${plays.map(event => `<li><i class="${event.side}">${esc(event.jersey ?? '')}</i><span><b>${esc(event.playerName)}</b>${event.type === 'rebound' ? 'gets the rebound' : `${event.made ? 'makes' : 'misses'} ${made[event.value]}`}</span></li>`).join('')}</ol></div>`;
}
// `people` are a parent's players on this team, when there is more than one.
export function homeSeason({ story, esc, people = [] }) {
  const { player, team, games, ours, mates, live, opponent } = story, one = span === 'game', latest = story.pick;
  const rows = one ? [latest] : games, count = rows.length, places = one ? 0 : 1, total = totalOf(rows);
  const side = one ? [ours.find(row => row.game.id === latest.game.id)] : ours, club = playerStats(side.flatMap(row => row.events)), sum = key => side.reduce((all, row) => all + row[key], 0) / count;
  const won = ours.filter(row => row.outcome === 'W').length, versus = `vs ${opponent(latest.opponent)}`;
  const big = (key, line) => `<dl class="hz-numbers">${lines.map(([name, label]) => `<div><dt>${label}</dt><dd>${num(`${key}-${name}`, line[name] / count, places)}</dd></div>`).join('')}</dl>`;
  const peak = Math.max(...games.map(row => row.points));
  const box = mates.map(mate => {
    const own = one ? mate.games.filter(row => row.game.id === latest.game.id) : mate.games, line = totalOf(own);
    return own.length ? { mate, values: lines.map(([name]) => line[name] / own.length) } : null;
  }).filter(Boolean).sort((a, b) => b.values[0] - a.values[0]).slice(0, 5);
  const mine = story.own, head = mine ? `<h2 id="season-title">${player ? 'This season' : 'Team stats'}</h2>` : '<h2 id="season-title"><span>Every player.</span> <span>Every team.</span> <span>All season.</span></h2><p>Each game on its own, and how it all adds up. Demo stats.</p>';
  const score = `<dl class="hz-score"><div><dt>Points</dt><dd>${num('team-own', sum('own'), places)}</dd></div><div><dt>Allowed</dt><dd>${num('team-against', sum('against'), places)}</dd></div></dl>`;
  const named = `<div class="hz-name">${crest(team.id, team.name)}<p><b>${esc(team.name)}</b><small>${one ? `${latest.outcome === 'W' ? 'Beat' : 'Played'} ${esc(opponent(latest.opponent))}` : `${won}–${ours.length - won} this season`}</small></p></div>`;
  const others = `<dl class="hz-small">${lines.slice(1).map(([name, label]) => `<div><dt>${label}</dt><dd>${num(`team-${name}`, club[name] / count, places)}</dd></div>`).join('')}</dl>`;
  const table = `<section class="card" data-panel="box"><h3>${one ? 'Box score' : 'Team averages'}</h3><table class="hz-box"><thead><tr><th scope="col"><span class="vh">Player</span></th><th scope="col" aria-label="Points">PTS</th><th scope="col" aria-label="Rebounds">REB</th><th scope="col" aria-label="Assists">AST</th></tr></thead>
          <tbody>${box.map(({ mate, values }) => `<tr${mate.id === player?.id ? ' class="on"' : ''}><th scope="row">${esc(mate.name)}</th>${values.map((value, i) => `<td>${num(`box-${mate.number}-${i}`, value, places)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
  const pick = people.length > 1 ? `<div class="seg" role="group" aria-label="Player">${people.map(({ id, name }) => `<button type="button" data-act="homePlayer" data-id="${esc(id)}" aria-pressed="${id === player?.id}">${esc(name)}</button>`).join('')}</div>` : '';
  const map = `<div class="hz-map"><h3>${player ? 'Heat map' : 'Team heat map'}</h3>${shotPicture({ rows: player ? rows : side, team: team.name, chosen: 'heat', esc, plain: true })}</div>`;
  return `<section class="home-season${mine ? ' own' : ''}" aria-labelledby="season-title"><header><div>${head}</div>
      ${games.length > 1 ? `<div class="seg" role="group" aria-label="Show stats for">${Object.entries(spans).map(([id, label]) => `<button type="button" data-act="homeSpan" data-id="${id}" aria-pressed="${id === span}">${mine && id === 'game' ? 'Last game' : label}</button>`).join('')}</div>` : ''}</header>
    <div class="hz-grid">
      ${player ? `<section class="hz-player" data-panel="player"><div class="hz-who">${mine ? `<div class="hz-top"><h3>Player stats</h3><button type="button" class="ghost" data-act="playerOpen" data-id="${esc(player.id)}" data-b="${esc(team.id)}">All stats</button></div>` : '<h3>Player stats</h3>'}${pick}
          <div class="hz-name">${crest(team.id, team.name)}<p><b>${esc(player.name)}</b><small>${one ? esc(versus) : `Average of ${count} game${count === 1 ? '' : 's'}`}</small></p></div>${big('player', total)}${bars('player', total)}</div>
        ${map}</section>
      <section class="card hz-team" data-panel="team" style="${matchColors(team.id)}"><h3>Team stats</h3>
        ${named}${score}${bars('team', club)}${others}</section>`
      : `<section class="hz-player wide" data-panel="team"><div class="hz-who">${named}${score.replace('hz-score', 'hz-numbers')}${bars('team', club)}${others}</div>${map}</section>`}
      <div class="hz-tiles">
        ${table}
        <section class="card" data-panel="trend"><h3>Game by game</h3><ul class="hz-trend">${games.slice(-6).map(row => `<li${!one || row === latest ? ' class="on"' : ''}><b>${row.points}</b><i style="--h:${(row.points / peak).toFixed(3)}"></i>${crest(row.opponent, opponent(row.opponent))}<span class="vh">points ${esc(`vs ${opponent(row.opponent)}`)}</span></li>`).join('')}</ul></section>
        <section class="card" data-panel="zones"><h3>Shooting zones</h3>${zoneMap((player ? rows : side).flatMap(row => row.events.filter(event => event.type === 'shot').map(event => onChart({ ...event, side: 'home', basket: event.basket || (event.spot?.x > 47 ? 'right' : 'left') }))))}</section>
        ${mine ? '' : `<section class="card hz-live" data-panel="live"><header><h3>Live play-by-play</h3><p>Updates from anywhere</p></header>${phone(live, opponent, esc)}</section>`}
      </div></div></section>`;
}

const ease = t => 1 - (1 - t) ** 3;
// Numbers run from where they were to where they are, bars grow and the heat map fills in from its hottest spot.
function run(panel, was) {
  if (calm()) return;
  const nodes = [...panel.querySelectorAll('[data-hz]')].map(node => ({ node, from: was?.get(node.dataset.hz) ?? 0, to: Number(node.dataset.value), places: Number(node.dataset.places), unit: node.dataset.unit }))
    .filter(({ from, to }) => from !== to), began = performance.now(), turn = panel._turn = (panel._turn || 0) + 1;
  (function step(now) {
    if (!panel.isConnected || panel._turn !== turn) return;
    const t = Math.min(1, Math.max(0, now - began) / 650);
    for (const { node, from, to, places, unit } of nodes) node.textContent = (from + (to - from) * ease(t)).toFixed(places) + unit;
    if (t < 1) requestAnimationFrame(step);
  })(began);
  if (!was) for (const bar of panel.querySelectorAll('.hz-bars i > i')) bar.animate([{ width: 0 }, {}], { duration: 650, easing: 'cubic-bezier(.2,.75,.25,1)' });
  // The plays arrive one by one, oldest first.
  if (!was) [...panel.querySelectorAll('.hz-phone li')].reverse().forEach((play, i) => play.animate([{ opacity: 0, transform: 'translateY(-12px)' }, {}], { duration: 340, delay: 200 + i * 420, easing: 'ease-out', fill: 'backwards' }));
  if (!was) panel.querySelectorAll('.hz-trend i').forEach((bar, i) => bar.animate([{ height: 0 }, {}], { duration: 420, delay: i * 70, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' }));
  for (const cell of panel.querySelectorAll('.shot-heat path')) cell.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: (1 - Number(cell.style.getPropertyValue('--n'))) * 480, fill: 'backwards' });
  panel.querySelectorAll('.shot-zone').forEach((zone, i) => zone.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 300, delay: i * 40, fill: 'backwards' }));
}
let watcher = null, watched = null;
// Called after every draw. Each panel plays once, the first time it is seen.
export function playHomeSeason(root) {
  if (!root) { watcher?.disconnect(); watched = null; return; }
  if (watched === root || typeof IntersectionObserver === 'undefined') return;
  watched = root;
  watcher?.disconnect();
  watcher = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      const name = target.dataset.panel;
      watcher.unobserve(target);
      if (arrived.has(name)) continue;
      arrived.add(name);
      run(target);
    }
  }, { threshold: .2 });
  for (const panel of root.querySelectorAll('[data-panel]')) if (!arrived.has(panel.dataset.panel)) watcher.observe(panel);
}
// One game or the season. `draw` puts the new numbers on the page, and they then run from the old ones.
export function showSpan(next, root, draw) {
  if (!spans[next] || next === span) return;
  const was = new Map([...root.querySelectorAll('[data-hz]')].map(node => [node.dataset.hz, Number(node.dataset.value)]));
  span = next;
  draw();
  for (const panel of document.querySelectorAll('.home-season [data-panel]')) if (panel.dataset.panel !== 'live') { arrived.add(panel.dataset.panel); run(panel, was); }
}

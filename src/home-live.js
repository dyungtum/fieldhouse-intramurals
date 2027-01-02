// The top of Home: a game told shot by shot. A visitor sees the demo game. Someone with a team sees that team's own game:
// the one being played now, or the end of their last one again.
// The camera sees it, the play-by-play gets a line, then the player's and both teams' numbers change.
import { arena, flightTime, fly, homeCourt, scene, wake } from './arena.js';
import { crest, icon } from './identity.js';
import { playerStats, pointsFor, scoringEvents, scoringState, sides } from './scoring.js';
import { calm } from './motion.js';
import { fieldGoals } from './player-season.js';

const plays = { 1: 'a free throw', 2: 'a 2', 3: 'a 3' };
const isShot = event => event.type === 'shot' && event.spot;
const unbroken = trace => trace?.length > 1 && trace.every((point, i) => !i || point[0] - trace[i - 1][0] <= 85);
// A path with a hole in it isn't drawn here. That shot is a mark like any other.
const whole = event => event.trace && !unbroken(event.trace) ? { ...event, trace: undefined } : event;
const courtOf = events => events.findLast(event => event.court)?.court || homeCourt;

// The last shots, starting with a make the cameras never lost sight of and, if there is one, a miss right after it. A rebound or assist belongs to the shot before it.
// `any` takes a game without an unbroken track too, and then starts a dozen shots from the end.
export function storyOf(game, teams, any = false) {
  const events = scoringEvents(game).map(whole), steps = events.flatMap((event, i) => isShot(event) ? [i] : []);
  const opens = (i, n) => n >= steps.length - 18 && events[i].made && events[i].value > 1 && unbroken(events[i].trace);
  const withMiss = steps.findIndex((i, n) => opens(i, n) && events[steps[n + 1]]?.made === false), tracked = withMiss < 0 ? steps.findIndex(opens) : withMiss, first = tracked < 0 && any && steps.length ? Math.max(0, steps.length - 12) : tracked;
  return first < 0 ? null : { game, events, steps, first, court: courtOf(events), names: Object.fromEntries(sides.map(side => [side, teams[game[side]].name])) };
}
// Kept outside the page, so a redraw picks up where the story was.
let at = -1, stopped = false, timer = 0, running = null, told = '', playing = '', flown = '';

function read(story, step) {
  const { events, steps, game } = story, shot = events[steps[step]], until = steps[step + 1] ?? events.length;
  const before = events.slice(0, steps[step]), after = events.slice(0, until), opening = scoringState(game).opening;
  const score = list => Object.fromEntries(sides.map(side => [side, opening[side] + list.filter(event => event.side === side).reduce((sum, event) => sum + pointsFor(event), 0)]));
  return { shot, before, after, score, assist: events.slice(steps[step] + 1, until).find(event => event.type === 'assist'),
    rebound: shot.made ? undefined : events.slice(steps[step] + 1, until).find(event => event.type === 'rebound') };
}
const shirt = event => `<i class="hl-shirt ${event.side}">${event.jersey ?? ''}</i>`;
// The newest line is on top. A rebound is a play of its own, and `caught` says whether the latest one has happened yet.
function feed(story, step, esc, caught = true) {
  const rows = [];
  for (let n = step; n >= 0 && rows.length < 3; n--) {
    const { shot, assist, rebound, after, score } = read(story, n), now = score(after);
    // A hidden name is the jersey number, and the shirt already shows that.
    const line = (event, words, more = '') => `<li data-play="${esc(event.id)}">${shirt(event)}<span>${/^#|^$/.test(event.playerName || '') ? `<b>${words[0].toUpperCase()}${words.slice(1)}</b>` : `<b>${esc(event.playerName)}</b> ${words}`}${more}</span><strong>${now.home}–${now.away}</strong></li>`;
    if (rebound && (caught || n < step)) rows.push(line(rebound, 'gets the rebound'));
    rows.push(line(shot, `${shot.made ? 'makes' : 'misses'} ${plays[shot.value]}`, assist ? `<small>Assist: ${esc(assist.playerName)}</small>` : ''));
  }
  return rows.slice(0, 3).join('');
}
// One player's numbers. `gain` is what the last play just added, such as { points: 3 }.
function player(shot, events, esc, gain = {}) {
  const own = events.filter(event => event.playerId === shot.playerId), line = playerStats(own);
  return `<p class="hl-name">${shirt(shot)}<b>${esc(shot.playerName)}</b></p>
    <dl>${[['points', 'Points'], ['rebounds', 'Rebounds'], ['assists', 'Assists']].map(([key, label]) => `<div><dt>${label}</dt><dd>${line[key]}${gain[key] ? `<em>+${gain[key]}</em>` : ''}</dd></div>`).join('')}</dl>
    <p class="hl-shots"><span>Shots</span>${own.filter(event => event.type === 'shot').slice(-9).map(event => `<i class="${event.made ? 'made' : ''}"></i>`).join('')}</p>`;
}
function team(events) {
  const [home, away] = sides.map(side => playerStats(events.filter(event => event.side === side)));
  const rate = line => {
    const { makes, attempts } = fieldGoals(line);
    return attempts ? Math.round(makes / attempts * 100) : 0;
  };
  return [['Field goals', rate(home), rate(away), '%'], ['3-pointers', home.byValue[3].makes, away.byValue[3].makes, ''], ['Rebounds', home.rebounds, away.rebounds, '']].map(([label, a, b, unit]) =>
    `<li><b>${a}${unit}</b><span>${label}</span><b>${b}${unit}</b><i style="--a:${a + b ? a / (a + b) : .5}"></i></li>`).join('');
}
function floor(story, step) {
  const { events, steps, court } = story, { shot } = read(story, step);
  return arena({ kind: 'full', shots: events.slice(0, steps[step] + 1).filter(isShot), latest: shot, court, teams: story.names, name: `${story.names.home} against ${story.names.away}`,
    describe: event => `${event.playerName}, ${event.made ? 'made' : 'missed'}` }).replace('<svg', '<svg preserveAspectRatio="xMidYMid meet"');
}
// Each unit is fixed to the back of its backboard and looks at the floor, with a short line from its name. They are drawn in
// pixels: `--hl` undoes the scale of the picture, so they are as easy to read on a phone as on a computer.
function unit(story) {
  const s = scene('full', story.court), { length, width, height, rim } = story.court, back = rim - 1.25;
  return [[back, 'left'], [length - back, 'right']].map(([x, side]) => {
    const [a, b] = s.at([x, width / 2, height + .9]);
    return `<g class="hl-cam ${side}" transform="translate(${a.toFixed(1)} ${b.toFixed(1)})"><g class="hl-size"><g transform="${side === 'right' ? 'scale(-1 1) ' : ''}translate(-8 0)">
      <circle class="hl-pulse" cx="-16" r="9"/><path class="hl-lead beside" d="M-34 0h-9"/><path class="hl-lead above" d="M-22 -11v-9"/><path class="hl-arm" d="M-10 0h18"/>
      <rect x="-32" y="-7" width="18" height="14" rx="4"/><path class="hl-lens" d="M-14 -3.5l6 -3v13l-6 -3z"/><circle class="hl-lens" cx="-26.5" cy="-1.5" r="2"/></g>
      <text><tspan x="0">QuantaTracker</tspan><tspan x="0" dy="1.15em">camera</tspan></text></g></g>`;
  }).join('');
}
const fit = root => {
  const scale = root.querySelector('.home-court svg')?.getScreenCTM()?.a;
  if (scale) root.style.setProperty('--hl', (1 / scale).toFixed(3));
};
const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => entries.forEach(({ target }) => fit(target)));

// `label` stands beside the period and `words` beside the court. `kid` keeps the player panel on one player, and `ask`
// fills it when this person has no player yet. A live game isn't told again: only its newest shot flies.
export function homeLive({ story, esc, actions, label = 'Demo', words = '', titles = {} }) {
  const { game, steps } = story, again = told !== game.id, live = story.live;
  if (again) { told = game.id; at = -1; }
  if (live) at = steps.length - 1;
  if (at < story.first || at >= steps.length) at = matchMedia('(prefers-reduced-motion: reduce)').matches ? steps.length - 1 : story.first;
  const { shot, rebound, after, score } = read(story, at), now = score(after);
  const mark = side => `<span class="${side}">${crest(game[side], story.names[side])}<b>${esc(story.names[side])}</b><strong data-hl="${side}">${now[side]}</strong></span>`;
  return `<section class="home-hero home-live"${label === 'Demo' ? ' data-demo' : ''} aria-labelledby="home-hero-title"><div class="home-hero-in"><div class="home-court">${floor(story, at).replace(/<\/svg>$/, `${unit(story)}</svg>`)}</div>
      <div class="hl-bug" role="img" aria-label="${esc(label)} game. ${esc(story.names.home)} against ${esc(story.names.away)}">${mark('home')}<small>${live || label === 'Demo' ? '<i class="live-dot"></i>' : ''}<span data-hl="period">Q${shot.period}</span><em>${esc(label)}</em></small>${mark('away')}</div>
      <div class="home-hero-text">${words || '<div><h2 id="home-hero-title">Every shot,<br>tracked.</h2><p>AI cameras at the hoop keep the stats by themselves. Follow every play from anywhere.</p></div>'}<div class="home-hero-actions">${actions}</div></div></div>
    <div class="hl-panels"><section data-hl="feed-panel"><h3>${esc(titles.feed || 'Follow live')}</h3><p>${esc(titles.feedNote || 'Every play, as it happens')}</p><ol data-hl="feed">${feed(story, at, esc)}</ol></section>
      <section data-hl="player-panel">${story.ask || `<h3>${esc(titles.player || 'Player stats')}</h3><p>${esc(titles.playerNote || 'Right up to the last shot')}</p><div data-hl="player">${player(story.kid || rebound || shot, after, esc)}</div>`}</section>
      <section data-hl="team-panel"><h3>Team stats</h3><p><span class="home">${esc(story.names.home)}</span><span class="away">${esc(story.names.away)}</span></p><ul data-hl="team">${team(after)}</ul></section></div>
    ${live ? '' : `<button type="button" class="hl-pause" data-act="homePause" aria-label="${stopped ? 'Play' : 'Pause'} the ${label === 'Demo' ? 'demo' : 'replay'}">${icon(stopped ? 'play' : 'pause')}</button>`}</section>`;
}

const find = (root, name) => root.querySelector(`[data-hl="${name}"]`);
function lit(root, name) {
  const panel = find(root, name);
  panel?.animate?.([{ borderColor: 'var(--brand)' }, { borderColor: 'var(--brand)', offset: .4 }, {}], { duration: 1300, easing: 'ease-out' });
}
// One shot, in the order it happens.
function show(root, story, step, esc) {
  const { shot, rebound, before, after, score } = read(story, step), svg = root.querySelector('.home-court svg'), box = document.createElement('template');
  box.innerHTML = floor(story, step);
  svg.querySelector('.ar-shots').replaceChildren(...box.content.querySelector('.ar-shots').childNodes);
  svg.querySelector('.ar-flight').replaceChildren();
  // Everything starts from before the shot, so each number is seen to change.
  const was = score(before);
  for (const side of sides) find(root, side).textContent = was[side];
  if (step) find(root, 'feed').innerHTML = feed(story, step - 1, esc);
  // The panel stays on someone's own player, and only moves when that player does something.
  const card = (event, events, gain) => { const node = find(root, 'player'), own = story.kid; if (node && (!own || !gain || event.playerId === own.playerId)) node.innerHTML = player(own || event, events, esc, gain); return Boolean(node) && (!own || event.playerId === own.playerId); };
  card(shot, before);
  find(root, 'team').innerHTML = team(before);
  find(root, 'period').textContent = `Q${shot.period}`;
  const tracked = shot.trace?.length > 1, left = (shot.side === 'home');
  svg.querySelector(`.hl-cam.${left ? 'left' : 'right'} .hl-pulse`)?.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 1000, iterations: 1, easing: 'ease-out' });
  if (tracked) fly(wake(svg, story.court), shot);
  const wait = flightTime(shot) || 350, now = score(after), later = (ms, run) => setTimeout(() => root.isConnected && running === root && told === story.game.id && at === step && find(root, 'feed') && run(), wait + ms);
  later(0, () => {
    for (const side of sides) {
      const node = find(root, side);
      if (node.textContent !== String(now[side])) { node.textContent = now[side]; node.animate([{ transform: 'translateY(40%)', opacity: 0 }, {}], { duration: 260, easing: 'ease-out' }); }
    }
    add(false);
  });
  const add = caught => {
    const list = find(root, 'feed');
    list.innerHTML = feed(story, step, esc, caught);
    list.firstElementChild.animate([{ transform: 'translateY(-12px)', opacity: 0 }, {}], { duration: 320, easing: 'ease-out' });
    lit(root, 'feed-panel');
  };
  const shown = rebound ? after.filter(event => event !== rebound) : after, points = pointsFor(shot);
  later(450, () => { if (card(shot, shown, { points })) lit(root, 'player-panel'); });
  later(900, () => { find(root, 'team').innerHTML = team(shown); if (!rebound) lit(root, 'team-panel'); });
  // After a miss, somebody gets the ball.
  if (rebound) {
    later(1300, () => add(true));
    later(1750, () => { if (card(rebound, after, { rebounds: 1 })) lit(root, 'player-panel'); });
    later(2200, () => { find(root, 'team').innerHTML = team(after); lit(root, 'team-panel'); });
    return wait + 3900;
  }
  return wait + 2500;
}
// Called after every draw. It waits while nobody can see it, and never starts with "reduce motion" on.
export function playHomeLive(root, story, esc) {
  if (!root || !story) { clearTimeout(timer); running = null; return; }
  fit(root);
  // A redraw can keep the page and change the team, so the game counts too.
  if (running === root && playing === story.game.id && !story.live) return;
  playing = story.game.id;
  sized?.disconnect();
  sized?.observe(root);
  running = root;
  clearTimeout(timer);
  if (story.live) {
    const newest = story.events[story.steps.at(-1)].id;
    if (flown !== newest && !calm()) { flown = newest; timer = setTimeout(() => root.isConnected && running === root && told === story.game.id && show(root, story, at, esc), 500); }
    return;
  }
  const next = first => {
    if (!root.isConnected || running !== root || playing !== story.game.id || told !== playing) return;
    let wait = 600;
    const { bottom } = root.getBoundingClientRect();
    if (!stopped && !calm() && bottom > 200) {
      if (!first) at = at + 1 < story.steps.length ? at + 1 : story.first;
      wait = show(root, story, at, esc);
      first = false;
    }
    timer = setTimeout(() => next(first), wait);
  };
  timer = setTimeout(() => next(true), 500);
}
export function pauseHomeLive() { stopped = !stopped; return stopped; }

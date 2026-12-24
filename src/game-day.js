import {arena,fly,wake} from './arena.js';
import {contactOf,court,describe,feed,jersey,legend,reels,rimLabel,rimMap,shotDistance,splits,youthCourt} from './gamecast.js';
import {collections,openReplays,shotBook} from './replays.js';
import { crest, icon, matchColors } from './identity.js';
import { stageArt, stageMatch, stageStyle } from './stage.js';
import { calm, tick } from './motion.js';
import { canScore, canSeeTournamentStats } from './demo-auth.js';
import { ScoreConflictError, ScoreMatchupError, periodLabel, periodScores, playerLines, playerStats, statNames, isStat, rosterFor, leadSummary, scoreProgression, scoreSnapshot, scoringEvents, scoringState, shownScoring, isNumberOnly, numberAndName, pointsFor, shotValues, sides } from './scoring.js';

const showcase = 'demo-hoops-classic';
const unassignedId = '__unassigned';
const unassignedPlayer = side => ({ id: unassignedId, side, name: 'Unassigned shooter', number: '' });
const hosted=typeof document!=='undefined'&&!!document.querySelector('meta[name=fieldhouse-api]');
const statusLabel = { scheduled: 'Scheduled', live: hosted?'Live':'Demo live', final: 'Final', forfeit: 'Forfeit' };
const shotLabel = { 1: 'Free throw', 2: '2-pointer', 3: '3-pointer' };
const typeNames = { 1: 'Free throws', 2: 'Two-pointers', 3: 'Three-pointers' };
const signedPoints = points => points < 0 ? `−${Math.abs(points)}` : points > 0 ? `+${points}` : '—';
// Match the single-column scoring layout. Keep the last play next to the score.
const shortScorekeeper = '(max-width: 960px)';
const phone = '(max-width: 680px)';
// Every role sees the same views in the same order.
const views = { summary: 'Summary', plays: 'Gamecast', box: 'Box score', teams: 'Team stats' };
export const searchText = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const searchTerms = value => searchText(value).match(/\bcourt (?:\d+[a-z]?|[a-z])\b|\S+/g) || [];
export const matchesSearch = (text, terms) => terms.every(term => term.includes(' ')
  ? ` ${text} `.includes(` ${term} `)
  : text.includes(term));

export function matchupTeamLabels(home, away) {
  const names = [home, away];
  const words = names.map(name => name.split(/\s+/));
  const firstDifferentWord = words[0].findIndex((word, index) => word.toLowerCase() !== words[1][index]?.toLowerCase());
  const sharedWords = firstDifferentWord < 0 ? Math.min(words[0].length, words[1].length) : firstDifferentWord;
  const differentNames = home.toLowerCase() !== away.toLowerCase();
  const sameLastWord = words[0].at(-1).toLowerCase() === words[1].at(-1).toLowerCase();
  return Object.fromEntries(sides.map((side, index) => {
    const teamWords = words[index];
    const variantIndex = sameLastWord ? Math.min(sharedWords, teamWords.length - 1) : teamWords.length - 1;
    const variant = teamWords[variantIndex];
    const prefix = differentNames ? teamWords.slice(0, Math.min(sharedWords, teamWords.length - 1)).join(' ') : '';
    return [side, {
      name: names[index], prefix, variant,
      leading: teamWords.slice(0, variantIndex).join(' '),
      trailing: teamWords.slice(variantIndex + 1).join(' '),
      shortName: prefix ? variant : teamWords[0],
    }];
  }));
}

function percentage(makes, attempts) {
  return attempts ? `${Math.round(100 * makes / attempts)}%` : '—';
}

export function createGameDay({ records, account, requestAccess, poolStandings, teamNote = () => '', gameCards = () => '', refreshGames, gameRoute, publishedGame, publishedTournament = () => false, visibleTournament = publishedTournament, previousScheduleText = () => '', visible, usingSavedSchedule, savedScheduleFreshness = () => '', startsLater = () => false, extraActions = () => [], moreMenu = () => '', infoTip = () => '', esc, formatDate, shortDate = formatDate, save, draw, patchChildren, openForm, openDialog, closeDialog, resumeDialog, confirm, fail }) {
  let gameId = '';
  let historicalGame = '';
  try {
    gameId = sessionStorage.getItem('fieldhouse-selected-game') || '';
    historicalGame = sessionStorage.getItem('fieldhouse-history-game') || '';
  } catch {}
  let side = 'home';
  let playerId = '';
  let value = 2;
  let section = 'plays';
  let showLead = false;
  let playPeriod = 0;
  let chartPlayer = '';
  let courtSide = '';
  let sectionFromLink = false;
  // On a phone the scorekeeper has scoring as its own tab, open first.
  let scoringTab = true;
  let pending = false;
  const lastShooter = { home: '', away: '' };
  const liveDialogs = new WeakMap();

  function markup(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content;
  }

  const teamName = id => records.teams[id]?.name || 'TBD';
  const roster = (game, teamSide) => rosterFor(records.teams[game[teamSide]]);
  const gameRoster = game => sides.flatMap(key => [...roster(game, key).map(player => ({ ...player, side: key })), unassignedPlayer(key)]);
  const chosenPlayer = players => players.find(player => player.side === side && player.id === playerId) ||
    players.find(player => player.side === side && player.id === unassignedId);
  const isBasketball = game => {
    const sport = records.leagues[game.league]?.sport || records.tours[game.tour]?.sport;
    return game.tour && game.home && game.away && /^basketball$/i.test(records.sports[sport]?.name?.trim());
  };
  const canOpen = game => visible(game) && isBasketball(game) && records.tours[game.tour] &&
    (visibleTournament(game.tour) || canSeeTournamentStats(account(), game.tour) || game.tour === showcase);
  const canOpenLink = game => !!game && (hosted || game.tour === showcase) && canOpen(game) && !records.tours[game.tour].archive;
  const canShare = game => canOpenLink(game) && publishedGame(game);
  const status = game => game.status === 'live' && usingSavedSchedule() ? 'Saved schedule' : statusLabel[game.status] || 'Scheduled';
  const gameName = game => `${teamName(game.home)} vs ${teamName(game.away)}`;
  const forfeitWinner = game => game.forfeit === game.home ? game.away : game.home;
  const spokenScore = game => game.status === 'forfeit' ? `${teamName(forfeitWinner(game))} wins by forfeit.` :
    `${teamName(game.home)}, ${game.hs ?? 0}. ${teamName(game.away)}, ${game.as ?? 0}.`;
  const gameAnnouncement = game => game.status === 'scheduled' ? `${gameName(game)}. Scheduled.` : `${status(game)}. ${spokenScore(game)}`;
  const closed = game => records.tours[game.tour]?.status === 'complete';
  const canEdit = game => canScore(account()) && !closed(game);
  const usesShortScorekeeper = game => game?.status === 'live' && canEdit(game) && matchMedia(shortScorekeeper).matches;

  function games() {
    return Object.values(records.games).filter(game => canOpen(game) && !records.tours[game.tour].archive)
      .sort((a, b) => (b.status === 'live') - (a.status === 'live') || (a.when || '').localeCompare(b.when || ''));
  }

  function currentGame(available = games()) {
    return available.find(game => game.id === gameId) || available[0];
  }

  function open(id) {
    if (gameId !== id) {
      gameId = id;
      side = 'home';
      playerId = '';
      section = 'plays';
      scoringTab = true;
      showLead = false;
      playPeriod = 0;
      chartPlayer = '';
      courtSide = '';
      pickedPlay = '';
      everyPlay = false;
      lastShooter.home = '';
      lastShooter.away = '';
      try { sessionStorage.setItem('fieldhouse-selected-game', id); } catch {}
    }
  }

  function followLink(id) {
    if (canOpenLink(records.games[id])) open(id);
  }

  function select(tag, index, label, values) {
    return `<label class="gd-field"><span>${esc(label)}</span><select id="${tag}" data-ctl="${tag}">${values.map(([key, name]) =>
      `<option value="${esc(key)}"${String(key) === String(index) ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`;
  }

  function stateBadge(game, canRefresh = false) {
    if (usingSavedSchedule() && game.status === 'live') {
      return canRefresh ? '<button type="button" class="gd-state gd-state-saved gd-compact-refresh" data-act="retryLoad" aria-label="Saved schedule. Check for updates"><span data-retry-label>Saved schedule</span><span aria-hidden="true">↻</span></button>'
        : '<span class="gd-state gd-state-saved">Saved schedule</span>';
    }
    if (game.status === 'live') {
      return `<span class="gd-state live" title="${hosted?'Scores refresh automatically':'Scores update in this browser'}">${statusLabel.live}</span>`;
    }
    return `<span class="gd-state">${esc(status(game))}</span>`;
  }

  function lineScore(game) {
    if (!game.scoring || game.status === 'scheduled' || game.status === 'forfeit') return '';
    const { opening, periods, adjustments } = periodScores(game);
    const showOpening = opening.home || opening.away;
    const showAdjustments = adjustments.home || adjustments.away;
    const active = game.status === 'live' ? scoringState(game).period : null;
    return `<div class="gd-line-score">
      <table aria-label="Points by period">
        <thead><tr><th scope="col">Team</th>
          ${showOpening ? '<th scope="col" title="Points before tracking started">Opening</th>' : ''}
          ${periods.map(({ period }) => `<th scope="col"${period === active ? ' class="is-current" aria-current="true"' : ''}>${periodLabel(period)}</th>`).join('')}
          ${showAdjustments ? '<th scope="col" aria-label="Score adjustments">Adj.</th>' : ''}
          <th scope="col" class="gd-total">Total</th>
        </tr></thead>
        <tbody>${sides.map(teamSide => `<tr>
          <th scope="row"><span class="team-cell">${crest(game[teamSide],teamName(game[teamSide]))}${esc(teamName(game[teamSide]))}</span></th>
          ${showOpening ? `<td>${opening[teamSide]}</td>` : ''}
          ${periods.map(line => `<td${line.period === active ? ' class="is-current"' : ''}>${line[teamSide] ?? '—'}</td>`).join('')}
          ${showAdjustments ? `<td>${signedPoints(adjustments[teamSide])}</td>` : ''}
          <td class="gd-total">${esc((teamSide==='home'?game.hs:game.as) ?? '—')}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>`;
  }

  function quarterScoreList(game) {
    const { opening, periods, adjustments } = periodScores(game);
    const active = scoringState(game).period;
    const rows = periods.map(period => ({ ...period, label: periodLabel(period.period) }));
    if (opening.home || opening.away) rows.unshift({ ...opening, label: 'Opening' });
    if (adjustments.home || adjustments.away) rows.push({
      label: 'Score adjustments', home: signedPoints(adjustments.home), away: signedPoints(adjustments.away),
    });
    return `<div class="gd-line-score gd-quarter-list"><table aria-label="Points by period">
      <thead><tr><th scope="col">Period</th>${sides.map(key => `<th scope="col">${esc(teamName(game[key]))}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row => `<tr${row.period === active ? ' class="is-current"' : ''}>
        <th scope="row"${row.period === active ? ' aria-current="true"' : ''}>${esc(row.label)}</th>
        ${sides.map(key => `<td>${row[key] ?? '—'}</td>`).join('')}
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  function teamLabels(game) {
    return matchupTeamLabels(teamName(game.home), teamName(game.away));
  }

  const gamesBack = `<button type="button" class="back" data-act="tab" data-id="games">${icon('right')}Games</button>`;

  function scoreboard(game, isShort, labels, fan = false, share = '') {
    const event = records.tours[game.tour];
    const renderSide = teamSide => {
      const { name, prefix, variant } = labels[teamSide];
      const score = teamSide === 'home' ? game.hs : game.as;
      if(game.status === 'forfeit')return `<div class="gd-score-team ${teamSide} gd-forfeit-team">
        <strong>${game[teamSide] === game.forfeit ? 'Forfeited' : 'Win by forfeit'}</strong><span class="gd-team-name">${esc(name)}</span>
      </div>`;
      const label = isShort && prefix ? `<span class="gd-team-name gd-team-variant" title="${esc(name)}" aria-hidden="true">
        <span>${esc(prefix)}</span><b>${esc(variant)}</b></span>`
        : `<span class="gd-team-name" aria-hidden="true"${isShort ? ` title="${esc(name)}"` : ''}>${esc(name)}</span>`;
      return `<div class="gd-score-team ${teamSide}" role="group" aria-label="${esc(name)} score">
        ${isShort ? '' : crest(game[teamSide], name)}
        <strong data-score="${teamSide}">${esc(score ?? '—')}</strong>
        ${label}
      </div>`;
    };
    const ledger = fan ? '' : lineScore(game);
    const previousSchedule = previousScheduleText(game);
    const collapseLedger = canScore(account()) && matchMedia('(max-width: 540px)').matches;
    const period = game.status === 'live' ? periodLabel(scoringState(game).period) : '–';
    const periodControl = ledger && isShort
      ? `<button type="button" class="gd-score-period gd-ledger-trigger gd-compact-ledger" data-act="gdLedger" aria-haspopup="dialog" aria-label="Quarter scores · ${esc(period)}" title="Quarter scores"><b>${esc(period)}</b></button>`
      : `<span class="gd-score-period">${period}</span>`;
    const badge = stateBadge(game, isShort);
    const middle = isShort ? periodControl : `<div class="gd-center">${badge}${game.status==='live'?periodControl:''}</div>`;
    const location = game.location || 'Court TBD';
    const locationParts = location.split(' · ');
    if (isShort && locationParts.length > 1) locationParts.unshift(locationParts.pop());
    const court = locationParts.join(' · ').replace(/\bCourt (\w+)/gi, 'Court\u00a0$1');
    const division = esc(records.leagues[game.league]?.name || 'Basketball');
    const eventName = `<b${isShort ? ` title="${esc(event.name)}"` : ''}>${esc(event.name)}</b>`;
    const eventScheduleAction = `class="gd-board-event" data-act="tOpen" data-id="${esc(event.id)}" data-game="${esc(game.id)}" aria-label="${esc(event.name)} schedule"`;
    let eventHeading = eventName;
    if(!canScore(account())&&visibleTournament(event.id)){
      eventHeading=publishedTournament(event.id)
        ? `<a href="?${new URLSearchParams({ event: event.id })}" ${eventScheduleAction}>${eventName}${icon('right')}</a>`
        : `<button type="button" ${eventScheduleAction}>${eventName}${icon('right')}</button>`;
    }
    const scheduled=game.status==='scheduled';
    const [day,time]=scheduled?formatDate(game.when).split(' · ',2):[];
    const matchup=scheduled?`<div class="gd-scheduled-match"><p class="gd-board-foot gd-tipoff"><strong>${esc(time||day)}</strong>${time?`<span>${esc(day)}</span>`:''}</p>
      <div class="gd-scheduled-teams"><b>${crest(game.home,labels.home.name)}${esc(labels.home.name)}</b><span>vs</span><b>${crest(game.away,labels.away.name)}${esc(labels.away.name)}</b></div>
      ${previousSchedule?`<p class="gd-previous-schedule">${esc(previousSchedule)}</p>`:''}</div>`
      : `<div class="gd-scoreline">${renderSide('home')}${middle}${renderSide('away')}</div>`;
    if (fan) {
      const date = game.when && !scheduled ? formatDate(game.when) : '', over = game.status === 'final' || game.status === 'forfeit';
      const side = (key, other) => ({ id: game[key], name: labels[key].name, note: teamNote(game[key]),
        score: scheduled ? undefined : game.status === 'forfeit' ? (game[key] === game.forfeit ? 'FF' : 'W') : (key === 'home' ? game.hs : game.as) ?? '—',
        lost: over && (game.status === 'forfeit' ? game[key] === game.forfeit : (key === 'home' ? game.hs < game.as : game.as < game.hs)) });
      const state = game.status === 'live' && !usingSavedSchedule() ? `<span class="stage-period">${period}</span>` : badge;
      return `<section id="game-scoreboard" class="stage game-stage" style="${stageStyle(game.home, game.away)}" aria-label="Scoreboard" tabindex="-1">
        <div class="match-top">${gamesBack}<div class="match-event">${eventHeading}</div>${share}</div>
        ${stageMatch({ home: side('home'), away: side('away'), live: game.status === 'live' && !usingSavedSchedule(), state, when: time || day, day: time ? day : '' })}
        <div class="stage-foot"><p>${game.status === 'live' && !usingSavedSchedule() ? badge : ''}${[date, ...court.split(' · '), records.leagues[game.league]?.name || 'Basketball'].filter(Boolean).map(part => `<span>${esc(part)}</span>`).join(' ')}</p>${previousSchedule ? `<p>${esc(previousSchedule)}</p>` : ''}</div>
        <p class="vh" aria-live="polite" aria-atomic="true">${esc(gameAnnouncement(game))}</p>
      </section>`;
    }
    const freshness=isShort&&usingSavedSchedule()?savedScheduleFreshness():'';
    return `<section id="game-scoreboard" class="gd-board" style="${stageStyle(game.home, game.away)}" aria-label="Scoreboard" tabindex="-1">
      <div class="gd-arena">${stageArt(game.home, game.away)}
      <div class="gd-board-top">
        <div class="gd-board-location">${eventHeading}<span>${isShort?'':icon('pin')}<span class="gd-board-division">${division} · </span>${esc(court)}</span>${freshness?`<small class="gd-board-saved-time">${esc(freshness)}</small>`:''}</div>
        ${isShort || scheduled ? badge : ''}
      </div>
      ${matchup}
      </div>
      ${canScore(account()) ? '' : `<p class="vh" aria-live="polite" aria-atomic="true">${esc(gameAnnouncement(game))}</p>`}
      ${!ledger || isShort ? '' : collapseLedger ? `<details class="fold" data-keep-open><summary>Quarter scores</summary>${ledger}</details>` : ledger}
    </section>`;
  }

  function controls(game, isShort, labels) {
    if (!canScore(account())) return '';
    const isLive = game.status === 'live';
    // A game ends in the last period with one team ahead, so Finish game comes out of the menu then.
    const finishing = isLive && scoringState(game).period >= 4 && game.hs !== game.as;
    const menu = moreMenu([
      !closed(game) && (isLive || game.status === 'final') && { act: 'gdAdjust', icon: 'pencil', label: 'Adjust team score' },
      canShare(game) && { act: 'gdShare', icon: 'share', label: 'Share game' },
      ...extraActions(game),
      ...(closed(game) || game.status === 'forfeit' ? [] : [
        isLive && !finishing && { act: 'gdStatus', icon: 'check', label: 'Finish game' },
        '-', { act: 'gdForfeit', icon: 'whistle', label: 'Record forfeit', danger: true }]),
    ], { name: 'More game actions' });
    const panel = (body, action = '') => `<section class="gd-panel gd-controls" aria-labelledby="gd-control-title">
      <div class="gd-panel-head"><h2 id="gd-control-title">Scorekeeper</h2><div class="gd-control-actions">${action}${menu}</div></div>${body}</section>`;
    if (closed(game)) return panel('<p class="gd-note">Tournament complete. Results are locked.</p>');
    if (game.status === 'forfeit') {
      const reason = scoringState(game).audit.findLast(entry => entry.type === 'forfeit')?.after?.reason;
      return panel(reason ? `<p class="gd-note">Forfeit reason <span class="gd-note-value">${esc(reason)}</span></p>` : '',
        '<button type="button" class="btn" data-act="gdStatus">Reopen game</button>');
    }
    if (!isLive && game.status !== 'final') {
      return panel(`<button type="button" class="pri gd-start" data-act="gdStatus"${pending ? ' aria-disabled="true"' : ''}>${icon('play')}Start game</button>`);
    }
    const people = gameRoster(game);
    const player = chosenPlayer(people);
    const scoring = scoringState(game);
    const other = player && otherShooter(people, player.side, scoring.events);
    const teamToggle = player && other ? `<div class="team-toggle" role="group" aria-label="Scoring team">
      ${sides.map(key => {
        const active = player.side === key;
        const name = labels[key].name;
        const label = isShort && labels.home.shortName !== labels.away.shortName ? labels[key].shortName : name;
        const shooter = active ? player : other;
        return `<button type="button" data-act="gdSwitchShooter" data-id="${key}" aria-pressed="${active}"
          title="${esc(name+' · '+playerOption(shooter))}" aria-label="${esc(name+' · '+playerOption(shooter))}">
          ${crest(game[key],name)}<span>${esc(label)}</span>
        </button>`;
      }).join('')}
    </div>` : '';
    // Keep both teams' controls the same height when possession changes.
    const numbered = key => people.filter(p => p.side === key && p.id !== unassignedId);
    const quickPick = (!isShort || matchMedia('(min-height: 700px)').matches) && player && sides.every(key => {
      const numbers = numbered(key).map(p => String(p.number ?? ''));
      return numbers.length && numbers.length <= 6 && numbers.every(n => /^\d{1,2}$/.test(n)) &&
        new Set(numbers).size === numbers.length;
    });
    const lastIndex = scoring.events.findLastIndex(event => !event.voided);
    const last = scoring.events[lastIndex];
    const playNumber = lastIndex + 1;
    const actionLabel = last && isStat(last.type) ? statNames[last.type] : 'shot';
    const lastPlayer = last && last.type !== 'adjustment' ? last.playerName || 'Unassigned' : last ? teamName(game[last.side]) : '';
    const lastResult = last?.type === 'shot' ? describeShot(last) : statNames[last?.type] || 'Score adjusted';
    const lastEditLabel = last && last.type !== 'adjustment' ? `Edit latest ${actionLabel.toLowerCase()}` : 'Remove latest adjustment';
    const compactPlayer = last && last.type !== 'adjustment' ? [last.jersey == null || last.jersey === '' ? '' : `#${last.jersey}`,
      lastPlayer.trim().split(/\s+/).at(-1)].filter(Boolean).join(' ') : lastPlayer;
    const pendingState = pending ? ' aria-disabled="true"' : '';
    const statusControl = label => `<button type="button" class="btn" data-act="gdStatus"${pendingState}>${label}</button>`;
    const period = scoring.period;
    const periods = Array.from({ length: Math.min(20, Math.max(5, period + 1)) }, (_, i) => [i + 1, periodLabel(i + 1)]);
    const picks = key => [...numbered(key), unassignedPlayer(key)];
    const most = quickPick ? Math.max(...sides.map(key => picks(key).length)) : 0;
    const across = most > 5 ? Math.ceil(most / 2) : most;
    const pick = p => {
      const known = p.id !== unassignedId;
      return `<button type="button" data-act="gdJersey" data-id="${esc(p.id)}" data-side="${p.side}"
          ${known ? '' : 'class="unsure" '}aria-pressed="${p.id===player.id}" aria-label="${esc(playerOption(p))}" title="${esc(p.name)}"><b>${known ? `#${esc(p.number)}` : '?'}</b><span>${known ? esc(p.name.trim().split(/\s+/).at(-1)) : 'Not sure'}</span></button>`;
    };
    return `<section class="gd-panel gd-controls" aria-labelledby="gd-control-title">
      <div class="gd-panel-head"><div class="gd-control-heading"><h2 id="gd-control-title">Scorekeeper</h2>
        ${isLive && last ? `<button type="button" class="gd-compact-latest" title="View play log" data-act="gdPlayLog" aria-haspopup="dialog">
          <span>Last play · ${esc(periodLabel(last.period))} · ${esc(compactPlayer)}</span>
          <b>${esc(lastResult)}</b>
        </button>` : ''}</div>
        <div class="gd-control-actions">
          ${isLive && last ? `<button type="button" class="btn gd-compact-edit" data-act="gdEdit" data-id="${esc(last.id)}" aria-label="${lastEditLabel}">${last.type !== 'adjustment' ? 'Edit' : 'Remove'}</button>` : ''}
          ${isLive ? '' : statusControl('Reopen game')}${menu}
        </div>
      </div>
      ${isLive ? `${teamToggle}
      ${quickPick ? `<div class="jersey-picks ${player.side}" role="group" aria-label="Select a player by jersey number" style="--across:${across};--deep:${Math.ceil(most / across)}">
        ${picks(player.side).map(pick).join('')}
      </div>` : `<label class="gd-field"><span>Player</span>
          <select id="gdPlayer" data-ctl="gdPlayer" aria-label="Player or unassigned shooter"${player?` aria-description="${esc(teamName(game[player.side]))}"`:''}>
            ${people.length ? sides.map(key => {
              const players = people.filter(p => p.side === key);
              if (!players.length) return '';
              return `<optgroup label="${esc(teamName(game[key]))}">${players.map(p => `<option value="${esc(p.side)}:${esc(p.id)}"${p === player ? ' selected' : ''}>${esc(p.id === unassignedId ? 'Unassigned' : playerOption(p))}</option>`).join('')}</optgroup>`;
            }).join('') : '<option value="">No players on either roster</option>'}
          </select>
        </label>`}
      <div class="gd-shot-row">
        <div class="seg gd-shot-types" role="group" aria-label="Shot type">
          ${shotValues.map(n => `<button type="button" data-act="gdValue" data-id="${n}" aria-pressed="${n === value}">${n === 1 ? 'FT' : `${n} PT`}</button>`).join('')}
        </div>
        <div class="gd-shot-actions">
          <button type="button" data-act="gdRecord" data-id="made" class="gd-make" title="${esc(player ? `${shotLabel[value]} by ${player.name}` : '')}"${!player ? ' disabled' : pendingState}>${icon('check')}Make</button>
          <button type="button" data-act="gdRecord" data-id="missed" class="btn" title="${esc(player ? `${shotLabel[value]} by ${player.name}` : '')}"${!player ? ' disabled' : pendingState}>${icon('close')}Miss</button>
        </div>
      </div>
      <div class="gd-stat-actions" role="group" aria-label="Record player stat">
        ${Object.entries(statNames).reverse().map(([stat,label])=>`<button type="button" class="btn" data-act="gdStat" data-id="${stat}"${pendingState}>
          <span aria-hidden="true">+</span> ${label}</button>`).join('')}
      </div>` : ''}
      ${last && !isShort ? `<div class="gd-last-play">
        <span><span class="gd-latest-label">Last play · #${playNumber} · ${periodLabel(last.period)} · ${esc(teamName(game[last.side]))}</span><b>${esc(lastPlayer)}</b>
          · ${esc(lastResult)}</span>
        <button type="button" class="btn sm gd-last-edit" data-act="gdEdit" data-id="${esc(last.id)}"
          aria-label="${lastEditLabel}">${last.type !== 'adjustment' ? 'Edit' : 'Remove'}</button>
      </div>` : ''}
      ${isLive ? `<div class="gd-control-foot">${select('gdPeriod', period, 'Period', periods)}${finishing ? statusControl('Finish game') : ''}</div>` : ''}
    </section>`;
  }

  function playerOption(player) {
    return numberAndName(player.number, player.name);
  }

  function otherShooter(people, activeSide, events) {
    const otherSide = activeSide === 'home' ? 'away' : 'home';
    const candidates = people.filter(player => player.side === otherSide);
    const recent = events.findLast(event => event.type === 'shot' && !event.voided && event.side === otherSide);
    return candidates.find(player => player.id === lastShooter[otherSide]) ||
      candidates.find(player => recent && player.id === (recent.playerId ?? unassignedId)) || candidates[0];
  }

  // A few games around this one: the same event first, live ones on top. The rest are on the Games page.
  function fixtures(available, current) {
    const near = game => Math.abs((Date.parse(game.when) || 0) - (Date.parse(current.when) || 0));
    const others = available.filter(game => game.id !== current.id)
      .sort((a, b) => (b.status === 'live') - (a.status === 'live') || (b.tour === current.tour) - (a.tour === current.tour) || near(a) - near(b)).slice(0, 3);
    if (!others.length) return '';
    return `<section class="block gd-fixtures" aria-labelledby="gd-games-title"><h2 id="gd-games-title">Other games</h2>${gameCards(others)}</section>`;
  }

  // Both teams' results in this event, side by side. Forfeits count in the record, not in the points.
  function matchup(game) {
    const event = game.tour ? 'tour' : 'league';
    const teams = sides.map(side => {
      const id = game[side], team = { w: 0, l: 0, t: 0, gp: 0, pf: 0, pa: 0 };
      team.games = Object.values(records.games).filter(row => game[event] && row[event] === game[event] && ['final', 'forfeit'].includes(row.status) && [row.home, row.away].includes(id))
        .sort((a, b) => (b.when || '').localeCompare(a.when || '')).map(row => {
          const [us, them] = row.home === id ? [row.hs, row.as] : [row.as, row.hs], forfeit = row.status === 'forfeit';
          const mark = forfeit ? row.forfeit === id ? 'l' : 'w' : us > them ? 'w' : us < them ? 'l' : 't';
          team[mark]++;
          if (!forfeit) { team.gp++; team.pf += us; team.pa += them; }
          return { row, mark, text: forfeit ? 'Forfeit' : `${us}–${them}`, other: row.home === id ? row.away : row.home };
        });
      return team;
    });
    if (!teams.every(team => team.games.length)) return '';
    const each = (total, team) => team.gp ? total / team.gp : 0;
    const rows = [
      ['Record', team => team.w / team.games.length, team => [team.w, team.l, ...team.t ? [team.t] : []].join('–')],
      ['Points a game', team => each(team.pf, team)], ['Points allowed', team => each(team.pa, team)],
    ].map(([label, number, text = team => team.gp ? number(team).toFixed(1) : '–']) => {
      const scale = label === 'Record' ? 1 : Math.max(1, ...teams.map(number));
      const value = i => `<div class="${sides[i]}"><b>${text(teams[i])}</b><span aria-hidden="true"><i style="width:${100 * number(teams[i]) / scale}%"></i></span></div>`;
      return `<li>${value(0)}<h3>${label}</h3>${value(1)}</li>`;
    });
    const words = { w: 'Won', l: 'Lost', t: 'Tied' };
    const results = (team, side) => `<ul aria-label="${esc(teamName(game[side]))}">${team.games.slice(0, 3).map(({ row, mark, text, other }) => {
      const inside = `<i class="${mark}" aria-hidden="true">${mark.toUpperCase()}</i><span class="vh">${words[mark]}</span><b>${text}</b>${crest(other, teamName(other))}<em>${esc(teamName(other))}</em>`;
      return `<li>${row.id !== game.id && canOpen(row) ? `<button type="button" data-act="gdOpen" data-id="${esc(row.id)}">${inside}</button>` : `<div>${inside}</div>`}</li>`;
    }).join('')}</ul>`;
    return `<section class="gd-panel comparison matchup" style="${matchColors(game.home, game.away)}"><h2>${game.tour ? 'Tournament so far' : 'Season so far'}</h2>
      <div class="matchup-cols"><div><div class="comparison-teams">${sides.map(side => `<span>${crest(game[side], teamName(game[side]))}${esc(teamName(game[side]))}</span>`).join('')}</div>
      <ul>${rows.join('')}</ul></div><div class="form"><h3>Latest results</h3>${teams.map((team, i) => results(team, sides[i])).join('')}</div></div></section>`;
  }

  function boxScore(game) {
    const table = teamSide => {
      const name = teamName(game[teamSide]);
      const players = playerLines(game, teamSide, roster(game, teamSide));
      const recorded = scoringEvents(game).filter(event => event.side === teamSide), total = playerStats(recorded);
      const line = p => {
        const shots = values => ['makes', 'attempts'].map(key => values.reduce((n, points) => n + p.byValue[points][key], 0)).join('/');
        return `<td class="n gd-points">${p.points}</td><td class="n">${p.rebounds}</td><td class="n">${p.assists}</td>
              <td class="n">${shots([2, 3])}</td><td class="n">${shots([3])}</td><td class="n">${shots([1])}</td>`;
      };
      return `<section class="gd-team-stats">
        <h3 class="team-band" style="${matchColors(game[teamSide])}">${crest(game[teamSide],name)}<span>${esc(name)}</span><strong>${esc((teamSide==='home'?game.hs:game.as) ?? '–')}</strong></h3>
        ${players.length ? `<table aria-label="${esc(name)} box score"><thead><tr>
          <th scope="col">Player</th><th scope="col" class="n" aria-label="Points">PTS</th>
          <th scope="col" class="n" aria-label="Rebounds">REB</th><th scope="col" class="n" aria-label="Assists">AST</th>
          <th scope="col" class="n" aria-label="Field goals made and attempted">FG</th>
          <th scope="col" class="n" aria-label="3-pointers made and attempted">3PT</th>
          <th scope="col" class="n" aria-label="Free throws made and attempted">FT</th>
          </tr></thead><tbody>${players.map(p => {
            const shots = recorded.some(event => event.type === 'shot' && event.playerId === p.id);
            return `<tr data-player="${esc(p.id)}"><th scope="row">${isNumberOnly(p.name)?'':`<span class="gd-jersey" aria-hidden="true">${esc(p.number || '—')}</span>`}${p.number&&!isNumberOnly(p.name)?`<span class="vh">Number ${esc(p.number)}, </span>`:''}${shots
              ? `<button type="button" class="gd-player-link" data-act="gdPlayerShots" data-id="${esc(p.id)}" title="See shots on the court">${esc(p.name)}${icon('right')}</button>` : esc(p.name)}</th>${line(p)}</tr>`;
          }).join('')}</tbody><tfoot><tr><th scope="row">Team</th>${line(total)}</tr><tr class="gd-rates"><th scope="row" colspan="4"><span class="vh">Shooting percentage</span></th>${[[2, 3], [3], [1]].map(values => {
            const sum = key => values.reduce((n, points) => n + total.byValue[points][key], 0);
            return `<td class="n">${sum('attempts') ? percentage(sum('makes'), sum('attempts')) : '–'}</td>`;
          }).join('')}</tr></tfoot></table>` : '<p class="muted">No players on the roster.</p>'}
      </section>`;
    };
    const opening = scoringState(game).opening;
    const events=scoringEvents(game);
    const openingPoints = opening.home || opening.away;
    const adjustments = events.some(event => event.type === 'adjustment');
    const extras = [openingPoints && 'opening points', adjustments && 'team adjustments'].filter(Boolean).join(' and ');
    const unassigned = events.some(event => event.type === 'shot' && !event.playerId);
    return `${extras ? `<p class="gd-note">The scoreboard also includes ${extras}.</p>` : ''}
      ${unassigned ? '<p class="gd-note">Shots without a shooter count toward the team score.</p>' : ''}
      <div class="gd-box">${sides.map(table).join('')}</div>`;
  }

  function describeShot(event) {
    const action = event.made ? 'Made' : 'Missed';
    return `${action} ${shotLabel[event.value].toLowerCase()}`;
  }

  function shotRow(event, game, editable, personal = false, playNumber, score) {
    const shot = event.type === 'shot';
    const stat = statNames[event.type];
    const name = event.playerId ? event.playerName : teamName(game[event.side]);
    const scored = pointsFor(event);
    const tracked = shot && event.trace?.length > 1;
    const feet = shot && !personal ? shotDistance(event) : null;
    const range = feet != null && event.value !== 1 ? `<span class="gd-feet">, ${Math.round(feet)} ft</span>` : '';
    const detail = [shot && !event.playerId && 'Unassigned shooter', editable && !shot && !stat && event.reason, event.version && 'Corrected'].filter(Boolean).join(' · ');
    const result = score ? (scored ? `<span class="gd-play-score ${event.side}"><b>${score.home}</b>–<b>${score.away}</b></span>` : '')
      : `<span class="gd-play-result${scored ? ' made' : ''}">${shot ? (event.made ? `+${event.value}` : 'Miss') : stat ? '' : signedPoints(event.delta)}</span>`;
    return `<li class="gd-play ${event.side}${scored ? ' scored' : ''}${stat ? ' is-stat' : ''}" data-play-id="${esc(event.id)}" data-row="${esc(event.id)}">
      ${personal ? `<span class="gd-period">${periodLabel(event.period)}</span>` : jersey(event)}
      <span class="gd-play-text"><b>${esc(personal ? describe(event) : name)}</b>
        ${!personal && event.playerId ? `<span class="vh"> · ${esc(teamName(game[event.side]))}</span>` : ''}
        ${personal ? (event.version ? '<span class="gd-play-detail">Corrected</span>' : '') : `<span class="gd-play-detail">${describe(event)}${range}${detail ? ` · ${esc(detail)}` : ''}</span>`}
      </span>${result}
      ${shot && (score || personal && canSeeTournamentStats(account(), game.tour)) ? `<button type="button" class="rp-open${tracked ? ' tracked' : ''}" data-act="gdShotReplay" data-id="${esc(event.id)}"${personal ? ` data-b="${esc(game.id)}"` : ''} title="${tracked ? 'Watch in 3D' : 'Shot details'}" aria-label="${tracked ? 'Watch in 3D:' : 'Shot details:'} ${esc(name)}, ${describe(event).toLowerCase()}, ${personal ? periodLabel(event.period) : `play ${playNumber}`}">${icon(tracked ? 'play' : 'right')}</button>` : ''}
      ${editable ? `<button class="gd-edit" type="button" data-act="gdEdit" data-id="${esc(event.id)}" title="${shot || stat ? 'Edit' : 'Remove'}"
        aria-label="${stat ? 'Edit '+stat.toLowerCase()+' by' : shot ? (event.playerId?'Edit shot by':'Edit unassigned shot for') : 'Remove adjustment for'} ${esc(name)}">${icon(shot || stat ? 'pencil' : 'close')}</button>` : ''}
    </li>`;
  }

  // Newest first, with a heading and score for each period.
  function byPeriod(game, rows, draw) {
    const lines = periodScores(game).periods;
    let current = null;
    return [...rows].reverse().map(row => {
      const { period } = row.event, line = lines[period - 1];
      const head = period === current ? '' : `<li class="gd-play-period" data-row="period-${period}"><b>${periodLabel(period)}</b>${line ? `<span>${line.home}–${line.away} this period</span>` : ''}</li>`;
      current = period;
      return head + draw(row);
    }).join('');
  }
  function plays(game, period = 0) {
    const { opening, events } = shownScoring(game);
    const rows = feed(events, opening).filter(({ event }) => !period || event.period === period);
    const editable = canEdit(game) && game.status !== 'forfeit';
    if (!rows.length) return '<p class="gd-note">No plays recorded.</p>';
    return `<ol class="gd-play-list${editable ? ' editable' : ''}" tabindex="0" aria-label="Recorded plays">${byPeriod(game, rows,
      ({ event, number, score }) => shotRow(event, game, editable, false, number, score))}</ol>`;
  }
  // Gamecast rows only say what happened. Choosing one shows it on the court, where its details and buttons are.
  function castRow(game, { event, number, score }, shown, editable) {
    const name = event.playerId ? event.playerName : teamName(game[event.side]), scored = pointsFor(event);
    const feet = event.type === 'shot' && event.value !== 1 ? shotDistance(event) : null;
    const pick = event.type === 'shot' || editable;
    return `<li class="gd-play ${event.side}${scored ? ' scored' : ''}${statNames[event.type] ? ' is-stat' : ''}${shown ? ' shown' : ''}" data-play-id="${esc(event.id)}" data-row="${esc(event.id)}">${jersey(event)}
      <span class="gd-play-text"><b>${esc(name)}</b>${event.playerId ? `<span class="vh"> · ${esc(teamName(game[event.side]))}</span>` : ''}
        <span class="gd-play-detail">${describe(event)}${feet == null ? '' : `, ${Math.round(feet)} ft`}</span></span>
      ${scored ? `<span class="gd-play-score ${event.side}"><b>${score.home}</b>–<b>${score.away}</b></span>` : ''}
      ${pick ? `<button type="button" class="gc-pick" data-act="gdPlay" data-id="${esc(event.id)}" aria-pressed="${shown}" aria-label="Show ${esc(name)}, ${describe(event).toLowerCase()}, play ${number}"></button>` : ''}</li>`;
  }

  function updatePlayLog(sheet, game) {
    const filter = sheet.querySelector('#gd-log-period');
    const period = Number(filter.value);
    const periods = [...new Set([period, ...scoringEvents(game).map(event => event.period)])].filter(Boolean).sort((a,b) => a-b);
    patchChildren(filter, markup(`<option value="0">All periods</option>${periods.map(value => `<option value="${value}">${periodLabel(value)}</option>`).join('')}`));
    filter.value = String(period);
    const content = sheet.querySelector('#gd-log-plays');
    const list = content.querySelector('.gd-play-list');
    const scrollTop = list?.scrollTop || 0;
    const row = scrollTop > 0 ? [...list.children].find(child => child.getBoundingClientRect().bottom > list.getBoundingClientRect().top) : null;
    const anchorId = row?.dataset.playId;
    const offset = row ? row.getBoundingClientRect().top - list.getBoundingClientRect().top : 0;
    const focused = content.contains(document.activeElement) ? document.activeElement : null;
    patchChildren(content, markup(plays(game, period)));
    const nextList = content.querySelector('.gd-play-list');
    if (scrollTop && nextList) {
      const anchor = anchorId && [...nextList.children].find(child => child.dataset.playId === anchorId);
      nextList.scrollTop = scrollTop;
      if (anchor) nextList.scrollTop += anchor.getBoundingClientRect().top - nextList.getBoundingClientRect().top - offset;
    }
    if (focused && !focused.isConnected) {
      const button = [...content.querySelectorAll('button[data-id]')].find(candidate => candidate.dataset.id === focused.dataset.id);
      (button || filter).focus({ preventScroll: true });
    }
  }

  function updateQuarterScroll(sheet, initially = false) {
    const ledger = sheet.querySelector('.gd-line-score');
    const scrollable = ledger.scrollHeight > ledger.clientHeight;
    if (scrollable && initially) {
      const current = ledger.querySelector('tbody .is-current');
      if (current) ledger.scrollTop = current.getBoundingClientRect().bottom - ledger.getBoundingClientRect().bottom;
    }
    if (scrollable) {
      ledger.tabIndex = 0;
      ledger.setAttribute('role', 'region');
      ledger.setAttribute('aria-label', 'Quarter and overtime scores');
    } else if (document.activeElement !== ledger) {
      for (const name of ['tabindex', 'role', 'aria-label']) ledger.removeAttribute(name);
    }
    sheet.querySelector('.gd-quarter-scroll').hidden = !scrollable;
  }

  function refreshOpenDialog(sheet) {
    liveDialogs.get(sheet)?.();
  }

  function openGamePicker(renderRows, title) {
    const heading = `<div class="gd-sign-head"><h2 id="gd-picker-title">${esc(title)}</h2><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>`;
    const sheet = openDialog(heading + renderRows());
    sheet.classList.add('gd-history-games');
    liveDialogs.set(sheet, () => {
      const focused = document.activeElement;
      const hadFocus = sheet.contains(focused);
      patchChildren(sheet, markup(heading + renderRows()));
      if (hadFocus && !focused.isConnected) {
        const id = focused.dataset.id;
        ((id && sheet.querySelector(`button[data-id="${CSS.escape(id)}"]`)) || sheet.querySelector('[data-act="close"]'))?.focus({ preventScroll: true });
      }
    });
  }

  // The court redraws with the scorebook. Its motion is added once the markup is in place.
  let flown = '', everyPlay = false, pickedPlay = '';
  let onCourt = null;
  let newest = {}, seen = newest;
  let watchedBoard = null;
  const boardWatch = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) =>
    document.documentElement.classList.toggle('score-away', !entry.isIntersecting && entry.boundingClientRect.top < 0)) : null;
  function watchBoard() {
    const board = document.querySelector('#game-scoreboard :is(.gd-scoreline, .stage-match)');
    if (board === watchedBoard) return;
    boardWatch?.disconnect();
    document.documentElement.classList.remove('score-away');
    watchedBoard = board;
    if (board) boardWatch?.observe(board);
  }
  // A play recorded while the game is open fades in once.
  function showNewPlay() {
    if (newest === seen) return;
    const added = newest.game === seen.game && newest.plays > seen.plays;
    seen = newest;
    if (!added || calm()) return;
    for (const row of document.querySelectorAll(`.gd-play[data-row="${CSS.escape(newest.id)}"]`)) {
      row.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'ease-out' });
    }
    const last = document.querySelector('.gd-compact-latest b');
    if (last) tick(last);
  }
  function finishCourt() {
    watchBoard();
    showNewPlay();
    const svg = document.querySelector('.gc-stage .arena');
    if (!svg || !onCourt || svg.closest('[data-shot]').dataset.shot !== onCourt.key) return;
    const { event, court: size, key } = onCourt;
    if (svg._key === key) return;
    svg._key = key;
    wake(svg, size);
    // Each play flies once. Coming back to the page shows it already finished.
    if (flown !== key) { flown = key; fly(svg, event); }
  }
  if (typeof MutationObserver === 'function' && typeof document !== 'undefined') {
    let queued = 0;
    new MutationObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => { queued = 0; finishCourt(); });
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-shot'] });
  }

  if(typeof document!=='undefined')document.addEventListener?.('keydown',e=>{
    if(e.target.matches?.('.court-shot[data-act]')&&['Enter',' '].includes(e.key)){
      e.preventDefault();showReplay(e.target.dataset.id,'',e.target.dataset.b);
    }
  });
  function showReplay(id,reel='',from=''){
    const find=()=>from?records.games[from]:currentGame();
    const game=find();
    if(!game||!canSeeTournamentStats(account(),game.tour))return;
    const {events,opening}=shownScoring(game);
    const items=shotBook(events,{home:teamName(game.home),away:teamName(game.away)},opening,{home:game.home,away:game.away});
    if(id&&!items.some(s=>s.play.id===id))return;
    const versions=new Map(items.map(({play})=>[play.id,play.version]));
    const allowed=()=>{
      const fresh=find();
      if(fresh?.id!==game.id||!visible(fresh)||!canSeeTournamentStats(account(),fresh.tour))return false;
      const live=new Map(scoringEvents(fresh).map(e=>[e.id,e]));
      return [...versions].every(([key,v])=>live.has(key)&&!live.get(key).voided&&live.get(key).version===v);
    };
    openReplays({items,id,reel,allowed,simulation:game.location==='Simulation only'||!hosted});
  }

  // One court with one play on it, the list of plays that drives it, and everything else folded underneath.
  function gamecast(game) {
    const { opening, events } = shownScoring(game);
    const teams = { home: teamName(game.home), away: teamName(game.away) }, ids = { home: game.home, away: game.away };
    const book = feed(events, opening), editable = canEdit(game) && game.status !== 'forfeit';
    const latest = book.at(-1)?.event.id || '';
    if (newest.game !== game.id || newest.id !== latest || newest.plays !== book.length) newest = { game: game.id, id: latest, plays: book.length };
    const newestShot = book.findLast(row => row.event.type === 'shot') || book.at(-1);
    const row = book.find(row => row.event.id === pickedPlay) || newestShot;
    if (row === newestShot) pickedPlay = '';
    const size = book.findLast(row => row.event.court)?.event.court || youthCourt;
    const located = book.some(row => row.event.spot);
    if (!row) { onCourt = null; return '<h2 class="vh">Gamecast</h2><p class="gc-empty">The first play will show up here.</p>'; }

    const { event } = row, shot = event.type === 'shot', name = event.playerName || teams[event.side];
    const key = `${event.id}:${event.version || 0}`;
    onCourt = { key, event, court: size };
    const after = shot && book[book.indexOf(row) + 1]?.event;
    const assist = event.made && after?.type === 'assist' && after.side === event.side && after.period === event.period ? after : null;
    const feet = shot ? shotDistance(event) : null, sector = shot && contactOf(event);
    const facts = [feet != null && event.value !== 1 && `${Math.round(feet)} ft`, assist && `Assist by ${assist.playerName}`,
      sector && `${rimLabel(sector)}, estimated`, [periodLabel(event.period), event.clock].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
    const tracked = event.trace?.length > 1;
    const stage = `<section class="gc-stage" data-shot="${esc(key)}" aria-label="${pickedPlay ? 'Chosen play' : 'Latest play'}">
      ${located ? arena({ kind: 'full', court: size, shots: shot && event.spot ? [event] : [], latest: shot ? event : null, teams, name: `Court, ${name}, ${describe(event).toLowerCase()}`, describe }) : ''}
      ${pickedPlay ? '<button type="button" class="gc-latest" data-act="gdPlay" data-id="">Latest play</button>' : ''}
      <div class="gc-now">${jersey(event, true)}<p><b>${esc(name)}</b><span>${describe(event)}</span><small>${esc(facts)}</small></p>
        <div class="gc-do">${tracked ? `<button type="button" class="btn" data-act="gdShotReplay" data-id="${esc(event.id)}" aria-label="Watch in 3D">${icon('play')}<span><i>Watch in </i>3D</span></button>` : ''}
        ${editable ? `<button type="button" class="btn gd-edit" data-act="gdEdit" data-id="${esc(event.id)}" aria-label="${shot || statNames[event.type] ? 'Edit' : 'Remove'} this play">${icon(shot || statNames[event.type] ? 'pencil' : 'close')}</button>` : ''}</div></div></section>`;
    const list = `<section class="gc-log" aria-labelledby="gc-log-title"><h3 id="gc-log-title">Plays</h3>
      <ol class="gd-play-list${everyPlay ? ' every' : ''}" tabindex="0" aria-label="Recorded plays">${byPeriod(game, book, item => castRow(game, item, item === row, editable))}</ol>
      ${book.length > 8 && !everyPlay ? `<button type="button" class="btn gc-more" data-act="gdEveryPlay">Show all ${book.length} plays</button>` : ''}</section>`;
    return `<h2 class="vh">Gamecast</h2><div class="gamecast"><div class="gc-top">${stage}${list}</div>${deeper(book, { game, teams, ids, size, located, items: shotBook(events, teams, opening, ids) })}</div>`;
  }
  // For people who want more: every shot, where misses hit, and the 3D replays.
  function deeper(book, { game, teams, ids, size, located, items }) {
    const all = book.filter(row => row.event.type === 'shot').map(row => row.event);
    if (!all.length) return '';
    const periods = [...new Set(all.map(event => event.period))].sort((a, b) => a - b);
    if (!periods.includes(playPeriod)) playPeriod = 0;
    const people = new Map(all.filter(event => event.playerId).map(event => [event.playerId, event]));
    if (!people.has(chartPlayer)) chartPlayer = '';
    const shots = all.filter(event => (!playPeriod || event.period === playPeriod) && (!chartPlayer || event.playerId === chartPlayer));
    const side = courtSide || shots.at(-1)?.side || 'home';
    const filters = `<div class="gc-tools">
        ${periods.length > 1 ? `<select aria-label="Period" data-ctl="gdChartPeriod" id="gdChartPeriod">${[[0, 'All periods'], ...periods.map(period => [period, periodLabel(period)])].map(([period, label]) =>
          `<option value="${period}"${period === playPeriod ? ' selected' : ''}>${label}</option>`).join('')}</select>` : ''}
        ${people.size ? `<select aria-label="Player" data-ctl="gdChartPlayer" id="gdChartPlayer"><option value="">All players</option>${sides.map(key => {
          const mine = [...people.values()].filter(event => event.side === key);
          return mine.length ? `<optgroup label="${esc(teams[key])}">${mine.map(event => `<option value="${esc(event.playerId)}"${event.playerId === chartPlayer ? ' selected' : ''}>${esc(numberAndName(event.jersey, event.playerName))}</option>`).join('')}</optgroup>` : '';
        }).join('')}</select>` : ''}
      </div>`;
    const chart = `<details class="gc-block fold gc-chart" data-keep-open><summary><h3>Shot chart</h3><small>${all.length} shot${all.length === 1 ? '' : 's'}</small></summary>${filters}
      ${shots.length ? `<div class="gc-chart-body">${located ? `<div class="gc-floor">${court({ shots, teams, side, court: size, action: event => `data-act="gdShotReplay" data-id="${esc(event.id)}"` })}
        <div class="gc-under"><div class="seg gc-sides" role="group" aria-label="Team on the court">${sides.map(key =>
          `<button type="button" data-act="gdCourt" data-id="${key}" aria-pressed="${side === key}">${crest(game[key], teams[key])}${esc(matchupTeamLabels(teams.home, teams.away)[key].shortName)}</button>`).join('')}</div>${legend}</div></div>` : ''}
        ${splits(shots, teams, ids)}</div>` : '<p class="gc-empty">No shots match this filter.</p>'}</details>`;
    return `<section class="gc-deeper" aria-labelledby="gc-deeper-title"><h3 id="gc-deeper-title">Go deeper</h3>${chart}${rimMap(all, 'data-act="gdReels" data-id="Rim contact"',
      infoTip('You are looking down on the rim, with the backboard at the top.', 'How to read this'))}${reels(collections(items).filter(([name]) => name !== 'All shots'), name => `data-act="gdReels" data-id="${esc(name)}"`)}</section>`;
  }

  const needsAccount = key => key === 'box' || key === 'plays';
  const viewsFor = game => Object.entries(views).filter(([key]) => key !== 'teams' || game.status !== 'forfeit');

  function currentView(game, canSee) {
    if (section === 'teams' && game.status === 'forfeit') return 'summary';
    return !canSee && needsAccount(section) ? 'summary' : section;
  }

  // A locked view asks a visitor to sign in.
  const tabsFor = (game, scoring) => [...(scoring ? [['score', 'Score']] : []), ...viewsFor(game)];
  function viewTabs(game, current, canSee, scoring = false) {
    return `<div class="match-tabs" role="group" aria-label="Game views">${tabsFor(game, scoring).map(([key, title]) => {
      const locked = !canSee && needsAccount(key);
      return `<button type="button" data-act="gdSection" data-id="${key}" aria-pressed="${current === key}"${locked ? ' aria-haspopup="dialog"' : ''}>${
        key === 'teams' ? `<span class="long-tab">${title}</span><span class="short-tab">Stats</span>` : title}${
        locked ? `${icon('lock')}<span class="vh"> · Tournament account required</span>` : ''}</button>`;
    }).join('')}</div>`;
  }

  // The two views that name players.
  function playerView(game, current) {
    return `${game.status === 'forfeit' && scoringEvents(game).length ? '<p class="gd-note">Plays recorded before the forfeit.</p>' : ''}
      ${current === 'box' ? `<h2 class="vh">Box score</h2>${boxScore(game)}` : gamecast(game)}`;
  }

  // Scorekeepers get the same views as everyone else, in one panel under the scoreboard.
  function details(game, tabsAbove = false) {
    if (game.status === 'scheduled' && !scoringEvents(game).length) return '';
    const current = currentView(game, true);
    const chart = () => gameFlow(game) ||
      `<p class="gd-note">${game.status === 'live' ? 'The score chart appears after the first few baskets.' : 'No score chart for this game.'}</p>`;
    return `<section class="gd-panel gd-details">${tabsAbove ? '' : viewTabs(game, current, true)}
      ${current === 'teams' ? comparison(game) : current === 'summary' ? chart() : playerView(game, current)}
    </section>`;
  }

  function gameFlow(game) {
    if (!['live', 'final'].includes(game.status)) return '';
    const points = scoreProgression(game);
    const last = points.length - 1;
    if (last < 2) return '';
    const {changes,ties,largest} = leadSummary(points);
    const margins = points.map(p => p.home - p.away);
    const values = points.flatMap(({ home, away }) => [home, away]);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const peak = Math.max(...margins.map(Math.abs));
    const step = showLead ? Math.max(1, Math.ceil(peak / 2)) : Math.max(1, Math.ceil((high - low) / 12)) * 3;
    const base = showLead ? -2 * step : Math.floor(low / step) * step;
    const ticks = showLead ? 4 : Math.max(1, Math.ceil((high - base) / step));
    const x = index => 100 * index / last;
    const y = score => 100 - 100 * (score - base) / (ticks * step);
    // Only team totals belong in the public timeline, including any manual corrections.
    const plays = scoringEvents(game).filter(play => pointsFor(play));
    const steps = points.map(({home,away,period},i) => {
      const play = plays[i-1];
      const phase = i ? (i === last ? 'Last score · ' : '') + periodLabel(Number(period)) : 'Start';
      const score = `${home}–${away}`;
      const margin = home - away;
      const lead = margin ? `${teamName(margin>0 ? game.home : game.away)} +${Math.abs(margin)}` : 'Tied';
      const action = !play ? (home || away ? 'Opening score' : 'Tipoff')
        : play.type === 'adjustment' ? `${teamName(game[play.side])} adjustment ${signedPoints(play.delta)}`
        : `${teamName(game[play.side])} scored ${play.value}`;
      const detail = showLead ? lead : action;
      return {phase, score, detail, label:`${phase} · ${score} · ${detail}`};
    });
    const latest = steps[last];
    const periods = points.flatMap(({period}, i) =>
      i && period !== points[i-1].period ? [{period, start: i-1}] : []);
    const total = points.at(-1);
    const path = key => points.map((point,i)=>`${x(i)},${y(point[key])}`).join(' ');
    const bars = () => margins.map((lead, i) => {
      if (!lead) return '';
      const width = Math.min(4, 80 / last);
      return `<rect class="${lead>0?'home':'away'}" x="${x(i)-width/2}" y="${Math.min(50,y(lead))}"
        width="${width}" height="${Math.abs(y(lead)-50)}"/>`;
    }).join('');
    const markers = () => sides.map(key =>
      `<span class="endpoint ${key}" style="top:${y(total[key])}%"></span>`).join('');
    const lines = () => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>${sides.map(key=>`<linearGradient class="${key}" id="area-${key}" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".11"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>`).join('')}</defs>
          ${sides.map(key=>`<polygon fill="url(#area-${key})" stroke="none" points="0,100 ${path(key)} 100,100"/>`).join('')}
          ${sides.map(key => `<polyline class="${key}" vector-effect="non-scaling-stroke" points="${path(key)}"/>`).join('')}
        </svg>`;
    return `<section class="gd-panel game-flow${showLead?' showing-lead':''}" aria-labelledby="flow-title">
      <div class="flow-heading"><h2 id="flow-title">Game flow</h2>
        <div class="seg flow-mode" role="group" aria-label="Game flow chart">
          <button type="button" data-act="gdFlow" data-id="score" aria-pressed="${!showLead}">Score</button>
          <button type="button" data-act="gdFlow" data-id="lead" aria-pressed="${showLead}">Lead</button>
        </div>
        <div class="flow-key">${sides.map(key => `<span class="${key}">${esc(teamName(game[key]))}</span>`).join('')}</div>
      </div>
      <div class="play-reader">
        <button type="button" data-step="-1" aria-label="Previous scoring play">${icon('right')}</button>
        <div aria-live="polite" aria-atomic="true">
          <span data-phase>${esc(latest.phase)}</span>
          <strong data-result>${esc(latest.score)}</strong>
          <span data-detail>${esc(latest.detail)}</span>
        </div>
        <button type="button" data-step="1" aria-label="Next scoring play" aria-disabled="true">${icon('right')}</button>
      </div>
      <div class="plot" data-steps="${esc(JSON.stringify(steps))}" role="slider" aria-label="${showLead?'Lead':'Score'} by scoring play, ${esc(teamName(game.home))} then ${esc(teamName(game.away))}" tabindex="0"
        aria-valuemin="0" aria-valuemax="${last}" aria-valuenow="${last}" aria-valuetext="${esc(latest.label)}">
        ${Array.from({length:ticks+1}, (_, i) => {
          const value = base+i*step;
          return `<span class="rule${showLead && !value?' tied':''}" style="bottom:${100*i/ticks}%"><span>${showLead?Math.abs(value):value}</span></span>`;
        }).join('')}
        ${periods.map(({period,start},i) => {
          const width=x((periods[i+1]?.start ?? last)-start);
          return `<span class="interval" style="left:${x(start)}%;width:${width}%"><b>${periodLabel(period)}</b></span>`;
        }).join('')}
        ${showLead ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${bars()}</svg>` : lines()}
        <span class="crosshair" aria-hidden="true">${showLead?'':markers()}</span>
      </div>
      ${points[0].home || points[0].away ? '' : `<dl class="game-splits">
        <div><dt>Lead changes</dt><dd>${changes}</dd></div>
        <div><dt>Times tied</dt><dd>${ties}</dd></div>
        <div><dt>Largest lead</dt><dd>${sides.map(key=>`<span>${crest(game[key],teamName(game[key]))}<span class="vh">${esc(teamName(game[key]))} </span>${largest[key]}</span>`).join('')}</dd></div>
      </dl>`}
    </section>`;
  }

  // Brief is the short version beside the score chart.
  function comparison(game, brief = false) {
    const events = scoringEvents(game);
    if (!events.some(play => play.type === 'shot' || isStat(play.type))) {
      return brief ? '' : '<section class="gd-panel comparison"><h2 class="vh">Team stats</h2><p>Team stats appear when the first shot, rebound or assist is recorded.</p></section>';
    }
    const lines = sides.map(side => playerStats(events.filter(event => event.side === side)));
    const metrics = [
      ['Field goals', [2, 3]], ['3-pointers', [3]], ['Free throws', [1]],
      ['Rebounds', 'rebounds'], ['Assists', 'assists']
    ].filter(([label]) => !brief || !['Free throws', 'Assists'].includes(label));
    const rows = metrics.map(([label, stat]) => {
      const data = lines.map(line => {
        if (typeof stat === 'string') return { value: line[stat], text: line[stat] };
        const sum = key => stat.reduce((total, n) => total + line.byValue[n][key], 0);
        const made = sum('makes'), taken = sum('attempts');
        return { value: taken ? made / taken : 0, text: taken ? `${percentage(made,taken)} <small>${made}/${taken}</small>` : '–' };
      });
      const scale = typeof stat === 'string' ? Math.max(1, ...data.map(d => d.value)) : 1;
      const value = i => `<div class="${sides[i]}"><b>${data[i].text}</b><span aria-hidden="true"><i style="width:${100*data[i].value/scale}%"></i></span></div>`;
      return `<li>${value(0)}<h3>${label}</h3>${value(1)}</li>`;
    });
    if (brief) return `<section class="gd-panel comparison brief"><header><h2>Team stats</h2><button type="button" class="ghost see-all" data-act="gdSection" data-id="teams">All stats${icon('right')}</button></header><ul>${rows.join('')}</ul></section>`;
    return `<section class="gd-panel comparison"><h2 class="vh">Team stats</h2>
      <div class="comparison-teams">${sides.map(side=>`<span>${crest(game[side],teamName(game[side]))}${esc(teamName(game[side]))}</span>`).join('')}</div>
      <ul>${rows.join('')}</ul><small>Based on recorded plays. Team score adjustments are excluded.</small>
    </section>`;
  }

  // Follows the page once the scoreboard has scrolled away.
  function scoreStrip(game, current, canSee, scoring = false) {
    if (!['live', 'final'].includes(game.status)) return '';
    const score = scoreSnapshot(game), labels = matchupTeamLabels(teamName(game.home), teamName(game.away));
    const team = side => `<span class="${side}">${crest(game[side], teamName(game[side]))}<b><span class="long-tab">${esc(teamName(game[side]))}</span><span class="short-tab">${esc(labels[side].shortName)}</span></b></span>`;
    const state = game.status === 'live' ? periodLabel(score.period) : 'Final';
    return `<div class="score-strip"><button type="button" class="score-strip-score" data-act="gdTop" aria-label="Back to the scoreboard. ${esc(teamName(game.home))} ${score.home}, ${esc(teamName(game.away))} ${score.away}, ${state}">
        ${team('home')}<strong><span data-score="home">${score.home}</span><i>–</i><span data-score="away">${score.away}</span></strong>${team('away')}<small class="${game.status}">${state}</small></button>
      <div class="score-strip-tabs" role="group" aria-label="Game views">${tabsFor(game, scoring).filter(([key]) => canSee || !needsAccount(key)).map(([key, title]) =>
        `<button type="button" data-act="gdSection" data-id="${key}" aria-pressed="${key === current}">${title}</button>`).join('')}</div></div>`;
  }

  function fanView(game, available, labels, share, saved) {
    const canSee = canSeeTournamentStats(account(),game.tour);
    const hasStats = ['live','final'].includes(game.status) || scoringEvents(game).length > 0;
    const current = hasStats ? currentView(game, canSee) : 'summary';
    const ledger = current === 'summary' ? lineScore(game) : '';
    const flow = current === 'summary' && hasStats ? gameFlow(game) : '';
    const quarters = ledger ? `<section class="gd-panel quarter-card"><h2>Score by quarter</h2>${ledger}</section>` : '';
    const panel = current === 'teams' ? comparison(game)
      : current !== 'summary' ? `<section class="gd-panel gd-details">${playerView(game, current)}</section>`
      : flow || quarters;
    const others = current === 'summary' ? fixtures(available,game) : '';
    const preview = panel ? '' : matchup(game);
    return `<div class="gd-page fan-view${current === 'summary' ? '' : ' compact'}" data-game-day-view="${esc(game.id)}" data-view-account="${esc(account()?.id || '')}">
      <h1 class="vh" tabindex="-1">${esc(gameName(game))}</h1>
      ${scoreStrip(game, current, canSee)}
      ${scoreboard(game, false, labels, true, share)}
      ${hasStats ? `<div class="match-menu">${viewTabs(game, current, canSee)}</div>` : ''}
      ${saved}
      <div class="gd-layout${current === 'summary' ? preview || !flow ? ' preview' : '' : ' gd-wide'}">
        <div class="gd-game">${panel || preview || eventCard(game)}</div>
        ${flow ? `<div class="gd-side">${quarters}${comparison(game, true)}</div>` : preview && game.pool && !game.cross ? eventCard(game) : ''}
      </div>
      ${others}
    </div>`;
  }

  function eventCard(game) {
    const event = records.tours[game.tour];
    const rows = game.pool && !game.cross ? poolStandings(game) : [];
    const ties = rows.some(row => row.gp > row.w + row.l);
    const division = records.leagues[game.league]?.name;
    const heading = rows.length ? 'Pool '+game.pool+' standings' : division || event.name;
    return `<section class="gd-panel matchup-info"><h2>${esc(heading)}</h2>
      ${rows.length ? `<table class="standing" aria-label="${esc(heading)}"><thead><tr>
        <th scope="col">Team</th><th class="n" scope="col" aria-label="Wins">W</th>
        <th class="n" scope="col" aria-label="Losses">L</th>${ties?'<th class="n" scope="col" aria-label="Ties">T</th>':''}
        <th class="n" scope="col" aria-label="Points for">PF</th><th class="n" scope="col" aria-label="Points against">PA</th>
        <th class="n" scope="col" aria-label="Point differential">Diff</th></tr></thead>
        <tbody>${rows.map(({t,w,l,gp,pf,pa,diff})=>`<tr>
          <th scope="row"><span class="team-cell">${crest(t.id,t.name)}${esc(t.name)}</span></th>
          <td class="n">${w}</td><td class="n">${l}</td>${ties?`<td class="n">${gp-w-l}</td>`:''}
          <td class="n">${pf}</td><td class="n">${pa}</td><td class="n">${diff>0?'+':''}${diff}</td></tr>`).join('')}</tbody></table>`
        : `<p>${icon('court')}${esc(gameName(game))}</p>`}
      ${visibleTournament(game.tour) ? `<button class="btn" data-act="tOpen" data-id="${esc(game.tour)}" data-game="${esc(game.id)}">View schedule ${icon('arrow')}</button>` : ''}
    </section>`;
  }

  function view() {
    const linkedId = new URL(location.href).searchParams.get('game');
    // ?section=gamecast (or box, teams, summary) opens that tab of the linked game.
    const linkedSection = {gamecast:'plays', plays:'plays', box:'box', teams:'teams', summary:'summary'}[new URL(location.href).searchParams.get('section')];
    if (linkedId && linkedSection && !sectionFromLink) { section = linkedSection; sectionFromLink = true; }
    if (linkedId !== null && !canOpenLink(records.games[linkedId])) {
      return `<div class="gd-page"><div class="gd-heading"><h1 tabindex="-1">Games</h1></div>
        <div class="gd-layout"><section class="gd-panel gd-load-error" aria-labelledby="gd-unavailable-game">
          <h2 id="gd-unavailable-game">The game in this link isn’t available.</h2>
          <p>The link may be out of date or point to a matchup saved in another browser.</p>
          <button class="pri" type="button" data-act="tab" data-id="games">Browse games</button>
        </section></div></div>`;
    }
    const available = games();
    const game = currentGame(available);
    const freshness=usingSavedSchedule()?savedScheduleFreshness():'';
    const saved = usingSavedSchedule() ? `<button class="gd-saved-schedule" type="button" data-act="retryLoad">
      <span>Saved schedule</span>${freshness?`<small>${esc(freshness)}</small>`:''}<span data-retry-label>Check updates</span></button>` : '';
    if (!game) return `<div class="gd-page"><div class="gd-heading"><h1 tabindex="-1">Games</h1>${saved}</div>
      <section class="gd-panel gd-access"><p>No basketball games are scheduled.</p>
        <button type="button" class="btn" data-act="tOpen">Browse tournaments</button>
      </section></div>`;
    open(game.id);
    const isShort = usesShortScorekeeper(game);
    const labels = teamLabels(game);
    if (!canScore(account())) {
      const share = canShare(game) ? `<button type="button" data-act="gdShare" aria-haspopup="dialog" aria-label="Share game">${icon('share')}<span>Share</span></button>` : '';
      return fanView(game, available, labels, share, saved);
    }
    return `<div class="gd-page${isShort ? ' gd-short-scorekeeper' : ''}" data-game-day-view="${esc(game.id)}" data-view-account="${esc(account()?.id || '')}">
      <h1 class="vh" tabindex="-1">${esc(gameName(game))}</h1>
      <div class="game-back">${gamesBack}${saved}</div>
      ${scoreStrip(game, isShort && scoringTab ? 'score' : currentView(game, true), true, isShort)}
      <div class="gd-layout scoring-layout">
        <div class="gd-game">
          ${scoreboard(game, isShort, labels)}
          ${isShort ? `<div class="match-menu">${viewTabs(game, scoringTab ? 'score' : currentView(game, true), true, true)}</div>` : ''}
          ${isShort && scoringTab ? '' : details(game, isShort)}
        </div>
        <div class="gd-rail">${isShort && !scoringTab ? '' : controls(game, isShort, labels)}${game.status === 'live' ? '' : fixtures(available, game)}</div>
      </div>
    </div>`;
  }

  const isChildPlay = (event, childId) => event && event.playerId === childId;

  function historyMatches(childId) {
    return Object.values(records.games).filter(game => {
      if (!visible(game) || !isBasketball(game) || !['live', 'final', 'forfeit'].includes(game.status)) return false;
      const { events, audit } = shownScoring(game);
      return events.some(event => isChildPlay(event, childId)) || audit?.some(entry => isChildPlay(entry.before, childId));
    }).sort((a, b) => (b.when || '').localeCompare(a.when || ''));
  }

  function statLine(game, childId) {
    return playerStats(scoringEvents(game).filter(event => isChildPlay(event, childId)));
  }

  function playerSide(game, childId) {
    return sides.find(key => roster(game, key).some(player => player.id === childId))
      || scoringEvents(game).find(play => isChildPlay(play, childId))?.side;
  }

  function historyRows(matches, current, childId) {
    return `<ul>${matches.map(match => {
      const side = playerSide(match, childId);
      const opponent = side && match[side === 'home' ? 'away' : 'home'];
      return `<li><button type="button" class="gd-history-game" data-act="gdHistory" data-id="${esc(match.id)}"
        ${match.id === current.id ? 'aria-current="true"' : ''}>
        <small>${esc(formatDate(match.when))}</small>
        <b>${opponent ? crest(opponent, teamName(opponent))+'vs '+esc(teamName(opponent)) : esc(gameName(match))}</b>
        <span>${esc(records.tours[match.tour]?.name || 'Tournament')}</span>
        <strong>${match.status === 'forfeit' ? 'Forfeit' : statLine(match, childId).points+' <small>PTS</small>'}</strong>
      </button></li>`;
    }).join('')}</ul>`;
  }

  function recentGames(matches, current, childId) {
    const recent = matches.filter(g => g.status !== 'forfeit').slice(0,5).reverse();
    if (recent.length < 2) return '';
    const scores = recent.map(g => statLine(g, childId).points);
    const peak = Math.max(1, ...scores);
    return `<div class="player-recent" role="group" aria-label="Points in recent games">
      <span>Points by game</span>
      <div>${recent.map((g,i) => {
        const side = playerSide(g, childId);
        const opponent = side ? teamName(g[side === 'home'?'away':'home']) : gameName(g);
        const label = `${formatDate(g.when)}, ${opponent}, ${scores[i]} points`;
        return `<button type="button" data-act="gdHistory" data-b="recent" data-id="${esc(g.id)}" aria-label="${esc(label)}" title="${esc(label)}"
          ${g.id === current.id?'aria-current="true"':''}>
          <span class="recent-date">${esc(shortDate(g.when?.split('T')[0]))}</span>
          <span>${crest(side ? g[side === 'home'?'away':'home'] : '',opponent)}</span>
          <i style="--points:${scores[i]/peak}"></i><b>${scores[i]}</b>
        </button>`;
      }).join('')}</div>
    </div>`;
  }

  const gamesTitle = child => `${child.name.trim().split(/\s+/)[0]}’s games`;

  function history() {
    const childId = account()?.children?.[0];
    if (!childId || !records.people[childId]) return '<section class="gd-panel gd-access"><p>No linked player profile.</p></section>';
    const child = records.people[childId];
    const matches = historyMatches(childId);
    const game = matches.find(g => g.id === historicalGame) || matches[0];
    const side = game && playerSide(game, childId);
    const jersey = side && roster(game, side).find(player => player.id === childId)?.number;
    const numbered = jersey != null && jersey !== '';
    return `<div class="gd-page gd-history">
      <header class="player-banner">
        ${side ? crest(game[side],teamName(game[side])) : ''}
        <div><span>${side ? esc(teamName(game[side])) : 'Linked player'}</span>
          <h1>${esc(child.name)}</h1>
        </div>
        ${recentGames(matches,game,childId)}
        ${numbered ? `<span class="player-number"><span class="vh">Jersey number </span>${esc(jersey)}</span>` : ''}
      </header>
      ${game ? `<button class="btn player-picker" type="button" data-act="gdHistoryPicker" aria-haspopup="dialog">${icon('games')}${esc(gamesTitle(child))}</button>` : ''}
      ${game ? `<div class="gd-layout gd-history-layout">
        <aside class="gd-panel gd-history-games" aria-labelledby="gd-history-title"><h2 id="gd-history-title">Games</h2>
          ${historyRows(matches, game, childId)}
        </aside>
        <div class="gd-history-body">${playerGame(game, childId, statLine(game, childId))}</div>
      </div>` : '<section class="gd-panel gd-access"><p>No games recorded for this player.</p></section>'}
    </div>`;
  }

  // One player's shots on their own basket, with a reel when any were tracked.
  function playerShots(game, childId, credits) {
    const shots = credits.filter(event => event.type === 'shot');
    const located = shots.filter(event => event.spot);
    if (!located.length || !canSeeTournamentStats(account(), game.tour)) return '';
    const { opening, events } = shownScoring(game);
    const teams = { home: teamName(game.home), away: teamName(game.away) }, ids = { home: game.home, away: game.away };
    const items = shotBook(events, teams, opening, ids);
    const reel = collections(items).find(([, , player]) => player?.playerId === childId);
    const tracked = shots.filter(event => event.trace?.length > 1).length;
    const last = located.at(-1), size = events.findLast(event => event.court)?.court || youthCourt;
    return `<section class="player-shots"><div class="player-shots-head"><h3>Shot chart</h3>
      ${reel ? `<button type="button" class="btn" data-act="gdReels" data-id="${esc(reel[0])}" data-b="${esc(game.id)}">${icon('play')} Watch ${tracked === 1 ? 'shot' : `${tracked} shots`} in 3D</button>` : ''}</div>
      ${court({ shots: located, teams, side: last.side, court: size, action: event => `data-act="gdShotReplay" data-id="${esc(event.id)}" data-b="${esc(game.id)}"` })}
      <div class="gc-under">${legend}${located.length < shots.length ? `<span class="gd-feet">${shots.length - located.length} without a location</span>` : ''}</div></section>`;
  }

  function playerGame(game, childId, stats) {
    const credits = scoringEvents(game).filter(event => isChildPlay(event, childId));
    const counted = new Set(credits.map(shot => shot.id));
    const { events, audit = [] } = shownScoring(game);
    const removed = new Set(events.filter(event => event.voided && isChildPlay(event, childId)).map(event => event.id));
    for (const { before } of audit) {
      if (isChildPlay(before, childId) && !counted.has(before.id)) removed.add(before.id);
    }
    const removedShots = [...removed].every(id => [...events, ...audit.map(entry=>entry.before)].some(play=>play?.id===id && play.type==='shot'));
    const trackedPeriods = [...new Set(credits.map(shot => shot.period))].sort((a, b) => a - b);
    const fieldGoals = key => stats.byValue[2][key] + stats.byValue[3][key];
    const forfeited = game.status === 'forfeit', folds = matchMedia(phone).matches;
    return `<section class="gd-panel gd-player-game">
      <div class="player-game-title">
        <div>${stateBadge(game)}<span>${esc(formatDate(game.when))}</span></div>
        ${canOpen(game) && !records.tours[game.tour].archive ?
          `<button type="button" data-act="gdOpen" data-id="${esc(game.id)}">Game details ${icon('right')}</button>` : ''}
      </div>
      <h2 class="player-match">
        <span>${crest(game.home, teamName(game.home))}${esc(teamName(game.home))}</span>
        <strong>${forfeited ? 'vs' : `${esc(game.hs ?? 0)}–${esc(game.as ?? 0)}`}</strong>
        <span>${crest(game.away, teamName(game.away))}${esc(teamName(game.away))}</span>
      </h2>
      <p class="player-tournament">${esc(records.tours[game.tour]?.name || 'Tournament')}${forfeited ? ` · ${esc(teamName(forfeitWinner(game)))} won` : ''}</p>
      ${forfeited ? '<p class="gd-note">Plays recorded before the forfeit.</p>' : ''}
      <dl class="player-totals">
        <div><dt aria-label="Points"><span class="long-stat">Points</span><span class="short-stat">PTS</span></dt><dd data-child-points>${stats.points}</dd></div>
        <div><dt aria-label="Rebounds"><span class="long-stat">Rebounds</span><span class="short-stat">REB</span></dt><dd>${stats.rebounds}</dd></div>
        <div><dt aria-label="Assists"><span class="long-stat">Assists</span><span class="short-stat">AST</span></dt><dd>${stats.assists}</dd></div>
        <div><dt aria-label="Field goal percentage">FG%</dt><dd>${percentage(fieldGoals('makes'), fieldGoals('attempts'))}</dd></div>
        <div><dt aria-label="Free throw percentage">FT%</dt><dd>${percentage(stats.byValue[1].makes, stats.byValue[1].attempts)}</dd></div>
      </dl>
      <div class="player-shooting">${playerShots(game, childId, credits)}<div>
      <h3>Shooting</h3>
      <ul class="shot-strip">${shotValues.map(n => {
        const { makes, attempts } = stats.byValue[n];
        const shots = credits.filter(play => play.type === 'shot' && play.value === n);
        return `<li><span>${typeNames[n]}</span>
          <span class="shot-marks" aria-hidden="true">${shots.map(shot=>`<i class="${shot.made?'hit':'miss'}"></i>`).join('')}</span>
          <b>${makes}/${attempts}</b><span>${percentage(makes, attempts)}</span></li>`;
      }).join('')}</ul>
      ${trackedPeriods.length ? `<h3>By period</h3><table aria-label="Player stats by period"><thead><tr><th scope="col">Period</th>
        <th scope="col" class="n">PTS</th><th scope="col" class="n">REB</th><th scope="col" class="n">AST</th>
        <th scope="col" class="n" aria-label="All shots made and attempted">Shots</th></tr></thead><tbody>${trackedPeriods.map(period => {
          const line = playerStats(credits.filter(play => play.period === period));
          return `<tr><th scope="row">${periodLabel(period)}</th><td class="n">${line.points}</td><td class="n">${line.rebounds}</td><td class="n">${line.assists}</td><td class="n">${line.makes}/${line.attempts}</td></tr>`;
      }).join('')}</tbody></table>` : ''}
      </div></div>
      ${folds ? '<details class="fold" data-keep-open><summary><h3>Play log</h3></summary>' : '<div><h3>Play log</h3>'}
      ${removed.size ? `<p class="gd-note" role="status">${removed.size} ${removedShots?(removed.size===1?'shot was':'shots were'):(removed.size===1?'play was':'plays were')} removed from this player’s stats.</p>` : ''}
      ${credits.length ? `<ol class="gd-play-list" tabindex="0" aria-label="Recorded plays">${credits.slice().reverse().map(event => shotRow(event, game, false, true)).join('')}</ol>`
        : '<p class="gd-note">No plays are credited to this player.</p>'}
      ${folds ? '</details>' : '</div>'}
    </section>`;
  }

  function shotCommand(game, teamSide, player, made, points, period) {
    if (!player) throw new Error('Choose a shooter or an unassigned shot first.');
    const known = player.id!==unassignedId;
    return { side: teamSide, playerId: known?player.id:null, playerName: known?player.name:'', jersey: known?player.number:'',
      made, value: points, period: period || scoringState(game).period };
  }

  async function submit(game, command) {
    if (pending) return;
    pending = true;
    draw();
    try {
      await save(game.id, { ...command, matchup: { home: game.home, away: game.away } });
    } finally {
      pending = false;
      draw();
    }
  }

  function credit(game, stat, player, period, event) {
    const command = { type: event ? 'correctStat' : 'stat', stat, side: player.side, playerId: player.id,
      playerName: player.name, jersey: player.number, period, eventId: event?.id, version: event?.version };
    return submit(game, command);
  }

  function statForm(game, stat, event) {
    const players = gameRoster(game).filter(p => p.id !== unassignedId);
    if (!players.length) return fail(new Error('Add a player to either roster before recording stats.'));
    const selected = players.findIndex(p => p.side === event?.side && p.id === event.playerId);
    const period = scoringState(game).period;
    const sheet = openForm(event ? 'Correct stat' : 'Record '+statNames[stat].toLowerCase(), [
      { k:'person', label:'Player', type:'select', value:selected < 0 ? '' : selected,
        options:[['','Choose a player'], ...players.map((p,i)=>[i,teamName(game[p.side])+' · '+playerOption(p)])] },
      ...(event ? [{ k:'stat',label:'Stat',type:'select',value:stat,options:Object.entries(statNames) }] : []),
      { k:'period',label:'Period',type:'select',value:event?.period || period,
        options:Array.from({length:Math.max(5,period,event?.period||0)},(_,i)=>[i+1,periodLabel(i+1)]) },
    ], data => {
      const player = players[data.person];
      if (!player) return 'Choose a player.';
      return credit(game, data.stat || stat, player, Number(data.period), event);
    }, { sub:event ? 'Save correction' : 'Record '+statNames[stat].toLowerCase(), pinnedActions:true,
      left:event ? '<button type="button" class="ghost dan" id="remove-stat">Remove stat</button>' : '' });
    if (event) sheet.querySelector('#remove-stat').onclick = () => confirm('Remove this '+statNames[stat].toLowerCase()+'?',
      () => submit(game, { type:'void',eventId:event.id,version:event.version }), { onError:rejectChangedMatchup });
  }

  function edit(game, event, reviewDraft) {
    if (isStat(event.type)) return statForm(game, event.type, event);
    if (event.type !== 'shot') {
      return confirm('Remove this score adjustment?', () => submit(game, { type: 'void', eventId: event.id, version: event.version }),
        { onError: rejectChangedMatchup });
    }
    const people = sides.flatMap(key => {
      const players = roster(game, key);
      const known = [{ side: event.side, id: event.playerId, name: event.playerName, number: event.jersey }, reviewDraft?.shooter];
      for (const player of known) {
        if (player?.side === key && player.id && player.id !== unassignedId && !players.some(entry => entry.id === player.id)) players.push(player);
      }
      return [...players.map(player => ({ ...player, side: key })), unassignedPlayer(key)];
    });
    const selected = people.findIndex(p => p.side === event.side && p.id === (event.playerId??unassignedId));
    const periodOptions = Array.from({ length: Math.max(5, event.period, scoringState(game).period, Number(reviewDraft?.draft.period)||0) }, (_, i) => [i + 1, periodLabel(i + 1)]);
    const sheet = openForm('Correct shot', [
      { k: 'person', label: 'Shooter', type: 'select', value: selected, options: people.map((p, i) => [i, playerOption(p)]) },
      { k: 'result', label: 'Outcome', type: 'select', value: event.made ? 'made' : 'missed', options: [['made', 'Make'], ['missed', 'Miss']] },
      { k: 'value', label: 'Shot type', type: 'select', value: event.value, options: shotValues.map(n => [n, shotLabel[n]]) },
      { k: 'period', label: 'Period', type: 'select', value: event.period, options: periodOptions },
    ], data => {
      const player = people[Number(data.person)];
      return submit(game, { type: 'correct', eventId: event.id, version: event.version,
        ...shotCommand(game, player.side, player, data.result === 'made', Number(data.value), Number(data.period)) });
    }, {
      sub: 'Save correction',
      discardTitle: 'Discard this correction?',
      confirmCancel: true,
      pinnedActions: true,
      left: '<button type="button" class="ghost dan" id="gdRemoveShot">Remove shot</button><button type="button" class="btn" id="gdReviewShot" hidden>Review updated play</button>',
      onError(error, dialog) {
        if (rejectChangedMatchup(error, dialog)) return;
        if (error instanceof ScoreConflictError) {
          const review = dialog.querySelector('#gdReviewShot');
          const submit = dialog.querySelector('.pri');
          submit.disabled = true;
          submit.hidden = true;
          dialog.querySelector('#gdRemoveShot').hidden = true;
          review.hidden = false;
          review.focus();
        }
      },
    });
    sheet.classList.add('gd-correct-shot');
    const shooter = sheet.querySelector('[name="person"]');
    const options = [...shooter.options];
    const groups = sides.map(side => {
      const group = document.createElement('optgroup');
      group.label = teamName(game[side]);
      group.append(...options.filter(option => people[Number(option.value)].side === side));
      return group;
    });
    shooter.replaceChildren(...groups);
    shooter.value = String(selected);
    const shooterLabel = document.createElement('span');
    shooterLabel.id = 'gd-correction-shooter';
    shooter.closest('label').firstChild.replaceWith(shooterLabel);
    shooterLabel.textContent = 'Shooter';
    const team = document.createElement('small');
    team.id = 'gd-shooter-team';
    team.className = 'gd-shooter-team';
    shooter.setAttribute('aria-labelledby', shooterLabel.id);
    shooter.setAttribute('aria-describedby', team.id);
    shooter.after(team);
    const updateTeam = () => { team.textContent = shooter.value === '' ? '' : teamName(game[people[Number(shooter.value)].side]); };
    shooter.addEventListener('change', updateTeam);
    const identity = player => `${player.side}:${player.id}`;
    const controls = [...sheet.querySelectorAll('form select')];
    const valueFor = control => control.name === 'person' && control.value !== '' ? identity(people[Number(control.value)]) : control.value;
    const readDraft = () => Object.fromEntries(controls.map(control => [control.name, valueFor(control)]));
    const baseline = readDraft();
    if (reviewDraft) {
      let firstConflict;
      for (const control of controls) {
        const { name } = control;
        const draft = reviewDraft.draft[name];
        const latest = baseline[name];
        if (draft === reviewDraft.baseline[name] || draft === latest) continue;
        const value = name === 'person' ? String(people.findIndex(player => identity(player) === draft)) : draft;
        if (latest === reviewDraft.baseline[name]) {
          control.value = value;
          continue;
        }
        const theirs = control.selectedOptions[0];
        const mine = [...control.options].find(option => option.value === value);
        if (!mine || !theirs) continue;
        const original = control.closest('label');
        const field = original.firstChild.textContent.trim();
        const describe = option => name === 'person'
          ? `${option.textContent} · ${teamName(game[people[Number(option.value)].side])}` : option.textContent;
        const choices = document.createElement('fieldset');
        choices.className = 'gd-conflict-choice';
        choices.innerHTML = `<legend>${esc(field)}</legend><div>
          ${[ ['Current', theirs], ['Your edit', mine] ].map(([label, option]) => `<label>
            <input type="radio" name="gd-conflict-${name}" value="${esc(option.value)}" required>
            <span><small>${label}</small><strong>${esc(describe(option))}</strong></span></label>`).join('')}
          </div>${control.options.length>2?'<button type="button" class="gd-text-button">Choose another value</button>':''}`;
        original.parentElement.append(choices);
        original.hidden = true;
        control.prepend(new Option('Choose', ''));
        control.value = '';
        choices.addEventListener('change', event => {
          control.value = event.target.value;
          control.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const alternative = choices.querySelector('button');
        if (alternative) alternative.onclick = () => {
          choices.remove();
          original.hidden = false;
          control.required = true;
          control.focus();
        };
        firstConflict ??= choices.querySelector('input');
      }
      const feedback = document.createElement('p');
      feedback.className = 'muted';
      feedback.setAttribute('role', 'status');
      feedback.textContent = firstConflict ? 'This play changed in another tab. Choose what to save.' : 'Latest play loaded. Review your edits before saving.';
      sheet.querySelector('form').before(feedback);
      firstConflict?.focus();
    }
    updateTeam();
    const removeButton = sheet.querySelector('#gdRemoveShot');
    if (reviewDraft) removeButton.hidden = true;
    removeButton.parentElement.append(removeButton);
    removeButton.onclick = () => confirm('Remove this shot?',
      () => submit(game, { type: 'void', eventId: event.id, version: event.version }),
      { onCancel: () => resumeDialog(sheet, removeButton), onError: rejectChangedMatchup });
    const review = sheet.querySelector('#gdReviewShot');
    review.parentElement.append(review);
    review.onclick = async () => {
      try {
        await refreshGames();
        const latestGame = records.games[game.id];
        const latestPlay = latestGame && scoringEvents(latestGame).find(play => play.id === event.id);
        if (latestPlay) edit(latestGame, latestPlay, { baseline, draft: readDraft(), shooter: people[Number(shooter.value)] });
        else sheet.querySelector('#ferr').textContent = 'This play was removed. Close the correction to return to the game.';
      } catch (error) {
        sheet.querySelector('#ferr').textContent = error.message;
      }
    };
  }

  function rejectChangedMatchup(error, sheet) {
    if (!(error instanceof ScoreMatchupError)) return false;
    sheet.querySelector('#ferr').textContent = error.message;
    sheet.querySelector('.pri').disabled = true;
    const back = sheet.querySelector('#fc,[data-act="close"],[data-confirm-cancel]');
    back.textContent = 'Review matchup';
    back.removeAttribute('data-act');
    back.onclick = closeDialog;
    const forfeit = sheet.querySelector('[data-forfeit-alternative]');
    if (forfeit) forfeit.disabled = true;
    const remove = sheet.querySelector('#gdRemoveShot');
    if (remove) remove.hidden = true;
    back.focus();
    return true;
  }

  function reviewScore(sheet, game, review) {
    const submit = sheet.querySelector('.pri');
    submit.disabled = true;
    const alternative=sheet.querySelector('[data-forfeit-alternative]');
    if(alternative){
      alternative.hidden=true;
      submit.hidden=true;
    }
    const button = document.createElement('button');
    button.className = alternative?'pri':'btn';
    button.type = 'button';
    button.textContent = 'Review current score';
    submit.before(button);
    button.focus();
    button.onclick = async () => {
      button.disabled = true;
      try {
        await refreshGames();
        if (!sheet.isConnected) return;
        const latest = records.games[game.id];
        if (!latest) throw new Error('This game is no longer scheduled.');
        button.remove();
        if (sides.some(side => latest[side] !== game[side])) {
          rejectChangedMatchup(new ScoreMatchupError(), sheet);
          return;
        }
        review(latest, submit);
      } catch (error) {
        if (sheet.isConnected) {
          sheet.querySelector('#ferr').textContent = error.message;
          button.disabled = false;
          button.focus();
        }
      }
    };
  }

  function confirmFinish(game) {
    const expected = scoreSnapshot(game);
    const summary = `${teamName(game.home)} ${expected.home}–${expected.away} ${teamName(game.away)} · ${periodLabel(expected.period)}`;
    const sheet = confirm('Finish this game?', () => submit(game, { type: 'status', status: 'final', expected }), {
      summary,
      submitLabel: 'Finish game',
      onError(error, sheet) {
        if (rejectChangedMatchup(error, sheet) || !(error instanceof ScoreConflictError)) return;
        reviewScore(sheet, game, latest => {
          if (latest.status === 'live') confirmFinish(latest);
          else {
            sheet.querySelector('#ferr').textContent = latest.status === 'final'
              ? 'This game is already final.' : 'This game is no longer in progress.';
            sheet.querySelector('[data-act="close"]').focus();
          }
        });
      },
    });
    const forfeit = document.createElement('button');
    forfeit.type = 'button';
    forfeit.className = 'ghost';
    forfeit.dataset.forfeitAlternative = '';
    forfeit.textContent = 'Record forfeit';
    forfeit.onclick = () => recordForfeit(game);
    sheet.querySelector('.row.end').prepend(forfeit);
  }

  function recordForfeit(game) {
    let expected = scoreSnapshot(game);
    const scheduledWhen=game.status==='scheduled'?game.when||'':undefined;
    const scheduledLocation=game.location||'';
    openForm('Record a forfeit', [
      { k: 'side', label: 'Forfeiting team', type: 'select', value: '', req: true, options: [['', 'Choose a team'], ...sides.map(key => [key, teamName(game[key])])] },
      { k: 'reason', label: 'Reason', type: 'area', req: true },
    ], data => submit(game, { type: 'forfeit', side: data.side, reason: data.reason, expected, scheduledWhen, scheduledLocation }), {
      sub: 'Save forfeit',
      intro: `${scheduledWhen&&startsLater(game)?`Scheduled for ${esc(formatDate(scheduledWhen))} · ${esc(scheduledLocation||'Court TBD')}. `:''}This records a win for the other team and logs your reason.`,
      onError(error, sheet) {
        if (rejectChangedMatchup(error, sheet) || !(error instanceof ScoreConflictError)) return;
        reviewScore(sheet, game, (latest, saveButton) => {
          if (latest.status === 'forfeit') {
            sheet.querySelector('#ferr').textContent = 'A forfeit was already recorded for this game.';
            sheet.querySelector('#fc').focus();
            return;
          }
          expected = scoreSnapshot(latest);
          sheet.querySelector('#ferr').textContent = `${teamName(latest.home)} ${expected.home}–${expected.away} ${teamName(latest.away)}. Review the forfeit before saving.`;
          saveButton.disabled = false;
          sheet.querySelector('[name="side"]').focus();
        });
      },
    });
  }

  function adjust(game) {
    let baseline = scoreSnapshot(game);
    const sheet = openForm('Adjust team score', [
      { k: 'side', label: 'Team', type: 'select', value: side, options: sides.map(key => [key, teamName(game[key])]) },
      { k: 'target', label: 'New score', type: 'number', min: 0, value: baseline[side], req: true },
      { k: 'reason', label: 'Reason', req: true },
    ], data => submit(game, { type: 'adjustment', side: data.side, target: Number(data.target), reason: data.reason,
      expected: { [data.side]: baseline[data.side], status: baseline.status } }), {
      sub: 'Save adjustment',
      onError(error, dialog) {
        if (rejectChangedMatchup(error, dialog) || !(error instanceof ScoreConflictError)) return;
        reviewScore(dialog, game, (latest, submit) => {
          baseline = scoreSnapshot(latest);
          const selected = dialog.querySelector('[name="side"]').value;
          dialog.querySelector('#ferr').textContent = `Current score for ${teamName(latest[selected])} is ${baseline[selected]}. Review the new score before saving.`;
          submit.disabled = false;
          dialog.querySelector('[name="target"]').focus();
        });
      },
    });
    sheet.querySelector('[name="side"]').onchange = event => {
      sheet.querySelector('[name="target"]').value = baseline[event.target.value];
    };
  }

  function shareLink(title, name, fieldLabel, url, description) {
    const sheet = openDialog(`<div class="gd-sign-head"><h2>${esc(title)}</h2>
      <button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>
      <p><strong>${esc(name)}</strong></p>
      <p class="muted">${esc(description)}</p>
      <label>${esc(fieldLabel)}<input type="url" value="${esc(url.href)}" readonly></label>
      <div class="row"><button class="pri" type="button" data-copy-game>Copy link</button>
        ${typeof navigator.share==='function'?'<button class="btn" type="button" data-share-native>Share…</button>':''}
        <span role="status"></span></div>`);
    const input = sheet.querySelector('input');
    const feedback = sheet.querySelector('[role="status"]');
    const manualCopy = () => {
      input.focus();
      input.select();
      feedback.textContent = 'Select and copy the link.';
    };
    sheet.querySelector('[data-copy-game]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(url.href);
        feedback.textContent = 'Link copied.';
      } catch {
        manualCopy();
      }
    };
    const native = sheet.querySelector('[data-share-native]');
    if (native) native.onclick = async () => {
      try { await navigator.share({title: name, url: url.href}); }
      catch(error) { if(error.name!=='AbortError')manualCopy(); }
    };
  }

  const actions = {
    gdPlayLog: () => {
      const game = currentGame();
      if (!game || !canScore(account())) return;
      const sheet = openDialog(`<div class="gd-sign-head"><h2>Play log</h2><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>
        <label class="gd-field"><span>Period</span><select id="gd-log-period"><option value="0">All periods</option></select></label>
        <div id="gd-log-plays" aria-label="Recorded plays"></div>`);
      sheet.classList.add('gd-play-log');
      const renderLog = () => {
        const current = records.games[game.id];
        if (current) updatePlayLog(sheet, current);
        else {
          sheet.querySelector('#gd-log-plays').innerHTML = '<p class="gd-note">This game is no longer scheduled.</p>';
          sheet.querySelector('#gd-log-period').disabled = true;
        }
      };
      renderLog();
      liveDialogs.set(sheet, renderLog);
      sheet.querySelector('#gd-log-period').onchange = () => {
        const list = sheet.querySelector('.gd-play-list');
        if (list) list.scrollTop = 0;
        renderLog();
      };
    },
    gdShare: () => {
      const game = currentGame();
      if (!game || !canShare(game)) return;
      const url = new URL(location.pathname, location.origin);
      url.searchParams.set('game', game.id);
      shareLink('Share game',gameName(game),'Game link',url,hosted?'Anyone with this link can follow the score.':'Anyone with the link can open the published matchup. Changes made in this browser stay here.');
    },
    gdLedger: () => {
      const game = currentGame();
      if (!usesShortScorekeeper(game)) return;
      const sheet = openDialog(`<div class="gd-sign-head"><h2>Quarter scores</h2><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>${quarterScoreList(game)}<p class="gd-quarter-scroll" hidden>Scroll for more periods.</p>`);
      sheet.classList.add('gd-quarter-dialog');
      updateQuarterScroll(sheet, true);
      liveDialogs.set(sheet, () => {
        const current = records.games[game.id];
        const ledger = sheet.querySelector('.gd-line-score');
        const content = current ? markup(quarterScoreList(current)).firstElementChild
          : markup('<p class="gd-note">This game is no longer scheduled.</p>');
        patchChildren(ledger, content);
        updateQuarterScroll(sheet);
      });
    },
    gdFlow: ({ id }) => { showLead = id === 'lead'; draw(); },
    gdValue: ({ id }) => { value = Number(id); draw(); },
    gdJersey: ({ id, side: selectedSide }) => {
      const game = currentGame();
      if (pending || game?.status !== 'live' || !canEdit(game) || selectedSide !== side) return;
      if (id === unassignedId || roster(game, side).some(p => p.id === id)) change('gdPlayer', side+':'+id);
    },
    gdSwitchShooter: ({ id }) => {
      const game = currentGame();
      if (pending || game?.status !== 'live' || !canEdit(game)) return;
      const people = gameRoster(game);
      const player = chosenPlayer(people);
      if (!player) return;
      const other = otherShooter(people, player.side, scoringState(game).events);
      if (!other || other.side !== id) return;
      lastShooter[player.side] = player.id;
      side = other.side;
      playerId = other.id;
      draw();
    },
    gdCourt: ({ id }) => { courtSide = id; draw(); },
    gdPlayerShots: ({ id }) => {
      chartPlayer = id;
      playPeriod = 0;
      actions.gdSection({ id: 'plays' });
      const chart = document.querySelector('.gc-chart');
      if (!chart) return;
      chart.open = true;
      chart.scrollIntoView({ block: 'start' });
      document.getElementById('gdChartPlayer')?.focus({ preventScroll: true });
    },
    gdPlay: ({ id }) => { pickedPlay = id; flown = ''; draw(); },
    gdEveryPlay: () => { everyPlay = true; draw(); },
    gdShotReplay: ({ id, b }) => showReplay(id, '', b),
    gdReels: ({ id, b }) => showReplay(null, id || 'Tracked shots', b),
    gdSection: ({ id }) => {
      const game = currentGame();
      if (!game) return;
      if (['box','plays'].includes(id) && !canSeeTournamentStats(account(), game.tour)) return requestAccess(id);
      const scrolled = document.documentElement.classList.contains('score-away');
      scoringTab = id === 'score';
      if (!scoringTab) section = id;
      draw();
      // Switching from the strip starts the next view at its top.
      if (scrolled) scrollTo({ top: (document.querySelector('.match-menu, .gd-details')?.getBoundingClientRect().top || 0) + scrollY - 66 });
    },
    gdTop: () => {
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      document.getElementById('game-scoreboard')?.focus({ preventScroll: true });
    },
    gdHistoryPicker: () => {
      const childId = account()?.children?.[0];
      if (!childId) return;
      openGamePicker(() => {
        const matches = historyMatches(childId);
        const game = matches.find(match => match.id === historicalGame) || matches[0];
        return game ? historyRows(matches, game, childId) : '<p class="gd-note">No games recorded for this player.</p>';
      }, gamesTitle(records.people[childId]));
    },
    gdHistory: ({ id, b }) => {
      historicalGame = id;
      try { sessionStorage.setItem('fieldhouse-history-game', id); } catch {}
      if (b !== 'recent') closeDialog();
      draw();
    },
    gdStatus: () => {
      const game = currentGame();
      if (pending || !game || !canEdit(game)) return;
      if (game.status === 'live') {
        confirmFinish(game);
      } else {
        const status=game.status||'scheduled';
        const scheduledWhen=status==='scheduled'?game.when||'':undefined;
        const scheduledLocation=game.location||'';
        const start=()=>submit(game,{type:'status',status:'live',expected:{status},scheduledWhen,scheduledLocation});
        const focusShooter=()=>{if(currentGame()?.id===game.id)(document.getElementById('gdPlayer') || document.querySelector('.jersey-picks [aria-pressed=true]'))?.focus();};
        if(status==='scheduled'&&startsLater(game)){
          confirm('Start this game early?',async()=>{
            await start();
            closeDialog();
            focusShooter();
          },{summary:`${gameName(game)} is scheduled for ${formatDate(scheduledWhen)} · ${scheduledLocation||'Court TBD'}.`,submitLabel:'Start game'});
          return;
        }
        const fromStatus = document.activeElement?.dataset.act === 'gdStatus';
        start().then(() => {
          if(fromStatus&&document.activeElement?.dataset.act==='gdStatus')focusShooter();
        }).catch(fail);
      }
    },
    gdStat: ({ id }) => {
      const game = currentGame();
      if (pending || !game || !canEdit(game) || !isStat(id) || game.status !== 'live') return;
      const player = chosenPlayer(gameRoster(game));
      if (!player || player.id === unassignedId) return statForm(game, id);
      credit(game, id, player, scoringState(game).period).catch(fail);
    },
    gdRecord: ({ id }) => {
      const game = currentGame();
      if (pending || !game || !canEdit(game)) return;
      const player = chosenPlayer(gameRoster(game));
      if (!player) return;
      submit(game, { type: 'shot', ...shotCommand(game, player.side, player, id === 'made', value) }).catch(fail);
    },
    gdEdit: ({ id }) => {
      const game = currentGame();
      const event = game && scoringEvents(game).find(entry => entry.id === id);
      if (event && game.status !== 'forfeit' && canEdit(game)) edit(game, event);
    },
    gdAdjust: () => {
      const game = currentGame();
      if (game && ['live','final'].includes(game.status) && canEdit(game)) adjust(game);
    },
    gdForfeit: () => {
      const game = currentGame();
      if (!pending && game && game.status !== 'forfeit' && canEdit(game)) recordForfeit(game);
    },
  };

  function change(control, selection) {
    if (control === 'gdChartPeriod') {
      playPeriod = Number(selection);
      draw();
    }
    if (control === 'gdChartPlayer') {
      chartPlayer = selection;
      draw();
    }
    if (control === 'gdPlayer' && selection) {
      const separator = selection.indexOf(':');
      side = selection.slice(0, separator);
      playerId = selection.slice(separator + 1);
      lastShooter[side] = playerId;
      draw();
    }
    if (control === 'gdPeriod') {
      const game = currentGame();
      if (game && canEdit(game)) submit(game, { type: 'period', period: Number(selection) }).catch(fail);
    }
  }

  return { view, history, open, followLink, refreshOpenDialog, selectedId: () => currentGame()?.id || '',
    actions, change, canOpen, canShare, isBasketball, shareLink, gameAnnouncement, spokenScore };
}

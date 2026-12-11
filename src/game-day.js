import { canScore, canSeeTournamentStats } from './demo-auth.js';
import { periodLabel, playerLines, rosterFor, scoringEvents, scoringState, shootingStats, shotValues, sides } from './scoring.js';

const showcase = 'demo-hoops-classic';
const statusLabel = { scheduled: 'Scheduled', live: 'Live', final: 'Final', forfeit: 'Forfeit' };
const shotLabel = { 1: 'Free throw', 2: '2-pointer', 3: '3-pointer' };
const typeNames = { 1: 'Free throws', 2: 'Two-pointers', 3: 'Three-pointers' };

function initials(name) {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? words[0][0] + words.at(-1)[0] : name.slice(0, 2);
}

function percentage(makes, attempts) {
  return attempts ? `${Math.round(100 * makes / attempts)}%` : '—';
}

export function createGameDay({ records, account, visible, esc, formatDate, save, draw, openForm, confirm, fail }) {
  let gameId = '';
  let historicalGame = '';
  try {
    gameId = sessionStorage.getItem('fieldhouse-selected-game') || '';
    historicalGame = sessionStorage.getItem('fieldhouse-history-game') || '';
  } catch {}
  let side = 'home';
  let playerId = '';
  let value = 2;
  let section = 'box';
  let pending = false;

  const teamName = id => records.teams[id]?.name || 'TBD';
  const roster = (game, teamSide) => rosterFor(records.teams[game[teamSide]]);
  const isBasketball = game => {
    const sport = records.leagues[game.league]?.sport || records.tours[game.tour]?.sport;
    return game.tour && game.home && game.away && /^basketball$/i.test(records.sports[sport]?.name?.trim());
  };
  const canOpen = game => visible(game) && isBasketball(game) && records.tours[game.tour] &&
    (canSeeTournamentStats(account(), game.tour) || game.tour === showcase);
  const status = game => statusLabel[game.status] || 'Scheduled';
  const gameName = game => `${teamName(game.home)} vs ${teamName(game.away)}`;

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
      section = 'box';
      try { sessionStorage.setItem('fieldhouse-selected-game', id); } catch {}
    }
  }

  function select(tag, index, label, values) {
    return `<label class="gd-field"><span>${esc(label)}</span><select id="${tag}" data-ctl="${tag}">${values.map(([key, name]) =>
      `<option value="${esc(key)}"${String(key) === String(index) ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`;
  }

  function teamMark(name, teamSide) {
    return `<span class="gd-mark ${teamSide}" aria-hidden="true">${esc(initials(name))}</span>`;
  }

  function stateBadge(game) {
    return `<span class="gd-state${game.status === 'live' ? ' live' : ''}">${esc(status(game))}</span>`;
  }

  function scoreboard(game) {
    const event = records.tours[game.tour];
    const renderSide = teamSide => {
      const name = teamName(game[teamSide]);
      const score = teamSide === 'home' ? game.hs : game.as;
      return `<div class="gd-score-team ${teamSide}">${teamMark(name, teamSide)}
        <span class="gd-team-name">${esc(name)}</span><strong data-score="${teamSide}" aria-label="${esc(name)} score">${esc(score ?? 0)}</strong>
      </div>`;
    };
    return `<section class="gd-board" aria-label="Scoreboard">
      <div class="gd-board-top">
        <div><b>${esc(event.name)}</b><span>${esc(records.leagues[game.league]?.name || 'Basketball')} · ${esc(game.location || 'Court TBD')}</span></div>
        ${stateBadge(game)}
      </div>
      <div class="gd-scoreline" aria-live="polite">${renderSide('home')}<span class="gd-score-divider" aria-hidden="true">–</span>${renderSide('away')}</div>
      <div class="gd-board-foot">${game.status === 'live' ? periodLabel(scoringState(game).period) : esc(formatDate(game.when))}</div>
    </section>`;
  }

  function controls(game) {
    if (!canScore(account()) || game.status === 'forfeit') return '';
    const people = roster(game, side);
    const player = people.find(p => p.id === playerId) || people[0];
    const isLive = game.status === 'live';
    const last = scoringEvents(game).at(-1);
    const statusButton = (game.status === 'final') ? 'Reopen game' : 'Start game';
    const period = scoringState(game).period;
    const periods = Array.from({ length: Math.min(20, Math.max(5, period + 1)) }, (_, i) => [i + 1, periodLabel(i + 1)]);
    return `<section class="gd-panel gd-controls" aria-labelledby="gd-control-title">
      <div class="gd-panel-head"><h2 id="gd-control-title">Scorekeeper</h2>
        <button type="button" class="btn sm" data-act="gdStatus"${pending ? ' disabled' : ''}>${isLive ? 'Finish game' : statusButton}</button>
      </div>
      ${isLive ? `<div class="gd-fields">
        ${select('gdSide', side, 'Team', sides.map(key => [key, teamName(game[key])]))}
        ${select('gdPlayer', player?.id, 'Shooter', people.length ? people.map(p => [p.id, playerOption(p)]) : [['', 'No players on roster']])}
        ${select('gdPeriod', period, 'Period', periods)}
      </div>
      <div class="gd-shot-row">
        <div class="gd-shot-types" role="group" aria-label="Shot type">
          ${shotValues.map(n => `<button type="button" data-act="gdValue" data-id="${n}" aria-pressed="${n === value}">${n === 1 ? 'FT' : `${n} PT`}</button>`).join('')}
        </div>
        <div class="gd-shot-actions">
          <button type="button" data-act="gdRecord" data-id="made" class="gd-make"${pending || !player ? ' disabled' : ''}>Make</button>
          <button type="button" data-act="gdRecord" data-id="missed" class="btn"${pending || !player ? ' disabled' : ''}>Miss</button>
        </div>
      </div>` : ''}
      <div class="gd-control-foot">
        ${last ? `<div class="gd-last-play">
          <span><b>${esc(last.type === 'shot' ? last.playerName : teamName(game[last.side]))}</b>
            · ${esc(last.type === 'shot' ? describeShot(last) : 'Score adjusted')}</span>
          <button type="button" class="gd-text-button" data-act="gdEdit" data-id="${esc(last.id)}"
            aria-label="${last.type === 'shot' ? 'Edit latest shot' : 'Remove latest adjustment'}">${last.type === 'shot' ? 'Edit' : 'Remove'}</button>
        </div>` : ''}
        <button type="button" class="gd-text-button" data-act="gdAdjust">Adjust team score</button>
      </div>
    </section>`;
  }

  function playerOption(player) {
    return player.number === '' || player.number == null ? player.name : `#${player.number} ${player.name}`;
  }

  function fixtures(available, current) {
    const label = game => gameName(game);
    return `<aside class="gd-panel gd-fixtures" aria-labelledby="gd-games-title"><h2 id="gd-games-title">Games</h2>
      <ul>${available.map(game => `<li><button type="button" class="gd-fixture" data-act="gdOpen" data-id="${esc(game.id)}"
          ${game.id === current.id ? ' aria-current="true"' : ''}>
          <span class="gd-fixture-teams"><b>${esc(teamName(game.home))}</b><b>${esc(teamName(game.away))}</b></span>
          <span class="gd-fixture-score">${game.status === 'scheduled' ? '—' : `${esc(game.hs ?? 0)}<br>${esc(game.as ?? 0)}`}</span>
          <span class="gd-fixture-state${game.status === 'live' ? ' live' : ''}">${esc(status(game))}</span>
        </button></li>`).join('')}</ul>
      ${select('gdGamePicker', current.id, 'Game', available.map(game => [game.id, label(game)]))}
    </aside>`;
  }

  function boxScore(game) {
    const table = teamSide => {
      const name = teamName(game[teamSide]);
      const players = playerLines(game, teamSide, roster(game, teamSide));
      return `<section class="gd-team-stats">
        <h3>${teamMark(name, teamSide)} ${esc(name)}</h3>
        ${players.length ? `<table aria-label="${esc(name)} box score"><thead><tr>
          <th scope="col">Player</th><th scope="col" class="n">PTS</th><th scope="col" class="n">FG</th><th scope="col" class="n">FT</th>
          </tr></thead><tbody>${players.map(p => {
            const fieldGoals = key => p.byValue[2][key] + p.byValue[3][key];
            return `<tr data-player="${esc(p.id)}"><th scope="row"><span class="gd-jersey">${esc(p.number || '—')}</span>${esc(p.name)}</th>
              <td class="n gd-points">${p.points}</td><td class="n">${fieldGoals('makes')}/${fieldGoals('attempts')}</td>
              <td class="n">${p.byValue[1].makes}/${p.byValue[1].attempts}</td></tr>`;
          }).join('')}</tbody></table>` : '<p class="muted">No players on the roster.</p>'}
      </section>`;
    };
    const opening = scoringState(game).opening;
    const unassigned = opening.home || opening.away || scoringEvents(game).some(event => event.type === 'adjustment');
    return `${unassigned ? '<p class="gd-note">Box score reflects tracked shots. The scoreboard includes team adjustments and opening points.</p>' : ''}
      <div class="gd-box">${sides.map(table).join('')}</div>`;
  }

  function describeShot(event) {
    const action = event.made ? 'Made' : 'Missed';
    return `${action} ${shotLabel[event.value].toLowerCase()}`;
  }

  function shotRow(event, game, editable, personal = false) {
    const shot = event.type === 'shot';
    const name = shot ? event.playerName : teamName(game[event.side]);
    const detail = shot ? describeShot(event) : 'Score adjustment';
    const result = shot ? (event.made ? `+${event.value}` : 'Miss') : `${event.delta > 0 ? '+' : '−'}${Math.abs(event.delta)}`;
    return `<li class="gd-play"><span class="gd-period">${periodLabel(event.period)}</span>
      <span><b>${esc(personal ? detail : name)}</b>
        ${personal ? '' : `<span class="gd-play-detail">${esc(detail)}${event.version ? ' · Corrected' : ''}</span>`}
        ${editable && !shot ? `<span class="gd-play-detail">${esc(event.reason)}</span>` : ''}
      </span>
      <span class="gd-play-result${shot && event.made ? ' made' : ''}">${result}</span>
      ${editable ? `<button class="btn sm gd-edit" type="button" data-act="gdEdit" data-id="${esc(event.id)}"
        aria-label="${shot ? 'Edit shot by' : 'Remove adjustment for'} ${esc(name)}">${shot ? 'Edit' : 'Remove'}</button>` : ''}
    </li>`;
  }

  function plays(game) {
    const entries = scoringEvents(game);
    return entries.length ? `<ol class="gd-play-list">${entries.slice().reverse().map(event => shotRow(event, game, canScore(account()) && game.status !== 'forfeit')).join('')}</ol>`
      : '<p class="gd-note">No plays recorded.</p>';
  }

  function details(game) {
    if (!canSeeTournamentStats(account(), game.tour)) {
      return account() ? '<section class="gd-panel gd-access"><p>Player stats are available to tournament participants.</p></section>'
        : '<section class="gd-panel gd-access"><p>Sign in to see player stats and play-by-play.</p><button type="button" class="pri" data-act="signIn">Sign in</button></section>';
    }
    return `<section class="gd-panel gd-details">
      <div class="gd-tabs" role="group" aria-label="Game stats">
        ${[['box', 'Box score'], ['plays', 'Play-by-play']].map(([key, title]) =>
          `<button type="button" data-act="gdSection" data-id="${key}" aria-pressed="${section === key}">${title}</button>`).join('')}
      </div>
      ${section === 'box' ? boxScore(game) : plays(game)}
    </section>`;
  }

  function view() {
    const available = games();
    const game = currentGame(available);
    if (!game) return '<section class="gd-panel gd-access"><h1>Game day</h1><p>No basketball games are scheduled.</p></section>';
    open(game.id);
    return `<div class="gd-page">
      <div class="gd-heading"><h1>Game day</h1></div>
      <div class="gd-layout">
        <div class="gd-game">${scoreboard(game)}${controls(game)}${details(game)}</div>
        ${fixtures(available, game)}
      </div>
    </div>`;
  }

  function history() {
    const childId = account()?.children?.[0];
    if (!childId || !records.people[childId]) return '<section class="gd-panel gd-access"><p>No linked player profile.</p></section>';
    const child = records.people[childId];
    const matches = Object.values(records.games).filter(game => visible(game) && isBasketball(game) &&
      scoringEvents(game).some(entry => entry.playerId === childId))
      .filter(game => game.status === 'live' || game.status === 'final')
      .sort((a, b) => (b.when || '').localeCompare(a.when || ''));
    const game = matches.find(g => g.id === historicalGame) || matches[0];
    const statLine = dateGame => shootingStats(scoringEvents(dateGame).filter(event => event.playerId === childId));

    return `<div class="gd-page gd-history">
      <div class="gd-heading"><h1>Player history</h1></div>
      <section class="gd-profile" aria-label="Linked player">${teamMark(child.name, 'home')}<div><span>Linked player</span><h2>${esc(child.name)}</h2></div></section>
      ${game ? `<div class="gd-layout gd-history-layout">
        <aside class="gd-panel gd-history-games" aria-labelledby="gd-history-title"><h2 id="gd-history-title">Games</h2>
          <ul>${matches.map(match => `<li><button type="button" class="gd-history-game" data-act="gdHistory" data-id="${esc(match.id)}"
            ${match.id === game.id ? ' aria-current="true"' : ''}>
            <b>${esc(records.tours[match.tour]?.name || 'Tournament')}</b>
            <span>${esc(gameName(match))}</span><small>${esc(formatDate(match.when))} · ${statLine(match).points} pts</small>
          </button></li>`).join('')}</ul>
          ${select('gdHistoryPicker', game.id, 'Game', matches.map(match => [match.id,
            `${records.tours[match.tour]?.name || 'Tournament'} · ${formatDate(match.when).split(' · ')[0]}`]))}
        </aside>
        <div class="gd-history-body">${playerGame(game, childId, statLine(game))}</div>
      </div>` : '<section class="gd-panel gd-access"><p>No games recorded for this player.</p></section>'}
    </div>`;
  }

  function playerGame(game, childId, stats) {
    const shots = scoringEvents(game).filter(event => event.type === 'shot' && event.playerId === childId);
    const trackedPeriods = [...new Set(shots.map(shot => shot.period))].sort((a, b) => a - b);
    return `<section class="gd-panel gd-player-game">
      <div class="gd-player-game-head"><div><h2>${esc(gameName(game))}</h2>
        <p><span>${esc(records.tours[game.tour]?.name || 'Tournament')}</span><span>${esc(formatDate(game.when))}</span></p></div>${stateBadge(game)}</div>
      <div class="gd-metrics">
        <div><strong data-child-points>${stats.points}</strong><span>Points</span></div>
        <div><strong>${stats.makes}/${stats.attempts}</strong><span>Made / attempted</span></div>
        <div><strong>${percentage(stats.makes, stats.attempts)}</strong><span>Shooting</span></div>
      </div>
      <h3>Shooting breakdown</h3>
      <ul class="gd-breakdown">${shotValues.map(n => {
        const { makes, attempts } = stats.byValue[n];
        const ratio = attempts ? makes / attempts : 0;
        return `<li><span>${typeNames[n]}</span><span class="gd-meter" aria-hidden="true"><i style="width:${ratio * 100}%"></i></span>
          <b>${makes}/${attempts}</b></li>`;
      }).join('')}</ul>
      ${trackedPeriods.length ? `<h3>By period</h3><table aria-label="Player stats by period"><thead><tr><th scope="col">Period</th>
        <th scope="col" class="n">PTS</th><th scope="col" class="n">Made / attempted</th></tr></thead><tbody>${trackedPeriods.map(period => {
          const line = shootingStats(shots.filter(shot => shot.period === period));
          return `<tr><th scope="row">${periodLabel(period)}</th><td class="n">${line.points}</td><td class="n">${line.makes}/${line.attempts}</td></tr>`;
      }).join('')}</tbody></table>` : ''}
      <h3>Shot log</h3>
      ${shots.length ? `<ol class="gd-play-list">${shots.slice().reverse().map(event => shotRow(event, game, false, true)).join('')}</ol>`
        : '<p class="gd-note">No shots tracked in this game.</p>'}
    </section>`;
  }

  function shotCommand(game, teamSide, player, made, points, period) {
    if (!player) throw new Error('Choose a player first.');
    return { side: teamSide, playerId: player.id, playerName: player.name, jersey: player.number,
      made, value: points, period: period || scoringState(game).period };
  }

  async function submit(game, command) {
    if (pending) return;
    pending = true;
    draw();
    try {
      await save(game.id, command);
    } finally {
      pending = false;
      draw();
    }
  }

  function edit(game, event) {
    if (event.type !== 'shot') {
      return confirm('Remove this score adjustment?', () => submit(game, { type: 'void', eventId: event.id, version: event.version }));
    }
    const people = sides.flatMap(key => {
      const players = roster(game, key);
      if (event.side === key && !players.some(player => player.id === event.playerId)) {
        players.push({ id: event.playerId, name: event.playerName, number: event.jersey });
      }
      return players.map(player => ({ ...player, side: key }));
    });
    const selected = people.findIndex(p => p.side === event.side && p.id === event.playerId);
    const periodOptions = Array.from({ length: Math.max(5, event.period, scoringState(game).period) }, (_, i) => [i + 1, periodLabel(i + 1)]);
    const sheet = openForm('Correct shot', [
      { k: 'person', label: 'Shooter', type: 'select', value: selected, options: people.map((p, i) => [i, `${playerOption(p)} · ${teamName(game[p.side])}`]) },
      { k: 'result', label: 'Outcome', type: 'select', value: event.made ? 'made' : 'missed', options: [['made', 'Make'], ['missed', 'Miss']] },
      { k: 'value', label: 'Shot type', type: 'select', value: event.value, options: shotValues.map(n => [n, shotLabel[n]]) },
      { k: 'period', label: 'Period', type: 'select', value: event.period, options: periodOptions },
    ], data => {
      const player = people[Number(data.person)];
      return submit(game, { type: 'correct', eventId: event.id, version: event.version,
        ...shotCommand(game, player.side, player, data.result === 'made', Number(data.value), Number(data.period)) });
    }, { sub: 'Save correction', left: '<button type="button" class="ghost dan" id="gdRemoveShot">Remove shot</button>' });
    sheet.querySelector('#gdRemoveShot').onclick = () => confirm('Remove this shot?',
      () => submit(game, { type: 'void', eventId: event.id, version: event.version }));
  }

  function adjust(game) {
    const sheet = openForm('Adjust team score', [
      { k: 'side', label: 'Team', type: 'select', value: side, options: sides.map(key => [key, teamName(game[key])]) },
      { k: 'target', label: 'New score', type: 'number', min: 0, value: side === 'home' ? (game.hs ?? 0) : (game.as ?? 0), req: true },
      { k: 'reason', label: 'Reason', req: true },
    ], data => submit(game, { type: 'adjustment', side: data.side, target: Number(data.target), reason: data.reason }),
    { sub: 'Save adjustment' });
    sheet.querySelector('[name="side"]').onchange = event => {
      sheet.querySelector('[name="target"]').value = (event.target.value === 'home' ? game.hs : game.as) ?? 0;
    };
  }

  const actions = {
    gdValue: ({ id }) => { value = Number(id); draw(); },
    gdSection: ({ id }) => { section = id; draw(); },
    gdHistory: ({ id }) => {
      historicalGame = id;
      try { sessionStorage.setItem('fieldhouse-history-game', id); } catch {}
      draw();
    },
    gdStatus: () => {
      const game = currentGame();
      if (!game || !canScore(account())) return;
      if (game.status === 'live') confirm('Finish this game?', () => submit(game, { type: 'status', status: 'final' }));
      else submit(game, { type: 'status', status: 'live' }).catch(fail);
    },
    gdRecord: ({ id }) => {
      const game = currentGame();
      if (!game || !canScore(account())) return;
      const people = roster(game, side);
      const player = people.find(p => p.id === playerId) || people[0];
      if (!player) return;
      submit(game, { type: 'shot', ...shotCommand(game, side, player, id === 'made', value) }).catch(fail);
    },
    gdEdit: ({ id }) => {
      const game = currentGame();
      const event = game && scoringEvents(game).find(entry => entry.id === id);
      if (event && canScore(account())) edit(game, event);
    },
    gdAdjust: () => {
      const game = currentGame();
      if (game && canScore(account())) adjust(game);
    },
  };

  function change(control, selection) {
    if (control === 'gdSide') { side = selection; playerId = ''; draw(); }
    if (control === 'gdPlayer') playerId = selection;
    if (control === 'gdHistoryPicker') actions.gdHistory({ id: selection });
    if (control === 'gdPeriod') {
      const game = currentGame();
      if (game && canScore(account())) submit(game, { type: 'period', period: Number(selection) }).catch(fail);
    }
  }

  return { view, history, open, actions, change, canOpen, isBasketball };
}

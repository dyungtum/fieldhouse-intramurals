import { scoringEvents, isNumberOnly, isStat, playerStats, rosterFor, shootingStats } from './scoring.js';
import { crest } from './identity.js';

// Keep official results separate from recorded individual credits. A game can
// have an opening score, a forfeit or a manually entered result without a log.
export function tournamentTotals(games, teams, includePlayers) {
  const clubs = new Map(), players = new Map();
  let finals = 0, live = 0, partial = false;
  for (const game of games) {
    if (!teams[game.home] || !teams[game.away] || !['final','live','forfeit'].includes(game.status)) continue;
    const forfeit = game.status === 'forfeit';
    if (game.status === 'live') live++;
    else finals++;
    const events = scoringEvents(game);
    for (const side of ['home','away']) {
      const id = game[side], team = teams[id];
      const own = Number(side === 'home' ? game.hs : game.as) || 0;
      const other = Number(side === 'home' ? game.as : game.hs) || 0;
      if (!clubs.has(id)) clubs.set(id, { id, name:team.name, wins:0, losses:0, ties:0, points:0, rebounds:0, assists:0 });
      const club = clubs.get(id);
      if (game.status !== 'live') {
        if (!forfeit && own === other) club.ties++;
        else if (forfeit ? game.forfeit !== id : own > other) club.wins++;
        else club.losses++;
      }
      if (forfeit) continue;
      club.points += own;
      let attributed = 0;
      const seen = new Set();
      for (const event of events) {
        if (event.side !== side || !event.playerId || !(event.type === 'shot' || isStat(event.type))) continue;
        const points = event.type === 'shot' && event.made ? event.value : 0;
        attributed += points;
        if (isStat(event.type)) club[event.type+'s']++;
        if (!includePlayers) continue;
        const key = JSON.stringify([id,event.playerId]);
        if (!players.has(key)) players.set(key, { id:event.playerId, team:id, name:event.playerName, number:event.jersey, games:0, points:0, assists:0, rebounds:0 });
        const line = players.get(key);
        if (!seen.has(key)) line.games++;
        seen.add(key);
        line.points += points;
        if (isStat(event.type)) line[event.type+'s']++;
      }
      if (own !== attributed || !game.scoring) partial = true;
    }
  }
  const byPoints = (a,b) => b.points-a.points || a.name.localeCompare(b.name);
  return { finals, live, partial, clubs:[...clubs.values()].sort(byPoints), players:[...players.values()].sort(byPoints) };
}

// One team's tournament: its games, averages and players. Shooting, rebounds and assists only count games
// that were scored play by play, so a typed-in final score never drags the averages down.
export function teamReport(games, teams, id, includePlayers) {
  const team = teams[id];
  const rows = games.filter(game => (game.home === id || game.away === id) && teams[game.home] && teams[game.away] && ['final','live','forfeit'].includes(game.status))
    .sort((a, b) => String(a.when).localeCompare(String(b.when))).map(game => {
      const side = game.home === id ? 'home' : 'away', other = side === 'home' ? 'away' : 'home';
      const events = game.status === 'forfeit' ? [] : scoringEvents(game).filter(event => event.side === side && (event.type === 'shot' || isStat(event.type)));
      const own = Number(side === 'home' ? game.hs : game.as) || 0, against = Number(side === 'home' ? game.as : game.hs) || 0;
      const outcome = game.status === 'live' ? 'live' : game.status === 'forfeit' ? (game.forfeit === id ? 'L' : 'W') : own === against ? 'T' : own > against ? 'W' : 'L';
      return { game, opponent: game[other], own, against, outcome, events, tracked: events.length > 0 };
    });
  const scored = rows.filter(row => ['W','L','T'].includes(row.outcome) && row.game.status === 'final'), tracked = rows.filter(row => row.tracked);
  const events = tracked.flatMap(row => row.events), average = (total, count) => count ? total / count : null;
  const players = new Map();
  if (includePlayers) {
    rosterFor(team).forEach(player => players.set(player.id, { id: player.id, name: player.name, number: player.number, games: [] }));
    for (const row of tracked) for (const event of row.events) {
      if (!event.playerId) continue;
      if (!players.has(event.playerId)) players.set(event.playerId, { id: event.playerId, name: event.playerName, number: event.jersey, games: [] });
      const player = players.get(event.playerId);
      let entry = player.games.find(line => line.row === row);
      if (!entry) player.games.push(entry = { row, events: [] });
      entry.events.push(event);
    }
  }
  return {
    team, rows, tracked: tracked.length,
    record: ['W','L','T'].map(outcome => rows.filter(row => row.outcome === outcome).length),
    averages: {
      points: average(scored.reduce((sum, row) => sum + row.own, 0), scored.length),
      against: average(scored.reduce((sum, row) => sum + row.against, 0), scored.length),
      rebounds: average(playerStats(events).rebounds, tracked.length),
      assists: average(playerStats(events).assists, tracked.length),
    },
    shooting: shootingStats(events),
    players: [...players.values()].map(player => ({
      ...player, ...playerStats(player.games.flatMap(line => line.events)),
      games: player.games.map(line => ({ row: line.row, ...playerStats(line.events) })),
    })).sort((a, b) => b.points - a.points || b.games.length - a.games.length || a.name.localeCompare(b.name)),
  };
}
const made = ({ makes, attempts }) => `${makes}–${attempts}`;
const percent = ({ makes, attempts }) => attempts ? `${Math.round(makes / attempts * 100)}%` : '–';
const fieldGoals = line => ({ makes: line.byValue[2].makes + line.byValue[3].makes, attempts: line.byValue[2].attempts + line.byValue[3].attempts });
const oneDecimal = value => value == null ? '–' : value.toFixed(1);

export function teamStatsPanel(games, teams, id, includePlayers, esc, { playerId = '', pool = '', canOpen = () => false, when = value => value, signedIn = true } = {}) {
  const report = teamReport(games, teams, id, includePlayers), { team, rows, averages, shooting, players } = report;
  const [wins, losses, ties] = report.record;
  const tile = (label, value, detail = '') => `<div><dt>${label}</dt><dd>${value}</dd>${detail ? `<small>${detail}</small>` : ''}</div>`;
  const head = '<th scope="col" aria-label="Points">PTS</th><th scope="col" aria-label="Rebounds">REB</th><th scope="col" aria-label="Assists">AST</th><th scope="col" aria-label="Field goals made and attempted">FG</th><th scope="col" aria-label="Three-pointers made and attempted">3PT</th><th scope="col" aria-label="Free throws made and attempted">FT</th>';
  const line = stats => `<td><b>${stats.points}</b></td><td>${stats.rebounds}</td><td>${stats.assists}</td><td>${made(fieldGoals(stats))}</td><td>${made(stats.byValue[3])}</td><td>${made(stats.byValue[1])}</td>`;
  const player = includePlayers && players.find(entry => entry.id === playerId);
  const result = row => row.outcome === 'live' ? `Live ${row.own}–${row.against}` : row.game.status === 'forfeit' ? `${row.outcome} by forfeit` : `${row.outcome} ${row.own}–${row.against}`;
  const opponent = row => `<span class="team-cell">${crest(row.opponent, teams[row.opponent].name)}<span>${canOpen(row.game)
    ? `<button class="team-link" type="button" data-act="gdOpen" data-id="${esc(row.game.id)}">${esc(teams[row.opponent].name)}</button>` : esc(teams[row.opponent].name)}<small>${esc(when(row.game.when))}</small></span></span>`;
  const number = (value, name) => value !== '' && value != null && !isNumberOnly(name) ? `<span class="gd-jersey">#${esc(value)}</span>` : '';
  const playerTable = !includePlayers
    ? (signedIn ? '<p>Player stats are available to tournament participants.</p>' : '<p>Sign in with a tournament account to see player stats.</p><button class="btn" data-act="signIn">Sign in</button>')
    : !players.length ? '<p>This team has no roster yet.</p>'
    : `<div class="scroll"><table class="stat-table" aria-label="Player stats"><thead><tr><th scope="col">Player</th><th scope="col" aria-label="Games with recorded stats">GP</th><th scope="col" aria-label="Points per game">PPG</th>${head}</tr></thead>
      <tbody>${players.map(row => `<tr${row.id === playerId ? ' class="on"' : ''}><th scope="row">${number(row.number, row.name)}${row.games.length ? `<button class="team-link" type="button" data-act="tStatTeam" data-id="${esc(id)}" data-b="${esc(row.id)}" aria-expanded="${row.id === playerId}">${esc(row.name)}</button>` : esc(row.name)}</th>
        <td>${row.games.length}</td>${row.games.length ? `<td>${oneDecimal(row.points / row.games.length)}</td>${line(row)}` : '<td>–</td>'.repeat(7)}</tr>${row === player && row.games.length ? `
        <tr class="player-log"><td colspan="9"><h3>${esc(row.name)}, game by game</h3><table aria-label="${esc(row.name)} game by game"><thead><tr><th scope="col">Opponent</th><th scope="col">Result</th>${head}</tr></thead>
          <tbody>${row.games.map(entry => `<tr><th scope="row">${opponent(entry.row)}</th><td>${result(entry.row)}</td>${line(entry)}</tr>`).join('')}</tbody></table></td></tr>` : ''}`).join('')}</tbody></table></div>`;
  return `<section class="card tour-stats team-report"><button class="ghost sm stat-back" type="button" data-act="tStatTeam" data-id="">← All teams</button>
      <div class="stat-team">${crest(id, team.name)}<div><h2 tabindex="-1" data-stat-title>${esc(team.name)}</h2><p>${[`${wins}–${losses}${ties ? '–' + ties : ''}`, pool].filter(Boolean).map(esc).join(' · ')}</p></div></div>
      <dl class="stat-tiles">${tile('Points per game', oneDecimal(averages.points))}${tile('Allowed per game', oneDecimal(averages.against))}${tile('Rebounds per game', oneDecimal(averages.rebounds))}${tile('Assists per game', oneDecimal(averages.assists))}
        ${tile('Field goals', percent(fieldGoals(shooting)), made(fieldGoals(shooting)))}${tile('Three-pointers', percent(shooting.byValue[3]), made(shooting.byValue[3]))}${tile('Free throws', percent(shooting.byValue[1]), made(shooting.byValue[1]))}</dl>
      ${rows.length && report.tracked < rows.length ? `<p>${report.tracked ? `Shooting, rebounds, assists and player stats cover the ${report.tracked} of ${rows.length} games with recorded plays.` : 'Shooting, rebounds, assists and player stats appear once a game’s plays are recorded.'}</p>` : ''}
    </section>
    <section class="card tour-stats team-report"><header><h2>Players</h2></header>${playerTable}</section>
    <section class="card tour-stats team-report"><header><h2>Games</h2></header>${rows.length ? `<div class="scroll"><table class="stat-table" aria-label="Team stats by game"><thead><tr><th scope="col">Opponent</th><th scope="col">Result</th>${head.replace(/<th scope="col" aria-label="Points">PTS<\/th>/, '')}</tr></thead>
      <tbody>${rows.map(row => { const stats = playerStats(row.events); return `<tr><th scope="row">${opponent(row)}</th><td><b>${result(row)}</b></td>${row.tracked ? line(stats).replace(/^<td><b>.*?<\/b><\/td>/, '') : '<td>–</td>'.repeat(5)}</tr>`; }).join('')}</tbody></table></div>` : '<p>No games played yet.</p>'}</section>`;
}

export function statsPanel(games, teams, includePlayers, esc, signedIn) {
  const {finals,live,partial,clubs,players} = tournamentTotals(games,teams,includePlayers);
  const ties = clubs.some(club => club.ties);
  // Results typed in by hand have no rebounds or assists. A column of zeros would read as a real total, so leave it out.
  const recorded = clubs.some(club => club.rebounds || club.assists);
  const stats = '<th scope="col" aria-label="Points">PTS</th>' + (recorded ? '<th scope="col" aria-label="Rebounds">REB</th><th scope="col" aria-label="Assists">AST</th>' : '');
  const totals = line => `<td><b>${line.points}</b></td>` + (recorded ? [line.rebounds, line.assists].map(count => `<td>${line.rebounds || line.assists ? count : '–'}</td>`).join('') : '');
  return `<section class="card tour-stats"><header><h2>Team totals</h2>
    <span class="muted">${finals} final${finals===1?'':'s'}${live?' · '+live+' live':''}</span></header>
    ${clubs.length ? `<table aria-label="Team totals"><thead><tr><th scope="col">Team</th><th scope="col">${ties?'W–L–T':'W–L'}</th>${stats}</tr></thead>
    <tbody>${clubs.map(row=>`<tr><th scope="row"><span class="team-cell">${crest(row.id,row.name)}<button class="team-link" type="button" data-act="tStatTeam" data-id="${esc(row.id)}">${esc(row.name)}</button></span></th>
      <td>${row.wins}–${row.losses}${ties?'–'+row.ties:''}</td>${totals(row)}</tr>`).join('')}</tbody></table>
    ${live?'<p>Totals include live games. Records count finished games only.</p>':''}` : '<p>Team totals appear when the first game starts.</p>'}
    </section>
    <section class="card tour-stats"><header><h2>Player totals</h2></header>
    ${!includePlayers?(signedIn?'<p>Player stats are available to tournament participants.</p>':'<p>Sign in with a tournament account to see player totals.</p><button class="btn" data-act="signIn">Sign in</button>'):
      !players.length?'<p>No player stats have been recorded yet.</p>':`
      <table aria-label="Recorded player totals"><thead><tr><th scope="col">Player</th><th scope="col" aria-label="Games with recorded stats">GP</th>${stats}</tr></thead>
      <tbody>${players.map(row=>`<tr><th scope="row">${row.number!==''&&row.number!=null&&!isNumberOnly(row.name)?`<span class="gd-jersey">#${esc(row.number)}</span>`:''}<button class="team-link" type="button" data-act="tStatTeam" data-id="${esc(row.team)}" data-b="${esc(row.id)}">${esc(row.name)}</button>
        <small>${esc(teams[row.team].name)}</small></th><td>${row.games}</td>${totals(row)}</tr>`).join('')}</tbody></table>
      <p>GP counts games with recorded player stats.${partial?' Some points have no player credit.':''}</p>`}
    </section>`;
}

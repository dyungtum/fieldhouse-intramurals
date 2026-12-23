import { scoringEvents, isStat } from './scoring.js';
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
        if (!players.has(key)) players.set(key, { team:id, name:event.playerName, number:event.jersey, games:0, points:0, assists:0, rebounds:0 });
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

export function statsPanel(games, teams, includePlayers, esc, signedIn) {
  const {finals,live,partial,clubs,players} = tournamentTotals(games,teams,includePlayers);
  const ties = clubs.some(club => club.ties);
  // Results typed in by hand have no rebounds or assists. A column of zeros would read as a real total, so leave it out.
  const recorded = clubs.some(club => club.rebounds || club.assists);
  const stats = '<th scope="col" aria-label="Points">PTS</th>' + (recorded ? '<th scope="col" aria-label="Rebounds">REB</th><th scope="col" aria-label="Assists">AST</th>' : '');
  const totals = line => `<td><b>${line.points}</b></td>` + (recorded ? `<td>${line.rebounds}</td><td>${line.assists}</td>` : '');
  return `<section class="card tour-stats"><header><h2>Team totals</h2>
    <span class="muted">${finals} final${finals===1?'':'s'}${live?' · '+live+' live':''}</span></header>
    ${clubs.length ? `<table aria-label="Team totals"><thead><tr><th scope="col">Team</th><th scope="col">${ties?'W–L–T':'W–L'}</th>${stats}</tr></thead>
    <tbody>${clubs.map(row=>`<tr><th scope="row"><span class="team-cell">${crest(row.id,row.name)}${esc(row.name)}</span></th>
      <td>${row.wins}–${row.losses}${ties?'–'+row.ties:''}</td>${totals(row)}</tr>`).join('')}</tbody></table>
    ${live?'<p>Totals include live games. Records count finished games only.</p>':''}` : '<p>Team totals appear when the first game starts.</p>'}
    </section>
    <section class="card tour-stats"><header><h2>Player totals</h2></header>
    ${!includePlayers?(signedIn?'<p>Player stats are available to tournament participants.</p>':'<p>Sign in with a tournament account to see player totals.</p><button class="btn" data-act="signIn">Sign in</button>'):
      !players.length?'<p>No player stats have been recorded yet.</p>':`
      <table aria-label="Recorded player totals"><thead><tr><th scope="col">Player</th><th scope="col" aria-label="Games with recorded stats">GP</th>${stats}</tr></thead>
      <tbody>${players.map(row=>`<tr><th scope="row">${row.number!==''&&row.number!=null?`<span class="gd-jersey">#${esc(row.number)}</span>`:''}${esc(row.name)}
        <small>${esc(teams[row.team].name)}</small></th><td>${row.games}</td>${totals(row)}</tr>`).join('')}</tbody></table>
      <p>GP counts games with recorded player stats.${partial?' Some points have no player credit.':''}</p>`}
    </section>`;
}

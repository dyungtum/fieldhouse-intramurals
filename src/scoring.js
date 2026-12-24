export const sides = ['home', 'away'];
export const statNames = { assist: 'Assist', rebound: 'Rebound' };
export const isStat = type => Object.hasOwn(statNames, type);
export const shotValues = [1, 2, 3];

export class ScoreConflictError extends Error {
  constructor(action) {
    const messages = {
      void: 'This play changed. Cancel and reopen the play before removing it.',
      adjustment: 'The score changed. Review the current score before saving this adjustment.',
      status: 'The score or game status changed. Review the current game before continuing.',
      forfeit: 'The score or game status changed. Review the current game before recording a forfeit.',
    };
    super(messages[action] || 'This play changed. Review the latest version before saving.');
    this.name = 'ScoreConflictError';
  }
}

export class ScoreMatchupError extends Error {
  constructor() {
    super('The teams changed while this action was open. Review the current matchup before trying again.');
    this.name = 'ScoreMatchupError';
  }
}

export function checkScoreMatchup(game, matchup) {
  if (matchup && sides.some(side => matchup[side] !== game[side])) throw new ScoreMatchupError();
}

export function periodLabel(period) {
  if (period <= 4) return `Q${period}`;
  return period === 5 ? 'OT' : `OT ${period - 4}`;
}

export function scoringState(game) {
  return game.scoring || {
    opening: { home: Number(game.hs) || 0, away: Number(game.as) || 0 },
    period: 1,
    events: [],
    audit: [],
  };
}

export function pointsFor(event) {
  if (event.type === 'adjustment') return event.delta;
  return event.type === 'shot' && event.made ? event.value : 0;
}

export function scoreFor(scoring) {
  const score = { ...scoring.opening };
  for (const event of scoring.events) {
    if (!event.voided) score[event.side] += pointsFor(event);
  }
  return score;
}

export function scoreSnapshot(game) {
  const scoring = scoringState(game);
  return { ...scoreFor(scoring), period: scoring.period, status: game.status || 'scheduled' };
}

// Fans see names only for their own team. The app sets the rule; every screen that shows a player reads through
// scoringEvents, shownScoring or rosterFor, so an opposing player is a jersey number everywhere. Saved games keep the names.
let namesHidden = () => false;
export const hideNames = rule => { namesHidden = rule; };
const numberOnly = number => number === '' || number == null ? 'Player' : `#${number}`;
export const isNumberOnly = name => /^#\d+$/.test(name || '');
// "#12 Alex Ellis", or just "#12" when the name is hidden.
export const numberAndName = (number, name) => isNumberOnly(name) || number === '' || number == null ? name : `#${number} ${name}`;

// The saved scoring with names hidden, for anything on screen. scoringState is the record itself, for saving.
export function shownScoring(game) {
  const scoring = scoringState(game), hidden = { home: namesHidden(game.home), away: namesHidden(game.away) };
  if (!hidden.home && !hidden.away) return scoring;
  return { ...scoring, events: scoring.events.map(event => hidden[event.side] && event.playerName ? { ...event, playerName: numberOnly(event.jersey) } : event) };
}
export function scoringEvents(game) {
  return shownScoring(game).events.filter(event => !event.voided);
}

export function periodScores(game) {
  const scoring = scoringState(game);
  const entries = scoringEvents(game);
  const shots = entries.filter(event => event.type === 'shot');
  const lastPlayed = Math.max(scoring.period, ...shots.map(event => event.period));
  const periods = Array.from({ length: Math.max(4, lastPlayed) }, (_, index) => {
    const period = index + 1;
    return { period, home: period <= lastPlayed ? 0 : null, away: period <= lastPlayed ? 0 : null };
  });
  for (const shot of shots) periods[shot.period - 1][shot.side] += pointsFor(shot);
  const adjustments = { home: 0, away: 0 };
  for (const event of entries) if (event.type === 'adjustment') adjustments[event.side] += event.delta;
  return { opening: scoring.opening, periods, adjustments };
}

export function rosterFor(team) {
  const hidden = Boolean(team?.id) && namesHidden(team.id);
  return (team?.roster || []).map((player, index) => ({
    id: player.playerId || `${team.id}:${player.num}:${player.name.toLowerCase()}:${index}`,
    name: hidden ? numberOnly(player.num) : player.name,
    number: player.num,
  }));
}

// Where a play happened, in feet on a full court: x 0–94 from the left baseline, y 0–50 from the near
// (scorer's table) sideline. Cameras send it; it's optional so hand-entered plays still work.
export const COURT = { length: 94, width: 50 };
function spotFrom(spot) {
  if (spot == null) return undefined;
  const x = Number(spot.x), y = Number(spot.y);
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > COURT.length || y < 0 || y > COURT.width) {
    throw new Error('A court spot needs x from 0 to 94 and y from 0 to 50 (feet).');
  }
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}
const sources = ['camera', 'scorekeeper'];
export function shotExtras(command) {
  const out = {};
  const spot = spotFrom(command.spot);
  if (spot) out.spot = spot;
  if (command.source !== undefined) {
    if (!sources.includes(command.source)) throw new Error('A play source must be camera or scorekeeper.');
    out.source = command.source;
  }
  if (command.source === 'camera' && command.type === 'shot') {
    const trace = command.trace;
    if (Array.isArray(trace) && trace.length >= 2 && trace.length <= 96 &&
        trace.every((p,i) => Array.isArray(p) && p.length===4 && p.every(Number.isFinite) &&
          p[0]>=-3500 && p[0]<=0 && (!i || p[0]>trace[i-1][0]) &&
          Math.abs(p[1])<120 && Math.abs(p[2])<100 && p[3]>=0 && p[3]<30)) out.trace = trace;
    if (!command.made && out.trace && ['front','back','left','right'].includes(command.sector)) {
      out.sector = command.sector;
    }
    if (['left','right'].includes(command.basket)) out.basket = command.basket;
    const hit = command.contact;
    if (out.trace && hit?.made === command.made && ['front','right','back','left'].includes(hit.sector) &&
        Number.isFinite(hit.ms) && hit.ms >= trace[0][0] && hit.ms <= trace.at(-1)[0] &&
        Array.isArray(hit.ball) && hit.ball.length === 3 && hit.ball.every(Number.isFinite)) {
      out.contact = {ms:hit.ms, ball:[...hit.ball], sector:hit.sector, made:command.made};
    }
    const keys = ['length','width','rim','ft','lane','arc','corner','height'];
    if (keys.every(k=>Number.isFinite(command.court?.[k]) && command.court[k]>=0 && command.court[k]<=130)
        && command.court.length>20 && command.court.width>15) {
      out.court = Object.fromEntries(keys.map(k=>[k,command.court[k]]));
      const diameter=command.court.diameter;
      if (Number.isFinite(diameter)&&diameter>=.55&&diameter<=.85) out.court.diameter=diameter;
    }
  }
  return out;
}

function shotFrom(command) {
  const attributed = Boolean(command.playerId && command.playerName);
  const unassigned = command.playerId === null && !command.playerName;
  if (!sides.includes(command.side) || !shotValues.includes(command.value) ||
      typeof command.made !== 'boolean' || !Number.isInteger(command.period) ||
      command.period < 1 || command.period > 20 || (!attributed && !unassigned)) {
    throw new Error('Choose a team, shooter or unassigned shot, shot type, and period.');
  }
  const { side, playerId, playerName, jersey, value, made, period } = command;
  return { side, playerId, playerName: attributed ? playerName : '', jersey: attributed ? jersey : '', value, made, period, ...shotExtras(command) };
}

function statFrom(command) {
  const { side, playerId, playerName, jersey, period, stat } = command;
  if (!isStat(stat) || !sides.includes(side) || !playerId || !playerName ||
      !Number.isInteger(period) || period < 1 || period > 20) {
    throw new Error('Choose a rostered player, stat and period.');
  }
  return { type: stat, side, playerId, playerName, jersey, period, ...shotExtras(command) };
}

function finish(game, scoring, status, allowTies) {
  const score = scoreFor(scoring);
  if (sides.some(side => !Number.isSafeInteger(score[side]) || score[side] < 0)) {
    throw new Error('Scores must be non-negative whole numbers.');
  }
  if (status === 'final' && !allowTies && score.home === score.away) {
    const next = game.status === 'final' ? 'Reopen the game to correct the score.' : 'Record overtime or correct the score before finishing.';
    throw new Error(`A tied game can’t be final. ${next}`);
  }
  return { ...game, status, hs: status === 'forfeit' ? null : score.home, as: status === 'forfeit' ? null : score.away, scoring };
}

export function changeScore(game, command, allowTies = false) {
  if (!game.home || !game.away) throw new Error('This game is unavailable for scoring.');
  const previous = scoringState(game);
  if (previous.audit.some(entry => entry.commandId === command.id)) return game;
  checkScoreMatchup(game, command.matchup);
  if (game.status === 'forfeit' && !(command.type === 'status' && command.status === 'live')) {
    throw new Error('Reopen the forfeited game before changing its scorebook.');
  }
  if (!command.id || !command.actor || !command.at) throw new Error('The scoring action is missing its ID, author, or time.');
  if (command.expected) {
    const current = scoreSnapshot(game);
    if (Object.entries(command.expected).some(([key, value]) => current[key] !== value)) {
      throw new ScoreConflictError(command.type);
    }
  }

  const scoring = { ...previous, events: [...previous.events] };
  let status = game.status || 'scheduled';
  let forfeitingTeam = game.forfeit || null;
  let before = null;
  let after = null;

  switch (command.type) {
    case 'shot':
      if (status !== 'live') throw new Error('Open the game for scoring before recording a shot.');
      after = { ...shotFrom(command), id: command.id, type: 'shot', at: command.at, actor: command.actor, version: 0 };
      scoring.events.push(after);
      break;
    case 'stat':
      if (status !== 'live') throw new Error('Open the game before adding stats.');
      after = { ...statFrom(command), id: command.id, at: command.at, actor: command.actor, version: 0 };
      scoring.events.push(after);
      break;
    case 'adjustment': {
      if (status !== 'live' && status !== 'final') throw new Error('Start the game before adjusting its score.');
      const { side, target, reason } = command;
      if (!sides.includes(side) || !Number.isSafeInteger(target) || target < 0 || !reason?.trim()) {
        throw new Error('Enter a valid team score and a reason.');
      }
      const delta = target - scoreFor(previous)[side];
      if (!delta) return game;
      after = { id: command.id, type: 'adjustment', side, delta, reason: reason.trim(),
        period: previous.period, at: command.at, actor: command.actor, version: 0 };
      scoring.events.push(after);
      break;
    }
    case 'correctStat':
    case 'correct':
    case 'void': {
      const index = scoring.events.findIndex(event => event.id === command.eventId && !event.voided);
      before = scoring.events[index];
      if (!before || before.version !== command.version) throw new ScoreConflictError(command.type);
      if (command.type === 'correct' && before.type !== 'shot') throw new Error('Only shots can be edited.');
      if (command.type === 'correctStat' && !isStat(before.type)) throw new Error('Choose a rebound or assist to correct.');
      const patch = command.type === 'void' ? { voided: true } :
        command.type === 'correctStat' ? statFrom(command) : shotFrom(command);
      after = { ...before, ...patch, version: before.version + 1 };
      scoring.events[index] = after;
      break;
    }
    case 'period':
      if (status !== 'live' || !Number.isInteger(command.period) || command.period < 1 || command.period > 20) {
        throw new Error('Choose a valid period for a live game.');
      }
      before = previous.period;
      after = command.period;
      scoring.period = after;
      break;
    case 'forfeit': {
      const { side, reason } = command;
      if (!sides.includes(side) || !reason?.trim()) throw new Error('Choose the forfeiting team and enter a reason.');
      before = { status, ...scoreFor(previous) };
      forfeitingTeam = game[side];
      status = 'forfeit';
      after = { status, forfeitingTeam, reason: reason.trim() };
      break;
    }
    case 'status':
      if (command.status !== 'live' && command.status !== 'final') throw new Error('Choose a valid game status.');
      before = status;
      after = command.status;
      status = after;
      forfeitingTeam = null;
      break;
    default:
      throw new Error('Unknown scoring action.');
  }

  scoring.audit = [...previous.audit, { commandId: command.id, type: command.type, before, after, at: command.at, actor: command.actor }];
  return finish({ ...game, forfeit: forfeitingTeam }, scoring, status, allowTies);
}

export function shootingStats(events) {
  const byValue = Object.fromEntries(shotValues.map(value => [value, { makes: 0, attempts: 0 }]));
  let points = 0;
  let makes = 0;
  let attempts = 0;
  for (const event of events) {
    if (event.type !== 'shot' || event.voided) continue;
    attempts++;
    byValue[event.value].attempts++;
    if (event.made) {
      points += event.value;
      makes++;
      byValue[event.value].makes++;
    }
  }
  return { points, makes, attempts, byValue };
}

export function playerStats(events) {
  return {
    ...shootingStats(events),
    rebounds: events.filter(event => event.type === 'rebound' && !event.voided).length,
    assists: events.filter(event => event.type === 'assist' && !event.voided).length,
  };
}

export function playerLines(game, side, roster) {
  const events = scoringEvents(game).filter(event => event.side === side && event.playerId);
  const players = new Map(roster.map(player => [player.id, player]));
  for (const event of events) {
    if (!players.has(event.playerId)) {
      players.set(event.playerId, { id: event.playerId, name: event.playerName, number: event.jersey });
    }
  }
  return [...players.values()].map(player => ({
    ...player,
    ...playerStats(events.filter(event => event.playerId === player.id)),
  })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}

// A tie keeps the last leader until the other team takes the lead.
// The initial 0–0 is not a tie during play.
export function leadSummary(points) {
  let leader=0,changes=0,ties=0;
  const largest={home:0,away:0};
  for(const [i,{home,away}] of points.entries()){
    const delta=home-away;
    largest.home=Math.max(largest.home,delta);
    largest.away=Math.max(largest.away,-delta);
    if(!delta){
      if(i)ties++;
      continue;
    }
    if(leader&&leader!==Math.sign(delta))changes++;
    leader=Math.sign(delta);
  }
  return {changes,ties,largest};
}

// Score changes in recording order. Never send player details to the public chart.
export function scoreProgression(game) {
  const score = { ...scoringState(game).opening };
  const points = [{ ...score, period: 0 }];
  for (const event of scoringEvents(game)) {
    const delta = pointsFor(event);
    if (!delta) continue;
    score[event.side] += delta;
    points.push({ ...score, period: event.period });
  }
  return points;
}

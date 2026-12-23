// Each division can have its own format. Divisions saved before that use the tournament's.
export const rulesFor = (t,d) => ({...t,bracket:d?.bracket||t.bracket,basis:d?.basis||t.basis,guarantee:d?.guarantee||t.guarantee,advance:(d?.bracket?d:t).advance,wild:(d?.bracket?d:t).wild});
// How many teams each pool sends to the bracket (or to Gold). Wild cards fill the rest. `advance` is BEST_RECORDS when
// no pool place is automatic. Older "top teams" divisions have no number saved and send two, or four from a single pool.
export const BEST_RECORDS = -1;
export const placesPerPool = (t,pools) => +t.advance===BEST_RECORDS?0:+t.advance||(pools>1?2:4);
const spotCount = (t,pools) => {const places=placesPerPool(t,pools);return places*Math.max(1,pools)+(pools>1||!places?+t.wild||0:0)};
export const advanceText = (t,pools,verb='') => {
  const places=placesPerPool(t,pools),wild=pools>1?+t.wild||0:0;
  const who=!places?`The best ${+t.wild||2} teams from any pool`:`${places===1?`The winner${pools>1?' of each pool':''}`:`The top ${places}${pools>1?' in each pool':''}`}${wild?` and ${wild} wild card${wild===1?'':'s'}`:''}`;
  return verb?`${who} ${verb}${places===1&&!wild?'s':''}`:who;
};
export const poolCount = (teams,poolSize) => Math.max(1,Math.round(teams/Math.max(2,+poolSize||4)));
const smallestToLargest = (teams,pools) => [Math.floor(teams/pools),Math.ceil(teams/pools)];
export const poolText = (teams,pools) => {
  const [small,large]=smallestToLargest(teams,pools);
  return pools===1?`1 pool of ${teams}`:small===large?`${pools} pools of ${small}`:`${pools} pools of ${small} or ${large}`;
};
// Pool setups that work for this many teams: three to eight teams in each. `current` always stays on the list.
export function poolChoices(teams,current){
  const counts=[];
  for(let pools=1;pools<=teams;pools++){
    const [small,large]=smallestToLargest(teams,pools);
    if(pools===current||large<=8&&(small>=3||pools===1))counts.push(pools);
  }
  return counts;
}
export const includesBracket = t => ['all','gold'].includes(t.bracket) && t.basis === 'total';
export const poolTarget = t => t.bracket === 'only' ? 0 : Math.max(1,(+t.guarantee || 3) - Number(includesBracket(t)));

export function bracketDefs(T,N,np) {
  const mk=(id,name,teams)=>({id,name,teams});
  if(N<2||T.bracket==='none')return [];
  if(T.bracket==='gold'&&N>=6){
    // Half and half unless the director chose who makes Gold. Both brackets need at least two teams.
    const gold=T.advance?Math.min(N-2,Math.max(2,spotCount(T,np))):Math.ceil(N/2);
    return [mk('gold','Gold bracket',gold),mk('silver','Silver bracket',N-gold)];
  }
  if(T.bracket==='top2')return [mk('champ','Championship',Math.min(N,Math.max(2,spotCount(T,np))))];
  return [mk('champ','Championship',N)];
}

// A ring gives everyone two opponents per distance. For odd targets, pair
// opposite teams. With odd team count, one team must play an extra game.
export function targetPairs(ids,k) {
  const n=ids.length, pairs=[];
  if(k<1||k>=n)throw new RangeError('Not enough teams for that many distinct opponents.');
  for(let d=1;d<=Math.floor(k/2);d++){
    for(let i=0;i<n;i++)pairs.push([ids[i],ids[(i+d)%n]]);
  }
  if(k%2)for(let i=0;i<Math.ceil(n/2);i++)pairs.push([ids[i],ids[i+Math.floor(n/2)]]);
  return pairs;
}

export function estGames(event,n,poolSize){
  if(n<2)return 0;
  if(event.bracket==='only')return n-1;
  const pools=poolCount(n,poolSize);
  const large=n%pools,small=Math.floor(n/pools);
  const k=Math.min(poolTarget(event),n-1);
  const sum=f=>(pools-large)*f(small)+large*f(small+1);
  const playoffs=bracketDefs(event,n,pools).reduce((total,b)=>total+b.teams-1,0);
  if(includesBracket(event))return playoffs+(small>k?sum(size=>Math.ceil(size*k/2)):Math.ceil(n*k/2));
  // Teams still short of games play someone from another pool: each other where they can, otherwise a team that has enough.
  const short=size=>size*Math.max(0,k-size+1),missing=sum(short),biggest=Math.max(short(small),large?short(small+1):0);
  return playoffs+sum(size=>size*(size-1)/2)+Math.max(Math.ceil(missing/2),biggest);
}

const minutes=time=>Number(time.slice(0,2))*60+Number(time.slice(3));
export function feasibility(event,divisions){
  const len=+event.gameLen||50,step=len+(+event.buffer||0),max=+event.maxPerDay||3;
  const gap=Math.ceil((len+(+event.minRest||0))/step)*step;
  const days=(event.days||[]).map(d=>Math.max(0,1+Math.floor((minutes(d.end)-minutes(d.start)-len)/gap)));
  const limit=days.reduce((s,n)=>s+Math.min(max,n),0);
  const sum=days.reduce((s,n)=>s+n,0);
  const warnings=new Set();
  for(const d of divisions.length?divisions:[{}]){
    const rules=rulesFor(event,d),only=rules.bracket==='only',target=poolTarget(rules);
    const playoffs=only?limit:event.bracketStart==='last'?days.at(-1):sum;
    if(!only&&target>limit)warnings.add(`At most ${limit} pool games per team fit with these hours, rest and daily limit. You need ${target}.`);
    const n=+d.maxTeams;
    if(!n)continue;
    if(target>=n)warnings.add(`${d.name} needs at least ${target+1} teams for ${target} different opponents.`);
    const rounds=Math.max(0,...bracketDefs(rules,n,poolCount(n,d.poolSize)).map(b=>Math.ceil(Math.log2(b.teams))));
    if(rounds>playoffs)warnings.add(`${d.name} needs ${rounds} bracket rounds. Only ${playoffs} fit with these hours and rest rules.`);
    else if(rounds && rounds+target>sum && target<=limit)warnings.add(`A finalist in ${d.name} may need ${rounds+target} games. Only ${sum} fit with the current rest time.`);
  }
  return [...warnings];
}

const normalize=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const duration=t=>(+t.gameLen||50)+(+t.buffer||0);
const start=when=>Date.parse(when+'Z')/60000;
const coach=t=>normalize(t?.email)||t?.coach;
export function reservations(tours,games,teams){
  const index=new Map();
  const resources=(location,ids)=>['court:'+normalize(location),...ids.map(id=>coach(teams[id])).filter(Boolean).map(k=>'coach:'+k)];
  for(const g of games){
    if(!tours[g.tour]||!g.when||!g.location)continue;
    const at=start(g.when);
    for(const key of resources(g.location,[g.home,g.away])){
      if(!index.has(key))index.set(key,[]);
      index.get(key).push({at,end:at+duration(tours[g.tour]),id:g.tour});
    }
  }
  return (event,when,location,...ids)=>{
    const at=start(when),end=at+duration(event);
    for(const key of resources(location,ids)){
      const clash=index.get(key)?.find(b=>b.id!==event.id&&b.at<end&&at<b.end);
      if(clash)return `${key.startsWith('coach:')?'A coach':location} is already booked for ${tours[clash.id].name} at this time.`;
    }
  };
}

// Evaluate in the write transaction, including edits in other tabs. Existing
// conflicts must never prevent saving a score or checking someone in.
export function checkBookings(before,after){
  const games=Object.values(after.games);
  const conflict=reservations(after.tours,games,after.teams);
  for(const g of games){
    const event=after.tours[g.tour],old=before.games[g.id];
    if(!event||!g.when||!g.location)continue;
    if(old&&old.when===g.when&&old.location===g.location&&duration(before.tours[old.tour]||{})===duration(event)
      && ['home','away'].every(side=>coach(before.teams[old[side]])===coach(after.teams[g[side]])))continue;
    const message=conflict(event,g.when,g.location,g.home,g.away);
    if(message)throw new Error(message);
  }
}

// Order one day of games by what people came for: what's on now, what still needs a score, what's next, then finals.
// `now` and `when` are local "YYYY-MM-DDTHH:MM" strings, so they compare without time zone math.
export function groupAgenda(games,now,gameMinutes=50){
  const overdueBefore=new Date(new Date(now).getTime()-gameMinutes*60_000);
  const isOver=g=>g.when&&g.home&&g.away&&new Date(g.when)<=overdueBefore;
  const groups={live:[],result:[],next:[],done:[]};
  for(const g of games){
    if(g.status==='live')groups.live.push(g);
    else if(g.status==='final'||g.status==='forfeit')groups.done.push(g);
    else groups[isOver(g)?'result':'next'].push(g);
  }
  return Object.entries(groups).filter(([,list])=>list.length).map(([key,list])=>({key,games:list}));
}

// The first game a set of teams still has to play. A live game comes before anything scheduled, and games
// that should already be over are skipped.
export function nextGameFor(teamIds,games,now,gameMinutes=50){
  const overdueBefore=new Date(now).getTime()-gameMinutes*60_000;
  const mine=games.filter(g=>['home','away'].some(side=>teamIds.has(g[side]))&&!['final','forfeit'].includes(g.status))
    .sort((a,b)=>(a.when||'9').localeCompare(b.when||'9'));
  return mine.find(g=>g.status==='live')||mine.find(g=>g.when&&new Date(g.when).getTime()>overdueBefore)||mine.find(g=>!g.when)||null;
}

// Put games back where they were before a move, swap or delay. `before` holds the old places and `after` maps each
// game id to where the change left it, so a later move or a game that has started is never overwritten.
export function restorePlaces(records,before,after){
  return Object.fromEntries(before.map(prior=>{
    const current=records[prior.id],moved=after.get(prior.id);
    if(!current||(current.status||'scheduled')!=='scheduled'||current.when!==moved.when||current.location!==moved.location){
      throw new Error('A game has started or moved again, so this can’t be undone.');
    }
    const {previousSchedule,...rest}=current;
    return [prior.id,{...rest,when:prior.when,location:prior.location,...(prior.previousSchedule?{previousSchedule:prior.previousSchedule}:{})}];
  }));
}

import { advanceText, BEST_RECORDS, placesPerPool, bracketDefs, estGames, feasibility, groupAgenda, includesBracket, nextGameFor, poolChoices, poolCount, poolTarget, poolText, reservations, restorePlaces, rulesFor, targetPairs } from './tournament-planner.js';
import { statsPanel, teamReport, teamStatsPanel } from './tournament-stats.js';
import { importPage, sourceName } from './import-page.js';
import { followTeam, followingStore, unfollowTeam } from './following.js';
import { ticketing, startScanner, serviceFee, feeLabel, ticketAlphabet, normCode } from './tickets.js';
import { NEW_TIEBREAKERS, TIEBREAKERS, rankRows, advanceOrder, outsideOrder, poolOrder, tieOrder, tieText } from './standings.js';
import { scheduleGrid } from './schedule-grid.js';
import { arenaMark, crest, icon, matchColors, setTeamNames, nameColors } from './identity.js';
import { stageMatch } from './stage.js';
import { arena, fly, homeCourt, wake } from './arena.js';
import { moreMenu } from './menu.js';
import { calm, enter, fadeAway, slide, tick } from './motion.js';
import { localCollections, openPrototypeStore } from './prototype-store.js';
import { isCalendar, missingSeasonColumns, planSeason, sameGame, seasonFields, seasonFromCalendar, seasonFromTable } from './season.js';
import { readTable } from './imports.js';
import { cleanRoster, readRoster, rosterIssue, saveSquad } from './rosters.js';
import * as cloud from './cloud.js';
import { afterSending, chooseScore, scoresToSend } from './outside-scores.js';
import { attention, cloudMemory, resting, tourCloud } from './tour-cloud.js';
import { buildImport, newsIn, planFromExposure, withoutNames } from './imports.js';
import { authenticateDemo, canScore, canSeeTournamentStats, demoAccounts, readDemoSession, writeDemoSession } from './demo-auth.js';
import * as gameDayModule from './game-day.js';
import { playerPage } from './player-page.js';
import { teamGames } from './team-games.js';
import { homeStats } from './home-stats.js';
import { homeLive, pauseHomeLive, playHomeLive, storyOf } from './home-live.js';
import { homeSeason, teamStory, playHomeSeason, seasonStory, showSpan } from './home-season.js';
import { playerGames, seasonOf as playerSeason } from './player-season.js';
import { changeScore, checkScoreMatchup, hideNames, isNumberOnly, numberAndName, periodLabel, rosterFor, scoringEvents, scoringState, statNames } from './scoring.js';

import { quickPlay } from './quick-play.js';
const { createGameDay, searchText, matchupTeamLabels }=gameDayModule;
const $=s=>document.querySelector(s);
const announce=(message,urgent=false)=>{$(urgent?'#gd-alert':'#gd-feedback').textContent=message};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const localISO=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const nowS=()=>localISO(new Date());
const today=()=>nowS().slice(0,10);
const addDays=(ds,n)=>{const[y,m,d]=ds.split('-').map(Number);const t=new Date(y,m-1,d+n);return `${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`};
const fmtWhen=w=>{if(!w)return 'Time TBD';const[d,t='00:00']=w.split('T');const[y,m,da]=d.split('-').map(Number);const[h,mi]=t.split(':').map(Number);const x=new Date(y,m-1,da,h,mi);return x.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})+' · '+x.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const fmtDate=d=>{if(!d)return '';const[y,m,da]=d.split('-').map(Number);return new Date(y,m-1,da).toLocaleDateString([],{month:'short',day:'numeric'})};
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-5);
const list=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean);
const byWhen=(a,b)=>(a.when||'').localeCompare(b.when||'');

const S=Object.fromEntries(localCollections.map(name=>[name,{}]));
setTeamNames(id=>S.teams[id]?.name||'');
const preferenceKey='quantatracker-prototype-ui';
const draftKey='quantatracker-prototype-draft';
const viewKey='quantatracker-view';
const hosted=!!document.querySelector('meta[name=quantatracker-api]');
let account=hosted?null:readDemoSession();
let me=account?.id || '';
let store,viewAs='',tab='home',publishedSchedule='';
const sheetUpdates=new WeakMap();
let awaitingConnection=navigator.onLine===false;
const showingSavedSchedule=()=>store?.usingSavedSchedule||awaitingConnection;
const liveScheduleLabel=()=>showingSavedSchedule()?'Saved schedule':hosted?'Live':'Demo live';
const savedScheduleFreshness=()=>{
  const timestamp=Date.parse(store?.scheduleUpdatedAt);
  if(!Number.isFinite(timestamp))return '';
  const saved=localISO(new Date(timestamp)),display=fmtWhen(saved);
  return `Last updated ${saved.startsWith(today())?display.split(' · ')[1]:display}`;
};
function gameRoute(id,{push=false,view}={}){
  const url=new URL(location.href);
  if(id)url.searchParams.set('game',id);
  else url.searchParams.delete('game');
  if(view){
    const event=view.tab==='tours'?view.tournament?.tp:'';
    url.searchParams.delete('signin');
    url.searchParams.delete('screen');
    if(view.tab==='join'&&joinCode)url.searchParams.set('join',joinCode);
    else url.searchParams.delete('join');
    url.searchParams.delete('order');
    url.searchParams.delete('cancelled');
    if(event && view.tournament.tt && store?.hasPublishedTournament(event))url.searchParams.set('tab',view.tournament.tt);
    else url.searchParams.delete('tab');
    if(event!==url.searchParams.get('event'))url.searchParams.delete('demo');
    if(event&&(store?.hasPublishedTournament(event)||url.searchParams.get('event')===event))url.searchParams.set('event',event);
    else url.searchParams.delete('event');
    // An id made from a typed-in name never goes in the address.
    const shown=view.tab==='player'&&!/:/.test(view.person?.id||':')?view.person:null;
    for(const [key,value] of [['player',shown?.id],['team',shown?.team]])value?url.searchParams.set(key,value):url.searchParams.delete(key);
    if(view.tab==='play')url.searchParams.set('play',view.play||'1');
    else url.searchParams.delete('play');
  }
  const state=view?{...history.state,quantaTrackerView:view}:history.state;
  if(push)history.pushState(state,'',url);
  else if(view||url.href!==location.href)history.replaceState(state,'',url);
}
const ctx={league:'',team:'',q:'',mine:true,showSample:true};
const tournamentContext=()=>{
  const {tp,tt,tday,tdiv,tLayout,tCourt,tTeamQuery,tScheduleQuery,eventFilter,gv='',statTeam=''}=ctx;
  return {tp,tt,tday,tdiv,tLayout,tCourt,tTeamQuery,tScheduleQuery,eventFilter,gv,statTeam};
};
// The open league, its tab and the filters travel with the page, so Back, Forward and reload return to the same place.
const campusContext=()=>{
  const {league,team,mine,lp='',lv='',lt='',pv='',sf=''}=ctx;
  return {league,team,mine,lp,lv,lt,pv,sf};
};
// The open player, their chosen stat, season and game, and where the person came from.
let person={};
const currentView=()=>({account:me,tab,person:tab==='player'?person:null,game:tab==='gameDay'?gameDay.selectedId():'',tournament:tournamentContext(),campus:campusContext(),play:tab==='play'?quick.view():null});
const saveCurrentView=focus=>gameRoute(new URL(location.href).searchParams.get('game'),{
  view:{...currentView(),...focus},
});
const restoreView=()=>{try {
  if(account?.role==='organizer') Object.assign(ctx, JSON.parse(localStorage.getItem(preferenceKey)||'{}').ctx || {});
  // A reload returns to the same screen. A new visit starts on Home.
  const view=JSON.parse(localStorage.getItem(viewKey)||sessionStorage.getItem(viewKey)||'{}');
  if(view.account===me){
    tab=performance.getEntriesByType('navigation')[0]?.type==='navigate'?'home':view.tab||'home';viewAs=view.viewAs||'';
    if(view.tournament)Object.assign(ctx,view.tournament);
    if(view.campus)Object.assign(ctx,view.campus);
    if(view.person)person=view.person;
  }
} catch {}};
restoreView();
const remember=()=>{
  try {
    if(account?.role==='organizer')localStorage.setItem(preferenceKey,JSON.stringify({ctx}));
    localStorage.setItem(viewKey,JSON.stringify({account:me,tab,viewAs,person:tab==='player'?person:null,tournament:tournamentContext(),campus:campusContext()}));
  } catch {}
};

const hidSample=(c,x)=>x.sample||((c==='teams'||c==='games'||c==='fa')&&S.leagues[x.league]?.sample)||(c==='incidents'&&S.games[x.game]?.sample);
const md=()=>account?.real?'tour':account?.role==='organizer'?S.settings.org?.mode||'tour':account?.workspace||'tour';
const localGuestEvent=(demo,id)=>['guest','coach'].includes(demo?.role)&&Boolean(S.tours[id])&&!store?.hasPublishedTournament(id);
function guestInvitation(id,params=new URL(location.href).searchParams){
  const event=S.tours[id];
  return !account&&params.get('event')===id&&params.get('demo')==='guest'&&event&&!event.archive&&!store.hasPublishedTournament(id)?event:null;
}
const tournamentVisible=t=>Boolean(t?.id)&&!t.archive&&!(t.sample&&ctx.showSample===false)&&
  (store?.hasPublishedTournament(t.id)||canSeeTournamentStats(account,t.id)||localGuestEvent(account,t.id));
const arr=c=>{let v=Object.values(S[c]);if(c==='leagues')v=v.filter(x=>!x.tour);if(c==='games'||c==='teams'){const m=tab==='tours'?'tour':md();if(m==='im')v=v.filter(x=>!x.tour);else if(m==='tour')v=v.filter(x=>x.tour)}return ctx.showSample===false?v.filter(x=>!hidSample(c,x)):v};
const done=g=>g.status==='final'||g.status==='forfeit';
const gameStarted=g=>g&&(g.status==='live'||done(g)||Boolean(g.scoring?.events?.length));
const hasGameActivity=g=>gameStarted(g)||Boolean(g?.checkins?.length);
const incidentGames=incidents=>new Set(Object.values(incidents).map(incident=>incident.game));
const withGameRecords=incidents=>{
  const recorded=incidentGames(incidents);
  return game=>hasGameActivity(game)||recorded.has(game.id);
};
const bracketLineupLocked='The bracket has check-ins, incidents, or results. Its teams are locked.';
function regularScheduleLock(league,fixtures,incidents){
  const playoffs=fixtures.filter(game=>game.league===league&&game.stage==='playoff');
  const recorded=incidentGames(incidents);
  if(playoffs.some(game=>hasGameActivity(game)||recorded.has(game.id)))return 'Playoff activity has started. The regular-season schedule is locked.';
  if(playoffs.some(game=>game.home||game.away))return 'Clear playoff seeds in Bracket setup before changing the regular-season schedule.';
  return '';
}
const tName=id=>S.teams[id]?.name||'TBD';
const lgTeams=lid=>arr('teams').filter(t=>t.league===lid).sort((a,b)=>a.name.localeCompare(b.name));
const lgGames=lid=>arr('games').filter(g=>g.league===lid).sort(byWhen);
const sportOf=lid=>S.sports[S.leagues[lid]?.sport]||{};
const myTeams=()=>arr('teams').filter(t=>(t.members||[]).includes(me));
const nm=id=>S.people[id]?.name||(id===me?'You':'Unnamed player');
const membersOf=team=>team?.tour?rosterFor(team).map(player=>player.id):team?.members||[];
const lgName=lid=>{const l=S.leagues[lid];return l?`${sportOf(lid).name||''} · ${l.name}`:'League'};
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DAYL=['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'];
const t12=t=>{const[h,m]=t.split(':').map(Number);return `${(h%12)||12}${m?':'+pad(m):''}`};
const andList=a=>a.length>1?a.slice(0,-1).join(', ')+' & '+a[a.length-1]:a.join('');
const slotLabel=sl=>sl?`${DAYS[sl.day]} ${andList(sl.times.map(t12))} ${+sl.times[sl.times.length-1].split(':')[0]<12?'AM':'PM'}`:'';
const slotOf=t=>(S.leagues[t?.league]?.slots||[]).find(x=>x.id===t.slot);
const slotUsed=(lid,sid,except)=>lgTeams(lid).filter(t=>t.slot===sid&&t.id!==except).length;
const roundName=(r,R)=>R-r===0?'Final':R-r===1?'Semifinals':R-r===2?'Quarterfinals':`Round of ${2**(R-r+1)}`;
/* Postseason: a league has one or more brackets {id,name,teams}. Byes go to top seeds when teams isn't a power of two. */
const pow2=n=>2**Math.ceil(Math.log2(Math.max(2,n)));
function seedOrder(B){let o=[1];while(o.length<B){const n=o.length*2;o=o.flatMap(x=>[x,n+1-x])}return o}
const bkey=g=>g.bracket||'';
// Before a schedule is published, the director's Pools & brackets tab draws brackets from this plan (set only while rendering).
let bracketPlan=null;
function bracketsOf(lid,L=S.leagues[lid],fixtures){if(bracketPlan?.[lid])return bracketPlan[lid].brk;if(L?.brackets?.length)return L.brackets;
  if(S.tours[L?.tour]?.source)return [];
  const ps=(fixtures||lgGames(lid)).filter(g=>g.stage==='playoff');if(!ps.length)return [];
  return [{id:'',name:'Playoffs',teams:Math.max(2**Math.max(...ps.map(g=>+g.round)),2*ps.filter(g=>+g.round===1).length)}]}
const bGames=(lid,bid)=>(bracketPlan?.[lid]?.games||lgGames(lid)).filter(g=>g.stage==='playoff'&&bkey(g)===bid);
const draftBrackets=g=>g.draft?S.tours[g.tour]?.scheduleDraft?.brk?.[g.league]:undefined;
const bdef=g=>(draftBrackets(g)||bracketsOf(g.league)).find(b=>b.id===bkey(g))||{id:bkey(g),name:'Playoffs',teams:2**Math.max(1,...bGames(g.league,bkey(g)).map(x=>+x.round))};
function shape(b){const n=Math.max(2,+b.teams||2),B=pow2(n),R=Math.log2(B),o=seedOrder(B),bye=i=>o[2*i+1]>n,num={};let k=1;
  for(let i=0;i<B/2;i++)if(!bye(i))num['1_'+i]=k++;for(let r=2;r<=R;r++)for(let i=0;i<B/2**r;i++)num[r+'_'+i]=k++;return{n,B,R,o,bye,num}}
function bracketTimesReady(lid,bracket){
  const assigned=new Set(bGames(lid,bracket.id).filter(game=>game.when&&game.location).map(game=>`${game.round}_${game.slot}`));
  return Object.keys(shape(bracket).num).every(slot=>assigned.has(slot));
}
const entrantSeed=(game,side)=>{
  const home=side==='home';
  return +game.round===1||game[home?'hBye':'aBye']?game[home?'hSeed':'aSeed']:null;
};
const needsEntrant=(games,locked=withGameRecords(S.incidents))=>games.some(game=>!locked(game)&&['home','away'].some(side=>entrantSeed(game,side)&&!game[side]));
function bracketSeedPositions(round,slot,layout){
  if(round===1&&!layout.bye(slot))return {hSeed:layout.o[2*slot],aSeed:layout.o[2*slot+1]};
  if(round!==2)return {};
  return {
    ...(layout.bye(2*slot)?{hSeed:layout.o[4*slot],hBye:true}:{}),
    ...(layout.bye(2*slot+1)?{aSeed:layout.o[4*slot+2],aBye:true}:{}),
  };
}
const gameNo=g=>shape(bdef(g)).num[g.round+'_'+g.slot];
// Seeds count across a division's brackets, so an eight-team division's Silver bracket starts at seed 5.
const seedBase=(lid,bid,brackets=bracketsOf(lid))=>{const at=brackets.findIndex(b=>b.id===bid);return at>0?brackets.slice(0,at).reduce((sum,b)=>sum+(+b.teams||0),0):0};
function teamLabel(g,side,bracket){const id=g[side];if(id)return tName(id);if(g[side+'Text'])return g[side+'Text'];if(g.stage!=='playoff')return 'TBD';
  const sd=g[side==='home'?'hSeed':'aSeed'];if(+g.round===1||g[side==='home'?'hBye':'aBye'])return sd?`Seed ${+sd+seedBase(g.league,bkey(g),draftBrackets(g)||undefined)}`:'TBD';
  const n=shape(bracket||bdef(g)).num[(+g.round-1)+'_'+(2*g.slot+(side==='home'?0:1))];return n?`Winner of Game ${n}`:'TBD'}
const champOf=(lid,bid='')=>{const b=bracketsOf(lid).find(x=>x.id===bid);if(!b)return null;const R=shape(b).R,f=bGames(lid,bid).find(g=>+g.round===R);return f&&done(f)?result(f)?.winner:null};
const wday=ds=>{const[y,m,d]=ds.split('-').map(Number);return new Date(y,m-1,d).getDay()};
const STAT={registration:'Registration',season:'Regular season',playoffs:'Playoffs',complete:'Complete'};
const INC={warning:'Warning',technical:'Technical foul',unsportsmanlike:'Unsportsmanlike conduct',flagrant:'Flagrant foul',ejection:'Ejection',suspension:'Suspension'};
const role=()=>{
  if(account?.role==='organizer')return viewAs||'admin';
  if(account?.workspace==='im')return S.roles[account.id]?.role==='official'?'official':'player';
  return account?.role==='scorekeeper'?'official':'player';
};
const offish=()=>role()!=='player';
function canEditGameSheet(game,roles=S.roles){
  if(game.tour)return offish()&&md()==='tour';
  if(role()==='admin')return true;
  const official=account?.role==='organizer'?viewAs==='official':account?.workspace==='im'&&roles[me]?.role==='official';
  return official&&Boolean(game.officials?.includes(me));
}
const unstaffedLeagueGame=game=>!game.tour&&game.home&&game.away&&game.when&&!done(game)&&!game.officials?.length;
function checkGameSheetEdit(game,{leagues,tours,roles}){
  if(game.tour?tours[game.tour]?.status==='complete':leagues[game.league]?.status==='complete'){
    throw new Error('Results are locked. An organizer can reopen the competition.');
  }
  if(!canEditGameSheet(game,roles))throw new Error('You’re no longer assigned to this game. Ask the organizer to add you before making changes.');
}
const guestPreview=()=>account?.role==='organizer'&&viewAs==='player';
function gameDayAccount(selected=account){
  if(selected===account&&guestPreview())return {...account,role:'guest',tournaments:Object.keys(S.tours)};
  if(!['guest','coach','parent'].includes(selected?.role))return selected;
  const events=new Set(selected.tournaments);
  for(const team of Object.values(S.teams))if(team.tour&&team.coach===selected.id)events.add(team.tour);
  // A coach's yes opens every tournament that player is in.
  if(selected.role==='parent'&&selected===account)for(const id of kidIds())for(const team of Object.values(S.teams))if(team.tour&&(team.roster||[]).some(player=>player.playerId===id))events.add(team.tour);
  for(const ticket of Object.values(S.tix))if(ticket.buyer===selected.id)events.add(ticket.tour);
  return {...selected,tournaments:[...events]};
}

function result(g){
  if(g.status==='forfeit')return{winner:g.forfeit===g.home?g.away:g.home,loser:g.forfeit};
  if(g.status!=='final')return null;
  const h=+g.hs||0,a=+g.as||0;if(h===a)return{tie:true};
  return h>a?{winner:g.home,loser:g.away}:{winner:g.away,loser:g.home};
}
const forfeitSummary=game=>`${tName(result(game).winner)} wins by forfeit · ${tName(game.forfeit)} forfeited`;
function standings(lid,teams=lgTeams(lid),games=lgGames(lid)){
  const R={};teams.forEach(t=>R[t.id]={t,w:0,l:0,ti:0,pf:0,pa:0,sp:[],gp:0});
  games.filter(g=>g.stage!=='playoff'&&done(g)).forEach(g=>{
    const H=R[g.home],A=R[g.away];if(!H||!A)return;const r=result(g);H.gp++;A.gp++;
    if(g.status==='final'){H.pf+=+g.hs||0;H.pa+=+g.as||0;A.pf+=+g.as||0;A.pa+=+g.hs||0}
    if(r.tie){H.ti++;A.ti++}else{R[r.winner].w++;R[r.loser].l++}
    if(g.spH)H.sp.push(+g.spH);if(g.spA)A.sp.push(+g.spA);
  });
  return Object.values(R).map(r=>({...r,pct:r.gp?(r.w+r.ti/2)/r.gp:0,diff:r.pf-r.pa,spAvg:r.sp.length?r.sp.reduce((a,b)=>a+b,0)/r.sp.length:null}))
    .sort((a,b)=>b.pct-a.pct||b.w-a.w||b.diff-a.diff||a.t.name.localeCompare(b.t.name));
}
function leagueSeedOrder(league,teams,games,event=S.tours[league.tour]){
  // The other system decides when an imported bracket starts and who is in it.
  if(league.noSeason||event?.source)return {teams,problem:''};
  const regular=games.filter(game=>game.stage!=='playoff');
  const waiting=regular.filter(game=>!done(game)).length;
  const phase=league.tour?'pool play':'the regular season';
  if(!regular.length)return {teams:[],problem:`Schedule and finish ${phase} before seeding.`};
  if(waiting)return {teams:[],problem:`${waiting} ${league.tour?'pool':'regular-season'} game${waiting===1?'':'s'} left before seeding.`};
  if(league.tour){
    const played=new Set(regular.flatMap(game=>[game.home,game.away]));
    return {teams:seedOrder2(teams.filter(team=>played.has(team.id)),regular,tieOrder(event),placesFor(event,league,teams)).map(row=>row.t),problem:''};
  }
  const minimum=+league.minSport||0;
  const eligible=standings(league.id,teams,games).filter(row=>row.gp&&(!minimum||(row.spAvg!==null&&row.spAvg>=minimum)));
  return {teams:eligible.map(row=>row.t),problem:''};
}
/* A suspension blocks the player until an official or admin clears it. Games served are counted to guide the clearing. */
const isSusp=x=>x.type==='suspension'&&!x.cleared;
function servedOf(x){const tids=arr('teams').filter(team=>membersOf(team).includes(x.player)).map(team=>team.id);
  return arr('games').filter(g=>done(g)&&(tids.includes(g.home)||tids.includes(g.away))&&(g.when||'')>(x.from||'')).length}
const suspLeft=x=>isSusp(x)?Math.max(0,(+x.games||0)-servedOf(x)):0;
const holdsOf=pid=>arr('incidents').filter(x=>x.player===pid&&isSusp(x));
const suspOf=pid=>holdsOf(pid).length;
function suspText(pid){const h=holdsOf(pid);if(!h.length)return '';const left=h.reduce((n,x)=>n+suspLeft(x),0);
  return left?`Suspended · ${left} game${left>1?'s':''} left, then needs clearing`:'Suspended · waiting to be cleared'}
const hash=t=>{let h=0;for(const c of String(t||''))h=(h*31+c.charCodeAt(0))|0;return String(h)};
const hasWaiver=L=>!!(L&&(L.waiver||L.waiverFile));
const wKey=L=>hash(L.waiverFile?(L.waiverFile.id||L.waiverFile.text):L.waiver);
const signed=(lid,p,records=S)=>{const L=records.leagues[lid];if(!hasWaiver(L))return true;const w=records.waivers[p]?.leagues?.[lid];return !!w&&w.v===wKey(L)};
const quizOn=L=>!!L?.quiz?.questions?.length;
const passedQuiz=(lid,p,records=S)=>{const L=records.leagues[lid];if(!quizOn(L))return true;const r=records.quizzes[p]?.leagues?.[lid];return !!r?.passed&&r.v===hash(JSON.stringify(L.quiz))};

/* ---------- ui helpers ---------- */
let tt;function toast(m,undo){const t=$('#toast');t.textContent=m;t.classList.toggle('has-undo',Boolean(undo));
  if(undo){const b=document.createElement('button');b.type='button';b.className='toast-undo';b.textContent='Undo';b.onclick=()=>{clearTimeout(tt);t.hidden=true;undo()};t.append(' ',b)}
  t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?8000:3500)}
const errMsg=e=>e?.name==='QuotaExceededError'?'This browser is out of storage. Remove old demo files or free up space.':(e?.message||'Something went wrong. Try again.');
const run=async fn=>{try{await fn()}catch(e){toast(errMsg(e))}};
const put=(c,id,d)=>store.set(c,id,d),upd=(c,id,d)=>store.update(c,id,d),del=(c,id)=>store.remove(c,id);
let closeMsg='',modalFocus;
function modal(html){
  closeMsg='';
  const feedback=$('#toast');
  if(feedback)feedback.hidden=true;
  const overlay=$('#modal');
  const opening=overlay.hidden;
  if(opening)modalFocus=document.activeElement;
  overlay.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  overlay.hidden=false;
  $('#main').inert=true;
  $('.top').inert=true;
  const sheet=overlay.firstChild;
  if(opening)sheet.classList.add('opening');
  const heading=sheet.querySelector('h2,h3');
  if(heading){
    if(!heading.id)heading.id='qt-dialog-title';
    sheet.setAttribute('aria-labelledby',heading.id);
  }
  sheet.focus({preventScroll:true});
  return sheet;
}
function closeM(){
  const overlay=$('#modal');
  if(overlay.hidden)return;
  const message=closeMsg;
  closeMsg='';
  fadeAway(overlay);
  overlay.hidden=true;
  overlay.innerHTML='';
  $('#main').inert=false;
  $('.top').inert=false;
  const {act,id}=modalFocus?.dataset||{};
  const visibleButton=button=>button?.getClientRects().length>0;
  const replacement=act?[...document.querySelectorAll('[data-act]')]
    .find(button=>button.dataset.act===act&&button.dataset.id===id&&visibleButton(button)):null;
  const scoringFallback=act==='gdEdit'?$('#main [data-act="gdRecord"][data-id="made"]'):null;
  const target=modalFocus?.isConnected&&visibleButton(modalFocus)?modalFocus:replacement||
    [scoringFallback,$('#nav [aria-current="page"]')].find(visibleButton);
  target?.focus({preventScroll:true});
  if(message)toast(message);
}
function resumeModal(sheet,control){
  $('#modal').replaceChildren(sheet);
  control.focus();
  sheetUpdates.get(sheet)?.();
}
function waitForDialogSave(sheet,submit,pendingLabel='Saving…'){
  const focused=document.activeElement;
  const controls=[...sheet.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled')];
  const label=submit.textContent;
  sheet.dataset.saving='';
  controls.forEach(control=>{control.disabled=true});
  submit.textContent=pendingLabel;
  if(controls.includes(focused))sheet.focus({preventScroll:true});
  let restored=false;
  return ()=>{
    if(restored)return;
    restored=true;
    delete sheet.dataset.saving;
    controls.forEach(control=>{control.disabled=false});
    submit.textContent=label;
    if(document.activeElement===sheet&&controls.includes(focused))focused.focus({preventScroll:true});
  };
}
function onDraftEscape(sheet,close){
  sheet.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return;
    if(event.target.matches('select')&&CSS.supports('selector(:open)')&&event.target.matches(':open'))return;
    event.preventDefault();
    event.stopPropagation();
    if(!sheet.hasAttribute('data-saving'))close(event.target);
  });
}
function field(f){
  const v=f.value??'';if(f.type==='heading')return `<div class="fh"><b>${esc(f.label)}</b>${f.ph?`<span>${esc(f.ph)}</span>`:''}</div>`;
  const required=f.req?' required':'';
  if(f.type==='select')return `<label>${esc(f.label)}<select name="${f.k}"${required}>${f.options.map(([value,label,disabled])=>`<option value="${esc(value)}"${String(value)===String(v)?' selected':disabled?' disabled':''}>${esc(label)}</option>`).join('')}</select></label>`;
  if(f.type==='check')return `<label class="chk"><input type="checkbox" name="${f.k}"${v?' checked':''}> ${esc(f.label)}</label>`;
  if(f.type==='area')return `<label>${esc(f.label)}<textarea name="${f.k}" rows="3"${required} placeholder="${esc(f.ph||'')}">${esc(v)}</textarea></label>`;
  return `<label>${esc(f.label)}<input name="${f.k}" type="${f.type||'text'}" value="${esc(v)}"${required}${f.min!=null?` min="${f.min}"`:''}${f.step!=null?` step="${esc(f.step)}"`:''} placeholder="${esc(f.ph||'')}"></label>`;
}
function form(title,fields,submit,o={}){
  const inputs=`<div class="two">${fields.map(field).join('')}</div>`;
  const actions=`<p class="err" id="ferr" role="alert"></p><div class="row end">${o.left||''}<button type="button" class="ghost" id="fc">Cancel</button><button class="pri">${esc(o.sub||'Save')}</button></div>`;
  const sh=modal(`<h3>${esc(title)}</h3>${o.intro?`<p class="muted">${o.intro}</p>`:''}<form id="f">
    ${o.pinnedActions?`<div class="form-scroll">${inputs}</div><footer class="schedule-builder-actions">${actions}</footer>`:inputs+actions}</form>`);
  if(o.pinnedActions)sh.classList.add('pinned-form');
  const cancel=()=>{closeM();o.onCancel?.()};
  const content=sh.querySelector('#f');
  const feedback=sh.querySelector('#ferr');
  let invalidField;
  const snapshot=()=>JSON.stringify([...content.querySelectorAll('input,select,textarea')]
    .map(field=>[field.name,field.value,field.type==='checkbox'||field.type==='radio'?field.checked:null]));
  let baseline=snapshot();
  if(o.trackExtraFields)queueMicrotask(()=>{baseline=snapshot();});
  const requestClose=control=>{
    if(snapshot()===baseline)cancel();
    else confirmM(o.discardTitle||'Discard these changes?',cancel,{
      submitLabel:'Discard changes',onCancel:()=>resumeModal(sh,control),
    });
  };
  const cancelButton=sh.querySelector('#fc');
  cancelButton.onclick=()=>o.confirmCancel?requestClose(cancelButton):cancel();
  onDraftEscape(sh,requestClose);
  content.onsubmit=async e=>{
    e.preventDefault();
    const b=sh.querySelector('.pri');
    if(b.disabled)return;
    const d={};fields.forEach(f=>{if(f.type==='heading')return;const el=sh.querySelector(`[name="${f.k}"]`);d[f.k]=f.type==='check'?el.checked:el.value.trim()});
    invalidField?.removeAttribute('aria-invalid');
    invalidField?.removeAttribute('aria-describedby');
    invalidField=null;
    feedback.textContent='';
    const ready=waitForDialogSave(sh,b);
    let problem;
    try{
      problem=await submit(d);
    }catch(err){
      ready();
      if(sh.isConnected){feedback.textContent=errMsg(err);o.onError?.(err,sh);}
      return;
    }
    ready();
    if(!sh.isConnected)return;
    if(!problem){closeM();return;}
    feedback.textContent=problem.message||String(problem);
    if(problem.control){
      invalidField=problem.control;
      invalidField.setAttribute('aria-invalid','true');
      invalidField.setAttribute('aria-describedby','ferr');
      noteUnder(sh,invalidField,feedback);
      invalidField.focus({preventScroll:Boolean(o.pinnedActions)});
      if(o.pinnedActions)invalidField.scrollIntoView({block:'center',inline:'nearest'});
    }
  };
  return sh;
}
function mergeDraftFields(baseline,draft,current){
  const changes={},conflicts=[];
  for(const [key,value] of Object.entries(draft)){
    const original=JSON.stringify(baseline[key]),next=JSON.stringify(value),saved=JSON.stringify(current[key]);
    if(next===original||next===saved)continue;
    if(saved===original)changes[key]=value;
    else conflicts.push({key,saved:current[key]});
  }
  return {changes,conflicts};
}
function showFormConflict(sheet,review){
  sheet.querySelector('.pri').disabled=true;
  review.hidden=false;
  review.focus();
}
function reviewFormFields(sheet,trigger,title,fields,describe,apply){
  const choices=fields.map(({key,label,saved,draft})=>`<fieldset class="game-detail-options"><legend>${esc(label)}</legend>
    ${[['saved','Use saved',saved],['draft','Keep my edit',draft]].map(([choice,wording,value])=>`<label>
      <input type="radio" name="field-review-${esc(key)}" value="${choice}"${choice==='saved'?' checked':''}>
      <span><b>${wording}</b><span>${esc(describe(key,value))}</span></span></label>`).join('')}
  </fieldset>`).join('');
  const resolution=modal(`<header class="schedule-builder-heading"><h3>${esc(title)}</h3></header>
    <div class="form-scroll"><p class="muted">Choose what to keep for each field. Your other edits stay in the draft.</p>${choices}</div>
    <footer class="schedule-builder-actions"><div class="row end"><button class="ghost" type="button" data-cancel-field-review>Cancel</button><button class="pri" type="button" data-apply-field-review>Apply choices</button></div></footer>`);
  resolution.classList.add('pinned-form');
  const cancel=()=>resumeModal(sheet,trigger);
  resolution.querySelector('[data-cancel-field-review]').onclick=cancel;
  onDraftEscape(resolution,cancel);
  resolution.querySelector('[data-apply-field-review]').onclick=()=>{
    for(const {key,saved,draft} of fields){
      const value=resolution.querySelector(`[name="field-review-${CSS.escape(key)}"]:checked`).value==='saved'?saved:draft;
      apply(key,value,saved);
    }
    const save=sheet.querySelector('.pri');
    trigger.hidden=true;
    save.disabled=false;
    sheet.querySelector('#ferr').textContent='';
    resumeModal(sheet,save);
    announce('Draft updated. Save to apply your changes.');
  };
}
// Says what is wrong right under the field. The line by the buttons stays for screen readers, and for errors with no field.
function noteUnder(sheet,control,notice){
  const label=control.closest('label,.bump-field');
  sheet.querySelector('.field-err')?.remove();
  if(!label||control.matches('[type=checkbox],[type=radio],[type=file]'))return;
  const note=document.createElement('span'),clear=e=>{
    if(e.type==='click'&&!e.target.closest('button'))return;
    note.remove();control.removeAttribute('aria-invalid');notice.textContent='';
    control.removeEventListener('input',clear);sheet.removeEventListener('click',clear,true);sheet.removeEventListener('submit',clear,true);
  };
  note.className='field-err';note.setAttribute('aria-hidden','true');note.textContent=notice.textContent;label.append(note);
  control.addEventListener('input',clear);sheet.addEventListener('click',clear,true);sheet.addEventListener('submit',clear,true);
}
// The steps of a long form: thin bars on a phone, bars with their names on a computer.
const stepBars=(steps,step,seen,name,attrs)=>`<div class="wz" role="group" aria-label="${name} setup steps">${steps.map(([,label],i)=>`<button type="button" ${attrs(i)} class="${i===step?'on':i<=seen?'ok':''}"${i>seen?' disabled':''}${i===step?' aria-current="step"':''}><span>${label}</span></button>`).join('')}</div><p class="step-count">Step ${step+1} of ${steps.length}</p>`;
// A number with − and + beside it. It can still be typed.
let bumps=0;
const bump=(label,attrs,value,{by=1,min=0,max=''}={})=>{const id='bump-'+ ++bumps;return `<div class="bump-field"><label for="${id}">${label}</label><span class="bump"><button type="button" data-bump="${-by}" aria-label="Less, ${label.toLowerCase()}">${icon('minus')}</button><input id="${id}" ${attrs} type="number" inputmode="numeric" min="${min}"${max?` max="${max}"`:''} value="${esc(value??'')}"><button type="button" data-bump="${by}" aria-label="More, ${label.toLowerCase()}">${icon('plus')}</button></span></div>`};
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-bump]');if(!b)return;
  const input=b.parentElement.querySelector('input'),by=+b.dataset.bump,now=+input.value||0,size=Math.abs(by);
  // Odd numbers land on the next round one: 52 goes to 55, not 57.
  const next=by>0?Math.floor(now/size)*size+size:Math.ceil(now/size)*size-size;
  input.value=Math.max(+input.min||0,Math.min(+input.max||Infinity,next));
  for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}));
});
function presentFormIssue(sheet,{message,field}){
  const notice=sheet.querySelector('#ferr'),control=field?sheet.querySelector(field):null;
  notice.textContent=message;
  if(control){
    if(control.matches('input,select,textarea'))control.setAttribute('aria-invalid','true');
    control.setAttribute('aria-describedby','ferr');
    noteUnder(sheet,control,notice);
    control.focus();
  }else notice.focus({preventScroll:true});
}
function pickPerson(title,onPick,filter=()=>true){
  const sh=modal(`<h3>${esc(title)}</h3><label>Search by name<input id="pq" autocomplete="off" placeholder="Start typing a name"></label><div id="pr"></div><div class="row end"><button class="ghost" data-act="close">Close</button></div>`);
  const search=()=>{
    const q=sh.querySelector('#pq').value.trim().toLowerCase();
    const hits=Object.keys(S.people).filter(id=>filter(id)&&nm(id).toLowerCase().includes(q)).slice(0,30);
    sh.querySelector('#pr').innerHTML=hits.length?hits.map(id=>`<button class="pick" data-pid="${esc(id)}">${esc(nm(id))}</button>`).join(''):`<p class="muted">${q?`No one matches “${esc(sh.querySelector('#pq').value.trim())}”.`:'No one is available to pick.'}</p>`;
    sh.querySelectorAll('.pick').forEach(b=>b.onclick=()=>onPick(b.dataset.pid));
  };
  sh.querySelector('#pq').oninput=search;
  search();
  sh.querySelector('#pq').focus();
}
const lgOptions=(ls=arr('leagues'))=>ls.sort((a,b)=>lgName(a.id).localeCompare(lgName(b.id))).map(l=>[l.id,lgName(l.id)]);
function leaguePicker(ls,all){
  if(!ls.length)return '';
  if(!(all&&ctx.league==='*')&&!ls.find(l=>l.id===ctx.league))ctx.league=ls[0].id;
  return `<label class="field inline"><span>League</span> <select id="campus-league" data-ctl="league">${[...(all?[['*','All leagues']]:[]),...lgOptions(ls)].map(([a,b])=>`<option value="${esc(a)}"${a===ctx.league?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
}

/* ---------- shared renderers ---------- */
const teamCrest=id=>crest(id,S.teams[id]?.name||'?');
const goIcon=()=>icon('right').replace('ui-icon','ui-icon go');
const plural=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
/* One game, drawn the same everywhere: both teams and their scores, then when and where. A live game lights up in its
   teams' colors. `after` holds the buttons for the game. */
function gameTile({home,away,first,second,live=false,over=false,top,lines=[],notes='',open='',label='',after='',cls=''}){
  const team=({id,name,score,won,lost})=>`<span class="tile-team${won?' won':lost?' lost':''}">${crest(id,name)}<b>${esc(name)}</b>${score===''||score===undefined?'':`<strong>${esc(score)}</strong>`}</span>`;
  const tag=open?'button':'div';
  return `<li class="tile${live?' live':over?' over':''}${cls?' '+cls:''}" style="${matchColors(home,away)}"><${tag} class="tile-main"${open?` type="button" ${open}${label?` aria-label="${esc(label)}"`:''}`:''}>
    <span class="tile-teams">${team(first)}${team(second)}</span>
    <span class="tile-when">${top}${lines.filter(Boolean).map(line=>`<small>${line}</small>`).join('')}</span>
    ${notes?`<span class="tile-notes">${notes}</span>`:''}</${tag}>${after?`<div class="tile-actions">${after}</div>`:''}</li>`;
}
const nearDay=day=>({'-1':'Yesterday',0:'Today',1:'Tomorrow'}[Math.round((Date.parse(day)-Date.parse(today()))/864e5)]||'');
// A day in words: ['Tomorrow', 'Fri, Dec 25'] or ['Saturday', 'Dec 26'].
function dayWords(day){
  if(!day)return ['Time TBD',''];
  const near=nearDay(day);
  const [y,m,d]=day.split('-').map(Number),date=new Date(y,m-1,d);
  return near?[near,dayName(day)]:[date.toLocaleDateString([],{weekday:'long'}),date.toLocaleDateString([],{month:'short',day:'numeric'})];
}
// Opening a game carries its two crests from the card to the scoreboard. Call the result once the game's page is drawn.
function crestFlight(trigger,id){
  const from=trigger?.dataset?.id===id&&(trigger.closest(':is(.stage,.home-hero)')||trigger),crests=from?[...from.querySelectorAll(':is(.tile-team,.stage-side,.bk-t) > .club')]:[];
  if(crests.length!==2||matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
  const starts=crests.map(item=>item.getBoundingClientRect());
  return ()=>['home','away'].forEach((side,i)=>{
    const target=$(`#main #game-scoreboard .stage-side.${side} > .club`);
    if(!target)return;
    const start=starts[i],end=target.getBoundingClientRect(),flyer=target.cloneNode(true);
    flyer.style.cssText=`position:fixed;z-index:60;left:${end.left}px;top:${end.top}px;width:${end.width}px;height:${end.height}px;margin:0;transform-origin:0 0;pointer-events:none`;
    flyer.setAttribute('aria-hidden','true');
    document.body.append(flyer);
    target.style.visibility='hidden';
    flyer.animate([{transform:`translate(${start.left-end.left}px,${start.top-end.top}px) scale(${start.width/end.width})`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.75,.25,1)'})
      .finished.finally(()=>{target.style.visibility='';flyer.remove()});
  });
}
// The spaces don't break, so a date stays on one line.
const shortDay=when=>when.startsWith(today())?'Today':dayName(when.slice(0,10)).replaceAll(' ','\u00a0');
function gameRow(g,{showOfficials=true,openResult=false,showLeague=true}={}){
  const R=role(),r=result(g),live=g.status==='live',over=done(g);
  const closed=!g.tour&&S.leagues[g.league]?.status==='complete';
  const editable=canEditGameSheet(g),canOpen=R!=='player'&&g.home&&g.away;
  const side=key=>{
    const id=g[key],won=Boolean(r?.winner&&r.winner===id),lost=Boolean(r?.loser&&r.loser===id);
    return {id,name:teamLabel(g,key),won,lost,score:g.status==='forfeit'?(lost?'FF':''):g.status==='final'||live?g[key==='home'?'hs':'as']??0:''};
  };
  const stageNote=g.stage==='playoff'&&S.tours[g.tour]?.source?g.label||'Bracket':g.stage==='playoff'?`${bracketsOf(g.league).length>1?bdef(g).name:'Playoffs'}, ${roundName(+g.round,shape(bdef(g)).R)}`:'';
  const unstaffed=!over&&g.home&&g.away&&!(g.officials||[]).length;
  const officials=!showOfficials||!offish()?'':(g.officials||[]).length?g.officials.map(o=>esc(nm(o))).join(', '):unstaffed?'<span class="needs">No official</span>':'';
  const matchup=`${teamLabel(g,'home')} vs ${teamLabel(g,'away')}`;
  const actions=[
    R==='admin'&&!closed&&unstaffed&&!g.tour?`<button type="button" class="btn sm" data-act="assign" data-id="${g.id}">Assign official<span class="vh"> to ${esc(matchup)}</span></button>`:'',
    R==='official'&&!closed&&unstaffedLeagueGame(g)?`<button type="button" class="btn sm" data-act="pickup" data-id="${g.id}">Pick up game<span class="vh">, ${esc(matchup)}</span></button>`:'',
    R==='admin'&&!closed?moreMenu([{act:'editGame',id:g.id,icon:'pencil',label:'Edit game'},
      !g.tour&&!over&&!unstaffed&&g.home&&g.away&&{act:'assign',id:g.id,icon:'whistle',label:'Change officials'}],{name:`More actions for ${matchup}`,look:'ghost sm'}):'',
  ].filter(Boolean);
  const time=g.when?esc(hm(g.when.slice(11))):'Time TBD',day=g.when?esc(shortDay(g.when)):'';
  return gameTile({home:g.home,away:g.away,first:side('home'),second:side('away'),live,over,
    top:live?`<b class="tile-live${showingSavedSchedule()?' saved':''}">${liveScheduleLabel()}</b>`:`<b>${over?g.status==='forfeit'?'Forfeit':'Final':time}</b>`,
    lines:[over?day||time:live?time:day,esc(g.location||'Location TBD')],
    notes:[showLeague?esc(lgName(g.league)):'',esc(stageNote),officials].filter(Boolean).join(' · '),
    open:canOpen?`data-act="sheet" data-id="${g.id}"${openResult?' data-section="summary"':''}`:'',
    label:`${openResult?'View result':editable?'Game sheet':'View game sheet'} for ${matchup}${g.when?`, ${fmtWhen(g.when)}`:''}`,after:actions.join('')});
}
const gameList=(games,emptyMessage,options)=>games.length
  ?`<ol class="tiles">${games.map(game=>gameRow(game,options)).join('')}</ol>`:`<p class="muted">${emptyMessage}</p>`;
function standTable(lid){
  const rows=standings(lid),minimum=+S.leagues[lid]?.minSport||0;
  if(!rows.length)return '<p class="muted">No teams in this league yet.</p>';
  return `<table class="league-standings standing"><thead><tr><th scope="col">Team</th>
    <th class="n" scope="col" aria-label="Wins, losses, and ties">W–L–T</th>
    <th class="n league-detail" scope="col" aria-label="Points for and against">PF–PA</th>
    <th class="n" scope="col" aria-label="Point difference">Diff</th>
    <th class="n league-detail" scope="col">Sportsmanship</th></tr></thead><tbody>
    ${rows.map((r,i)=>{
      const team=r.t,slot=slotOf(team),low=minimum&&r.spAvg!=null&&r.spAvg<minimum;
      const sport=r.spAvg===null?(minimum&&r.gp?'Unrated':'–'):r.spAvg.toFixed(1);
      return `<tr><th scope="row"><span class="league-team"><span class="rank">${i+1}</span>${teamCrest(team.id)}<span><b>${esc(team.name)}</b>
        ${(team.members||[]).includes(me)?'<small>Your team</small>':''}
        ${slot?`<small>${esc(slotLabel(slot))}</small>`:''}
        <small class="league-mobile-detail">PF–PA ${r.pf}–${r.pa}${sport==='–'?'':` · Sportsmanship ${esc(sport)}${low?' ↓':''}`}</small></span></span></th>
        <td class="n"><b>${r.w}–${r.l}–${r.ti}</b></td><td class="n league-detail">${r.pf}–${r.pa}</td>
        <td class="n">${r.diff>0?'+':''}${r.diff}</td>
        <td class="n league-detail${low?' low-sport':''}">${esc(sport)}${low?' <span aria-hidden="true">↓</span><span class="vh">, below the playoff minimum</span>':''}</td></tr>`;
    }).join('')}</tbody></table>`;
}
function bracket(lid,{withSetup=false}={}){const bs=bracketsOf(lid);let st=1;return bs.map(b=>{const h=bracketCard(lid,b,bs.length>1,st,withSetup);st+=+b.teams||0;return h}).join('')}
// Which teams get the top seeds, for a division's saved rules.
function seedOrderText(rules){
  const places=+rules.advance||0;
  if(places===BEST_RECORDS)return 'Seeds go by winning percentage across all pools.';
  if(places===1&&rules.bracket!=='top2')return 'Pool winners get the first seeds, then everyone else by winning percentage.';
  return `Pool winners get the first seeds, then second-place teams, and so on${places&&+rules.wild?', with wild cards after them':''}. Teams that finished in the same place are ordered by winning percentage.`;
}
// Plain-language version of seedOrder2, for the bubble beside each tournament bracket.
function seedingHelp(T){
  if(T.bracket==='only')return '';
  const wild=+T.wild&&+T.advance!==BEST_RECORDS?' Wild cards are the best teams left in any pool, by winning percentage and then the same tiebreakers. If pools are different sizes, points are compared per game.':'';
  const who=T.bracket==='top2'?`${T.advance?advanceText(T,2,'advance'):'The top two teams in each pool advance, or the top four if there is only one pool'}${T.advance?' to the bracket':''}.${wild} `:T.bracket==='gold'?`${T.advance?advanceText(T,2,'play'):'The top half of the seeds play'} in Gold and the rest play in Silver.${wild} `:'Every team goes to the bracket. ';
  return `${who}${seedOrderText(T)} Ties go to ${tieText(T)}. Brackets fill in on their own when pool play ends, and you can change the teams with Edit teams.`;
}
function bracketCard(lid,b,multi,st,withSetup){
  const sh=shape(b),{B,R,o}=sh,ps=bGames(lid,b.id),champ=champOf(lid,b.id),mine=new Set(myTeams().map(t=>t.id)),by=[];
  for(let r=1;r<=R;r++)by[r]=Array.from({length:B/2**r},(_,i)=>{const g=ps.find(x=>+x.round===r&&+x.slot===i);if(g)return g;
    const v={id:'v',round:r,slot:i,league:lid,stage:'playoff',bracket:b.id};
    if(r===1){v.hSeed=o[2*i];v.aSeed=o[2*i+1];v.bye=sh.bye(i)}
    if(r===2){if(sh.bye(2*i))v.hSeed=o[4*i];if(sh.bye(2*i+1))v.aSeed=o[4*i+2]}
    return v});
  const main=$('#main'),mainStyle=main&&getComputedStyle(main);
  const available=(main?.clientWidth||900)-(parseFloat(mainStyle?.paddingLeft)||0)-(parseFloat(mainStyle?.paddingRight)||0)-2;
  const gap=36,step=Math.max(222,Math.min(400,Math.floor((available+gap)/(R+1)))),cardWidth=step-gap;
  const labelSize=document.createElement('canvas').getContext('2d');
  if(labelSize)labelSize.font=`600 14px ${getComputedStyle(document.body).fontFamily}`;
  const measure=label=>labelSize?.measureText(label).width??label.length*8;
  // Names may wrap onto two lines. If even that isn't enough, show the list instead of the drawing.
  const roundList=ps.some(game=>['home','away'].some(side=>{
    if(!game[side])return false;
    const room=cardWidth-80-(done(game)||game.status==='live'?34:0),name=tName(game[side]);
    return measure(name)>room*1.7||name.split(/\s+/).some(word=>measure(word)>room);
  }));
  const cardHeight=140,rowHeight=cardHeight+20,top=38,champHeight=132;
  const X=round=>(round-1)*step;
  const Y=(round,slot)=>top+((slot+.5)*2**(round-1)-.5)*rowHeight;
  const H=Math.max(Y(1,by[1].length-1)+cardHeight,Y(R,0)+(cardHeight+champHeight)/2)+2,width=X(R+1)+cardWidth;
  const short=w=>{if(!w)return 'Time TBD';const[d,t]=w.split('T'),[y,m,da]=d.split('-').map(Number);return `${DAYS[new Date(y,m-1,da).getDay()]} ${m}/${da} · ${t12(t)} ${+t.split(':')[0]<12?'AM':'PM'}`};
  const matchAction=game=>game.home&&game.away?(game.tour?tournamentGameAction(game):role()!=='player'?'sheet':''):'';
  const matchButton=(game,number)=>{
    const action=matchAction(game);
    if(!action)return '';
    const caption=action==='sheet'?'Game sheet':'Game details';
    const description=`${caption}, Game ${number}, ${tName(game.home)} vs ${tName(game.away)}`;
    return `<button type="button" class="bracket-fixture" data-act="${action}" data-id="${esc(game.id)}" aria-label="${esc(description)}">${esc(caption)}</button>`;
  };
  let ln='',tx='';
  const position=(x,y)=>`left:${x}px;top:${y}px;width:${cardWidth}px`;
  const matchRow=(game,side,winner)=>{
    const id=game[side],seed=game[side==='home'?'hSeed':'aSeed'];
    const score=game.status==='forfeit'&&game.forfeit===id?'FF':game.status==='final'||game.status==='live'?(side==='home'?game.hs:game.as):null;
    return `<span class="bk-t${id?'':' tbd'}${id&&winner===id?' w':''}${id&&winner&&winner!==id?' out':''}${id&&mine.has(id)?' me':''}">
      <i aria-hidden="true">${id&&seed?esc(+seed+st-1):''}</i>${crest(id,teamLabel(game,side,b))}<span>${esc(teamLabel(game,side,b))}</span>${score!=null?`<strong>${esc(score)}</strong>`:''}</span>`;
  };
  const matchHead=(game,number)=>{
    const status=game.status==='forfeit'?'Forfeit':game.status==='live'?liveScheduleLabel():game.status==='final'?'Final':'';
    return `<span class="bk-w"><b>Game ${esc(number)}</b>${status?`<em class="${game.status==='live'?'live':''}">${esc(status)}</em>`:`<span>${esc(short(game.when))}</span>`}</span>`;
  };
  // Keep the court readable when a long venue name has to be cut.
  const matchPlace=game=>{
    const text=game.location?courtText(game):'',cut=text.lastIndexOf(' · '),venue=cut<0?text:text.slice(0,cut),court=cut<0?'':text.slice(cut+3);
    const when=['final','live','forfeit'].includes(game.status)?short(game.when):'';
    return `<small class="bk-meta" title="${esc(game.location||'')}">${when?`<span>${esc(when)}</span>`:''}<span class="bk-venue">${esc(venue||(when?'':'Court TBD'))}</span>${court?`<span>${esc(court)}</span>`:''}</small>`;
  };
  const elbow=(x1,y1,x2,y2)=>{
    const middle=(x1+x2)/2,turn=Math.min(10,Math.abs(y2-y1)/2),down=y2>y1?1:-1;
    return Math.abs(y2-y1)<1?`M${x1} ${y1}H${x2}`:`M${x1} ${y1}H${middle-turn}Q${middle} ${y1} ${middle} ${y1+down*turn}V${y2-down*turn}Q${middle} ${y2} ${middle+turn} ${y2}H${x2}`;
  };
  for(let r=1;r<=R;r++){
    tx+=`<h4 class="bk-h" style="${position(X(r),0)}">${roundName(r,R)}</h4>`;
    by[r].forEach((game,slot)=>{
      if(game.bye)return;
      const x=X(r),y=Y(r,slot),center=y+cardHeight/2,winner=result(game)?.winner;
      const next=by[r+1]?.[Math.floor(slot/2)];
      const nextCenter=next?Y(r+1,Math.floor(slot/2))+cardHeight/2:center;
      const advanced=winner&&(next?[next.home,next.away].includes(winner):champ===winner);
      ln+=`<path${advanced?' class="bk-advanced"':''} d="${elbow(x+cardWidth,center,X(r+1),nextCenter)}"/>`;
      const action=matchAction(game),tag=action?'button':'div';
      tx+=`<${tag} class="bk-m${r===R?' bk-final':''}" style="${position(x,y)};height:${cardHeight}px"${action?` type="button" data-act="${action}" data-id="${esc(game.id)}"`:''}>
        ${matchHead(game,sh.num[r+'_'+slot])}
        ${matchRow(game,'home',winner)}${matchRow(game,'away',winner)}
        ${matchPlace(game)}
        ${game.status==='forfeit'?`<span class="vh">${esc(forfeitSummary(game))}</span>`:''}</${tag}>`;
    });
  }
  const champion=tName(champ),winnerTooLong=champ&&champion.split(/\s+/).some(word=>measure(word)*1.5>cardWidth-32);
  const championCard=`<div class="bk-c${champ?' w':''}"${champ?` style="${matchColors(champ)}"`:''}>${icon('trophy')}${champ?`<b>${crest(champ)}${esc(champion)}</b>`:`<span>Winner of Game ${sh.num[R+'_0']}</span>`}</div>`;
  tx+=`<h4 class="bk-h" style="${position(X(R+1),0)}">Champion</h4>
    <div class="bk-c-spot" style="${position(X(R+1),Y(R,0)+(cardHeight-champHeight)/2)};height:${champHeight}px">${championCard}</div>`;
  const byes=B-sh.n;
  const pending=!ps.some(g=>g.home||g.away);
  const seeding=leagueSeedOrder(S.leagues[lid],lgTeams(lid),lgGames(lid));
  const bracketMeta=[`${sh.n} teams`,multi?`seeds ${st}–${st+sh.n-1}`:'',byes?`${byes} first-round ${byes===1?'bye':'byes'}`:'',pending&&bracketPlan?'Teams are seeded after pool play':pending&&(!seeding.problem||withSetup)?'Awaiting seeding':''].filter(Boolean);
  const bracketAnchor=n=>`bracket-${lid}-${b.id}-${n}`;
  const rounds=by.slice(1).map((round,index)=>`<section><h4>${roundName(index+1,R)}</h4><ul>
    ${round.filter(g=>!g.bye).map(g=>{
      const number=sh.num[(index+1)+'_'+g.slot];
      const next=sh.num[(index+2)+'_'+Math.floor(g.slot/2)];
      const winner=result(g)?.winner;
      return `<li id="${esc(bracketAnchor(number))}" tabindex="-1">
        ${matchHead(g,number)}${matchRow(g,'home',winner)}${matchRow(g,'away',winner)}
        <div class="bracket-match-meta">${matchPlace(g)}${next?`<a class="bracket-next" href="#${esc(bracketAnchor(next))}" data-act="bracketJump" data-id="${esc(bracketAnchor(next))}">
          ${roundName(index+2,R)} · Game ${esc(next)} <span aria-hidden="true">→</span>
        </a>`:''}${matchButton(g,number)}</div>
        ${g.status==='forfeit'?`<span class="vh">${esc(forfeitSummary(g))}</span>`:''}
      </li>`;
    }).join('')}</ul></section>`).join('');
  const league=S.leagues[lid];
  const closed=league.tour?S.tours[league.tour]?.status==='complete':league.status==='complete';
  const started=ps.some(withGameRecords(S.incidents));
  const lineupLocked=withGameRecords(S.incidents);
  const canArrange=ps.length&&!seeding.problem&&!closed&&(league.tour?!pending&&ps.some(game=>!lineupLocked(game)&&['home','away'].some(side=>entrantSeed(game,side))):(!started||needsEntrant(ps))&&bracketTimesReady(lid,b));
  // Tell the director where these teams came from, and when a tie still needs their call.
  const filledFrom=!canArrange||!league.tour||league.noSeason||role()!=='admin'?'':sameLineup(bracketLineup(league,lgGames(lid).filter(g=>g.stage==='playoff')),seeding)?'Filled from pool standings':'Teams edited by you';
  const tieLeft=filledFrom.startsWith('Filled')&&seedOrder2(seeding.teams,lgGames(lid),tieOrder(S.tours[league.tour]),placesFor(S.tours[league.tour],league)).slice(0,league.brackets.reduce((sum,b)=>sum+(+b.teams||0),0)+1).some(row=>row.tied);
  return `<div class="card bracket-card${/silver/i.test(b.name)?' silver':''}${roundList||winnerTooLong?' bracket-list-only':''}"><div class="row sp"><h3 data-bracket-title="${esc(lid)}" tabindex="-1" style="margin:0">${icon('trophy')}${esc(multi?b.name:'Playoff bracket')}</h3>${role()==='admin'&&!withSetup&&!bracketPlan?`<span class="row">${canArrange?`<button class="btn sm" data-act="arrange" data-id="${lid}" data-b="${esc(b.id)}">${league.tour?'Edit teams':started?'Complete lineup':'Arrange teams'}</button>`:''}${canArrange&&league.tour?moreMenu([{act:'schedBracket',id:lid,icon:'games',label:'Edit game times',attrs:{'data-b':b.id}}],{name:`More actions for ${multi?b.name:'the bracket'}`}):
    `<button class="btn sm" data-act="schedBracket" data-id="${lid}" data-b="${esc(b.id)}">${closed?'View':'Edit'} game times</button>`}</span>`:''}${champ&&R>2?`<span class="bracket-champ-summary"><span class="pill hot">Champion</span> <b>${esc(champion)}</b></span>`:''}</div>
    <p class="muted">${bracketMeta.map(esc).join(' · ')}${pending&&seeding.problem&&!withSetup&&!bracketPlan?` · ${esc(seeding.problem)}`:''}${filledFrom&&!withSetup&&!bracketPlan?` · ${filledFrom}`:''}${league.tour&&role()==='admin'&&seedingHelp(rulesFor(S.tours[league.tour],league))?` ${infoTip(seedingHelp(rulesFor(S.tours[league.tour],league)),'How seeding works')}`:''}</p>${tieLeft&&!withSetup&&!bracketPlan?'<p class="bracket-tie">Some teams were still tied after every tiebreaker. Choose Edit teams to check them.</p>':''}
    <div class="scroll bracket-diagram"><div class="bk" style="width:${width}px;height:${H}px"><svg width="${width}" height="${H}" aria-hidden="true">${ln}</svg>${tx}</div></div>
    <div class="bracket-rounds">${rounds}<section><h4>Champion</h4>${championCard}</section></div></div>`;
}

/* ---------- views ---------- */
const V={};
/* A screen that redraws as a whole would close its fold-outs, so remember which ones are open. */
const folds=new Map();
document.addEventListener('toggle',event=>{const key=event.target.dataset?.fold;if(key)folds.set(key,event.target.open)},true);
const foldState=(key,open=false)=>` data-fold="${esc(key)}" data-keep-open${folds.get(key)??open?' open':''}`;
/* One line in a list of fold-outs: what it is, what it's set to now, and the controls inside. */
const foldRow=(key,title,now,body)=>`<details${foldState(key)}><summary><span><b>${title}</b><small>${now}</small></span></summary><div class="fold-body">${body}</div></details>`;
const workspaceHeading=title=>`<header class="gd-heading workspace-heading"><h1 tabindex="-1">${esc(title)}</h1></header>`;
function renderWorkspacePage(){
  render();
  scrollTo(0,0);
  $('#main h1')?.focus({preventScroll:true});
}
/* Opening a league, a team or a filtered list adds a history entry, so Back returns to where the person was. */
function goCampus(move){
  const from=JSON.stringify(currentView());
  saveCurrentView();
  move();
  gameRoute('',{push:JSON.stringify(currentView())!==from,view:currentView()});
  renderWorkspacePage();
}
/* The same few places for everyone, in the same order. Setup pages wait in the account menu, so the bar never needs a More. */
const atHome=document.querySelector('meta[name=quantatracker-place]')?.content==='home';
const PLACES={
  // A court unit at someone's house is for playing first.
  house:[['play','Quick play'],['games','Games'],['tours','Tournaments']],
  tour:[['home','Home'],['games','Games'],['tours','Tournaments'],['play','Quick play']],
  player:[['home','Home'],['schedule','Games'],['leagues','Leagues'],['team','My team'],['play','Quick play']],
  official:[['work','Home'],['schedule','Games'],['people','Players'],['play','Quick play']],
  admin:[['overview','Home'],['schedule','Games'],['manage','Leagues'],['people','People'],['play','Quick play']],
};
const placeIcons={Home:'home',Games:'court',Tournaments:'trophy',Leagues:'trophy','My team':'people',Players:'people',People:'people','Quick play':'rim'};
const leagueSpace=()=>!hosted&&md()==='im';
const places=()=>PLACES[atHome?'house':leagueSpace()?role():'tour'];
const gamesPlace=()=>places()[1][0];
function accountPages(){
  const R=role(),league=leagueSpace();
  return [
    ...(keepsSquads()?[['squads','My teams','people','Rosters, schedules and parents']]:familyTeams().length?[['season','Team schedule','list','Every game your players’ teams have']]:[]),
    ...(account?.children?.length?[['playerHistory','Player history','stats',account.children.length>1?'Every game your players have been in':'Every game your player has been in']]:[]),
    ...(hosted||!account||realDirector()?[]:R==='admin'?[...(league?[]:[['staff','Staff','people','Who can keep score and check people in']]),['wset','Settings','gear','Your organization, backups and samples']]:
      R==='official'&&!league&&viewAs?[['work','My games','whistle','Games you’re assigned to']]:[]),
  ];
}
/* A page inside another one keeps its parent lit, so it's always clear where you are. */
const placeOf=page=>page==='player'?person.place==='games'?gamesPlace():'tours':page==='import'?'tours':['games','schedule','standings','gameDay'].includes(page)?gamesPlace():page;
const pageOpens=page=>page==='player'?seesPlayer(person.team):page==='import'?role()==='admin'&&!leagueSpace():page==='join'?!hosted:page==='season'?keepsSquads()||scheduleTeams().length>0:page==='seasonUpload'?keepsSquads():places().some(([key])=>key===placeOf(page))&&(page!=='standings'||leagueSpace())||page==='tours'||accountPages().some(([key])=>key===page);

function pendingCampusInvites(){
  const joined=new Set(myTeams().map(team=>team.league));
  return arr('teams').filter(team=>!team.tour&&S.leagues[team.league]&&S.leagues[team.league].status!=='complete'&&
    !joined.has(team.league)&&team.invites?.includes(me));
}
function invitationList(invitations){
  const rows=invitations.map(team=>{
    const full=(team.members||[]).length>=(+sportOf(team.league).maxRoster||99);
    const action=full?'<span class="pill">Roster is full</span>':
      `<button class="pri sm" data-act="acceptInv" data-id="${team.id}">Join team<span class="vh"> ${esc(team.name)}</span></button>`;
    return `<li><span class="with-crest">${teamCrest(team.id)}<span><span class="who-name">${esc(team.name)}</span><span class="sub-line">${esc(lgName(team.league))} · Captain ${esc(nm(team.captain))}</span></span></span>
      <span class="row-end"><button class="ghost sm" data-act="declineInv" data-id="${team.id}">Decline<span class="vh"> ${esc(team.name)}</span></button>${action}</span></li>`;
  }).join('');
  return `<section class="card"><h2 id="campus-invites-title" tabindex="-1">Team invitations</h2><ul class="rows">${rows}</ul></section>`;
}

function soonLabel(when){
  const days=when?Math.round((Date.parse(when.slice(0,10))-Date.parse(today()))/864e5):-1;
  return days===0?'Today':days===1?'Tomorrow':days>1&&days<14?`In ${days} days`:'';
}
/* The one game that matters, on a stage lit in its two teams' colors. The page starts with it, edge to edge.
   `score` is a pair of numbers or empty, `note` is what the person has to do and `action` the one button. */
function bigGame({home,away,title,chip='',live=false,score,lost,when='',day='',detail='',note='',action=''}){
  const side=(id,i)=>({id,name:tName(id),note:teamNote(id),score:score?.[i],lost:lost===id});
  return `<section class="stage${live?' live':''}" style="${matchColors(home,away)}" aria-labelledby="stage-title">${stageMatch({home:side(home,0),away:side(away,1),state:chip,live,when,day})}
    <div class="stage-foot"><div><h2 id="stage-title">${title}</h2><p>${detail}</p></div>${note?`<p class="stage-note">${icon('check')}<span>${note}</span></p>`:''}${action}</div>
  </section>`;
}
// What a team has done so far, in a few characters: its record, and its pool in a tournament.
function teamNote(id){
  const team=S.teams[id];if(!team)return '';
  const row=(team.tour?rankTeams(lgTeams(team.league),lgGames(team.league)):standings(team.league)).find(entry=>entry.t.id===id),ties=row?.ti||0;
  return [row?.gp?`${row.w}–${row.l}${ties?`–${ties}`:''}`:'',team.pool&&!oneDivisionPool(team)?`Pool ${team.pool}`:''].filter(Boolean).join(' · ');
}
const oneDivisionPool=team=>new Set(lgTeams(team.league).map(entry=>entry.pool)).size<2;
const stageWhen=game=>game.when?{when:hm(game.when.slice(11)),day:[soonLabel(game.when)==='Today'||soonLabel(game.when)==='Tomorrow'?soonLabel(game.when):'',dayName(game.when.slice(0,10))].filter(Boolean).join(' · ')}:{when:'TBD',day:'Time to be set'};
function campusNextGame(game,first,{note='',action=''}={}){
  const second=first===game.home?game.away:game.home,live=game.status==='live';
  return bigGame({home:first,away:second,live,title:live?(showingSavedSchedule()?'In progress when last saved':'In progress'):'Next game',
    ...(live&&game.hs!=null?{score:first===game.home?[game.hs??0,game.as??0]:[game.as??0,game.hs??0],chip:showingSavedSchedule()?'Saved':'Live'}:stageWhen(game)),
    detail:[game.location||'Court TBD',lgName(game.league),game.stage==='playoff'?'Playoffs':''].filter(Boolean).map(esc).join(' · '),note,action});
}

function playerHome(){
  const teams=myTeams().filter(team=>!team.tour),ids=new Set(teams.map(team=>team.id));
  const games=arr('games').filter(game=>!game.tour&&(ids.has(game.home)||ids.has(game.away))).sort(byWhen);
  const upcoming=games.filter(game=>!done(game)&&game.status!=='live'&&game.when>=nowS());
  const recent=games.filter(done).reverse().slice(0,5);
  const next=games.find(game=>game.status==='live')||upcoming[0];
  const later=upcoming.filter(game=>game!==next).slice(0,5);
  const invitations=pendingCampusInvites(),suspension=suspOf(me);
  const nextLeague=next&&S.leagues[next.league],ready=nextLeague&&!suspension&&!playerSteps(nextLeague).length&&!waitWaiver(nextLeague);
  const note=!ready?'':next.checkins?.includes(me)?'You’re checked in.':nextLeague.requireCheckin?'You’re all set. Check in with the official when you arrive.':'You’re all set.';
  const requirements=[...new Set(teams.map(team=>team.league))].map(id=>{
    const league=S.leagues[id];
    const needsWaiver=hasWaiver(league)&&!signed(id,me),needsQuiz=quizOn(league)&&!passedQuiz(id,me);
    if(!needsWaiver&&!needsQuiz)return '';
    return `<div class="warn"><b>${needsWaiver?'Sign the waiver':'Pass the rules quiz'} for ${esc(lgName(id))} before you play</b>
      <button class="pri" data-act="catchUp" data-id="${id}">${needsWaiver?'Sign waiver':'Take quiz'}</button></div>`;
  }).join('');
  const teamCard=teams.length?block('My teams',`<ul class="rows card">${teams.map(team=>{
    const record=standings(team.league).find(row=>row.t.id===team.id);
    return `<li><button type="button" class="row-open" data-act="openTeam" data-id="${team.id}" aria-label="Open ${esc(team.name)}"></button>
      <span class="with-crest">${teamCrest(team.id)}<span><span class="who-name">${esc(team.name)}</span><span class="sub-line">${esc(lgName(team.league))}</span></span></span>
      <span class="row-end">${record?`<span class="num"><span aria-hidden="true">${record.w}–${record.l}${record.ti?`–${record.ti}`:''}</span><span class="vh">${plural(record.w,'win')}, ${plural(record.l,'loss','losses')}${record.ti?`, ${plural(record.ti,'tie')}`:''}</span></span>`:''}${goIcon()}</span></li>`;
  }).join('')}</ul>`):'';
  const cadence=next?campusNextGame(next,ids.has(next.home)?next.home:next.away,{note}):teams.length?`<section class="gd-panel"><h2>No upcoming game</h2><p>Your next game shows up here once it’s scheduled.</p></section>`:
    `<section class="gd-panel empty"><h2>Find a league</h2><p class="muted">Join a team or start your own while registration is open.</p><button class="pri" data-act="tab" data-id="leagues">Browse leagues</button></section>`;
  const history=later.length||recent.length?`<div class="campus-home-results">
    ${later.length?block(next?'After that':'Upcoming',gameList(later,'',{showOfficials:false})):''}
    ${recent.length?block('Recent results',gameList(recent,'',{showOfficials:false})):''}
  </div>`:'';
  return `<div class="gd-page campus-home" data-campus-home="${esc(me)}"><div class="gd-heading"><h1 tabindex="-1">Home</h1></div><div class="gd-game">
    ${invitations.length?invitationList(invitations):''}
    ${requirements}${suspension?`<div class="alert"><b>${esc(suspText(me))}.</b> Contact the league office before you check in.</div>`:''}
    ${cadence}${teamCard||history?`<div class="campus-home-details">${teamCard}${history}</div>`:''}
  </div></div>`;
}
V.home=()=>leagueSpace()?playerHome():eventHome();

/* What someone still has to do before they can play in a league. Finished steps don't need a label. */
function playerSteps(league){
  return [
    hasWaiver(league)&&!signed(league.id,me)?'sign the waiver':'',
    quizOn(league)&&!passedQuiz(league.id,me)?'pass the rules quiz':'',
  ].filter(Boolean);
}
/* One row per league: what it's called, where registration stands and the one thing to do. The rest is in its menu. */
function leagueEntry(l){
  const teams=lgTeams(l.id),mine=teams.find(team=>(team.members||[]).includes(me)),max=+S.sports[l.sport]?.maxRoster||99;
  const registration=regState(l),full=l.maxTeams&&teams.length>=+l.maxTeams,listed=Boolean(S.fa[l.id+'_'+me]);
  const closed=registration==='soon'?`Opens ${fmtDate(l.regOpen)}`:registration!=='open'?'New teams closed':full?'League full':'';
  const steps=mine?playerSteps(l):[];
  const facts=mine?[`You’re on ${mine.name}`]:[l.maxTeams?`${teams.length} of ${l.maxTeams} teams`:plural(teams.length,'team'),
    registration!=='closed'&&l.regDeadline?`Register by ${fmtDate(l.regDeadline)}`:'',listed?'You’re on the free agent list':''].filter(Boolean);
  const alert=waitWaiver(l)?'You can join once the waiver is posted.':steps.length?`Before you play: ${steps.join(' and ')}.`:'';
  const freeAgent={act:'fa',id:l.id,icon:'user',label:listed?'Leave the free agent list':'Join as a free agent'};
  const main=mine?'':!closed?`<button class="btn" data-act="newTeam" data-id="${l.id}">Create a team<span class="vh"> in ${esc(l.name)}</span></button>`:
    listed?'':`<button class="btn" data-act="fa" data-id="${l.id}">Join as a free agent<span class="vh"> in ${esc(l.name)}</span></button>`;
  const more=moreMenu([{act:'leagueInfo',id:l.id,icon:'list',label:'League details'},!mine&&(listed||!closed)&&freeAgent],{name:`More about ${l.name}`,look:'ghost'});
  const teamRow=team=>{
    const invited=team.invites?.includes(me),pending=team.requests?.includes(me),direct=invited||team.visibility==='public';
    const slot=slotOf(team),count=(team.members||[]).length;
    const action=direct?`<button class="btn sm" data-act="joinTeam" data-id="${team.id}">Join<span class="vh"> ${esc(team.name)}</span></button>`:
      pending?`<button class="ghost sm" data-act="cancelReq" data-id="${team.id}">Cancel<span class="vh"> request to join ${esc(team.name)}</span></button><span id="campus-request-${esc(team.id)}" class="pill" tabindex="-1">Request sent</span>`:
      `<button class="btn sm" data-act="reqTeam" data-id="${team.id}">Ask to join<span class="vh"> ${esc(team.name)}</span></button>`;
    return `<li><span class="with-crest">${teamCrest(team.id)}<span><span class="who-name">${esc(team.name)}</span><span class="sub-line">${[`${count} of ${max} players`,invited?'You’re invited':direct?'Anyone can join':'',slot?slotLabel(slot):''].filter(Boolean).map(esc).join(' · ')}</span></span></span>
      <span class="row-end">${action}</span></li>`;
  };
  // A team that is waiting on someone stays in view. The others fold away.
  const joinable=mine?[]:teams.filter(team=>(team.members||[]).length<max),waiting=team=>team.invites?.includes(me)||team.requests?.includes(me);
  const active=joinable.filter(waiting),others=joinable.filter(team=>!waiting(team));
  return `<li class="league-entry" data-row="${esc(l.id)}">
    <div class="league-line">${mine?`<button type="button" class="row-open" data-act="openTeam" data-id="${mine.id}" aria-label="Open ${esc(mine.name)}"></button>`:''}
      <div${mine?` class="with-crest">${teamCrest(mine.id)}<div`:''}><div class="league-name"><h3>${esc(l.name)}</h3><span class="pill">${esc(closed&&!mine?closed:STAT[stage(l)]||'')}</span></div><span class="sub-line">${facts.map(esc).join(' · ')}</span>${alert?`<span class="needs">${esc(alert)}</span>`:''}</div>${mine?'</div>':''}
      <span class="row league-actions">${main}${more}${mine?goIcon():''}</span></div>
    ${active.length?`<ul class="rows">${active.map(teamRow).join('')}</ul>`:''}
    ${others.length?`<details class="league-more" data-keep-open><summary>${plural(others.length,'team')} you can join</summary><ul class="rows">${others.map(teamRow).join('')}</ul></details>`:''}
  </li>`;
}
V.leagues=()=>{
  const ls=arr('leagues').filter(l=>l.status!=='complete');
  const title=`<div class="gd-heading" data-campus-leagues="${esc(me)}"><h1 tabindex="-1">Leagues</h1></div>`;
  if(!ls.length)return `${title}<div class="card empty"><h2>No leagues yet</h2><p class="muted">The league office hasn’t opened any leagues. Check back soon.</p></div>`;
  // Leagues that are taking teams come first.
  const rank=league=>({open:0,soon:1}[regState(league)]??2);
  const bySport=new Map();
  ls.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name)).forEach(l=>bySport.set(l.sport,[...(bySport.get(l.sport)||[]),l]));
  return title+[...bySport].map(([sid,leagues])=>{
    const sport=S.sports[sid]||{};
    return `<section class="sport-group"><h2>${esc(sport.name||'Sport')}${sport.rules?infoTip(esc(sport.rules),`${esc(sport.name||'Sport')} rule highlights`):''}</h2>${rulesDocHTML(sport)}
      <ul class="card league-entries">${leagues.map(leagueEntry).join('')}</ul></section>`;
  }).join('');
};

V.team=()=>{
  const mt=myTeams();
  if(!mt.length)return workspaceHeading('My team')+`<div class="card empty"><h2>No team yet</h2><p class="muted">Join a team or start one while registration is open.</p><button class="pri" data-act="tab" data-id="leagues">Browse leagues</button></div>`;
  if(!mt.find(t=>t.id===ctx.team))ctx.team=mt[0].id;
  const t=S.teams[ctx.team],captain=t.captain===me,sp=sportOf(t.league),max=+sp.maxRoster||99,min=+sp.minRoster||0,members=t.members||[];
  const games=lgGames(t.league).filter(g=>g.home===t.id||g.away===t.id),record=standings(t.league).find(x=>x.t.id===t.id),slot=slotOf(t);
  const agents=arr('fa').filter(f=>f.league===t.league&&!campusInviteProblem(t,f.player));
  const problemsOf=player=>[suspOf(player)?'Suspended':'',!signed(t.league,player)?'No waiver':'',!passedQuiz(t.league,player)?'Quiz not passed':''].filter(Boolean);
  const roster=members.map(player=>{
    const problems=problemsOf(player).map(text=>`<span class="pill bad">${text}</span>`).join('');
    const open=captain&&player!==me;
    return `<li>${open?`<button type="button" class="row-open" data-act="member" data-id="${t.id}" data-p="${esc(player)}" aria-label="Manage ${esc(nm(player))}"></button>`:''}
      <span class="who-name">${esc(nm(player))}${player===me?' <span class="muted">(you)</span>':''}</span>
      <span class="row-end">${problems}${player===t.captain?'<span class="pill">Captain</span>':''}${open?goIcon():''}</span></li>`;
  }).join('')+(t.invites||[]).map(player=>`<li><span><span class="who-name">${esc(nm(player))}</span><span class="sub-line">Invited, not joined yet</span></span>
      ${captain?`<span class="row-end"><button class="ghost sm" data-act="uninvite" data-id="${t.id}" data-p="${esc(player)}">Cancel invite<span class="vh"> for ${esc(nm(player))}</span></button></span>`:''}</li>`).join('');
  const requests=captain&&(t.requests||[]).length?`<section class="card"><h2>Join requests</h2><ul class="rows">${t.requests.map(p=>`<li><span class="who-name">${esc(nm(p))}</span>
      <span class="row-end"><button class="ghost sm" data-act="deny" data-id="${t.id}" data-p="${esc(p)}">Decline<span class="vh"> ${esc(nm(p))}</span></button><button class="pri sm" data-act="approve" data-id="${t.id}" data-p="${esc(p)}">Approve<span class="vh"> ${esc(nm(p))}</span></button></span></li>`).join('')}</ul></section>`:'';
  const freeAgents=captain&&agents.length?`<section class="card"><h2>Free agents</h2><ul class="rows">${agents.map(f=>`<li><span><span class="who-name">${esc(nm(f.player))}</span>${f.note?`<span class="sub-line">${esc(f.note)}</span>`:''}</span>
      <span class="row-end"><button class="btn sm" data-act="invFA" data-id="${t.id}" data-p="${esc(f.player)}">Invite<span class="vh"> ${esc(nm(f.player))}</span></button></span></li>`).join('')}</ul></section>`:'';
  const side=requests+freeAgents;
  const leave={act:'leaveTeam',id:t.id,icon:'close',danger:true,label:captain&&members.length<=1?'Delete team':'Leave team'};
  const recordText=record?`${plural(record.w,'win')}, ${plural(record.l,'loss','losses')}${record.ti?`, ${plural(record.ti,'tie')}`:''}`:'No games yet';
  return `${mt.length>1?`<div class="seg" role="group" aria-label="Your teams">${mt.map(x=>`<button type="button" data-act="openTeam" data-id="${x.id}" aria-pressed="${x.id===t.id}">${esc(x.name)}</button>`).join('')}</div>`:''}
  <header class="campus-team-head team-band" style="${matchColors(t.id)}" data-campus-team="${esc(t.id)}">${arenaMark(t.id)}<div class="with-crest">${teamCrest(t.id)}<div><h1 id="campus-team-title" tabindex="-1">${esc(t.name)}</h1>
      <p class="muted">${esc(lgName(t.league)).replaceAll(' · ','&nbsp;· ')}${slot?`&nbsp;· ${DAYL[slot.day]} at ${esc(slot.times.map(t12).join(' or '))} ${+slot.times.at(-1).split(':')[0]<12?'AM':'PM'}`:''}&nbsp;· ${t.visibility==='public'?'Anyone can join':'Invite only'}</p></div></div>
    <strong class="team-record"><span aria-hidden="true">${record?`${record.w}–${record.l}${record.ti?'–'+record.ti:''}`:'0–0'}</span><span class="vh">${recordText}</span></strong>
    ${captain?`<div class="row team-actions"><button class="pri" data-act="invite" data-id="${t.id}">Invite players</button>${moreMenu([{act:'editTeam',id:t.id,icon:'gear',label:'Team settings'},'-',leave],{name:'More team actions'})}</div>`:''}</header>
  ${members.length<min?`<div class="warn"><div><b>${plural(min-members.length,'more player','more players')} needed</b><span class="muted">Teams need ${min} registered players${S.leagues[t.league]?.requireCheckin?' before the first game':''}.</span></div></div>`:''}
  <div class="team-columns${side?' has-side':''}"><section class="card"><div class="card-head"><h2>Roster<span class="count">${members.length} of ${max}</span></h2>${captain?'':moreMenu([leave],{name:'More team actions',look:'ghost sm'})}</div><ul class="rows">${roster}</ul></section>
  ${side?`<div class="team-side">${side}</div>`:''}
  ${block('Schedule',gameList(games,'No games scheduled yet.',{showLeague:false}),'','team-games-card')}</div>`;
};

/* Schedule and Standings are two views of the same games. */
const leagueGamesHead=(view,add='')=>`<header class="gd-heading workspace-heading games-heading"><h1 id="campus-schedule-title" tabindex="-1">Games</h1>
  <div class="seg" role="group" aria-label="Show">${[['schedule','Schedule'],['standings','Standings']].map(([id,label])=>`<button type="button" data-act="tab" data-id="${id}" aria-pressed="${id===view}">${label}</button>`).join('')}</div>${add}</header>`;
V.schedule=()=>{
  const heading=(add='')=>leagueGamesHead('schedule',add);
  const ls=arr('leagues');
  if(!ls.length)return heading()+`<div class="card empty"><h2>No leagues yet</h2><p class="muted">Games appear here once a league has a schedule.</p></div>`;
  const R=role(),staff=R!=='player';
  if(!staff&&ctx.league==='*')ctx.league='';
  if(!ctx.league&&!staff&&myTeams()[0])ctx.league=myTeams()[0].league;
  const picker=leaguePicker(ls,staff),mine=myTeams().map(t=>t.id),filter=staff?(ctx.sf||'all'):'all';
  let games=ctx.league==='*'?arr('games').sort(byWhen):lgGames(ctx.league);
  if(!staff&&ctx.mine)games=games.filter(g=>mine.includes(g.home)||mine.includes(g.away));
  if(filter==='late')games=games.filter(g=>!done(g)&&g.when&&g.when<nowS()&&g.home&&g.away);
  if(filter==='unstaffed')games=games.filter(g=>!done(g)&&g.home&&g.away&&!(g.officials||[]).length&&(g.when||'')>=today());
  const upcoming=games.filter(g=>!done(g)),results=games.filter(done).reverse();
  const empty={late:'Every past game has a result.',unstaffed:'Every upcoming game has an official.'}[filter]||(!staff&&ctx.mine?'No upcoming games for your team.':'No upcoming games.');
  const upcomingTitle={late:'Waiting on a result',unstaffed:'No official yet'}[filter]||'Upcoming';
  const addGame=R==='admin'&&ctx.league!=='*'&&S.leagues[ctx.league]?.status!=='complete'?`<button class="btn" data-act="addGame" data-id="${ctx.league}">${icon('plus')}Add a game</button>`:'';
  const shows=[['all','All games'],['late','Needs a result'],['unstaffed','No official']],options={showLeague:ctx.league==='*'};
  const show=staff?moreMenu(shows.map(([key,label])=>({act:'sf',id:key,label,on:key===filter})),
    {label:shows.find(([key])=>key===filter)[1],name:'Show games',look:'btn menu-field',iconName:'',id:'campus-show'}):
    `<label class="check"><input type="checkbox" id="campus-mine" data-ctl="mine"${ctx.mine?' checked':''}> My games only</label>`;
  return `${heading(addGame)}<div class="page-tools">${picker}${show}</div>
  ${block(upcomingTitle+(upcoming.length?`<span class="count">${upcoming.length}</span>`:''),gameList(upcoming,empty,options))}${filter!=='all'?'':results.length?
    `<details class="block"${foldState('results',!upcoming.length)}><summary><h2>Results<span class="count">${results.length}</span></h2></summary>${gameList(results,'',options)}</details>`:
    '<section class="card"><h2>Results</h2><p class="muted">No results yet.</p></section>'}`;
};

V.standings=()=>{
  const title=leagueGamesHead('standings'),ls=arr('leagues');
  if(!ls.length)return title+`<div class="card empty"><h2>No leagues yet</h2><p class="muted">Standings appear here once a league has teams.</p></div>`;
  if((!ctx.league||ctx.league==='*')&&myTeams()[0])ctx.league=myTeams()[0].league;
  const picker=leaguePicker(ls),league=S.leagues[ctx.league];
  if(league.noSeason)return `${title}<div class="page-tools">${picker}</div>${bracket(ctx.league)||`<div class="card empty"><h2>No bracket yet</h2><p class="muted">This league goes straight to playoffs. The bracket shows here once it’s set up.</p></div>`}`;
  const minimum=league.minSport&&!league.noPlayoffs?infoTip(`Teams need a sportsmanship average of ${esc(league.minSport)} or higher to make playoffs. Officials rate each team from 1 to 5 after every game.`,'About sportsmanship'):'';
  return `${title}<div class="page-tools">${picker}</div><section class="card"><div class="card-head"><h2>${esc({registration:'Preseason',season:'Regular season',playoffs:'Regular season',complete:'Final standings'}[stage(league)])}${minimum}</h2></div>${standTable(ctx.league)}</section>${bracket(ctx.league)}`;
};

V.work=()=>{
  const games=arr('games').sort(byWhen),now=nowS();
  const assigned=games.filter(game=>!done(game)&&game.officials?.includes(me));
  const live=assigned.filter(game=>game.status==='live');
  const needs=assigned.filter(game=>game.status!=='live'&&game.when&&game.when<now);
  const upcoming=assigned.filter(game=>game.status!=='live'&&game.when>=now);
  const unstaffed=games.filter(game=>unstaffedLeagueGame(game)&&game.when>=today()&&S.leagues[game.league]?.status!=='complete');
  const resultTime=game=>Date.parse(game.resultAt||game.updated||game.when||'')||0;
  const recent=games.filter(game=>done(game)&&(game.resultBy===me||game.officials?.includes(me)))
    .sort((a,b)=>resultTime(b)-resultTime(a)).slice(0,3);
  // The game that comes next is the big one. A missing result comes before it.
  const next=live[0]||upcoming[0],rest=game=>game!==next;
  const panel=([heading,fixtures])=>fixtures.length?block(heading,gameList(fixtures,'',{showOfficials:false,openResult:fixtures===recent})):'';
  const band=next?campusNextGame(next,next.home,{action:`<button type="button" class="btn" data-act="sheet" data-id="${next.id}">Open game sheet</button>`}):'';
  const later=[['In progress',live.filter(rest)],['Upcoming',upcoming.filter(rest)],['Open games',unstaffed.slice(0,25)],['Recent results',recent]].map(panel).join('');
  return `<div class="gd-page official-work" data-official-work="${esc(me)}">
    <div class="gd-heading"><h1 id="official-work-title" tabindex="-1">${tab===places()[0][0]?'Home':'My games'}</h1></div><div class="gd-game">
    ${panel(['Needs a result',needs])}${band}${later||band||needs.length?later:
      `<section class="gd-panel empty"><h2>No games to officiate</h2><p class="muted">Games you’re assigned to, and games that still need an official, show up here.</p></section>`}
    </div></div>`;
};

function allPlayers(){const s=new Set(Object.keys(S.people));arr('teams').forEach(t=>(t.members||[]).forEach(m=>s.add(m)));arr('incidents').forEach(x=>s.add(x.player));return [...s].filter(Boolean)}
V.history=()=>{
  const query=ctx.q.trim().toLowerCase(),matches=allPlayers().filter(p=>nm(p).toLowerCase().includes(query)).sort((a,b)=>Number(suspOf(b)>0)-Number(suspOf(a)>0)||nm(a).localeCompare(nm(b)));
  const incidents=arr('incidents'),teams=arr('teams');
  const rows=matches.slice(0,200).map(player=>{
    const record=incidents.filter(incident=>incident.player===player),count=type=>record.filter(incident=>incident.type===type).length;
    const technicals=count('technical'),ejections=count('ejection');
    const own=teams.filter(team=>(team.members||[]).includes(player));
    const detail=[own.map(team=>team.name).join(', ')||'No team',
      technicals?plural(technicals,'technical'):'',ejections?plural(ejections,'ejection'):''].filter(Boolean);
    return `<li><button type="button" class="row-open" data-act="player" data-p="${esc(player)}" aria-label="Record for ${esc(nm(player))}"></button>
      <span class="with-crest">${crest(own[0]?.id,own[0]?.name||'No team')}<span><span class="who-name">${esc(nm(player))}</span><span class="sub-line">${detail.map(esc).join(' · ')}</span></span></span>
      <span class="row-end">${suspOf(player)?'<span class="pill bad">Suspended</span>':''}${goIcon()}</span></li>`;
  }).join('');
  return `<section class="card"><div class="people-search"><input id="q" type="search" data-ctl="q" value="${esc(ctx.q)}" placeholder="Find a player" aria-label="Find a player" autocomplete="off">
    <span class="muted" role="status">${matches.length>200?`Showing 200 of ${matches.length} players. Search to narrow the list.`:matches.length?plural(matches.length,'player'):`No players match “${esc(ctx.q.trim())}”.`}</span></div>
    ${rows?`<ul class="rows people-rows">${rows}</ul>`:''}</section>`;
};

function stage(L){if(L.status==='complete')return 'complete';const gs=lgGames(L.id);if(gs.some(g=>g.stage==='playoff'&&(g.home||g.away)))return 'playoffs';if(gs.some(g=>g.stage!=='playoff'))return 'season';return 'registration'}
function progress(L){const order=['registration','season','playoffs','complete'],ci=order.indexOf(stage(L)),N=lgTeams(L.id).length;
  const cap=+L.maxTeams||(L.slots||[]).reduce((n,x)=>n+(+x.cap||0),0)||0,reg=lgGames(L.id).filter(g=>g.stage!=='playoff'),rd=reg.filter(done).length;
  const bs=bracketsOf(L.id),pt=bs.reduce((n,b)=>n+Math.max(1,(+b.teams||2)-1),0),pd=lgGames(L.id).filter(g=>g.stage==='playoff'&&done(g)).length,pc=(a,b)=>b?Math.min(100,Math.round(a/b*100)):0;
  return [{k:'registration',p:ci>0?100:pc(N,cap),sub:cap?`${N} of ${cap} team spots`:`${N} team${N===1?'':'s'} signed up`},
    L.noSeason?{k:'season',p:0,sub:'No regular season',skip:1}:{k:'season',p:ci>1?100:pc(rd,reg.length),sub:reg.length?`${rd} of ${reg.length} games`:'Not scheduled yet'},
    L.noPlayoffs?{k:'playoffs',p:0,sub:'No playoffs',skip:1}:{k:'playoffs',p:ci>2?100:pc(pd,pt),sub:bs.length?`${pd} of ${pt} games`:'Not set up yet'},
    {k:'complete',p:ci===3?100:0,sub:ci===3?'Season wrapped':''}].map((x,i)=>({...x,cls:x.skip?'skip':i<ci?'past':i===ci?'on':''}))}
const stepsHTML=(L,sm)=>`<div class="steps${sm?' sm':''}" aria-label="League progress">${progress(L).map(x=>`<div class="st ${x.cls}"><div class="pbar" role="progressbar" aria-valuenow="${x.p}" aria-valuemin="0" aria-valuemax="100" aria-label="${STAT[x.k]}"><i style="width:${x.p}%"></i></div><b>${STAT[x.k]}</b>${sm?'':`<small>${esc(x.sub)}</small>`}</div>`).join('')}</div>`;
function warnings(L){if(L.status==='complete')return [];const out=[];
  if(waitWaiver(L))out.push(L.requireCheckin?{t:'Upload the waiver before the first game',s:'Check-in is on, so no one can be checked in to play until the waiver is posted and signed.',a:'addWaiver',l:'Add waiver'}:{t:'Upload the waiver before games start',s:'Check-in is off, so players could play without ever signing it.',a:'addWaiver',l:'Add waiver'});
  else if(hasWaiver(L)&&!L.requireCheckin){const n=lgTeams(L.id).flatMap(t=>t.members||[]).filter(p=>!signed(L.id,p)).length;if(n)out.push({t:`${n} rostered player${n>1?'s haven\u2019t':' hasn\u2019t'} signed the waiver`,s:'Check-in is off, so nothing stops them from playing. Follow up with them or turn on check-in.',a:'ltab',tab:'teams',l:'View teams'})}
  return out}
function nextStep(L){const ts=lgTeams(L.id),N=ts.length,reg=lgGames(L.id).filter(g=>g.stage!=='playoff'),bs=bracketsOf(L.id);
  if(L.status==='complete'){const c=L.noPlayoffs?[standings(L.id)[0]?.t.name].filter(Boolean):bs.map(b=>champOf(L.id,b.id)).filter(Boolean).map(tName);return{t:'Season complete',s:c.length?'Champion'+(c.length>1?'s':'')+': '+c.join(', '):''}}
  if(bs.length&&bs.every(b=>champOf(L.id,b.id)))return{t:'Every bracket has a champion',s:'Close out the season to mark it complete.',a:'complete',l:'Mark season complete'};
  if(!reg.length){
    if(N<2&&L.allowTeams&&regState(L)==='soon')return{t:`Registration opens ${fmtDate(L.regOpen)}`,s:'Players can see the league now and create teams starting that day.'};
    if(N<2&&regState(L)==='closed')return{t:'Team registration is closed',a:'toggleReg',l:leagueRegistrationAction(L)};
    if(N<2)return{t:'Waiting for teams',s:`At least two teams are needed to schedule games.${L.regDeadline?' Registration closes '+fmtDate(L.regDeadline)+'.':''}`};
    if(!L.noSeason)return{t:`${N} teams are in. Build the schedule`,s:L.allowTeams?'Generating the schedule also closes registration.':'Creates the regular season for every team.',a:'genRR',l:'Generate schedule'}}
  const left=reg.filter(g=>!done(g)).length;
  if(L.noPlayoffs)return left?{t:`Regular season · ${left} game${left===1?'':'s'} left`,s:'No playoffs in this league. The season ends after the last game.'}:{t:'Regular season finished',s:`Regular-season champion: ${standings(L.id)[0]?.t.name||'none yet'}. Close out the season.`,a:'complete',l:'Mark season complete'};
  if(L.noSeason){if(!bs.length)return{t:`${N} teams are in. Set up the bracket`,s:'Choose how many teams go in, then set the game times.',a:'ltab',tab:'post',l:'Set up bracket'};
    const un=bs.find(b=>!bracketTimesReady(L.id,b));if(un)return{t:`Set game times for ${un.name}`,s:'Teams can see when and where they play before the draw.',a:'schedBracket',b:un.id,l:'Set game times'};
    if(!bs.every(b=>bGames(L.id,b.id).some(g=>g.home||g.away)))return{t:'Draw the bracket',s:'Teams are placed in random order. You can rearrange them after.',a:'seedAll',l:'Draw bracket'}}
  if(!bs.length)return{t:'Plan the postseason',s:`${left} regular-season game${left===1?'':'s'} left. Pick a playoff format now so teams know what’s at stake.`,a:'ltab',tab:'post',l:'Set up postseason'};
  const seeded=bs.every(b=>bGames(L.id,b.id).some(g=>g.home||g.away));
  if(!seeded&&!left){
    const eligible=leagueSeedOrder(L,ts,reg).teams.length;
    const places=bs.reduce((sum,b)=>sum+(+b.teams||0),0);
    if(eligible<places)return {t:`${eligible} eligible ${eligible===1?'team':'teams'} for ${places} playoff places`,s:'Review sportsmanship ratings or reduce the bracket size.',a:'ltab',tab:'post',l:'View postseason'};
  }
  const un=bs.find(b=>!bracketTimesReady(L.id,b));if(un)return{t:un.name==='Playoffs'?'Set playoff game times':`Set game times for ${un.name}`,s:'Teams can see playoff dates before they qualify.',a:'schedBracket',b:un.id,l:'Set game times'};
  if(!seeded){
    if(left)return {t:`Regular season · ${left} game${left===1?'':'s'} left`,s:'Seed the playoffs once the last results are in.'};
    return {t:'Regular season finished',s:'Seed the brackets from the final standings.',a:'seedAll',l:'Seed playoffs'};
  }
  const pl=bs.flatMap(b=>bGames(L.id,b.id)).filter(g=>!done(g)).length;return{t:`Playoffs · ${pl} game${pl===1?'':'s'} left`,s:'Winners move on automatically as results come in.',a:'ltab',tab:'post',l:'View brackets'}}
const stepBtn=(n,id,cls='pri')=>n.a?`<button class="${cls}" data-act="${n.a}" data-id="${id}"${n.b!=null?` data-b="${esc(n.b)}"`:''}${n.tab?` data-tab="${n.tab}"`:''}${n.f?` data-f="${n.f}"`:''}${n.state?` data-state="${n.state}"`:''}>${esc(n.l)}</button>`:'';
/* A league is a card: its name, its sport, size and season, then who plays in it and its stage. What happens next is on Home and on the league's page. */
function leagueRow(l){
  const season=seasonLabel(l),details=[S.sports[l.sport]?.name,plural(lgTeams(l.id).length,'team'),season].filter(Boolean);
  const teams=lgTeams(l.id);
  return `<li class="league-card"><button type="button" class="row-open" data-act="openL" data-id="${l.id}" aria-label="Open ${esc(l.name)}"></button>
    <b class="who-name">${esc(l.name)}</b><span class="sub-line">${details.map(esc).join(' · ')}</span>
    <span class="league-card-foot"><span class="crest-stack" aria-hidden="true">${teams.slice(0,6).map(team=>teamCrest(team.id)).join('')}${teams.length>6?`<small>+${teams.length-6}</small>`:''}</span>
      ${l.sample&&!season.toLowerCase().includes('sample')?'<span class="pill">Sample</span>':''}<span class="pill">${STAT[stage(l)]}</span></span></li>`;
}
const leagueRows=ls=>`<ul class="league-cards">${ls.map(leagueRow).join('')}</ul>`;
V.overview=()=>{
  const ls=arr('leagues').sort((a,b)=>(a.sample?1:0)-(b.sample?1:0)||a.name.localeCompare(b.name));
  const heading=`<div class="gd-heading"><h1 tabindex="-1">Home</h1>${wzDraft?'':`<button class="${ls.length?'btn':'pri'}" data-act="setup">${icon('plus')}New league</button>`}</div>`;
  if(!ls.length)return `<div class="gd-page campus-overview">${heading}<div class="gd-game">${draftCard()}<section class="gd-panel empty"><h2>No leagues yet</h2>
    <p class="muted">Start your first league, or look around with a sample season.</p><button class="btn" data-act="demo">${sampleL().length?'Show sample season':'Load sample season'}</button></section></div></div>`;
  const games=arr('games'),late=games.filter(g=>!done(g)&&g.when&&g.when<nowS()&&g.home&&g.away);
  const unstaffed=games.filter(g=>!done(g)&&g.home&&g.away&&!(g.officials||[]).length&&(g.when||'')>=today()&&(g.when||'')<addDays(today(),14));
  const served=arr('incidents').filter(x=>isSusp(x)&&!suspLeft(x));
  const items=[];
  const add=(title,detail,step,id)=>items.push({title,detail,name:title,where:detail,button:cls=>stepBtn(step,id,cls)});
  if(late.length)add(`${plural(late.length,'game needs','games need')} a result`,'Played, but no score entered.',{a:'goSched',l:'Enter results'},'late');
  if(unstaffed.length)add(`${plural(unstaffed.length,'game has','games have')} no official`,'In the next two weeks.',{a:'goSched',l:'Assign officials'},'unstaffed');
  if(served.length)add(`${plural(served.length,'suspension is','suspensions are')} fully served`,'These players are waiting to be cleared.',{a:'goPeople',l:'Review'},'susp');
  ls.forEach(l=>warnings(l).forEach(x=>add(x.t,`${l.name} · ${x.s}`,x,l.id)));
  ls.forEach(l=>{const n=nextStep(l);if(n.a&&n.a!=='ltab')items.push({title:n.t,detail:[l.name,n.s].filter(Boolean).join(' · '),name:l.name,where:n.t,button:cls=>stepBtn(n,l.id,cls)})});
  // One thing to press. The rest waits in a list below it.
  const [first,...rest]=items,upNext=games.filter(g=>g.status==='scheduled'&&g.when>=nowS()&&g.home&&g.away).sort(byWhen)[0];
  const band=`<section class="campus-next-game home-first" aria-labelledby="home-first">
    <div><h2 id="home-first">${first?'Needs you first':'All caught up'}</h2><b>${esc(first?first.title:'Nothing needs you right now')}</b>
      <p class="next-detail">${esc(first?first.detail:upNext?`Next game: ${fmtWhen(upNext.when)}.`:'New tasks show up here.')}</p></div>${first?first.button('btn'):icon('check')}</section>`;
  const row=x=>`<li><span><span class="who-name">${esc(x.name)}</span><span class="sub-line">${esc(x.where)}</span></span><span class="row-end">${x.button('btn sm')}</span></li>`;
  return `<div class="gd-page campus-overview" data-campus-overview="${esc(me)}">${heading}<div class="gd-game">${draftCard()}${band}
    ${rest.length?block(`Also waiting<span class="count">${rest.length}</span>`,`<div class="card list-card"><ul class="rows">${rest.slice(0,4).map(row).join('')}</ul>${
      rest.length>4?`<details data-keep-open><summary>Show ${rest.length-4} more</summary><ul class="rows">${rest.slice(4).map(row).join('')}</ul></details>`:''}</div>`):''}
    ${block('Leagues',leagueRows(ls))}
  </div></div>`;
};

const sportFacts=s=>[`Rosters ${s.minRoster} to ${s.maxRoster} players`,`Forfeit with fewer than ${s.minToPlay||'?'}`,
  `Ejection is a ${s.ejectionGames||0}-game suspension`,`Ties ${s.allowTies?'allowed':'not allowed'}`];
const sportRules=s=>`<p class="muted">${sportFacts(s).map(esc).join(' · ')}</p>${s.rules?`<p class="rules-text">${esc(s.rules)}</p>`:''}${rulesDocHTML(s)}`;
const sportActions=(s,remove=false)=>`<span class="row"><button class="btn" data-act="editSport" data-id="${s.id}">Edit<span class="vh"> ${esc(s.name)} rules</span></button>${moreMenu([
  {act:'uploadRules',id:s.id,icon:'share',label:s.rulesFile?'Replace rules document':'Upload rules document'},'-',
  s.rulesFile&&{act:'removeRules',id:s.id,icon:'close',label:'Remove document',danger:true},
  remove&&{act:'delSport',id:s.id,icon:'close',label:'Delete sport',danger:true}],{name:`More actions for ${s.name}`,look:'ghost'})}</span>`;
V.sports=()=>`<header class="gd-heading workspace-heading"><h1 tabindex="-1">Sports and rules</h1><button class="pri" data-act="newSport">${icon('plus')}New sport</button></header>${arr('sports').sort((a,b)=>a.name.localeCompare(b.name)).map(s=>{
  const used=arr('leagues').filter(l=>l.sport===s.id).length;
  return `<section class="card"><div class="card-head"><h2>${esc(s.name)}<span class="count">${plural(used,'league')}</span></h2>${sportActions(s,!used)}</div>${sportRules(s)}</section>`;
}).join('')||'<div class="card empty"><h2>No sports yet</h2><p class="muted">Add a sport to set its roster sizes and rules. Every league of that sport shares them.</p></div>'}`;

const backTo=(act,label)=>`<button type="button" class="back" data-act="${act}" data-id="">${icon('right')}${label}</button>`;
V.manage=()=>{
  if(ctx.lv==='sports')return `<div class="league-heading">${backTo('lv','All leagues')}</div>${V.sports()}`;
  const L=S.leagues[ctx.lp];if(L&&!(L.sample&&ctx.showSample===false))return leaguePage(L);
  const ls=arr('leagues').sort((a,b)=>(a.sample?1:0)-(b.sample?1:0)||a.name.localeCompare(b.name));
  return `<header class="gd-heading workspace-heading"><h1 tabindex="-1">Leagues</h1><div class="row">${wzDraft?'':`<button class="pri" data-act="setup">${icon('plus')}New league</button>`}${moreMenu([{act:'lv',id:'sports',icon:'list',label:'Sports and rules'}],{name:'More league actions'})}</div></header>${draftCard()}
  ${ls.length?leagueRows(ls):`<div class="card empty"><h2>No leagues yet</h2><p class="muted">Look around a sample season while you set up your first league.</p><button class="btn" data-act="demo">Load sample season</button></div>`}`;
};
function teamsCard(L){
  const sport=sportOf(L.id),teams=lgTeams(L.id),registration=regState(L),minimum=+sport.minRoster||0;
  const status={open:`Registration is open${L.regDeadline?` until ${fmtDate(L.regDeadline)}`:''}`,soon:`Registration opens ${fmtDate(L.regOpen)}`,closed:'Registration is closed'}[registration];
  const rows=teams.map(team=>{
    const members=team.members||[],waivers=members.filter(p=>signed(L.id,p)).length;
    const slot=slotOf(team),detail=[team.captain?`Captain ${nm(team.captain)}`:'No captain',plural(members.length,'player'),slot?slotLabel(slot):''].filter(Boolean);
    const needs=[members.length<minimum?'Short roster':'',hasWaiver(L)&&waivers<members.length?`${plural(members.length-waivers,'waiver')} missing`:'',L.slots?.length&&!slot?'No time slot':''].filter(Boolean);
    return `<li><button type="button" class="row-open" data-act="teamInfo" data-id="${team.id}" aria-label="Open ${esc(team.name)}"></button>
      <span class="with-crest">${teamCrest(team.id)}<span><span class="who-name">${esc(team.name)}</span><span class="sub-line">${detail.map(esc).join(' · ')}</span>${needs.length?`<span class="needs">${needs.join(' · ')}</span>`:''}</span></span>
      <span class="row-end">${goIcon()}</span></li>`;
  }).join('');
  return `<section class="card"><div class="card-head"><div><h2>Teams<span class="count">${teams.length}${L.maxTeams?` of ${esc(L.maxTeams)}`:''}</span></h2><p class="muted">${esc(status)}</p></div>${
    L.status==='complete'?'':`<button class="btn" data-act="toggleReg" data-id="${L.id}">${leagueRegistrationAction(L)}</button>`}</div>
    ${rows?`<ul class="rows">${rows}</ul>`:`<p class="muted">${registration==='open'?'Teams show up here as captains create them.':'No teams yet.'}</p>`}</section>`;
}
function settingsCard(L){
  const sport=S.sports[L.sport]||{},row=(key,value)=>`<div><dt>${key}</dt><dd>${value}</dd></div>`;
  return `<section class="card"><div class="card-head"><h2>League settings</h2><span class="row"><button class="btn" data-act="editLeague" data-id="${L.id}">Edit<span class="vh"> league settings</span></button>${
    moreMenu([{act:'delLeague',id:L.id,icon:'close',label:'Delete league',hint:'Its teams, schedule and results go too',danger:true}],{name:'More league actions',look:'ghost'})}</span></div>${timeline(L)||'<p class="muted">No season dates yet. Add them so everyone knows when things happen.</p>'}
    <dl class="facts">${row('Registration',{open:'Open',soon:'Opens '+esc(fmtDate(L.regOpen)),closed:'Closed'}[regState(L)])}${row('Maximum teams',esc(L.maxTeams||'No limit'))}${row('Game length',`${leagueGameMinutes(L)} minutes`)}${row('Check-in before games',L.requireCheckin?'Required':'Optional')}${row('Waiver',hasWaiver(L)?'Required':waitWaiver(L)?'<span class="needs">Not uploaded yet</span>':'None')}${row('Rules quiz',quizOn(L)?`${plural(L.quiz.questions.length,'question')}, ${L.quiz.pass} to pass`:'None')}${row('Playoffs',L.noPlayoffs?'None, regular season only':'Yes')}${row('Sportsmanship needed for playoffs',esc(L.minSport||'None'))}</dl></section>
  <section class="card folds">${L.noSeason?'':foldRow('slots-'+L.id,'Weekly time slots',L.slots?.length?`${plural(L.slots.length,'slot')}, one night and time per team`:'Not used. Games can be on any night.',slotCard(L))}
    ${foldRow('rules-'+L.id,`${esc(sport.name||'Sport')} rules`,`Shared by every ${esc((sport.name||'').toLowerCase())} league`,`${sportRules({...sport,id:L.sport})}${sportActions({...sport,id:L.sport})}`)}</section>`;
}
function leaguePage(L){
  const next=nextStep(L),teams=lgTeams(L.id),regular=lgGames(L.id).filter(g=>g.stage!=='playoff'),brackets=bracketsOf(L.id);
  const tabs=[['teams','Teams'],['sched','Schedule'],['post',L.noSeason?'Bracket':'Postseason'],['settings','Settings']].filter(([key])=>!(L.noSeason&&key==='sched'));
  if(!tabs.some(([key])=>key===ctx.lt))ctx.lt='teams';
  const closed=L.status==='complete';
  const champion=ctx.lt==='post'&&brackets.length===1?champOf(L.id,brackets[0].id):null;
  const seeded=brackets.length>0&&brackets.every(b=>bGames(L.id,b.id).some(g=>g.home||g.away));
  const scheduleLock=regularScheduleLock(L.id,lgGames(L.id),S.incidents);
  const nextTab=next.tab||({toggleReg:'teams',genRR:'sched',schedBracket:'post',seedAll:'post'})[next.a];
  const mainAction=closed?stepBtn({a:'reopenSeason',l:'Reopen season'},L.id,'btn'):nextTab===ctx.lt?'':stepBtn(next,L.id);
  const postseason=()=>{
    if(L.noPlayoffs)return `<div class="card empty"><h2>No playoffs</h2><p class="muted">This league is regular season only. The team at the top of the standings is the champion.</p>${closed?'':`<button class="btn" data-act="addPlayoffs" data-id="${L.id}">Add playoffs</button>`}</div>`;
    const fixtures=bracket(L.id,{withSetup:!closed&&!seeded}),setup=closed?'':postCard(L,seeded);
    return seeded?fixtures+setup:setup+fixtures;
  };
  const schedule=()=>{
    const add={act:'addGame',id:L.id,icon:'plus',label:'Add a game'},build={act:'genRR',id:L.id,icon:'games',label:'Rebuild schedule'};
    const tools=closed||scheduleLock||teams.length<2?'':`<span class="row">${regular.length?`<button class="btn" data-act="addGame" data-id="${L.id}">${icon('plus')}Add a game</button>`:
      `<button class="pri" data-act="genRR" data-id="${L.id}">Generate schedule</button>`}${moreMenu([regular.length?build:add],{name:'More schedule actions',look:'ghost'})}</span>`;
    return `<section class="card"><div class="card-head"><h2>${regular.length?plural(regular.length,'game'):'Regular season'}</h2>${tools}</div>${scheduleLock&&!closed?`<p class="muted">${esc(scheduleLock)}</p>`:''}${gameList(regular,teams.length>1?'No games yet. Generate the schedule when your teams are in.':'You need at least two teams to build a schedule.',{showLeague:false})}</section>`;
  };
  const body={teams:()=>teamsCard(L),sched:schedule,post:postseason,settings:()=>settingsCard(L)}[ctx.lt]();
  const steps=progress(L),current=steps.find(x=>x.cls==='on');
  const status=champion?`Champion: <b>${esc(tName(champion))}</b>`:esc(!next.a&&!next.t.startsWith(STAT[stage(L)])?next.t:current?.sub||'');
  return `<header class="league-heading">
    ${backTo('lv','All leagues')}
    <div class="row sp"><div><h1 id="league-title" tabindex="-1">${esc(L.name)}</h1><p class="muted">${[S.sports[L.sport]?.name,seasonLabel(L),L.division].filter(Boolean).map(esc).join(' · ')}</p></div>${mainAction}</div>
  </header>
  <details class="league-progress" data-keep-open>
    <summary><span class="stage-bar" aria-hidden="true">${steps.map(x=>`<i class="${x.cls}"></i>`).join('')}</span><span><b>${esc(STAT[stage(L)])}</b>${status?`<span class="muted${champion?' league-champion':''}">${status}</span>`:''}</span></summary>
    <div>${stepsHTML(L)}${timeline(L)}${next.s?`<p class="muted">${esc(next.a?`Next: ${next.t.charAt(0).toLowerCase()+next.t.slice(1)}. ${next.s}`:next.s)}</p>`:''}</div>
  </details>
  <div class="league-tabs" data-league="${esc(L.id)}" role="tablist" aria-label="League">
    ${tabs.map(([key,label])=>`<button id="league-tab-${key}" type="button" role="tab" data-act="ltab" data-tab="${key}" aria-controls="league-panel" aria-selected="${key===ctx.lt}" tabindex="${key===ctx.lt?'0':'-1'}">${label}</button>`).join('')}
  </div><div class="league-panel" id="league-panel" role="tabpanel" tabindex="0" aria-labelledby="league-tab-${ctx.lt}">
    ${warnings(L).map(x=>`<div class="warn"><div><b>${esc(x.t)}</b><span class="muted">${esc(x.s)}</span></div>${stepBtn(x,L.id,'btn')}</div>`).join('')}${body}
  </div>`;
}

V.discipline=()=>{
  const all=arr('incidents').sort((a,b)=>(b.at||'').localeCompare(a.at||'')),active=all.filter(isSusp);
  const row=x=>{
    const left=suspLeft(x),game=S.games[x.game],length=plural(+x.games||1,'game'),name=nm(x.player);
    const what=x.type!=='suspension'?INC[x.type]||x.type:x.cleared?`Suspended ${length}, cleared${x.clearedBy?` by ${nm(x.clearedBy)}`:''}`:
      left?`Suspended ${length}, ${left} left`:`Suspended ${length}, all served`;
    return `<li><button type="button" class="row-open" data-act="player" data-p="${esc(x.player)}" aria-label="Record for ${esc(name)}"></button><span><span class="who-name">${esc(name)}</span><span class="sub-line">${[what,fmtWhen(x.at),game?`${tName(game.home)} vs ${tName(game.away)}`:''].filter(Boolean).map(esc).join(' · ')}</span>${x.note?`<span class="sub-line">${esc(x.note)}</span>`:''}</span>
      <span class="row-end">${isSusp(x)?`<button class="btn sm" data-act="lift" data-id="${x.id}">Clear player<span class="vh"> ${esc(name)}</span></button>`:''}${
        moreMenu([{act:'delInc',id:x.id,icon:'close',label:'Delete record',danger:true}],{name:`More actions for ${name}`,look:'ghost sm'})}</span></li>`;
  };
  const past=all.filter(x=>!isSusp(x));
  return `<section class="card"><div class="card-head"><h2>Suspended now${infoTip('Suspended players can’t be checked in until an official or admin clears them. Games served count up on their own, so you can see when someone is due.','How suspensions work')}</h2><button class="btn" data-act="addSusp">Suspend a player</button></div>${active.length?`<ul class="rows">${active.map(row).join('')}</ul>`:'<p class="muted">No one is suspended.</p>'}</section>
    ${past.length?`<details class="card"${foldState('incidents')}><summary><h2>Incident log<span class="count">${past.length}</span></h2></summary><ul class="rows">${past.slice(0,150).map(row).join('')}</ul></details>`:
      '<section class="card"><h2>Incident log</h2><p class="muted">Fouls, ejections and warnings from game sheets show up here.</p></section>'}`;
};

// Staff are officials and scorer's table workers. Players, coaches and fans don't belong on this list.
const isStaff=p=>S.roles[p]?.role==='official';
V.staff=(withinPeople=false)=>{
  const tour=md()==='tour',people=[...new Set([me,...Object.keys(S.roles).filter(isStaff)])]
    .sort((a,b)=>a===me?-1:b===me?1:nm(a).localeCompare(nm(b)));
  const title=withinPeople?`<h2>Officials${infoTip('Officials can pick up open games, check players in and record results.','What officials can do')}</h2>`:
    `<h1 tabindex="-1">Staff${infoTip('Staff can check guests in and enter scores. Coaches and fans aren’t staff, so they don’t appear here.','What staff can do')}</h1>`;
  const add=`<button class="${withinPeople?'btn':'pri'}" data-act="addOfficial">${icon('plus')}${tour?'Add staff':'Add an official'}</button>`;
  const rows=people.map(p=>{
    const joined=fmtDate((S.people[p]?.joined||'').slice(0,10));
    return `<li><span><span class="who-name">${esc(nm(p))}${p===me?' <span class="muted">(you)</span>':''}</span><span class="sub-line">${p===me?(tour?'Director':'Admin'):tour?'Staff':'Official'}${joined?` · Joined ${esc(joined)}`:''}</span></span>
      ${p===me?'':`<span class="row-end">${moreMenu([{act:'rmStaff',id:p,icon:'close',label:tour?'Remove from staff':'Remove from officials',danger:true}],{name:`More actions for ${nm(p)}`,look:'ghost sm'})}</span>`}</li>`;
  }).join('');
  const list=`<ul class="rows">${rows}</ul>${people.length>1?'':`<p class="muted">${tour?'No staff yet. Add the people who work '+(ticketing?'the door and ':'')+'the scorer’s table.':'No officials yet. Add one so games can be covered.'}</p>`}`;
  return withinPeople?`<section class="card"><div class="card-head">${title}${add}</div>${list}</section>`:
    `<header class="gd-heading workspace-heading">${title}${add}</header><section class="card">${list}</section>`;
};
V.people=()=>{
  if(role()!=='admin')return workspaceHeading('Players')+V.history();
  const view=['players','susp','staff'].includes(ctx.pv)?ctx.pv:'players',suspended=arr('incidents').filter(isSusp).length;
  return workspaceHeading('People')+`<div class="seg" role="group" aria-label="Show">${[['players','Players'],['susp',`Discipline${suspended?` (${suspended})`:''}`],['staff','Officials']].map(([key,label])=>
    `<button type="button" data-act="pv" data-id="${key}" aria-pressed="${key===view}">${label}</button>`).join('')}</div>`+{players:V.history,susp:V.discipline,staff:()=>V.staff(true)}[view]();
};

/* ---------- game day and demo access ---------- */
// Saves one scorebook change (from the scorekeeper screen or the camera feed below).
const saveScoreCommand=async(id,command)=>{
    if(!canScore(gameDayAccount()))throw new Error('Sign in as a scorekeeper to make changes.');
    let updated;
    await store.editMany('games',(games,{tours,leagues,teams,incidents})=>{
      const game=games[id];
      if(!game)throw new Error('This game is no longer scheduled.');
      checkScoreMatchup(game,command.matchup);
      if(command.scheduledWhen!==undefined&&(command.scheduledWhen!==(game.when||'')||command.scheduledLocation!==(game.location||''))){
        throw new Error('The start time or court changed. Close this review to check the schedule.');
      }
      if(tours[game.tour]?.status==='complete')throw new Error('This tournament is complete. Ask the organizer to reopen it before changing scores.');
      if(game.stage==='playoff'&&(!game.home||!game.away))throw new Error('Finish the feeder games before starting this round.');
      if(!gameDay.isBasketball(game))throw new Error('This game can’t be scored.');
      if (command.type==='stat'||command.type==='correctStat') {
        const player=rosterFor(teams[game[command.side]]).find(person=>person.id===command.playerId);
        if(!player)throw new Error('This player is no longer on the roster. Choose a different player.');
        command={...command,playerName:player.name,jersey:player.number};
      }
      const canTie=game.stage!=='playoff'&&sportOf(game.league).allowTies;
      updated=changeScore(game,{...command,id:crypto.randomUUID(),actor:me,at:nowS()},canTie);
      return playoffResultChanges(games,game,updated,{league:leagues[game.league],event:tours[game.tour],teams,incidents});
    },['tours','leagues','teams','incidents']);
    const updateNote={
      shot:`Play ${updated.scoring.events.length}. ${command.made?'Make':'Miss'} recorded for ${command.playerName||tName(updated[command.side])}.`,
      stat:`${statNames[command.stat]} recorded for ${command.playerName}.`, correctStat:'Stat corrected.',
      correct:'Shot corrected.', void:'Play removed.', adjustment:'Team score adjusted.',
      status:updated.status==='final'?'Game finished.':'Game opened for scoring.',
      forfeit:'Forfeit recorded.',
    }[command.type];
    if(updateNote)announce(`${updateNote} ${gameDay.spokenScore(updated)}`);
  };
const gameDay=createGameDay({
  records:S,
  account:gameDayAccount,
  requestAccess:gameSection=>signIn({gameSection}),
  poolStandings:game=>poolOrder(S.tours[game.tour],rankTeams(lgTeams(game.league),lgGames(game.league))
    .filter(row=>row.t.pool===game.pool),tGames(game.tour)),
  teamNote,
  gameCards:games=>courtAgenda(games,'',{day:true,list:true}),
  refreshGames:()=>store.refresh('games'),
  gameRoute,
  publishedGame:game=>store.hasPublishedMatchup(game),
  publishedTournament:id=>store.hasPublishedTournament(id)&&tournamentVisible(S.tours[id]),
  visibleTournament:id=>tournamentVisible(S.tours[id]),
  previousScheduleText,
  usingSavedSchedule:showingSavedSchedule,
  savedScheduleFreshness,
  startsLater:game=>game.when>nowS(),
  visible:game=>ctx.showSample!==false||!hidSample('games',game),
  esc, formatDate:fmtWhen, shortDate:fmtDate, draw:render, patchChildren:updateLiveChildren, openForm:form, openDialog:modal, closeDialog:closeM, resumeDialog:resumeModal, confirm:confirmM,
  fail:error=>toast(errMsg(error)),
  save:(id,command)=>saveScoreCommand(id,command),
  extraActions:game=>!game.tour||!gameDay.isBasketball(game)?[]:[document.querySelector('meta[name=quantatracker-camera]')?
    {href:`/device?game=${encodeURIComponent(game.id)}`,icon:'court',label:'Live tracker',attrs:{target:'_blank',rel:'noopener'}}:
    {act:'cameraTest',id:game.id,icon:'scan',label:'Camera feed'}],
  moreMenu, infoTip:(...tip)=>infoTip(...tip),
});
// ───────────────────────────────────────────────────────────────────────────
// CAMERA FEED — where the court cameras plug in. Full guide: docs/camera-feed.md
// In the browser console (signed in as a scorekeeper or organizer):
//   QuantaTracker.camera.games()                      → games you can send plays to
//   QuantaTracker.camera.send(gameId, {team:'home', jersey:'12', event:'shot', points:3, made:true, x:70.5, y:12})
//   QuantaTracker.camera.simulate(gameId)             → sends a few random plays, like a camera would
// Plays go through the same scorebook as the scorekeeper screen (scores, box score, Gamecast all update).
// ───────────────────────────────────────────────────────────────────────────
const cameraFeed=(()=>{
  const gameFor=id=>{const g=S.games[id];if(!g)throw new Error(`No game with id "${id}". Use QuantaTracker.camera.games() to list them.`);return g};
  const matchup=g=>({home:g.home,away:g.away});
  const player=(g,side,jersey)=>jersey==null||jersey===''?null:rosterFor(S.teams[g[side]]).find(p=>String(p.number)===String(jersey))||null;
  async function send(gameId,play={}){
    const g=gameFor(gameId),side=play.team;
    if(!['home','away'].includes(side))throw new Error('team must be "home" or "away".');
    const event=play.event||'shot';
    if(!['shot','rebound','assist'].includes(event))throw new Error('event must be "shot", "rebound" or "assist".');
    if((S.games[gameId].status||'scheduled')!=='live')await saveScoreCommand(gameId,{type:'status',status:'live',matchup:matchup(g)});
    const period=play.period??scoringState(S.games[gameId]).period;
    if(period!==scoringState(S.games[gameId]).period)await saveScoreCommand(gameId,{type:'period',period,matchup:matchup(g)});
    const p=player(g,side,play.jersey);
    const spot=play.x!=null&&play.y!=null?{x:play.x,y:play.y}:undefined;
    const base={side,period,spot,source:'camera',matchup:matchup(g)};
    if(event==='shot'){
      if(![1,2,3].includes(play.points))throw new Error('points must be 1, 2 or 3.');
      if(typeof play.made!=='boolean')throw new Error('made must be true or false.');
      await saveScoreCommand(gameId,{...base,type:'shot',playerId:p?.id??null,playerName:p?.name||'',jersey:p?.number||'',value:play.points,made:play.made});
    }else{
      if(!p)throw new Error(`No player wearing #${play.jersey} on the ${side} team. Rebounds and assists need a rostered jersey.`);
      await saveScoreCommand(gameId,{...base,type:'stat',stat:event,playerId:p.id,playerName:p.name,jersey:p.number});
    }
    const now=S.games[gameId];
    return {ok:true,play:scoringState(now).events.length,score:`${now.hs}–${now.as}`};
  }
  // Made-up plays with realistic spots, for testing without a camera.
  function fakePlay(g){
    const side=Math.random()<.5?'home':'away',roster=rosterFor(S.teams[g[side]]),p=roster[Math.floor(Math.random()*roster.length)];
    const period=scoringState(g).period,right=(side==='home')===(period<=2),bx=right?88.75:5.25,d=right?-1:1;
    const points=Math.random()<.1?1:Math.random()<.35?3:2,made=Math.random()<.48;
    if(points===1)return {team:side,jersey:p?.number,event:'shot',points,made,x:right?75:19,y:25};
    const r=points===3?23.9+Math.random()*2:2.5+Math.random()*14,a=(Math.random()*160-80)*Math.PI/180;
    return {team:side,jersey:p?.number,event:'shot',points,made,x:Math.min(93.5,Math.max(.5,bx+d*r*Math.cos(a))),y:Math.min(49.5,Math.max(.5,25+r*Math.sin(a)))};
  }
  async function simulate(gameId,{count=5,every=1200}={}){
    const out=[];for(let i=0;i<count;i++){out.push(await send(gameId,fakePlay(gameFor(gameId))));if(i<count-1)await new Promise(r=>setTimeout(r,every))}return out;
  }
  const games=()=>Object.values(S.games).filter(g=>g.tour&&g.home&&g.away&&gameDay.isBasketball(g))
    .map(g=>({id:g.id,home:tName(g.home),away:tName(g.away),when:g.when||'',court:g.location||'',status:g.status||'scheduled'}));
  const roster=gameId=>{const g=gameFor(gameId);return Object.fromEntries(['home','away'].map(side=>[side,rosterFor(S.teams[g[side]]).map(p=>({jersey:p.number,name:p.name}))]))};
  return {version:1,games,roster,send,simulate,help:()=>'See docs/camera-feed.md. Example: QuantaTracker.camera.send(id,{team:"home",jersey:"12",event:"shot",points:3,made:true,x:70.5,y:12})'};
})();
window.QuantaTracker={camera:cameraFeed};
// Keep pre-rename court controllers working without exposing a second menu.
window.Fieldhouse=window.QuantaTracker;
V.gameDay=()=>gameDay.view();
V.playerHistory=gameDay.history;
// A player's numbers are for people who can already see them on this team's box score. Games from other tournaments
// come along, and only open for people who have access there.
const seesPlayer=id=>{const team=S.teams[id];return Boolean(team?.tour&&S.tours[team.tour])&&!leagueSpace()&&canSeeTournamentStats(gameDayAccount(),team.tour)};
const countsForPlayers=game=>Boolean(S.tours[game.tour])&&(ctx.showSample!==false||!S.tours[game.tour].sample)&&gameDay.isBasketball(game);
const players=playerPage({records:S,esc,infoTip:(...args)=>infoTip(...args),day:when=>fmtDate(when?.slice(0,10)),when:fmtWhen,today,
  visible:countsForPlayers,
  canOpen:game=>!S.tours[game.tour].archive&&gameDay.canOpen(game)&&canSeeTournamentStats(gameDayAccount(),game.tour),
  canReplay:game=>canSeeTournamentStats(gameDayAccount(),game.tour)});
V.player=()=>players.view(person);
let playTarget;
const quick=quickPlay({hosted,unit:!!document.querySelector('meta[name=quantatracker-camera]'),staff:()=>Boolean(account),toast,
  navigate:()=>{if(tab==='play')gameRoute('',{push:true,view:currentView()})}});

// Tournaments that live in another system. QuantaTracker copies the schedule and adds the scores and stats.
const importer=importPage({S,gameTile:(...args)=>gameTile(...args),crest,esc,icon,infoTip:(...args)=>infoTip(...args),goIcon:()=>goIcon(),dayName:day=>dayName(day),clock:time=>hm(time),today,now:()=>nowS(),newId:()=>rid(),toast,message:error=>errMsg(error),
  save:build=>store.editCollections(['tours','leagues','teams','games','sports'],records=>{
    const known=Object.values(records.sports).find(item=>/^basketball$/i.test(item.name)&&!item.sample)?.id,sport=known||rid();
    const made=build(records,sport,known?{}:{sports:{[sport]:{name:'Basketball',minRoster:5,maxRoster:15,minToPlay:5,ejectionGames:1,allowTies:false}}});
    for(const [id,T] of Object.entries(made.tours||{}))if(T)made.tours[id]={...T,...ownedBy()};
    return made;
  }),
  account:()=>realDirector(),keep:(...args)=>keepLink(...args),
  open:id=>{ctx.eventFilter='all';A.tOpen({id});ctx.tt='board';render();saveCurrentView()},
  leave:id=>A.tOpen({id:id||''})});
function changeAccount(next){
  const viewingTournament=next&&!next.workspace&&tab==='tours';
  const viewed=viewingTournament?tournamentContext():null;
  stopTours();
  account=next;
  me=next?.id||'';
  showTours();
  followStore.signIn(me);
  writeDemoSession(next);
  viewAs='';
  tab=places()[0][0];
  ctx.tp='';
  ctx.tt='';
  ctx.tCourt='';
  ctx.tTeamQuery='';
  ctx.tScheduleQuery='';
  ctx.showSample=true;
  if(next?.role==='organizer'){
    try{Object.assign(ctx,JSON.parse(localStorage.getItem(preferenceKey)||'{}').ctx||{})}catch{}
  }
  if(viewed&&(next.role!=='organizer'||md()==='tour')){
    tab='tours';
    if(!viewed.tp||tournamentVisible(S.tours[viewed.tp]))Object.assign(ctx,viewed);
  }
  if(next?.workspace==='im'){
    ctx.team='';ctx.league='';ctx.mine=true;
    gameRoute('',{view:currentView()});
  }
  closeM();
  render();
  saveCurrentView();
  scrollTo(0,0);
  const heading=$('#campus-invites-title')||$('#main h1');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}

const roleIcons={scorekeeper:'court', guest:ticketing?'ticket':'user', coach:'whistle', organizer:'trophy', parent:'family', player:'user', official:'whistle'};
const roleHints={
  guest:'Box scores and play-by-play', coach:'Your rosters, sign-ups and games', parent:'Your player’s games and stats',
  organizer:'Registration, schedules and staff', scorekeeper:ticketing?'Live scoring and ticket check-in':'Live scoring',
  official:'Assignments and game sheets', player:'Teams and league registration',
};
// The league accounts still work with a username and password. Set this to true to list them again.
const listLeagueAccounts=false;
const listedAccounts=demoAccounts.filter(demo=>listLeagueAccounts||demo.workspace!=='im');
/* Demo accounts as rows, split by workspace. Sign-in and the account menu share these. */
function accountGroups(accounts,attributes,campusFirst=false){
  const rows=items=>items.map(demo=>`<button type="button" ${attributes(demo)}>
    ${icon(roleIcons[demo.role])}<span>${esc(demo.label)}<small>${roleHints[demo.role]}</small></span>${icon(demo.id===me?'check':'right')}
  </button>`).join('');
  const campus=accounts.filter(demo=>demo.workspace==='im'),events=accounts.filter(demo=>demo.workspace!=='im');
  if(!campus.length||!events.length)return `<div class="account-rows">${rows(accounts)}</div>`;
  return `<div class="seg account-switch" role="group" aria-label="Account type">
      <button type="button" aria-pressed="${!campusFirst}" aria-controls="event-accounts">Tournaments</button>
      <button type="button" aria-pressed="${campusFirst}" aria-controls="campus-accounts">Campus leagues</button>
    </div>
    <div id="event-accounts" class="account-rows"${campusFirst?' hidden':''}>${rows(events)}</div>
    <div id="campus-accounts" class="account-rows"${campusFirst?'':' hidden'}>${rows(campus)}</div>`;
}
function bindAccountGroups(sheet){
  const groups=sheet.querySelectorAll('.account-switch button');
  groups.forEach(button=>button.onclick=()=>{
    for(const group of groups){
      group.setAttribute('aria-pressed',String(group===button));
      sheet.querySelector('#'+group.getAttribute('aria-controls')).hidden=group!==button;
    }
  });
}
const accountHead=(glyph,name,hint)=>`<div class="gd-sign-head"><h2 class="account-now"><span class="account-icon">${icon(glyph)}</span><span>${esc(name)}<small>${hint}</small></span></h2><button type="button" class="ghost close-x" aria-label="Close" data-act="close">${icon('close')}</button></div>`;
/* Setup and records: the pages people need now and then. */
const accountPagesHtml=()=>{const pages=accountPages();return pages.length?`<section class="account-rows">${pages.map(([id,label,glyph,hint])=>
  `<button type="button" data-act="gdMenuTab" data-id="${id}"${id===tab?' aria-current="page"':''}>${icon(glyph)}<span>${label}<small>${hint}</small></span>${icon('right')}</button>`).join('')}</section>`:''};
/* ----- a signed-in director's tournaments: here, on AWS and on their other devices ----- */
// Everything saved in this browser, whoever it belongs to. S only ever holds what this account may see.
const everyone={tours:{},leagues:{},teams:{},games:{},tix:{}};
const realDirector=()=>Boolean(account?.real&&account.role==='organizer');
function showTours(){
  const own=realDirector(),ofTour=T=>own?T?.owner===me:!T?.owner,only=(records,test)=>Object.fromEntries(Object.entries(records).filter(([,item])=>test(item)));
  S.tours=only(everyone.tours,ofTour);
  for(const kind of ['leagues','teams','games','tix'])S[kind]=only(everyone[kind],item=>item.tour?ofTour(everyone.tours[item.tour]):!own);
}
const ownedBy=()=>realDirector()?{owner:me}:{};
let tourSync=null,tourNote='';
const links={};
async function startTours(){
  stopTours();
  const mine=tourSync=tourCloud({me,api:cloud,memory:cloudMemory(me),records:()=>S,status:(state,error)=>{
    if(tourSync!==mine)return;
    const note=state==='saved'?'':errMsg(error);
    if(note&&!tourNote)toast(`${note} Your changes are kept on this device until then.`);
    if(note!==tourNote){tourNote=note;queue()}
  },receive:async changes=>{
    // A tournament made on another device brings its sport with it.
    const sports=Object.fromEntries(Object.values(changes.tours).filter(T=>T?.sport&&!S.sports[T.sport]).map(T=>[T.sport,{name:'Basketball',minRoster:5,maxRoster:15,minToPlay:5,ejectionGames:1,allowTies:false}]));
    await store.receive({...changes,...Object.keys(sports).length?{sports}:{}});
  }});
  await mine.start();
  if(tourSync===mine){sendScores().catch(()=>{});checkExposure().catch(()=>{})}
}
function stopTours(){tourSync?.close();tourSync=null;tourNote='';for(const id of Object.keys(links))delete links[id]}

// Connected tournaments follow Exposure Events by themselves while anyone in the account has QuantaTracker open.
const linked=T=>realDirector()&&T?.source?.type==='exposure'&&Boolean(T.source.connected),connected=T=>linked(T)&&T.status!=='complete';
const gameWeek=T=>{const day=24*36e5,now=Date.now();return Date.parse(T.start)-day<now&&now<Date.parse(T.end)+2*day};
async function checkExposure({id='',now=false}={}){
  for(const T of Object.values(S.tours)){
    if(!connected(T)||id&&T.id!==id)continue;
    const link=links[T.id]||={};
    // Every minute around the tournament or while it's on screen, and every ten minutes before that.
    if(link.busy||!now&&Date.now()-(link.tried||0)<(gameWeek(T)||ctx.tp===T.id&&tab==='tours'?55e3:6e5))continue;
    Object.assign(link,{busy:true,tried:Date.now()});
    if(now)queue();
    try{
      const answer=await cloud.link({action:'check',tournament:T.id});
      if(answer.missing)throw Object.assign(new Error('Connect with your keys again to keep this schedule up to date.'),{status:400});
      if(answer.result)await takeSchedule(T.id,answer.result);
      else await tourSync?.sync();
      Object.assign(link,{problem:'',keys:false,at:nowS()});
    }catch(error){link.problem=errMsg(error);link.keys=error.status===400}
    finally{link.busy=false;queue()}
  }
}
async function takeSchedule(id,result){
  const plan=withoutNames(planFromExposure(result));
  // Exposure sends nothing while a schedule is hidden. That isn't the same as every game being deleted.
  if(!plan.games.length)throw new Error('Exposure Events isn’t sharing any games right now. Check that the schedule is still published.');
  await store.editCollections(['tours','leagues','teams','games'],records=>{
    const T=records.tours[id];if(!T)return {};
    const made=buildImport(plan,{tour:id,records,details:{name:T.name,city:T.city,gameLen:T.gameLen},source:T.source,sport:T.sport,now:nowS(),newId:()=>rid()});
    return newsIn(made,T)?made.changes:{};
  });
}
async function keepLink(id,{key,secret,event}){
  await tourSync.sync();
  await cloud.link({action:'keep',tournament:id,key,secret,event});
  await store.edit('tours',id,T=>({...T,source:{...T.source,connected:true}}));
  links[id]={tried:Date.now(),at:nowS(),problem:'',keys:false};
}
// Final scores go back to Exposure Events a few seconds after they're entered, so a quick fix is sent once. Anything that
// couldn't be sent waits, and is tried again after a minute, then less often.
const unsentScores=T=>linked(T)&&T.source.sendScores!==false?scoresToSend(Object.values(S.games).filter(game=>game.tour===T.id),S.teams):[];
async function sendScores({now=false}={}){
  for(const T of Object.values(S.tours)){
    const link=links[T.id]||={};
    if(link.sending||!now&&Date.now()<(link.again||0))continue;
    link.sending=true;
    try{
      for(let games=unsentScores(T).slice(0,5);games.length;games=unsentScores(S.tours[T.id]).slice(0,5)){
        queue();
        const answer=await cloud.link({action:'scores',tournament:T.id,games});
        if(answer.missing)throw Object.assign(new Error('Connect with your keys again to send scores.'),{status:400});
        const replies=new Map(answer.scores.map(reply=>[reply.id,reply])),problem=answer.scores.find(reply=>reply.error);
        await store.editMany('games',records=>Object.fromEntries(Object.values(records).filter(game=>game.tour===T.id).flatMap(game=>{
          const sent=games.find(item=>item.id===+game.ext),next=sent&&afterSending(game,sent,replies.get(sent.id)||{},new Date().toISOString());
          return next&&next!==game?[[game.id,next]]:[];
        })));
        if(problem)throw new Error(problem.error);
      }
      Object.assign(link,{unsent:'',again:0,failed:0});
    }catch(error){link.failed=Math.min((link.failed||0)+1,6);Object.assign(link,{unsent:errMsg(error),again:Date.now()+3e4*2**link.failed});if(error.status===400)link.keys=true}
    finally{link.sending=false;queue()}
  }
}
let scoreTimer=0;
const sendScoresSoon=()=>{if(!tourSync)return;clearTimeout(scoreTimer);scoreTimer=setTimeout(()=>sendScores().catch(()=>{}),4e3)};
let touched=Date.now(),looked=0;
function lookAgain(){
  const why=document.hidden||!tourSync?'':attention(Object.values(S.games),Date.now(),touched);
  if(!why||Date.now()-looked<(why==='play'?19e3:59e3))return;
  looked=Date.now();
  tourSync.sync().catch(()=>{});checkExposure().catch(()=>{});
}
setInterval(lookAgain,20e3);
// This only reaches the server when a score is waiting.
setInterval(()=>{if(!document.hidden&&tourSync)sendScores().catch(()=>{})},20e3);
// Coming back to a page that was resting catches it up right away.
for(const type of ['pointerdown','keydown'])addEventListener(type,()=>{const away=Date.now()-touched>resting;touched=Date.now();if(away)lookAgain()},{capture:true,passive:true});

/* ----- real accounts ----- */
const signedInHint='quantatracker-signed-in';
const lastSignedIn=()=>{try{return JSON.parse(localStorage.getItem(signedInHint))}catch{return null}};
const demoEvents=()=>Object.keys(S.tours).filter(id=>store.hasPublishedTournament(id));
// Someone who signed in on AWS becomes this page's account, unless they chose a demo account.
async function adoptAccount({welcome=false}={}){
  await cloud.ready;
  const person=cloud.user();
  if(!person){
    if(!cloud.unreachable())try{localStorage.removeItem(signedInHint)}catch{}
    else if(lastSignedIn())toast('Can’t reach your account. Check your connection and reload the page.');
    return false;
  }
  if(account&&!account.real&&readDemoSession())return false;
  const last=lastSignedIn(),known=last?.id===person.id?last.details:null;
  const signIn=details=>{account={id:person.id,real:true,kind:details?.kind||'',role:details?.kind==='director'?'organizer':details?.kind||'guest',label:details?.name||person.name||'My account',email:person.email||'',tournaments:demoEvents()};showTours()};
  me=person.id;viewAs='';ctx.showSample=true;
  followStore.signIn(me);
  cloudSquads={};cloudGames={};cloudInvites={};cloudMembers=[];cloudPlayers=[];cloudLoaded=false;
  // Someone who was here before sees their own page while AWS answers.
  if(known){signIn(known);if(tab==='home')restoreView();queue()}
  let details=null,problem='';
  try{details=await cloud.loadAccount()}
  catch(error){
    // Who they are is remembered, so a bad connection doesn't hide a coach's page.
    problem=errMsg(error);
    details=known;
  }
  try{localStorage.setItem(signedInHint,JSON.stringify({id:person.id,details}))}catch{}
  signIn(details);
  if(realDirector())await startTours().catch(()=>{});else{stopTours();await loadSquads().catch(()=>{})}
  render();
  if(problem)toast(problem);
  else if(welcome&&!details)accountForm({first:true});
  return true;
}
// Leaves nothing behind on a shared computer, unless it hasn't reached the account yet.
async function leaveAccount(){
  if(tourSync){
    await tourSync.sync().catch(()=>{});
    if(!tourSync.pending()){
      const person=me;stopTours();
      await store.receive(Object.fromEntries(['tours','leagues','teams','games'].map(kind=>[kind,Object.fromEntries(Object.keys(S[kind]).map(id=>[id,null]))])));
      await cloudMemory(person).clear();
    }
  }
  await cloud.signOut();
}
function accountForm({first=false}={}){
  const kinds=[['coach','I’m a coach','Save your roster and enter tournaments'],['parent','I’m a parent','Follow your player’s team'],['director','I run tournaments','Import or build a schedule, then track every game']];
  const sheet=form(first?'Welcome to QuantaTracker':'Your details',[{k:'name',label:'Your name',value:account.label==='My account'?'':account.label,req:1,ph:'Jordan Smith'}],async({name})=>{
    const kind=sheet.querySelector('[name="kind"]:checked')?.value;
    if(!kind)return {message:'Choose one of these.',control:sheet.querySelector('[name="kind"]')};
    await cloud.saveAccount({kind,name});
    account={...account,kind,role:kind==='director'?'organizer':kind,label:name};
    viewAs='';showTours();
    if(realDirector())startTours().catch(()=>{});else stopTours();
    try{localStorage.setItem(signedInHint,JSON.stringify({id:me,details:{kind,name}}))}catch{}
    toast(first?`Welcome, ${name}.`:'Saved.');
    if(first&&kind==='director'){tab='tours';ctx.tp='';gameRoute('',{push:true,view:currentView()})}
    if(first&&kind==='coach'&&tab==='home'){tab='squads';gameRoute('',{push:true,view:currentView()})}
    renderWorkspacePage();
  },{sub:first?'Continue':'Save'});
  const choices=document.createElement('fieldset');
  choices.className='account-kind';
  choices.innerHTML=`<legend>Which are you?</legend>${kinds.map(([value,label,hint])=>`<label class="opt"><input type="radio" name="kind" value="${value}"${account.kind===value||joinCode&&account.role==='guest'&&value==='parent'?' checked':''}><span><b>${label}</b><small>${hint}</small></span></label>`).join('')}`;
  sheet.querySelector('#f .two').after(choices);
  sheet.querySelector('[name="name"]').maxLength=60;
}
function realMenu(){
  const kind={coach:'Coach',parent:'Parent',director:'Director'}[account.kind]||'';
  const sheet=modal(`${accountHead(roleIcons[account.role]||'user',account.label,esc([kind,account.email].filter(Boolean).join(' · ')))}
    ${accountPagesHtml()}<section class="account-rows"><button type="button" data-act="accountDetails">${icon('user')}<span>Your details<small>${kind?'Your name, and what you do here':'Tell us if you coach, have a player or run tournaments'}</small></span>${icon('right')}</button></section>
    <div class="folds">${foldRow('','Try a demo account','See the site as someone else',accountGroups(listedAccounts,demo=>`data-act="switchAccount" data-id="${esc(demo.id)}"`))}</div>
    <div class="account-out"><button type="button" class="btn" data-act="signOut">Sign out</button></div>`);
  sheet.classList.add('gd-sign-in','account-menu');
  bindAccountGroups(sheet);
}
// On a court unit the same menu leads to the cameras and to pairing another phone.
function hostedMenu(){
  const camera=document.querySelector('meta[name=quantatracker-camera]'),organizer=account.role==='organizer';
  const link=(href,glyph,label,hint)=>`<a href="${href}">${icon(glyph)}<span>${label}<small>${hint}</small></span>${icon('right')}</a>`;
  const sheet=modal(`${accountHead(account.paired?'phone':roleIcons[account.role],account.label,`${atHome?organizer?'Can play and manage the hoop':'Can play':`${organizer?'Organizer':'Scorekeeper'}${account.paired?' · Paired device':''}`}`)}
    ${accountPagesHtml()}${camera?`<section class="account-rows">${link('/device','camera','Court camera',atHome?'See the cameras and line them up':'Live tracking, review and calibration')}${organizer?link('/device#add','phone','Add a phone or tablet',atHome?'Let family and friends play too':'Scan a code to pair it'):''}</section>`:''}
    <div class="account-out">${account.paired?`<p class="muted">Signing out unpairs this device. ${atHome?'The owner':'An organizer'} can pair it again.</p>`:''}<button type="button" class="btn" data-act="signOut">Sign out</button></div>`);
  sheet.classList.add('gd-sign-in','account-menu');
}
function staffSignIn({note=''}={}){
  const sheet=modal(`<div class="gd-sign-head"><h2><span class="logo" aria-hidden="true"></span>Staff sign-in</h2><button type="button" class="ghost close-x" aria-label="Close" data-act="close">${icon('close')}</button></div>
    ${note?`<p class="muted">${esc(note)}</p>`:''}<form id="staff-login">
      <label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
      <label>Password<input type="password" name="password" autocomplete="current-password" required></label>
      ${location.protocol==='https:'?`<label class="chk"><input type="checkbox" name="remember"> Stay signed in for 30 days</label><small class="muted">Use this on your own device only. Temporary setup accounts still expire after 12 hours.</small>`:''}
      <p role="alert" class="err" id="staff-login-error"></p>
      <button class="pri" type="submit">Sign in</button>
    </form><a class="btn pair-link" href="/pair">${icon('phone')}Pair this device with a code</a>`);
  sheet.classList.add('gd-sign-in');
  const form=sheet.querySelector('form'),error=sheet.querySelector('.err'),button=form.querySelector('.pri');
  const {username,password}=form.elements;
  const flag=on=>[username,password].forEach(input=>{
    if(on){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',error.id)}
    else{input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby')}
  });
  form.oninput=()=>{if(error.textContent){error.textContent='';flag(false)}};
  form.onsubmit=async event=>{
    event.preventDefault();
    error.textContent='';
    button.disabled=true;
    button.textContent='Signing in…';
    try{await store.login(username.value.trim(),password.value,form.elements.remember?.checked)}
    catch(e){
      error.textContent=errMsg(e);
      button.disabled=false;
      button.textContent='Sign in';
      if(!e.offline){flag(true);password.select();password.focus()}
    }
  };
  username.focus();
}
function signIn({id,intent,guestOnly=false,gameSection}={}){
  if(hosted)return staffSignIn();
  const pending=intent&&S.tours[id],guestEvent=guestOnly&&S.tours[id];
  const fromGame=gameSection&&gameDay.selectedId(),gameTour=S.games[fromGame]?.tour;
  const choices=gameTour?demoAccounts.filter(demo=>canSeeTournamentStats(gameDayAccount(demo),gameTour)):
    guestEvent?listedAccounts.filter(demo=>demo.role==='guest'):
    pending?listedAccounts.filter(demo=>canBuyAs(demo,id)):listedAccounts;
  const pick=demo=>`data-demo-account="${esc(demo.id)}"`;
  const resume=next=>{
    if((pending||guestEvent||gameTour)&&!choices.includes(next)){
      reject(`Choose ${choices.map(demo=>demo.label).join(' or ')} to continue.`);
      return;
    }
    changeAccount(next);
    // Back to the game, on the view that asked for the account.
    if(fromGame&&gameDay.canOpen(S.games[fromGame])){
      if(tab!=='gameDay')A.gdOpen({id:fromGame});
      gameDay.actions.gdSection({id:gameSection});
    }
    if(guestEvent){
      const url=new URL(location.href);
      url.searchParams.delete('demo');
      history.replaceState(history.state,'',url);
      if(!tournamentVisible(S.tours[id]))toast('This tournament is no longer available.');
    }
    if(!pending)return;
    if(!tournamentVisible(S.tours[id])){
      toast('This tournament is no longer available.');
      return;
    }
    if(tab!=='tours'||ctx.tp!==id)A.tOpen({id});
    A[intent==='ticket'?'tBuy':'tRegister']({id});
  };
  const sheet=modal(`<div class="gd-sign-head"><h2 id="gd-sign-title"><span class="logo" aria-hidden="true"></span>Sign in</h2><button type="button" class="ghost close-x" aria-label="Close" data-act="close">${icon('close')}</button></div>
    ${pending?`<p class="muted gd-sign-context">${intent==='ticket'?'Buy tickets':'Register a team'} · ${esc(pending.name)}</p>`:
      guestEvent?`<p class="muted gd-sign-context">${esc(guestEvent.name)}</p>`:''}
    ${cloud.available&&!guestEvent&&!gameSection&&intent!=='ticket'?`<div class="real-sign-in"><button type="button" class="pri" data-act="realSignIn" data-id="${pending?esc(id):''}">Sign in or create an account</button><p class="muted">For coaches and parents. Your teams are saved to your account.</p></div>`:''}
    <div class="gd-demo-accounts"><p>${gameSection?'Choose a demo account to view '+(gameSection==='plays'?'Gamecast':'the box score')+'.':`${cloud.available?'Or try':'Choose'} a demo account. Changes stay in this browser.`}</p>
      ${accountGroups(choices,pick)}
    </div>
    <details class="gd-credentials"><summary tabindex="0"><span class="gd-use-credentials">Use a username and password</span><span class="gd-back-to-accounts">Back to demo accounts</span></summary>
      <form id="gd-sign-form">
        <label>Username<input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
        <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
        <p class="err" id="gd-sign-error" role="alert"></p>
        <button class="pri" type="submit">Sign in</button>
      </form>
    </details>`);
  sheet.classList.add('gd-sign-in');
  sheet.setAttribute('aria-labelledby','gd-sign-title');
  const login=sheet.querySelector('form');
  const feedback=login.querySelector('#gd-sign-error');
  const {username,password}=login.elements;
  const reject=message=>{
    feedback.textContent=message;
    for(const input of [username,password]){
      input.setAttribute('aria-invalid','true');
      input.setAttribute('aria-describedby',feedback.id);
    }
    password.focus({preventScroll:true});
    feedback.scrollIntoView({block:'nearest'});
  };
  login.oninput=()=>{
    if(!feedback.textContent)return;
    feedback.textContent='';
    for(const input of [username,password]){
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  };
  login.onsubmit=event=>{
    event.preventDefault();
    const next=authenticateDemo(username.value,password.value);
    if(next)resume(next);
    else reject('That username or password doesn’t match a demo account.');
  };
  bindAccountGroups(sheet);
  sheet.querySelectorAll('[data-demo-account]').forEach(button=>{
    button.onclick=()=>resume(demoAccounts.find(demo=>demo.id===button.dataset.demoAccount));
  });
  const credentials=sheet.querySelector('.gd-credentials');
  credentials.addEventListener('toggle',()=>{
    if(credentials.open)username.focus();
  });
}

/* ---------- render ---------- */
let rq=0;function queue(){if(!rq)rq=requestAnimationFrame(()=>{rq=0;render()})}

/* The workspace tabs scroll on a phone. Keep the current one in view and mark the side that has more. */
function markMoreTabs(nav=$('#nav')){
  const more=[nav.scrollLeft>2?'start':'',nav.scrollLeft+nav.clientWidth<nav.scrollWidth-2?'end':''].filter(Boolean).join(' ');
  if(more)nav.dataset.more=more;
  else delete nav.dataset.more;
}
function revealCurrentTab(nav=$('#nav')){
  const current=nav.querySelector('[aria-current="page"]')?.getBoundingClientRect(),view=nav.getBoundingClientRect();
  if(current?.width&&(current.left<view.left+44||current.right>view.right-44)){
    nav.scrollLeft+=current.left+current.width/2-view.left-view.width/2;
  }
  markMoreTabs(nav);
}
$('#nav').addEventListener('scroll',()=>markMoreTabs(),{passive:true});
addEventListener('resize',()=>revealCurrentTab());
document.fonts?.ready.then(()=>revealCurrentTab());

function updateLiveMarkup(current,next){
  if(current.nodeName!==next.nodeName||current.id!==next.id||
      current.dataset?.act!==next.dataset?.act||current.dataset?.id!==next.dataset?.id||current.dataset?.row!==next.dataset?.row){
    current.replaceWith(next.cloneNode(true));
    return;
  }
  if(!current.attributes){
    if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;
    return;
  }
  for(const {name} of [...current.attributes]){
    if(!next.hasAttribute(name)&&!(name==='open'&&current.matches('details[data-keep-open]')))current.removeAttribute(name);
  }
  for(const {name,value} of next.attributes){
    // An open menu stays open through a live update.
    if(current.getAttribute(name)!==value&&!(name==='aria-expanded'&&current.matches('[data-menu]')))current.setAttribute(name,value);
  }
  // Only the number that changed on an already open scoreboard moves.
  const scoreChanged = current.matches('[data-score]') && current.textContent !== next.textContent;
  updateLiveChildren(current,next);
  if(scoreChanged)tick(current);
  if(current.tagName==='SELECT'&&current.value!==next.value)current.value=next.value;
}

function updateLiveChildren(current,next){
  let existing=current.firstChild;
  for(const proposed of next.childNodes){
    if(!existing){
      current.append(proposed.cloneNode(true));
      continue;
    }
    const sibling=existing.nextSibling;
    updateLiveMarkup(existing,proposed);
    existing=sibling;
  }
  while(existing){
    const sibling=existing.nextSibling;
    existing.remove();
    existing=sibling;
  }
}

function render(){
  grid.clear();
  if(!store)return;
  const R=role(),M=md();
  // A league has no single game to show without a link, so it opens the list.
  if(!pageOpens(tab)||tab==='gameDay'&&leagueSpace()&&!new URL(location.href).searchParams.has('game'))tab=tab==='gameDay'?gamesPlace():places()[0][0];
  const place=placeOf(tab),setupPage=accountPages().find(([key])=>key===tab||key==='squads'&&tab.startsWith('season'));
  document.title=(places().find(([key])=>key===place)?.[1]||setupPage?.[1]||'Tournaments')+' | QuantaTracker';
  const ae=document.activeElement;
  const main=$('#main');
  const nav=$('#nav');
  const who=$('#who');
  const schedule=tab==='tours'&&ctx.tt==='board'&&R!=='admin'?main.querySelector('[data-tour-schedule]'):null;
  const scheduleVersions=schedule?new Map([...schedule.querySelectorAll('[data-schedule-version]')].map(fixture=>[fixture.dataset.id,fixture.dataset.scheduleVersion])):null;
  const leagueTabs=main.querySelector('.league-tabs');
  const leaguePosition=leagueTabs?.scrollLeft||0;
  const fid=ae?.id&&main.contains(ae)?ae.id:null;
  const sel=fid?[ae.selectionStart,ae.selectionEnd]:null;
  const action=ae?.dataset?.act;
  const actionId=ae?.dataset?.id;
  const actionBracket=ae?.dataset?.b;
  const actionRoot=action&&[main,nav,who].find(root=>root.contains(ae));
  const focusedTicket=ae?.matches('.tix')&&main.contains(ae)?ae.dataset.id:'';
  const readyTicket=focusedTicket&&!ae.classList.contains('used');

  // One set of places for everyone. On a phone it is the bar at the bottom.
  const navHtml=places().map(([k,l])=>`<button type="button" data-act="tab" data-id="${k}"${k===place?' aria-current="page"':''}>${icon(placeIcons[l])}<span>${l}</span></button>`).join('');
  if(nav.innerHTML!==navHtml){
    const position=nav.scrollLeft;
    nav.innerHTML=navHtml;
    nav.scrollLeft=position;
    revealCurrentTab(nav);
  }
  const previewName=R==='admin'?'Organizer':R==='official'?(M==='tour'?'Staff preview':'Official preview'):(M==='tour'?'Guest preview':'Player preview');

  // Demo mode: the name in the top right is a button that switches accounts (and, for organizers, preview roles).
  const whoName=viewAs?previewName:esc(account?.label||'');
  const whoHtml=tab==='play'&&!hosted&&!account?`<button type="button" class="gd-header-button" aria-haspopup="dialog" data-act="playerProfile">${icon('user')}Profile</button>`:account?`${viewAs?'<button type="button" class="gd-header-button" data-act="previewLegacyRole" data-id="">Exit preview</button>':''}<button class="gd-account-button${setupPage?' here':''}" type="button" data-act="switchRole" aria-haspopup="dialog" aria-label="Account menu. ${viewAs?`Viewing as ${whoName}`:`Signed in as ${whoName}`}">${icon('user')}<span>${whoName}</span><span class="role-caret" aria-hidden="true"></span></button>`
    :`<button type="button" class="gd-header-button" data-act="signIn">${icon('user')}Sign in</button>`;
  if(who.innerHTML!==whoHtml)who.innerHTML=whoHtml;

  if(tab==='play'){
    // It draws itself, so a live update elsewhere never interrupts a shot.
    let node=main.querySelector('[data-play-view]');
    if(!node){main.innerHTML='<div data-play-view></div>';node=main.firstElementChild}
    quick.mount(node,playTarget===undefined?quick.view():playTarget);
    playTarget=undefined;
    nameBar(main);
    slide();remember();
    return;
  }
  if(tab==='import'){
    let node=main.querySelector('[data-import-view]');
    if(!node){main.innerHTML='<div class="import-page" data-import-view></div>';node=main.firstElementChild}
    importer.mount(node);
    nameBar(main);
    slide();remember();
    return;
  }
  try{
    const freshness=showingSavedSchedule()&&tab!=='gameDay'?savedScheduleFreshness():'';
    const savedSchedule=showingSavedSchedule()&&tab!=='gameDay'?`<div class="gd-schedule-notice"><div role="status"><span>Using saved schedule</span>${freshness?`<small>${esc(freshness)}</small>`:''}</div><button class="btn sm" type="button" data-act="retryLoad"><span data-retry-label>Check for updates</span></button></div>`:'';
    const content=savedSchedule+V[tab]();
    const shown=main.firstElementChild;
    const gameView=tab==='gameDay'&&shown?.dataset.gameDayView;
    const matchSurfaces={
      tours:['data-tournament-view','data-tour-index'],
      manage:['data-league'],overview:['data-campus-overview'],home:['data-campus-home','data-home'],games:['data-games'],work:['data-official-work'],
      leagues:['data-campus-leagues'],team:['data-campus-team'],player:['data-player-view'],
    }[tab]||[];
    const liveSurface=matchSurfaces.map(attribute=>[attribute,main.querySelector(`[${attribute}]`)]).find(([,element])=>element);
    if(gameView||liveSurface){
      // Keep focused controls and disclosure state during updates.
      const template=document.createElement('template');
      template.innerHTML=content;
      const next=template.content.firstElementChild;
      const [attribute,surface]=liveSurface||[];
      const updated=attribute&&template.content.querySelector(`[${attribute}]`);
      if(gameView&&next?.dataset.gameDayView===gameView&&next.dataset.viewAccount===shown.dataset.viewAccount){
        // Keep the same scoring play when switching chart modes. New scores follow the latest play.
        const plot=shown.querySelector('.plot');
        const selected=Number(plot?.getAttribute('aria-valuenow'));
        const steps=plot?.getAttribute('aria-valuemax');
        updateLiveMarkup(shown,next);
        const updatedPlot=shown.querySelector('.plot');
        if(steps && updatedPlot?.getAttribute('aria-valuemax')===steps)inspectScore(updatedPlot,selected);
      }
      else if(updated&&updated.getAttribute(attribute)===surface.getAttribute(attribute))updateLiveChildren(main,template.content);
      else main.replaceChildren(template.content);
    }else main.innerHTML=content;
    grid.refresh();
    flyHomeShot();
    playHomeLive($('.home-live'),$('.home-live')&&heroStory,esc);
    playHomeSeason($('.home-season'));
    const courtBoard=main.querySelector('#court-board');
    if(courtBoard)main.querySelector('#court-board-hint').hidden=courtBoard.scrollWidth<=courtBoard.clientWidth;
    const leagueStrip=main.querySelector('.league-tabs');
    if(leagueStrip){
      if(leagueStrip.dataset.league===leagueTabs?.dataset.league)leagueStrip.scrollLeft=leaguePosition;
      const active=leagueStrip.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
      const bounds=leagueStrip.getBoundingClientRect();
      if(active?.left<bounds.left)leagueStrip.scrollLeft+=active.left-bounds.left;
      if(active?.right>bounds.right)leagueStrip.scrollLeft+=active.right-bounds.right;
    }
    for(const table of main.querySelectorAll('table.stack')){
      const labels=[...table.tHead?.rows[0]?.cells||[]].map(cell=>cell.textContent.trim());
      for(const body of table.tBodies)for(const row of body.rows)for(const cell of row.cells){
        const label=labels[cell.cellIndex];
        if(cell.colSpan===1&&label&&!cell.hasAttribute('data-l'))cell.dataset.l=label;
      }
    }
  }catch(e){console.error(e);main.innerHTML='<section class="card"><h2>Can’t open this view</h2><button class="btn" data-act="goHome">Back to Home</button></section>'}
  if(fid){const el=document.getElementById(fid);if(el&&el!==ae){el.focus({preventScroll:true});if(sel[0]!=null)try{el.setSelectionRange(...sel)}catch(e){}}}
  else if(actionRoot&&!ae.isConnected){
    [...actionRoot.querySelectorAll('[data-act]')].find(element=>element.dataset.act===action&&element.dataset.id===actionId&&element.dataset.b===actionBracket)?.focus({preventScroll:true});
  }
  else if(focusedTicket){
    const ticket=main.querySelector(`.tix[data-id="${CSS.escape(focusedTicket)}"]`);
    if(readyTicket&&ticket?.classList.contains('used')){
      focusTicket(ticket);
      announce(ticket.querySelector('[data-act="tNextTicket"]')?'Ticket admitted. Choose Next ticket when you’re ready.':'Ticket admitted.');
    }else if(ticket&&!ae.isConnected)focusTicket(ticket);
  }
  const openSheet=$('#modal').firstElementChild;
  if(scheduleVersions&&main.querySelector('[data-tour-schedule]')?.dataset.tourSchedule===schedule.dataset.tourSchedule){
    const changed=[...main.querySelectorAll('[data-schedule-version]')].filter(fixture=>scheduleVersions.has(fixture.dataset.id)&&
      scheduleVersions.get(fixture.dataset.id)!==fixture.dataset.scheduleVersion&&previousScheduleText(S.games[fixture.dataset.id]));
    if(changed.length===1){
      const game=S.games[changed[0].dataset.id];
      announce(`${teamLabel(game,'home')} vs ${teamLabel(game,'away')} moved to ${fmtWhen(game.when)} · ${game.location||'Court TBD'}.`);
    }else if(changed.length)announce(`Schedule updated for ${changed.length} games.`);
  }
  gameDay.refreshOpenDialog(openSheet);
  sheetUpdates.get(openSheet)?.();
  siteFoot();
  const [page,section]=sceneOf(main);
  nameBar(main);
  enter(main,page,section);
  slide();
  remember();
}
// Computers get a way on at the end of every page. A phone already has its bar.
function siteFoot(){
  const foot=$('#foot');
  if(!foot)return;
  const html=`<div><span class="brand"><span class="logo" aria-hidden="true"></span><span class="wordmark"><b>Quanta</b>Tracker</span></span>
    <nav aria-label="More pages">${places().map(([id,label])=>`<button type="button" data-act="tab" data-id="${id}">${label}</button>`).join('')}</nav>
    ${hosted?'':realDirector()?`<p>${tourNote?'Changes are kept on this device until we can reach your account.':'Your tournaments are saved to your account.'}</p>`:'<p>Teams, players and games are samples. Changes stay in this browser.</p>'}</div>`;
  if(foot._html!==html){foot._html=html;foot.innerHTML=html}
}
// On a phone the bar at the top carries the page's name, so the page itself can start right under it.
function nameBar(main){
  const title=main.querySelector(':scope > .gd-heading > h1, [data-play-view] > [data-part=home] > .gd-heading > h1');
  $('.bar-title').textContent=title?.textContent||'';
  document.body.classList.toggle('named-bar',Boolean(title));
}
document.addEventListener('play-screen',()=>nameBar($('#main')));
/* Which screen is showing, and which tab inside it. Filters and live updates don't count as a new screen. */
function sceneOf(main){
  const open=main.querySelector('.tour-tabs [aria-selected=true], .league-tabs [aria-selected=true], .match-tabs [aria-pressed=true]');
  const place=tab==='gameDay'?gameDay.selectedId():tab==='player'?person.id:JSON.stringify([ctx.tp,ctx.lp,ctx.lv]);
  return [[me,viewAs,md(),tab,place].join('|'),open?.dataset.id||open?.textContent.trim()||''];
}

/* ---------- actions ---------- */
const sportFields=s=>[{k:'name',label:'Sport name',value:s.name,req:1,ph:'Basketball'},{k:'minRoster',label:'Minimum roster',type:'number',min:1,value:s.minRoster??5},{k:'maxRoster',label:'Maximum roster',type:'number',min:1,value:s.maxRoster??12},{k:'minToPlay',label:'Fewest players to avoid a forfeit',type:'number',min:1,value:s.minToPlay??4},{k:'ejectionGames',label:'Automatic suspension after an ejection (games; player must also be cleared)',type:'number',min:0,value:s.ejectionGames??1},{k:'allowTies',label:'Allow ties in the regular season',type:'check',value:s.allowTies}];
const cleanSport=d=>({...d,minRoster:+d.minRoster||1,maxRoster:+d.maxRoster||99,minToPlay:+d.minToPlay||1,ejectionGames:+d.ejectionGames||0});
const DATES=[['regOpen','Registration opens'],['regDeadline','Registration closes'],['seasonStart','Regular season starts'],['seasonEnd','Regular season ends'],['playoffStart','Playoffs start'],['playoffEnd','Playoffs end']];
const leagueFields=(l,canAdd)=>[{k:'name',label:'League name',value:l.name,req:1,ph:'Men’s Open'},{k:'sport',label:'Sport',type:'select',value:l.sport,options:[...arr('sports').sort((a,b)=>a.name.localeCompare(b.name)).map(s=>[s.id,s.name]),...(canAdd?[['__new','+ Add a new sport…']]:[])]},{k:'season',label:'Season',value:l.season,ph:'Spring 2027'},{k:'division',label:'Division',type:'select',value:l.division||'Open',options:['Open','Men’s','Women’s','Co-Rec','Competitive','Recreational'].map(x=>[x,x])},
  {type:'heading',label:'Season timeline',ph:'Everyone sees these dates. Leave any blank if it’s not decided yet.'},...DATES.map(([k,label])=>({k,label,type:'date',value:l[k]})),
  {type:'heading',label:'Rules for this league'},{k:'maxTeams',label:'Maximum teams (blank = no limit)',type:'number',min:2,value:l.maxTeams},{k:'minSport',label:'Min. sportsmanship average for playoffs (1–5, blank = none)',type:'number',value:l.minSport},{k:'allowTeams',label:'Players can create teams (during the registration dates)',type:'check',value:l.allowTeams??true},{k:'requireCheckin',label:'Require check-in: officials must check each player in before every game',type:'check',value:l.requireCheckin??true},{k:'waiver',label:'Waiver players must sign before joining a team (blank = none)',type:'area',value:l.waiver,ph:'Paste your participation waiver here'}];
const seasonLabel=L=>{if(L?.season)return L.season;const d=L?.seasonStart||L?.regOpen||L?.playoffStart;if(!d)return '';const[y,m]=d.split('-').map(Number);return `${m<=5?'Spring':m<=7?'Summer':'Fall'} ${y}`};
const WZ=[['basics','Basics'],['format','Format'],['dates','Dates'],['teams','Teams'],['day','Game day'],['waiver','Waiver'],['rules','Rules'],['review','Review']];
let wzDraft=null,wzFiles={};try{wzDraft=JSON.parse(localStorage.getItem(draftKey)||'null')}catch(e){}
const saveDraft=d=>{
  wzDraft=d;
  try{
    if(d)localStorage.setItem(draftKey,JSON.stringify(d));
    else localStorage.removeItem(draftKey);
  }catch(e){toast('This browser could not save your draft.')}
};
const draftCard=()=>wzDraft?`<section class="card draftcard"><div class="card-head"><div><h2>${wzDraft.w?.name?`Finish setting up ${esc(wzDraft.w.name)}`:'Finish setting up your league'}</h2><p class="muted">Draft saved${wzDraft.at?' '+esc(fmtWhen(wzDraft.at)):''}. Players can’t see it yet.</p></div><span class="row"><button class="ghost" data-act="dropDraft">Discard draft</button><button class="pri" data-act="setup">Continue setup</button></span></div></section>`:'';
const defaultSB=()=>({nights:{1:['18:00','19:00','20:00','21:00'],2:['18:00','19:00','20:00','21:00'],3:['18:00','19:00','20:00','21:00'],4:['18:00','19:00','20:00','21:00']},links:[],locs:[{id:'c1',name:'Court 1'}],offc:[],cap:'',mode:'times'});
const addHour=t=>{const[h,m]=(t||'17:00').split(':').map(Number);return `${pad(Math.min(23,h+1))}:${pad(m)}`};
const ap=t=>`${t12(t)} ${+t.split(':')[0]<12?'AM':'PM'}`;
const TIMEOPTS=cur=>{const o=[];for(let m=6*60;m<24*60;m+=15)o.push(`${pad(Math.floor(m/60))}:${pad(m%60)}`);if(cur&&!o.includes(cur))o.push(cur);return o.sort().map(t=>`<option value="${t}"${t===cur?' selected':''}>${(()=>{const[h,mi]=t.split(':').map(Number);return `${(h%12)||12}:${pad(mi)} ${h<12?'AM':'PM'}`})()}</option>`).join('')};
const abbr=n=>{const w=String(n).trim().split(/\s+/),d=(n.match(/\d+$/)||[''])[0];return (w.filter(x=>!/^\d+$/.test(x)).map(x=>x[0]).join('').toUpperCase().slice(0,2)||'C')+d};
function normSB(st){if(!st.nights){const n={},l=[];(st.days||[]).forEach(d=>(st.groups||[]).forEach(g=>{const ts=Array.isArray(g)?g:g.times;n[d]=[...new Set([...(n[d]||[]),...ts])].sort();if(!(st.off||[]).includes(d+'_'+g.id))l.push({id:rid(),day:d,times:[...ts]})}));st.nights=n;st.links=l}
  st.links=st.links||[];st.mode=st.mode||'times';st.offc=st.offc||[];st.locs=(st.locs||[]).map((x,i)=>typeof x==='string'?{id:'c'+(i+1)+rid().slice(0,3),name:x}:x);if(!st.locs.length)st.locs=[{id:'c1',name:'Court 1'}];
  Object.keys(st.nights).forEach(d=>st.nights[d]=[...new Set(st.nights[d].filter(Boolean))].sort());
  st.links=st.links.map(l=>({...l,times:l.times.filter(t=>(st.nights[l.day]||[]).includes(t)).sort()})).filter(l=>l.times.length);return st}
const unlinked=(st,d)=>(st.nights[d]||[]).filter(t=>!st.links.some(l=>+l.day===+d&&l.times.includes(t)));
const courtsAt=(st,d,t)=>st.locs.filter(l=>l.name.trim()&&!st.offc.includes(`${d}|${t}|${l.id}`));
function builderPlan(st){normSB(st);if(!st.locs.some(l=>l.name.trim()))return 'Name at least one court or location.';
  if(!st.links.length)return 'Link game times into slots in step 2.';
  if(st.cap!=null&&st.cap!==''&&(!Number.isSafeInteger(+st.cap)||+st.cap<1))return 'Enter a whole number of teams for each slot.';
  const out=[];
  for(const l of st.links){const spots=l.times.flatMap(t=>courtsAt(st,l.day,t).map(c=>[t,c.name.trim()]));const bad=l.times.find(t=>!courtsAt(st,l.day,t).length);if(bad)return `${DAYS[l.day]} ${ap(bad)} has no court available. Turn a court on or unlink that time.`;
    out.push({id:rid(),day:+l.day,times:[...l.times],locs:[...new Set(spots.map(x=>x[1]))],spots,cap:+st.cap||2*spots.length})}
  return out.sort((a,b)=>a.day-b.day||a.times[0].localeCompare(b.times[0]))}
function mountSlotBuilder(el,st){normSB(st);let sel={day:null,times:[]};
  const draw=focusTarget=>{
    const active=document.activeElement;
    const previous=el.contains(active)?(active.id?'#'+CSS.escape(active.id):[...active.attributes]
      .filter(attribute=>attribute.name.startsWith('data-')).map(({name,value})=>`[${name}="${CSS.escape(value)}"]`).join('')):'';
    normSB(st);const days=Object.keys(st.nights).map(Number).sort(),free=DAYS.map((d,i)=>i).filter(i=>!days.includes(i)),multi=st.locs.length>1,capL=l=>+st.cap||2*l.times.reduce((n,t)=>n+courtsAt(st,l.day,t).length,0);
    const loose=days.reduce((n,d)=>n+unlinked(st,d).length,0),plan=builderPlan(st);
    const tabs=`<div class="seg" style="margin-bottom:12px"><button type="button" data-mode="times" aria-pressed="${st.mode==='times'}">1. Game times</button><button type="button" data-mode="link" aria-pressed="${st.mode==='link'}">2. Make slots</button></div>`;
    const addNight=free.length?`<select data-addday aria-label="Add a night"><option value="">+ Night</option>${free.map(i=>`<option value="${i}">${DAYL[i]}</option>`).join('')}</select>`:'';
    const body=st.mode==='times'?`<div class="nights">${days.map(d=>`<div class="night"><div class="nh"><b>${DAYS[d]}</b><button type="button" class="x" data-rmday="${d}" aria-label="Remove ${DAYL[d]}">×</button></div>${st.nights[d].map((t,j)=>`<div class="trow"><span class="tchip"><select data-d="${d}" data-j="${j}" aria-label="${DAYL[d]} game time">${TIMEOPTS(t)}</select><button type="button" class="x" data-rmt="${d}_${j}" aria-label="Remove time">×</button></span>${multi?`<div class="cps">${st.locs.map(c=>{const on=!st.offc.includes(`${d}|${t}|${c.id}`);return `<button type="button" class="cp${on?' on':''}" data-ct="${d}|${t}|${c.id}" aria-pressed="${on}" title="${esc(c.name)}" aria-label="${esc(c.name)} at ${DAYL[d]} ${ap(t)}: ${on?'available':'not available'}">${esc(abbr(c.name))}</button>`}).join('')}</div>`:''}</div>`).join('')}<button type="button" class="mini" data-addt="${d}">+ Time</button></div>`).join('')}<div class="night addn">${addNight}</div></div>`
      :`<div class="nights">${days.map(d=>{const ls=st.links.filter(l=>+l.day===d),un=unlinked(st,d);return `<div class="night"><div class="nh"><b>${DAYS[d]}</b></div>${[...ls.map(l=>({k:'l',t:l.times[0],l})),...un.map(t=>({k:'u',t}))].sort((a,b)=>a.t.localeCompare(b.t)).map(x=>x.k==='l'?`<div class="lk"><div><b>${esc(andList(x.l.times.map(t=>t12(t))))} ${+x.l.times[x.l.times.length-1].split(':')[0]<12?'AM':'PM'}</b><small>${capL(x.l)} teams</small></div><button type="button" class="x" data-unlink="${x.l.id}" aria-label="Unlink this slot">×</button></div>`:`<button type="button" class="tb${sel.day===d&&sel.times.includes(x.t)?' on':''}" data-pick="${d}_${x.t}" aria-pressed="${sel.day===d&&sel.times.includes(x.t)}">${ap(x.t)}</button>`).join('')}</div>`}).join('')}</div>
        <div class="linkbar"><span>${sel.times.length?`<b>${DAYS[sel.day]} ${esc(andList(sel.times.map(t=>t12(t))))}</b>`:'Tap times on one night, then link them.'}</span><span class="row"><button type="button" class="btn sm" data-link${sel.times.length?'':' disabled'}>Link as a slot</button>${loose?`<button type="button" class="btn sm" data-pairall>Pair the rest in twos</button>`:''}</span></div>`;
    const courts=`<div class="row courts" style="gap:8px"><b class="lbl2">Courts</b>${st.locs.map((l,i)=>`<span class="tchip"><input data-loc="${i}" value="${esc(l.name)}" aria-label="Court ${i+1} name" placeholder="Court name">${multi?`<span class="ab">${esc(abbr(l.name))}</span><button type="button" class="x" data-rml="${i}" aria-label="Remove ${esc(l.name)}">×</button>`:''}</span>`).join('')}<button type="button" class="mini" data-addl>+ Court</button></div>`;
    el.innerHTML=courts+tabs+body+`<div class="sgfoot"><div><div class="row" style="gap:8px"><b class="lbl2">Teams per slot</b><label class="chk" style="margin:0"><input type="checkbox" id="capauto"${st.cap?'':' checked'}> Auto</label>${st.cap?`<input type="number" min="2" id="capn" value="${esc(st.cap)}" style="width:90px;margin:0" aria-label="Teams per slot">`:''}</div><div class="hint" style="margin-top:2px">How many teams can sign up for each slot. Auto fits 2 teams per game.</div></div>
      <div class="sumbox" aria-live="polite"><b>${typeof plan==='string'?0:plan.length} slot${typeof plan!=='string'&&plan.length===1?'':'s'}</b>${loose?` <span style="color:var(--hotink)">· ${loose} game time${loose===1?' isn’t':'s aren’t'} in a slot yet</span>`:typeof plan!=='string'?' <span class="muted">· each team picks one</span>':''}${st.mode==='times'&&!st.links.length?` <button type="button" class="btn sm" data-mode="link">Make slots</button>`:''}</div>`;
    const q=x=>el.querySelectorAll(x);
    q('[data-mode]').forEach(b=>b.onclick=()=>{st.mode=b.dataset.mode;sel={day:null,times:[]};draw()});
    q('[data-addday]').forEach(sl=>sl.onchange=()=>{if(sl.value==='')return;const d=+sl.value,pd=days[days.length-1],prev=st.nights[pd];st.nights[d]=prev?[...prev]:['18:00','19:00'];if(prev)st.offc=[...st.offc,...st.offc.filter(k=>k.startsWith(pd+'|')).map(k=>d+k.slice(String(pd).length))];draw()});
    q('[data-rmday]').forEach(b=>b.onclick=()=>{const d=+b.dataset.rmday;delete st.nights[d];st.links=st.links.filter(l=>+l.day!==d);st.offc=st.offc.filter(k=>!k.startsWith(d+'|'));draw()});
    q('[data-d]').forEach(i=>i.onchange=()=>{const d=+i.dataset.d,old=st.nights[d][+i.dataset.j];st.nights[d][+i.dataset.j]=i.value;st.offc=st.offc.map(k=>k.startsWith(`${d}|${old}|`)?`${d}|${i.value}|`+k.split('|')[2]:k);draw()});
    q('[data-addt]').forEach(b=>b.onclick=()=>{const a=st.nights[+b.dataset.addt];a.push(addHour(a[a.length-1]));draw()});
    q('[data-rmt]').forEach(b=>b.onclick=()=>{const[d,j]=b.dataset.rmt.split('_').map(Number);const t=st.nights[d].splice(j,1)[0];st.offc=st.offc.filter(k=>!k.startsWith(`${d}|${t}|`));draw()});
    q('[data-pick]').forEach(b=>b.onclick=()=>{const[d,t]=b.dataset.pick.split('_');if(sel.day!==+d)sel={day:+d,times:[]};sel.times=sel.times.includes(t)?sel.times.filter(x=>x!==t):[...sel.times,t].sort();if(!sel.times.length)sel.day=null;draw()});
    q('[data-link]').forEach(b=>b.onclick=()=>{
      if(!sel.times.length)return;
      const link={id:rid(),day:sel.day,times:[...sel.times]};
      st.links.push(link);sel={day:null,times:[]};
      draw(`[data-unlink="${link.id}"]`);
    });
    q('[data-unlink]').forEach(b=>b.onclick=()=>{
      const link=st.links.find(item=>item.id===b.dataset.unlink);
      if(!link)return;
      st.links=st.links.filter(item=>item.id!==link.id);
      draw(`[data-pick="${link.day}_${link.times[0]}"]`);
    });
    q('[data-pairall]').forEach(b=>b.onclick=()=>{days.forEach(d=>{const u=unlinked(st,d);for(let i=0;i+1<u.length;i+=2)st.links.push({id:rid(),day:d,times:[u[i],u[i+1]]})});sel={day:null,times:[]};draw()});
    q('[data-loc]').forEach(input=>input.oninput=()=>{
      const court=st.locs[+input.dataset.loc];
      court.name=input.value;
      const chip=input.closest('.tchip');
      const shortName=chip.querySelector('.ab'),remove=chip.querySelector('[data-rml]');
      if(shortName)shortName.textContent=abbr(court.name);
      if(remove)remove.setAttribute('aria-label',`Remove ${court.name||'court'}`);
      for(const control of q('[data-ct]')){
        const [day,time,id]=control.dataset.ct.split('|');
        if(id!==court.id)continue;
        control.title=court.name;
        control.textContent=abbr(court.name);
        const availability=control.getAttribute('aria-pressed')==='true'?'available':'not available';
        control.setAttribute('aria-label',`${court.name||'Court'} at ${DAYL[day]} ${ap(time)}: ${availability}`);
      }
    });
    q('[data-addl]').forEach(b=>b.onclick=()=>{st.locs.push({id:'c'+rid(),name:`Court ${st.locs.length+1}`});draw();el.querySelector(`[data-loc="${st.locs.length-1}"]`)?.select()});
    q('[data-rml]').forEach(b=>b.onclick=()=>{const c=st.locs.splice(+b.dataset.rml,1)[0];st.offc=st.offc.filter(k=>!k.endsWith('|'+c.id));draw()});
    q('[data-ct]').forEach(b=>b.onclick=()=>{const k=b.dataset.ct;st.offc=st.offc.includes(k)?st.offc.filter(x=>x!==k):[...st.offc,k];draw()});
    el.querySelector('#capauto').onchange=e=>{st.cap=e.target.checked?'':'4';draw()};
    const cn=el.querySelector('#capn');if(cn)cn.oninput=()=>{
      st.cap=cn.value;
      for(const link of st.links){
        const label=el.querySelector(`[data-unlink="${link.id}"]`)?.previousElementSibling?.querySelector('small');
        if(label)label.textContent=`${capL(link)} teams`;
      }
    };
    if(focusTarget||previous){
      const target=el.querySelector(focusTarget||previous)||el.querySelector('.seg [aria-pressed="true"]');
      target?.focus({preventScroll:!focusTarget});
    }
  };
  draw()}
function leagueWizard(L,fresh,startAt){const edit=!!L,sorted=()=>arr('sports').sort((a,b)=>a.name.localeCompare(b.name));if(fresh){saveDraft(null);wzFiles={}}const resumed=!edit&&!!wzDraft;
  const w=edit?{...L,format:L.noSeason?'bracket':L.noPlayoffs?'season':'both',playoffs:!L.noPlayoffs,hasSeason:!L.noSeason,slotB:defaultSB(),useSlots:!!L.slots?.length,limitTeams:L.maxTeams?(L.slots?.length&&+L.maxTeams===L.slots.reduce((n,x)=>n+(+x.cap||0),0)?'slots':true):false,hasMin:!!L.minSport,waiverMode:L.waiverFile||L.waiverPending?'file':L.waiver?'text':'none',quizOn:quizOn(L),quiz:L.quiz?JSON.parse(JSON.stringify(L.quiz)):{questions:[],pass:''},requireCheckin:L.requireCheckin??false}
    :{division:'',sport:sorted()[0]?.id||'',format:null,playoffs:null,hasSeason:null,slotB:defaultSB(),useSlots:null,limitTeams:null,hasMin:null,waiverMode:null,quizOn:null,requireCheckin:null,quiz:{questions:[],pass:''},slotDays:[1,2,3,4],slotLines:'18:00, 19:00\n20:00, 21:00',slotLocs:'Court 1',slotCap:''};
  w.gameMinutes=leagueGameMinutes(L);
  const startingWaiverMode=w.waiverMode;
  const startingRules=new Map(Object.values(S.sports).map(sport=>[sport.id,sport.rules||'']));
  let step=0,seen=edit?WZ.length-1:0,file=null,wfile=null,hl=null,banner=resumed;const sp=()=>S.sports[w.sport];
  if(resumed){Object.assign(w,wzDraft.w);if(!w.slotB)w.slotB=defaultSB();step=wzDraft.step||0;seen=wzDraft.seen||0;hl=wzDraft.hl??null;file=wzFiles.file||null;wfile=wzFiles.wfile||null;if(w.sport&&!S.sports[w.sport])w.sport=sorted()[0]?.id||''}
  if(edit&&startAt!=null)step=startAt;
  const keepDraft=()=>{saveDraft({w,step,seen,hl,at:nowS()});wzFiles={file,wfile}};let drafted=resumed;
  const read=sh=>{sh.querySelectorAll('[data-w]').forEach(el=>{const k=el.dataset.w;if(el.type==='radio'){if(el.checked)w[k]=el.value==='1'?true:el.value==='0'?false:el.value}else w[k]=el.value.trim()});
    const h=sh.querySelector('#hl');if(h)hl=h.value;
    w.playoffs=w.format?w.format!=='season':null;w.hasSeason=w.format?w.format!=='bracket':null;
    if(sh.querySelector('[data-qq]'))w.quiz.questions=w.quiz.questions.map((q,i)=>({q:sh.querySelector(`[data-qq="${i}"]`).value.trim(),opts:[0,1,2,3].map(j=>sh.querySelector(`[data-qo="${i}_${j}"]`).value.trim()),a:+(sh.querySelector(`[name=qa${i}]:checked`)?.value??0)}));
    const qp=sh.querySelector('#qp');if(qp)w.quiz.pass=qp.value};
  const slotPlan=()=>builderPlan(w.slotB);
  const slotCapTotal=()=>{if(!(w.hasSeason&&w.useSlots))return 0;const p=edit&&L.slots?.length?L.slots:slotPlan();return Array.isArray(p)?p.reduce((n,x)=>n+(+x.cap||0),0):0};
  const forField=(message,key)=>({message,field:`[data-w="${key}"]`});
  const check=index=>{
    const key=WZ[index][0];
    if(key==='basics'){
      if(!w.name)return forField('Give the league a name.','name');
      if(!w.sport||!S.sports[w.sport])return {message:'Pick a sport, or add a new one.',field:'[data-w="sport"],#addsp'};
    }
    if(key==='format'){
      if(!w.format)return forField('Choose the league format.','format');
      if(w.hasSeason&&w.useSlots==null)return forField('Choose whether teams sign up for weekly time slots.','useSlots');
      if(w.hasSeason&&w.useSlots&&!(edit&&L.slots?.length)){
        const problem=slotPlan();
        if(typeof problem==='string')return {message:problem};
      }
    }
    if(key==='dates')return checkDates(datesOf(w));
    if(key==='teams'){
      if(w.limitTeams==null||w.limitTeams==='slots'&&!slotCapTotal())return forField('Choose a team limit.','limitTeams');
      if(w.limitTeams===true&&(!Number.isSafeInteger(+w.maxTeams)||+w.maxTeams<2))return forField('Enter a whole-number team limit of at least 2.','maxTeams');
      if(w.playoffs&&w.hasSeason){
        if(w.hasMin==null)return forField('Choose whether teams need a sportsmanship average to make the playoffs.','hasMin');
        if(w.hasMin&&!(+w.minSport>=1&&+w.minSport<=5))return forField('The sportsmanship minimum must be between 1 and 5.','minSport');
      }
    }
    if(key==='day'){
      if(w.requireCheckin==null)return forField('Choose whether players must check in before games.','requireCheckin');
      if(!Number.isInteger(+w.gameMinutes)||+w.gameMinutes<10||+w.gameMinutes>180)return forField('Set a game length from 10 to 180 minutes.','gameMinutes');
    }
    if(key==='waiver'){
      if(!w.waiverMode)return forField('Choose whether players sign a waiver.','waiverMode');
      if(w.waiverMode==='text'&&!w.waiver)return forField('Paste the waiver text, or pick another option.','waiver');
    }
    if(key==='rules'){
      if(w.quizOn==null)return forField('Choose whether players take a rules quiz.','quizOn');
      if(w.quizOn){
        const questions=w.quiz.questions;
        if(!questions.length)return {message:'Add at least one quiz question.',field:'#qadd'};
        for(const [i,question] of questions.entries()){
          if(!question.q)return {message:`Question ${i+1} needs its question text.`,field:`[data-qq="${i}"]`};
          if(question.opts.filter(Boolean).length<2)return {message:`Question ${i+1} needs at least two answer choices.`,field:`[data-qo="${i}_${question.opts.findIndex(answer=>!answer)}"]`};
          if(!question.opts[question.a])return {message:`Question ${i+1}: mark which answer is correct.`,field:`[name="qa${i}"]:checked`};
        }
        if(!Number.isInteger(+w.quiz.pass)||+w.quiz.pass<1||+w.quiz.pass>questions.length){
          return {message:`Set a whole-number passing score between 1 and ${questions.length}.`,field:'#qp'};
        }
      }
    }
  };
  const datesOf=x=>{const o={...x};if(!x.playoffs){o.playoffStart='';o.playoffEnd=''}if(!x.hasSeason){o.seasonStart='';o.seasonEnd=''}return o};
  const showDate=d=>(w.playoffs||!d.startsWith('playoff'))&&(w.hasSeason||!d.startsWith('season'));
  const opt=(k,v,t,d)=>{const cur=w[k]===true?'1':w[k]===false?'0':w[k];return `<label class="opt"><input type="radio" name="${k}" data-w="${k}" value="${v}"${cur===v?' checked':''}><span><b>${t}</b><small>${d}</small></span></label>`};
  const inp=(k,label,type='text',hint='',ph='',dis)=>`<label>${label}${hint?`<span class="hint">${hint}</span>`:''}<input data-w="${k}" type="${type}" value="${esc(w[k]??'')}" placeholder="${esc(ph)}"${type==='number'?' min="1" inputmode="numeric"':''}${dis?' disabled':''}></label>`;
  const opn=' <span class="muted" style="font-weight:400">(optional)</span>';
  const fileRow=(f,cur,id,label)=>f?`<div class="row sp filebox"><span>Ready to upload: <b>${esc(f.name)}</b></span><button type="button" class="ghost sm" data-remove-document="${id}">Remove</button></div>`:cur?`<div class="row sp filebox"><span>Current: <b>${esc(cur.name)}</b></span><button type="button" class="btn sm" data-upload-document="${id}">Replace</button></div>`:`<button type="button" class="btn" data-upload-document="${id}">${label}</button>`;
  const body=()=>{const k=WZ[step][0],s=sp();
    if(k==='basics')return `${inp('name','League name','text','','Men’s Open')}<label>Sport<span class="hint">The sport sets roster sizes, forfeit and ejection rules, and the rules document. Every league of that sport shares them.</span>${sorted().length?`<select data-w="sport">${sorted().map(x=>`<option value="${esc(x.id)}"${x.id===w.sport?' selected':''}>${esc(x.name)}</option>`).join('')}<option value="__new">+ Add a new sport…</option></select>`:''}</label>${sorted().length?'':'<button type="button" class="btn" id="addsp" style="margin-bottom:10px">Add your first sport</button>'}
      <label>Division${opn}<span class="hint">A label to help players find the right league. It doesn’t limit who can join.</span><select data-w="division">${['','Open','Men’s','Women’s','Co-Rec','Competitive','Recreational'].map(x=>`<option value="${esc(x)}"${(w.division||'')===x?' selected':''}>${x||'None'}</option>`).join('')}</select></label>`;
    if(k==='format'){const has=edit&&L.slots?.length;return `<div class="fl">League format</div>${opt('format','both','Regular season, then playoffs','Teams play a schedule, then the top teams move on to a bracket.')}${opt('format','season','Regular season only','No playoffs. The team at the top of the standings is the champion.')}${opt('format','bracket','Playoffs only (one-time bracket)','No regular season. Teams go straight into a bracket, like a weekend tournament.')}
      ${w.hasSeason?`<div class="fl">Weekly time slots</div>${opt('useSlots','1','Yes, teams sign up for a weekly time slot','Teams pick a night and time, like Tuesdays at 6 or 7 PM, and only play the other teams in that slot.')}${opt('useSlots','0','No, games can be on any night','You set the dates and times when you build the schedule.')}
      ${w.useSlots?has?`<p class="filebox">${L.slots.length} time slots are set up. Add or remove them from the league’s <b>Settings</b> tab.</p>`:'<div class="sub" id="sbx"></div>':''}`:''}`}
    if(k==='dates')return `<p class="hint">Everyone sees these dates. Registration opens and closes on its own, and the schedule starts on the season start date. Leave any blank if it’s not decided yet.</p><div class="two">${DATES.filter(([d])=>showDate(d)).map(([d,l])=>inp(d,l,'date')).join('')}</div>`;
    if(k==='teams'){const ro=w.regOpen,rc=w.regDeadline,sc=slotCapTotal();if(sc&&w.limitTeams==null)w.limitTeams='slots';if(!sc&&w.limitTeams==='slots')w.limitTeams=null;return `<div class="fl">Maximum number of teams</div>${sc?opt('limitTeams','slots',`Fill the time slots: ${sc} teams`,'The most your time slots can hold.'):''}${opt('limitTeams','1','Set a limit','Registration closes on its own once the league is full.')}${opt('limitTeams','0','No limit','Any number of teams can sign up.')}${w.limitTeams===true?inp('maxTeams','Team limit','number','','12'):''}
      <div class="filebox" style="margin:14px 0"><b>Team registration</b><div class="hint">${ro||rc?`Players can create teams${ro?' from '+esc(fmtDate(ro)):''}${rc?' until '+esc(fmtDate(rc)):''}, based on the dates in step 3.`:'No registration dates are set, so players can create teams as soon as the league is created.'} You can also open or close it by hand from the league page.</div></div>
      ${w.playoffs&&w.hasSeason?`<div class="fl">Playoff sportsmanship minimum</div><p class="hint" style="margin-top:0">Officials rate each team from 1 to 5 after every game.</p>${opt('hasMin','0','No minimum','Sportsmanship ratings don’t affect who makes the playoffs.')}${opt('hasMin','1','Set a minimum average','Teams averaging below it miss the playoffs.')}${w.hasMin?inp('minSport','Minimum average (1–5)','number','','3'):''}`:''}`}
    if(k==='day')return `${inp('gameMinutes','Game length (minutes)','number','Reserves this time for both teams and the court.')}<div class="fl">Check-in before every game</div>${opt('requireCheckin','1','Yes, officials check in every player','Players must be checked in to play. Suspended players and anyone without a signed waiver or passed quiz are blocked.')}${opt('requireCheckin','0','No, check-in is optional','Officials can still take attendance, but players don’t need it to play.')}`;
    if(k==='waiver')return `<p class="hint">Players must tick “I have read and agree” and sign with their name before joining a team.</p>${opt('waiverMode','none','No waiver','Players can join teams without signing anything.')}${opt('waiverMode','file','Upload a waiver file','A PDF or Word document, like the one your office already uses.')}${opt('waiverMode','text','Type or paste the waiver','For short waivers or when you don’t have a file.')}
      ${w.waiverMode==='file'?fileRow(wfile,w.waiverFile,'waiver','Upload waiver (PDF or Word)')+(wfile||w.waiverFile?'':`<p class="hint">No file yet? Skip it and add it later from the league page. ${w.requireCheckin?'Since check-in is on, no one can be checked in to play until it\u2019s posted and signed.':'Since check-in is off, players could play before signing it.'}</p>`):w.waiverMode==='text'?`<label>Waiver text<textarea data-w="waiver" rows="6" placeholder="Paste your waiver here">${esc(w.waiver||'')}</textarea></label>`:''}`;
    if(k==='rules')return `<div class="fl">Rules document${opn}</div><p class="hint" style="margin-top:0">PDF or Word. ${s?`Rules belong to ${esc(s.name)}, so every ${esc(s.name)} league shares them.`:''}</p>${fileRow(file,s?.rulesFile,'rules','Upload rules (PDF or Word)')}
      <label style="margin-top:14px">Rule highlights${opn}<span class="hint">A few key rules players should see at a glance, like game length or the mercy rule.</span><textarea id="hl" rows="3">${esc(hl??s?.rules??'')}</textarea></label>
      <div class="fl">Rules quiz</div>${opt('quizOn','0','No quiz','Players can join teams without a quiz.')}${opt('quizOn','1','Players must pass a rules quiz','You write multiple-choice questions and pick the passing score. Players take it before joining a team and can retake it.')}
      ${w.quizOn?`<div class="sub">${w.quiz.questions.map((q,i)=>`<div class="qb"><div class="row sp"><b>Question ${i+1}</b><button type="button" class="ghost sm dan" data-qdel="${i}">Remove</button></div><input data-qq="${i}" value="${esc(q.q)}" placeholder="e.g. How long is each half?" aria-label="Question ${i+1}">
        <div class="hint" style="margin:6px 0 2px">Answer choices. Select the correct one.</div>${[0,1,2,3].map(j=>`<div class="qo"><input type="radio" name="qa${i}" value="${j}"${+q.a===j?' checked':''} aria-label="Choice ${j+1} is correct"><input data-qo="${i}_${j}" value="${esc(q.opts[j]||'')}" placeholder="Choice ${j+1}${j>1?' (optional)':''}"></div>`).join('')}</div>`).join('')}
        <button type="button" class="btn" id="qadd">${w.quiz.questions.length?'Add another question':'Add the first question'}</button>
        ${w.quiz.questions.length?`<label style="margin-top:14px">Passing score<span class="hint">How many of the ${w.quiz.questions.length} questions players need right.</span><input id="qp" type="number" min="1" max="${w.quiz.questions.length}" value="${esc(w.quiz.pass)}" placeholder="${Math.ceil(w.quiz.questions.length*.8)}"></label>`:''}</div>`:''}`;
    const r=(i,label,val)=>`<div class="row sp rv"><span class="muted">${label}</span><span class="row" style="gap:12px;justify-content:flex-end"><b style="text-align:right">${val}</b><button type="button" class="back" data-go="${i}">Change<span class="vh"> ${esc(label.toLowerCase())}</span></button></span></div>`;
    const sl=!w.hasSeason?'Not used':w.useSlots?(edit&&L.slots?.length?`${L.slots.length} slots`:(()=>{const p=slotPlan();return typeof p==='string'?'Not finished':`${p.length} slots`})()):'None';
    return `<p class="hint">Check everything once more. You can change any of it later from the league’s Settings.</p><div class="list">${r(0,'League',esc(w.name)+(w.division?' · '+esc(w.division):''))}${r(0,'Sport',esc(s?.name||'Not picked'))}${r(1,'Format',{both:'Regular season, then playoffs',season:'Regular season only',bracket:'Playoffs only (one-time bracket)'}[w.format]||'Not picked')}${w.hasSeason?r(1,'Weekly time slots',sl):''}${r(2,'Dates',DATES.filter(([d])=>w[d]&&showDate(d)).map(([d,l])=>`${l}: ${esc(fmtDate(w[d]))}`).join('<br>')||'None yet')}${r(3,'Maximum teams',w.limitTeams==='slots'?`${slotCapTotal()} (fills the time slots)`:w.limitTeams===true?esc(w.maxTeams):'No limit')}${w.playoffs&&w.hasSeason?r(3,'Sportsmanship minimum',w.hasMin?esc(w.minSport):'No minimum'):''}${r(4,'Game length',esc(w.gameMinutes)+' minutes')}${r(4,'Check-in',w.requireCheckin?'Required every game':'Optional')}${r(5,'Waiver',w.waiverMode==='file'?((wfile||w.waiverFile)?esc((wfile||w.waiverFile).name):`Upload later<br><small style="color:var(--hotink);font-weight:500">${w.requireCheckin?'No one can check in until it\u2019s posted':'Players could play before signing'}</small>`):w.waiverMode==='text'?'Typed waiver':'None')}${r(6,'Rules document',file?esc(file.name)+' (uploads when you save)':s?.rulesFile?esc(s.rulesFile.name):'None')}${r(6,'Rules quiz',w.quizOn?`${w.quiz.questions.length} questions, ${esc(w.quiz.pass)} to pass`:'None')}</div>`};
  const addSport=()=>form('Add a new sport',sportFields({}),async d=>{const id=rid();await put('sports',id,cleanSport(d));w.sport=id;setTimeout(draw,60)},{sub:'Save sport and go back',intro:'Roster rules are set once per sport and shared by every league of that sport. You can add its rules document in the Rules step.',onCancel:draw});
  function draw(issue,{focusStep=false}={}){
    const last=step===WZ.length-1;
    const sh=modal(`<header class="row sp schedule-builder-heading"><h3>${edit?'League settings':'New league'}</h3><button type="button" id="wx" class="ghost close-x" aria-label="Close">${icon('close')}</button></header>
      <form id="wf" novalidate><div class="tour-setup-body">
      ${stepBars(WZ,step,seen,'League',i=>`data-step="${i}"`)}
      ${banner?`<div class="filebox row sp"><span>League draft resumed</span><button type="button" class="ghost sm" id="fresh">Start over</button></div>`:''}<h2 id="league-step-title" tabindex="-1">${WZ[step][1]}</h2>${body()}
      </div><footer class="schedule-builder-actions"><p class="err" id="ferr" role="alert" tabindex="-1"></p><div class="row end">
      ${edit?'':'<button type="button" class="btn" id="sd" style="margin-right:auto">Save as draft</button>'}${step?'<button type="button" class="ghost" id="bk">Back</button>':''}${edit&&!last?'<button type="button" class="btn" id="sv2">Save changes</button>':''}<button class="pri">${last?(edit?'Save changes':'Create league'):'Next'}</button></div></footer></form>`);
    sh.classList.add('tour-setup-sheet','league-setup-sheet');
    const scrollBody=sh.querySelector('.tour-setup-body');
    if(issue)presentFormIssue(sh,issue);
    else if(focusStep)sh.querySelector('#league-step-title').focus({preventScroll:true});
    const draftNow=()=>{read(sh);keepDraft();closeM();render();toast('Draft saved. It\u2019s at the top of Home and Leagues whenever you\u2019re ready.')};
    const sd=sh.querySelector('#sd');if(sd)sd.onclick=draftNow;
    const close=sh.querySelector('#wx');
    const requestClose=control=>{
      if(drafted&&!edit)return draftNow();
      const leave=modal(`<h3>${edit?'Leave without saving?':'Leave league setup?'}</h3>
        <p class="muted">${edit?'Save your changes before leaving.':'Save a draft to finish the league later.'}</p>
        <div class="row end"><button type="button" class="ghost" data-confirm-cancel>Keep editing</button>
        <button type="button" class="btn" id="league-leave">Leave without saving</button>
        <button type="button" class="pri" id="league-save">${edit?'Save changes':'Save as draft'}</button></div>`);
      const keep=leave.querySelector('[data-confirm-cancel]');
      keep.onclick=()=>resumeModal(sh,control);
      leave.querySelector('#league-leave').onclick=closeM;
      leave.querySelector('#league-save').onclick=()=>{
        resumeModal(sh,control);
        if(edit)save();
        else draftNow();
      };
      keep.focus();
    };
    close.onclick=()=>requestClose(close);
    onDraftEscape(sh,requestClose);
    const fr=sh.querySelector('#fresh');if(fr)fr.onclick=()=>leagueWizard(null,true);
    const err=message=>presentFormIssue(sh,{message});
    const fail=(index,problem)=>{
      step=index;seen=Math.max(seen,index);
      draw(typeof problem==='string'?{message:problem}:problem);
    };
    const redraw=()=>{
      const position=scrollBody.scrollTop;
      read(sh);draw();
      $('#modal .tour-setup-body').scrollTop=position;
    };
    const go=index=>{
      banner=false;read(sh);
      for(let i=step;i<index;i++){const problem=check(i);if(problem)return fail(i,problem);}
      step=index;seen=Math.max(seen,index);
      if(drafted)keepDraft();
      draw(undefined,{focusStep:true});
    };
    const sbx=sh.querySelector('#sbx');if(sbx)mountSlotBuilder(sbx,w.slotB);
    sh.querySelectorAll('[data-step]').forEach(button=>button.onclick=()=>go(+button.dataset.step));
    sh.querySelectorAll('[data-go]').forEach(button=>button.onclick=()=>go(+button.dataset.go));
    const bk=sh.querySelector('#bk');if(bk)bk.onclick=()=>go(step-1);
    sh.querySelectorAll('input[type=radio][data-w]').forEach(radio=>radio.onchange=()=>{
      const key=radio.dataset.w;
      redraw();
      $(`#modal [data-w="${key}"]:checked`)?.focus({preventScroll:true});
    });
    const sel=sh.querySelector('select[data-w=sport]');if(sel){const pv=w.sport;sel.onchange=()=>{if(sel.value!=='__new')return;read(sh);w.sport=pv;addSport()}}
    const ad=sh.querySelector('#addsp');if(ad)ad.onclick=()=>{read(sh);addSport()};
    sh.querySelectorAll('[data-upload-document]').forEach(b=>b.onclick=()=>{read(sh);const i=document.createElement('input');i.type='file';i.accept='.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      i.onchange=()=>{const f=i.files[0];if(!f)return;if(/\.doc$/i.test(f.name))return err('Older .doc files can’t be read. Save it as .docx or PDF first.');if(!/\.(pdf|docx)$/i.test(f.name))return err('Pick a PDF or a Word (.docx) file.');if(b.dataset.uploadDocument==='waiver')wfile=f;else file=f;draw()};i.click()});
    sh.querySelectorAll('[data-remove-document]').forEach(b=>b.onclick=()=>{read(sh);if(b.dataset.removeDocument==='waiver')wfile=null;else file=null;draw()});
    const qa=sh.querySelector('#qadd');if(qa)qa.onclick=()=>{read(sh);w.quiz.questions.push({q:'',opts:['','','',''],a:0});draw();const body=$('#modal .tour-setup-body');body.scrollTop=body.scrollHeight;$(`#modal [data-qq="${w.quiz.questions.length-1}"]`)?.focus()};
    sh.querySelectorAll('[data-qdel]').forEach(b=>b.onclick=()=>{read(sh);w.quiz.questions.splice(+b.dataset.qdel,1);redraw()});
    const save=async()=>{read(sh);for(let j=0;j<WZ.length-1;j++){const m=check(j);if(m)return fail(j,m)}
      const data={name:w.name,sport:w.sport,division:w.division||'',maxTeams:w.limitTeams==='slots'?String(slotCapTotal()):w.limitTeams===true?w.maxTeams:'',minSport:w.playoffs&&w.hasMin?w.minSport:'',requireCheckin:!!w.requireCheckin,gameMinutes:+w.gameMinutes,noPlayoffs:!w.playoffs,quiz:w.quizOn?{questions:w.quiz.questions.map(q=>({q:q.q,opts:q.opts,a:+q.a})),pass:+w.quiz.pass}:null};
      DATES.forEach(([d])=>data[d]=showDate(d)?w[d]||'':'');data.noSeason=!w.hasSeason;if(!w.hasSeason)data.minSport='';
      if(!edit)data.allowTeams=true;
      if(w.hasSeason&&w.useSlots&&!(edit&&L.slots?.length))data.slots=slotPlan();
      if(!(w.hasSeason&&w.useSlots)&&edit&&L.slots?.length){if(lgTeams(L.id).some(t=>t.slot))return fail(1,'Teams are signed up for time slots. Move them off their slots before turning time slots off.');data.slots=[]}
      sh.querySelectorAll('.pri,#sv2').forEach(b=>b.disabled=true);
      let newWaiver,newRules,oldWaiver,oldRules,uploadStep;
      const id=L?.id||rid();
      try{
        toast('Saving…');
        const changesWaiver=!edit||Boolean(wfile&&w.waiverMode==='file')||w.waiverMode!==startingWaiverMode||
          (w.waiverMode==='text'&&w.waiver!==(L?.waiver||''));
        if(changesWaiver){
          if(wfile&&w.waiverMode==='file'){uploadStep=5;newWaiver=await fileToDoc(wfile);}
          data.waiverFile=w.waiverMode==='file'?newWaiver||w.waiverFile||null:null;
          data.waiverPending=w.waiverMode==='file'&&!data.waiverFile;
          data.waiver=w.waiverMode==='text'?w.waiver:'';
        }
        if(file){uploadStep=6;newRules=await fileToDoc(file);}
        uploadStep=null;
        await store.editCollections(['leagues','sports','games','teams'],({leagues,sports,games,teams})=>{
          const sport=sports[w.sport],current=leagues[id];
          if(!sport)throw new Error('This sport is no longer available. Choose another on the Basics step.');
          if(edit&&!current)throw new Error('This league is no longer available.');
          if(current&&changesWaiver&&!sameScheduleRecords([L],[current],['waiver','waiverFile','waiverPending'])){
            throw new Error('The waiver changed in another tab. Reopen this league to review the current document.');
          }
          if(current?.slots?.length&&data.slots?.length===0&&Object.values(teams).some(team=>team.league===id&&team.slot)){
            throw new Error('Move teams off their weekly slots before turning time slots off.');
          }
          if(changesWaiver)oldWaiver=current?.waiverFile;
          const updated=current?{...current,...data}:{...data,status:'registration',created:nowS()};
          if(current&&leagueGameMinutes(updated)!==leagueGameMinutes(current)){
            const fixtures=Object.values(games).filter(game=>!game.tour);
            const affected=new Map(fixtures.filter(game=>game.league===id&&!done(game)&&game.when).map(game=>[game.id,game]));
            const problem=leaguePlacementError(fixtures,affected,{...leagues,[id]:updated});
            if(problem)throw new Error(problem);
          }
          const updates={leagues:{[id]:updated}};
          const changesRules=hl!=null&&hl!==(startingRules.get(w.sport)||'');
          if(newRules||changesRules){
            if(newRules)oldRules=sport.rulesFile;
            updates.sports={[w.sport]:{...sport,...(changesRules?{rules:hl}:{}),...(newRules?{rulesFile:newRules}:{})}};
          }
          return updates;
        });
        newWaiver=newRules=null;
        if(oldWaiver?.id!==data.waiverFile?.id)await dropAsset(oldWaiver);
        await dropAsset(oldRules);
        if(!edit){saveDraft(null);wzFiles={}}
        closeMsg='';closeM();
        if(!edit){
          ctx.lp=id;ctx.lv='';ctx.lt='teams';ctx.league=id;tab='manage';render();scrollTo(0,0);
          $('#league-title')?.focus({preventScroll:true});
          toast('League created.');
        }else toast('Settings saved.');
      }catch(problem){
        await Promise.all([dropAsset(newWaiver),dropAsset(newRules)]);
        if(!sh.isConnected){toast(errMsg(problem));return;}
        if(uploadStep!==null&&uploadStep!==undefined)fail(uploadStep,errMsg(problem));
        else{
          err(errMsg(problem));
          sh.querySelectorAll('.pri,#sv2').forEach(button=>button.disabled=false);
        }
      }
    };
    sh.querySelector('#wf').onsubmit=e=>{e.preventDefault();last?save():go(step+1)};const s2=sh.querySelector('#sv2');if(s2)s2.onclick=save;
  }
  draw();
}
function checkDates(settings){
  for(const dates of [DATES.slice(0,2),DATES.slice(2)]){
    const set=dates.filter(([key])=>settings[key]);
    for(let index=1;index<set.length;index++){
      const [key]=set[index], [previous]=set[index-1];
      if(settings[key]<settings[previous])return {message:`Choose ${fmtDate(settings[previous])} or later.`,field:`[data-w="${key}"]`};
    }
  }
  return '';
}
const leagueDeadlinePassed=league=>Boolean(league.regDeadline&&league.regDeadline<today());
const regState=league=>{
  if(!league.allowTeams||league.status==='complete'||leagueDeadlinePassed(league))return 'closed';
  return league.regOpen&&league.regOpen>today()?'soon':'open';
};
function leagueRegistrationAction(league){
  if(regState(league)!=='closed')return 'Close registration';
  if(leagueDeadlinePassed(league))return 'Reopen registration';
  return league.regOpen>today()?'Schedule registration':'Open registration';
}
async function setLeagueRegistration(original,open,deadline){
  let updated;
  await store.edit('leagues',original.id,current=>{
    if(current.status==='complete')throw new Error('Reopen the season before changing registration.');
    if(!sameScheduleRecords([original],[{...current,id:original.id}],['allowTeams','regOpen','regDeadline'])){
      throw new Error('Registration changed in another tab. Review the current settings.');
    }
    updated={...current,allowTeams:open,...(deadline!==undefined?{regDeadline:deadline}:{})};
    if(open&&leagueDeadlinePassed(updated))throw new Error('Choose today or a later date for the deadline.');
    if(open&&updated.regOpen&&updated.regDeadline&&updated.regDeadline<updated.regOpen){
      throw new Error('The deadline must be on or after registration opens.');
    }
    return updated;
  });
  const state=regState(updated);
  toast(state==='soon'?`Registration opens ${fmtDate(updated.regOpen)}.`:state==='open'?'Registration is open.':'Registration closed.');
}
const weeksBetween=(a,b)=>{const p=x=>{const[y,m,d]=x.split('-').map(Number);return new Date(y,m-1,d)};return Math.max(1,Math.floor((p(b)-p(a))/864e5/7)+1)};
function timeline(L,compact){const ev=DATES.filter(([k])=>L[k]).sort(([a],[b])=>L[a].localeCompare(L[b]));if(!ev.length)return '';const t=today(),nx=ev.findIndex(([k])=>L[k]>=t);
  return `<div class="tl${compact?' compact':''}" aria-label="Season timeline">${ev.map(([k,l],i)=>`<div class="tl-i${L[k]<t?' past':''}${i===nx?' nx':''}"><i></i><b>${esc(fmtDate(L[k]))}</b><span>${l}</span></div>`).join('')}</div>`}
const slotFields=lbl=>[{k:'date',label:lbl,type:'date',value:addDays(today(),7),req:1},{k:'times',label:'Start times (comma-separated)',value:'18:00, 19:00, 20:00',req:1},{k:'locs',label:'Locations (comma-separated)',value:'Court 1, Court 2',req:1}];
const courtName=location=>String(location||'').trim().replace(/\s+/g,' ').toLowerCase();
const scheduleMinute=when=>Date.parse(when+'Z')/60000;
const leagueGameMinutes=league=>Number(league?.gameMinutes)||60;
function slots(d){
  const times=list(d.times).map(time=>{
    const parts=time.match(/^(\d{1,2}):(\d{2})$/);
    return parts&&+parts[1]<24&&+parts[2]<60?`${pad(parts[1])}:${parts[2]}`:null;
  });
  if(!times.length||times.includes(null))return 'Use start times from 00:00 to 23:59, for example 18:00, 19:30.';
  if(new Set(times).size!==times.length)return 'List each start time once.';
  const locs=list(d.locs);
  if(!locs.length)return 'Add at least one location.';
  if(new Set(locs.map(courtName)).size!==locs.length)return 'List each location once.';
  return {times:times.sort(),locs,per:times.length*locs.length};
}
const slotAt=(s,base,i)=>({when:`${addDays(base,Math.floor(i/s.per))}T${s.times[Math.floor((i%s.per)/s.locs.length)]}`,location:s.locs[i%s.locs.length]});
function rr(ids){const t=[...ids];if(t.length%2)t.push(null);const n=t.length,out=[];for(let r=0;r<n-1;r++){const p=[];for(let i=0;i<n/2;i++){const a=t[i],b=t[n-1-i];if(a&&b)p.push(r%2?[b,a]:[a,b])}out.push(p);t.splice(1,0,t.pop())}return out}
async function batch(ws){for(let i=0;i<ws.length;i+=8)await Promise.all(ws.slice(i,i+8).map(f=>f()))}
const blankGame=(lid,h,a,s)=>({league:lid,home:h,away:a,when:s.when,location:s.location,stage:'regular',status:'scheduled',officials:[],checkins:[]});

function saveRegularSchedule(original,expectedTeams,planned,replaceExisting){
  const league=original.id;
  let scheduled=0,preserved=0;
  return store.editCollections(['games','leagues','incidents','teams'],({games:records,leagues,incidents,teams})=>{
    const current=leagues[league];
    if(!current||current.status==='complete')throw new Error('Reopen this season before changing its schedule.');
    const games=Object.values(records).filter(game=>!game.tour);
    const changes=new Map();
    scheduled=0;preserved=0;
    const lock=regularScheduleLock(league,games,incidents);
    if(lock)throw new Error(lock);
    const roster=Object.values(teams).filter(team=>team.league===league);
    if(!sameScheduleRecords(expectedTeams,roster,['slot'])||!sameScheduleRecords([original],[current],['slots','gameMinutes'])){
      throw new Error('Teams or weekly slots changed. Reopen the schedule builder to review the new lineup.');
    }
    const recorded=incidentGames(incidents);
    const kept=new Map(),matchup=game=>JSON.stringify([game.home,game.away].sort());
    if(replaceExisting)for(const game of games){
      if(game.league!==league||game.stage==='playoff')continue;
      if(hasGameActivity(game)||recorded.has(game.id)){
        const key=matchup(game);
        kept.set(key,(kept.get(key)||0)+1);
        preserved++;
      }else changes.set(game.id,null);
    }
    for(const game of planned){
      const key=matchup(game),remaining=kept.get(key)||0;
      if(remaining){kept.set(key,remaining-1);continue;}
      const id=rid();
      changes.set(id,{...game,id});
      scheduled++;
    }
    const problem=leaguePlacementError(games,changes,leagues);
    if(problem)throw new Error(problem);
    return {
      games:Object.fromEntries(changes),
      ...(current.status==='registration'?{leagues:{[league]:{...current,status:'season',allowTeams:false}}}:{}),
    };
  }).then(()=>({scheduled,preserved}));
}

const teamOnScheduleMessage=team=>team.tour?'This team is on the schedule. Record a forfeit for each game it will miss.':
  'This team is on the schedule. Remove or reassign its unplayed games first.';

function removeUnscheduledTeam(team){
  return store.editMany('teams',(teams,{games})=>{
    const current=teams[team.id];
    if(!current)throw new Error('This team has already been removed.');
    if(Object.values(games).some(game=>game.home===team.id||game.away===team.id))throw new Error(teamOnScheduleMessage(team));
    if(current.paid!==team.paid||current.amount!==team.amount)throw new Error('The team’s payment changed. Review it before removing the team.');
    return {[team.id]:null};
  },['games']);
}

const A={
  ...gameDay.actions,
  toggleSamples:()=>{ctx.showSample=ctx.showSample===false;render()},
  bracketJump:({id})=>{
    const game=document.getElementById(id);
    if(!game)return;
    game.scrollIntoView({block:'start'});
    game.focus({preventScroll:true});
  },
  close:closeM,
  signIn,
  signOut:()=>hosted?store.logout().catch(e=>toast(errMsg(e))):account?.real?run(leaveAccount):cloud.user()?A.realAccount():changeAccount(null),
  // One menu for who is signed in, what they manage, what they see, and signing out.
  playerProfile:()=>quick.profile(),
  switchRole:()=>{
    if(!account)return;
    if(hosted)return hostedMenu();
    if(account.real)return realMenu();
    const organizer=account.role==='organizer',tour=md()==='tour';
    const choices=(act,items,selected)=>`<div class="seg">${items.map(([key,label])=>
      `<button type="button" data-act="${act}" data-id="${key}" aria-pressed="${key===selected}">${label}</button>`).join('')}</div>`;
    const views=tour?[['','Director'],['official','Staff'],['player','Fan or coach']]:[['','Admin'],['official','Official'],['player','Player']];
    const accounts=accountGroups(listedAccounts,demo=>`data-act="switchAccount" data-id="${esc(demo.id)}" aria-pressed="${demo.id===me}"`,account.workspace==='im');
    const sheet=modal(`${accountHead(roleIcons[account.role],account.label,roleHints[account.role])}
      ${accountPagesHtml()}${organizer?`<section><h3>Workspace</h3>${choices('setMode',[['tour','Tournaments'],['im','Leagues']],md())}</section>
      <div class="folds">${foldRow('','Preview as',`Now: ${views.find(([key])=>key===viewAs)[1]}`,`<p class="muted">${tour?'See what each role sees while you stay signed in. In the fan and coach preview, no team '+(ticketing?'or ticket ':'')+'is saved.':'See what each role sees while you stay signed in.'}</p>${choices('previewLegacyRole',views,viewAs)}`)}
        ${foldRow('','Switch demo account',`${listedAccounts.length} accounts to try`,accounts)}</div>`:
        `<section><h3>Switch demo account</h3>${accounts}</section>`}
      <div class="account-out"><button type="button" class="btn" data-act="signOut">${cloud.user()?'Back to my account':'Sign out'}</button></div>`);
    sheet.classList.add('gd-sign-in','account-menu');
    bindAccountGroups(sheet);
  },
  switchAccount:({id})=>{
    const next=demoAccounts.find(a=>a.id===id);if(!next||hosted)return;
    closeM();
    if(next.id===account?.id){if(viewAs){viewAs='';render()}return}
    const gameLink=new URL(location.href).searchParams.get('game');
    changeAccount(next);
    if(gameLink)gameDay.open?.(gameLink);
    toast(`Switched to ${next.label}.`);
  },
  previewLegacyRole:({id})=>{
    if(account?.role!=='organizer'||!['','official','player'].includes(id))return;
    if(viewAs!==id)ctx.tt='';
    viewAs=id;closeM();render();
    if(tab==='tours')saveCurrentView();
  },
  gdMenuTab:({id})=>{
    closeM();
    A.tab({id});
    $('#main h1')?.focus({preventScroll:true});
  },
  gdOpen:({id})=>{
    const game=S.games[id];
    if(!game||!gameDay.canOpen(game))return;
    const previous=currentView();
    const navigating=previous.tab!=='gameDay'||previous.game!==id;
    const trigger=document.activeElement,land=crestFlight(trigger,id);
    const fixture=previous.tab==='tours'&&trigger?.dataset?.id===id&&trigger.matches('.cb-g,.tile-main,.matchup-preview')?id:null;
    if(navigating)saveCurrentView(fixture?{fixture}:undefined);
    gameDay.open(id);
    tab='gameDay';
    gameRoute(gameDay.canShare(game)?id:'',{push:navigating,view:currentView()});
    closeM();
    render();
    scrollTo(0,0);
    land();
    if(navigating)$('#main #game-scoreboard')?.focus({preventScroll:true});
    announce(gameDay.gameAnnouncement(game));
  },
  retryLoad:retrySchedule,
  downloadPdf:d=>run(async()=>{
    const file=await store.getFile(d.id);
    if(!file)throw new Error('This PDF is missing from this browser.');
    const url=URL.createObjectURL(file);
    const link=document.createElement('a');
    link.href=url;
    link.download=d.name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }),
  gamesView:({id})=>{ctx.gv=id;render();remember()},
  gamesMine:({id})=>{ctx.gmine=id;render();remember()},
  followFind:({id})=>followDialog(id),
  // On Home and Games the page itself changes to the new team. Anywhere else, that team opens.
  followPick:({id})=>{
    if(followsTeam(id))return teamDialog(id);
    followStore.write(me,followTeam(followStore.read(me),id));
    const stays=account?.role==='parent'&&!account.real&&['home','games','join'].includes(tab);
    if(stays){closeM();if(tab==='join'){tab='home';gameRoute('',{view:currentView()})}const key=gamesTeams().find(team=>team.entries.some(item=>item.id===id))?.key;ctx.homeTeam=ctx.gmine=key;ctx.homePlayer=''}
    render();toast(`You’re following ${tName(id)}.`);
    if(stays){scrollTo(0,0);$('#main h1')?.focus({preventScroll:true})}else teamDialog(id);
  },
  coachInvite:({id})=>coachInvite(id),
  playerAdd:({id})=>{openJoin(`team-${id}`);render();gameRoute('',{push:true,view:currentView()});scrollTo(0,0);$('#join-form [name=player]')?.focus({preventScroll:true})},
  followToggle:({id})=>{const on=followsTeam(id);followStore.write(me,(on?unfollowTeam:followTeam)(followStore.read(me),id));render();teamDialog(id);$('#modal [data-act=followToggle]')?.focus();toast(on?`You stopped following ${tName(id)}.`:`You’re following ${tName(id)}.`)},
  playerOpen:({id,b:team})=>{
    if(!seesPlayer(team))return;
    saveCurrentView({fromPlayer:id});
    const back=tab==='gameDay'?'Box score':tab==='tours'?ctx.tt==='stats'?'Team stats':S.tours[ctx.tp]?.name:tab==='home'?'Home':'Back';
    person={team,id,back,place:tab==='gameDay'?'games':'tours',returns:true};
    closeM();tab='player';
    gameRoute('',{push:true,view:currentView()});
    render();scrollTo(0,0);
    $('#main h1')?.focus({preventScroll:true});
  },
  playerBack:()=>{
    if(person.returns)return history.back();
    ctx.tp=S.teams[person.team]?.tour||'';ctx.tt='';ctx.tdiv='';A.tStatTeam({id:person.team});
  },
  playerGame:({id,b})=>{
    person={...person,game:id};render();saveCurrentView();
    const list=$('.shot-games ul'),on=list?.querySelector('[aria-pressed=true]');
    if(on){
      const box=list.getBoundingClientRect(),row=on.getBoundingClientRect();
      list.scrollTop+=Math.min(0,row.top-box.top)+Math.max(0,row.bottom-box.bottom);
      list.scrollLeft+=Math.min(0,row.left-box.left)+Math.max(0,row.right-box.right);
    }
    if(b==='list')return;
    // A season high or one of the last five leads to that game's shots.
    $('.player-shooting-block')?.scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'});
  },
  homePlayer:({id})=>{ctx.homePlayer=id;if(kidIds().includes(id))ctx.homeSide='';render()},
  homeTeam:({id})=>{ctx.homeTeam=id;ctx.homePlayer='';render()},
  homeSide:({id})=>{ctx.homeSide=id;ctx.homePlayer='';render()},
  homeSpan:({id})=>showSpan(id,$('.home-season'),render),
  homePause:()=>{const off=pauseHomeLive(),button=$('.hl-pause');button.innerHTML=icon(off?'play':'pause');button.setAttribute('aria-label',button.getAttribute('aria-label').replace(/^\w+/,off?'Play':'Pause'))},
  playerShots:({id})=>{person={...person,view:id};render();saveCurrentView()},
  goHome:()=>A.tab({id:places()[0][0]}),
  tab:d=>{
    if(d.id==='games')d={...d,id:gamesPlace()};
    const publicNavigation=!account&&tab!==d.id;
    const navigating=tab!==d.id;
    const fromContent=navigating&&$('#main').contains(document.activeElement);
    // Leagues and Tournaments always open their list, whatever was open last.
    if(d.id==='manage'&&(ctx.lp||ctx.lv))return goCampus(()=>{ctx.lp='';ctx.lv='';tab='manage'});
    if(d.id==='tours'&&ctx.tp)return A.tOpen({id:''});
    if(navigating)saveCurrentView();
    if(navigating&&d.id==='tours'&&!ctx.tp)ctx.eventFilter='all';
    tab=d.id;
    const routed=tab==='gameDay'?new URL(location.href).searchParams.get('game'):'';
    render();
    gameRoute(routed,{push:navigating,view:currentView()});
    scrollTo(0,0);
    const invitationHeading=navigating&&d.id==='home'?$('#campus-invites-title'):null;
    if(publicNavigation||invitationHeading||fromContent){
      const heading=invitationHeading||$('#main h1,#main h2');
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    }
  },
  openTeam:d=>openLeagueTeam(d.id),
  viewTeamSchedule:d=>{
    const team=S.teams[d.id];
    if(!team)return;
    ctx.league=team.league;ctx.mine=true;
    A.tab({id:'schedule'});
    $('#campus-schedule-title')?.focus({preventScroll:true});
  },
  openL:d=>goCampus(()=>{ctx.lp=d.id;ctx.lv='';ctx.lt='teams';tab='manage'}),
  lv:d=>goCampus(()=>{ctx.lv=d.id;if(!d.id)ctx.lp=''}),
  ltab:d=>{
    const from=JSON.stringify(currentView());
    saveCurrentView();
    if(d.id&&S.leagues[d.id])ctx.lp=d.id;
    ctx.lt=d.tab;tab='manage';render();
    gameRoute('',{push:JSON.stringify(currentView())!==from,view:currentView()});
    const selected=document.getElementById('league-tab-'+d.tab);
    selected?.focus({preventScroll:true});
    selected?.scrollIntoView({block:'nearest',inline:'nearest'});
  },
  pv:d=>{ctx.pv=d.id;render()},
  sf:d=>{ctx.sf=d.id;render()},
  goSched:d=>goCampus(()=>{ctx.sf=d.id;ctx.league='*';tab='schedule'}),
  goPeople:d=>goCampus(()=>{ctx.pv=d.id;tab='people'}),
  goSports:()=>goCampus(()=>{ctx.lp='';ctx.lv='sports';tab='manage'}),
  /* Everything about a league that its row leaves out. */
  leagueInfo:({id})=>{
    const league=S.leagues[id],sport=sportOf(id)||{};
    if(!league)return;
    const teams=lgTeams(id),fact=(key,value)=>value?`<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`:'';
    const waiver=hasWaiver(league)||waitWaiver(league),quiz=quizOn(league);
    const times=(league.slots||[]).map(slot=>{
      const left=Math.max(0,slot.cap-slotUsed(id,slot.id));
      return `<li><span>${esc(slotLabel(slot))} · ${esc(slot.locs.join(', '))}</span><b>${left?`${left} of ${esc(slot.cap)} open`:'Full'}</b></li>`;
    }).join('');
    modal(`<h3>${esc(league.name)}</h3><p class="muted">${[S.sports[league.sport]?.name,seasonLabel(league),STAT[stage(league)]].filter(Boolean).map(esc).join(' · ')}</p>
      <dl class="facts">${fact('Division',league.division)}${fact('Teams',league.maxTeams?`${teams.length} of ${league.maxTeams}`:String(teams.length))}${fact('Team size',`${sport.minRoster||'?'} to ${sport.maxRoster||'?'} players`)}${
        fact('Registration',{open:league.regDeadline?`Open until ${fmtDate(league.regDeadline)}`:'Open',soon:`Opens ${fmtDate(league.regOpen)}`,closed:'Closed'}[regState(league)])}${fact('Before you play',waiver&&quiz?'Waiver and rules quiz':waiver?'Sign the waiver':quiz?'Pass the rules quiz':'')}</dl>
      ${timeline(league,true)}${times?`<h4>Weekly times</h4><ul class="slot-list">${times}</ul>`:''}
      <div class="row end"><button type="button" class="btn" data-act="close">Close</button></div>`);
  },
  dropDraft:()=>{
    const draft=wzDraft,files=wzFiles;
    saveDraft(null);wzFiles={};render();
    toast('Draft discarded.',()=>{saveDraft(draft);wzFiles=files;render()});
  },
  addWaiver:d=>leagueWizard(S.leagues[d.id],false,WZ.findIndex(x=>x[0]==='waiver')),
  catchUp:d=>gate(d.id,()=>{toast('You\u2019re all set to play.');render()}),
  addPlayoffs:d=>run(()=>upd('leagues',d.id,{noPlayoffs:false})),
  complete:d=>{
    const league=S.leagues[d.id];
    if(role()!=='admin'||!league||league.tour)return;
    confirmM(`Close out ${league.name}?`,()=>store.editMany('leagues',(leagues,{games})=>{
      const current=leagues[league.id],fixtures=Object.values(games).filter(game=>game.league===league.id);
      if(!current||!fixtures.length||fixtures.some(game=>!done(game)))throw new Error('Finish every game before closing out the season.');
      const brackets=current.brackets?.length?current.brackets:bracketsOf(league.id);
      if(!current.noPlayoffs&&(!brackets.length||brackets.some(bracket=>!fixtures.some(game=>game.stage==='playoff'&&bkey(game)===bracket.id&&+game.round===shape(bracket).R&&result(game)?.winner)))){
        throw new Error('Finish every bracket before closing out the season.');
      }
      return {[league.id]:{...current,status:'complete',allowTeams:false}};
    },['games']),{summary:'This locks the schedule and game results. An organizer can reopen the season.',submitLabel:'Mark season complete'});
  },
  reopenSeason:d=>{
    const league=S.leagues[d.id];
    if(role()!=='admin'||league?.status!=='complete')return;
    confirmM(`Reopen ${league.name}?`,()=>upd('leagues',league.id,{status:'season'}),{summary:'Officials will be able to edit game sheets again.',submitLabel:'Reopen season'});
  },
  setup:()=>leagueWizard(),
  newSport:()=>form('New sport',sportFields({}),async d=>{await put('sports',rid(),cleanSport(d))}),
  editSport:d=>form('Edit sport',sportFields(S.sports[d.id]),async x=>{const{id:_,...rest}=S.sports[d.id];await put('sports',d.id,{...rest,...cleanSport(x)})}),
  delSport:d=>{if(arr('leagues').some(l=>l.sport===d.id))return toast('Delete this sport’s leagues first.');confirmM(`Delete ${S.sports[d.id]?.name||'this sport'}?`,()=>del('sports',d.id),{summary:'Its roster sizes and rules are removed.',submitLabel:'Delete sport'})},
  newLeague:()=>A.setup(),
  editLeague:d=>leagueWizard(S.leagues[d.id]),
  delLeague:d=>{
    const league=S.leagues[d.id];
    if(!league||role()!=='admin')return;
    confirmM(`Delete ${league.name}?`,async()=>{
      await deleteLeague(d.id);
      ctx.league='';ctx.lp='';ctx.lv='';render();
      toast(`${league.name} was deleted.`);
    },{summary:`This removes ${plural(lgTeams(d.id).length,'team')}, ${plural(lgGames(d.id).length,'game')} and their records. It can’t be undone.`,submitLabel:'Delete league'});
  },
  toggleReg:d=>{
    const league=S.leagues[d.id];
    if(role()!=='admin'||!league||league.status==='complete')return;
    const open=regState(league)==='closed';
    if(open&&leagueDeadlinePassed(league)){
      form('Reopen team registration',[{k:'deadline',label:'New deadline (optional)',type:'date',min:today()}],
        ({deadline})=>setLeagueRegistration(league,true,deadline),{sub:'Reopen registration',
          intro:'Leave the deadline blank to keep registration open until you close it.'});
      return;
    }
    run(()=>setLeagueRegistration(league,open));
  },
  delTeam:d=>{const team=S.teams[d.id];if(!team)return;if(arr('games').some(g=>g.home===d.id||g.away===d.id))return toast(teamOnScheduleMessage(team));confirmM(`Remove ${team.name}?`,()=>removeUnscheduledTeam(team),{submitLabel:'Remove team'})},
  genRR:d=>{const league=S.leagues[d.id],ts=lgTeams(d.id),lock=regularScheduleLock(d.id,lgGames(d.id),S.incidents);if(lock)return toast(lock);if(ts.length<2)return toast('Need at least two teams.');if(league.slots?.length)return genSlots(d.id);
    form('Generate schedule',[...slotFields('First game day').map(f=>f.k==='date'&&S.leagues[d.id].seasonStart?{...f,value:S.leagues[d.id].seasonStart}:f),{k:'cycles',label:'Times each team plays each other',type:'select',value:1,options:[[1,'Once'],[2,'Twice']]},{k:'wipe',label:'Replace regular-season games without records',type:'check',value:true}],async x=>{
      const s=slots(x);if(typeof s==='string')return s;let rounds=rr(ts.map(t=>t.id));if(+x.cycles===2)rounds=[...rounds,...rounds.map(r=>r.map(([a,b])=>[b,a]))];
      const planned=rounds.flatMap((pairings,round)=>pairings.map(([home,away],index)=>
        blankGame(d.id,home,away,slotAt(s,addDays(x.date,7*round),index))));
      const saved=await saveRegularSchedule(league,ts,planned,x.wipe);
      toast(scheduleSavedMessage(saved));},{sub:'Generate schedule',intro:`Every team plays every other team, one round a week. ${ts.length} teams, ${leagueGameMinutes(S.leagues[d.id])} minutes a game.`})},
  preset:d=>{const N=lgTeams(d.id).length;if(N<2)return toast('Add at least two teams first.');if(d.k==='split'&&N<4)return toast('You need at least four teams for two brackets.');
    const mk=(name,teams)=>({id:rid(),name,teams});
    const bs=d.k==='all'?[mk('Playoffs',N)]:d.k==='top'?[mk('Playoffs',Math.min(4,N))]:[mk('Upper bracket',Math.ceil(N/2)),mk('Lower bracket',Math.floor(N/2))];
    run(async()=>{await upd('leagues',d.id,{brackets:bs});toast('Postseason created. Next, set game times for each bracket.')})},
  addBracket:d=>{const bs=bracketsOf(d.id);form('Add a bracket',[{k:'name',label:'Bracket name',value:`Bracket ${bs.length+1}`,req:1},{k:'teams',label:'Number of teams',type:'number',min:2,value:4,req:1}],async x=>{
    if(!Number.isSafeInteger(+x.teams)||+x.teams<2)return 'Enter a whole number of teams, at least 2.';
    await store.edit('leagues',d.id,league=>{
      if(league.status==='complete')throw new Error('Reopen this season before changing its brackets.');
      return {...league,brackets:[...(league.brackets?.length?league.brackets:bs),{id:rid(),name:x.name,teams:+x.teams}]};
    });
  },{intro:'New brackets take the next seeds in the standings after the brackets above them.'})},
  editBracket:d=>{const league=S.leagues[d.id],bs=bracketsOf(d.id),b=bs.find(x=>x.id===d.b),gs=bGames(d.id,d.b),started=gs.some(withGameRecords(S.incidents));
    const fields=[{k:'name',label:'Bracket name',value:b.name,req:1}];
    if(!started)fields.push({k:'teams',label:'Number of teams',type:'number',min:2,value:b.teams,req:1});
    form(`Edit ${b.name}`,fields,async x=>{
      const n=started?+b.teams:+x.teams;if(!Number.isSafeInteger(n)||n<2)return 'Enter a whole number of teams, at least 2.';
      await saveLeagueBracket(league,bs,b,{...b,name:x.name,teams:n});
      if(n!==+b.teams&&gs.length)toast('Size changed. Set this bracket’s game times again.');
    },{intro:started?'The bracket has check-ins, incidents, or results. Its size is locked.':gs.length?'Changing the number of teams clears this bracket’s scheduled games.':''})},
  delBracket:d=>{const bs=bracketsOf(d.id),b=bs.find(x=>x.id===d.b),gs=bGames(d.id,d.b);
    const league=S.leagues[d.id];
    confirmM(`Remove ${b.name}${gs.length?` and its ${gs.length} game${gs.length>1?'s':''}`:''}?`,()=>saveLeagueBracket(league,bs,b,null),{submitLabel:'Remove bracket'})},
  arrange:d=>{
    const T=S.tours[S.leagues[d.id]?.tour];
    return T&&poolsDone(d.id)?seedModal(T,d.id,true):arrange(d.id,d.b);
  },
  schedBracket:d=>bracketTimes(d.id,bracketsOf(d.id).find(x=>x.id===d.b)),
  seedAll:d=>seedAll(d.id),
  clearPlayoffSeeds:d=>{
    const league=S.leagues[d.id];
    if(!league||league.tour||role()!=='admin')return;
    confirmM('Clear playoff seeds?',()=>store.editCollections(['games','leagues','incidents'],({games,leagues,incidents})=>{
      const current=leagues[d.id];
      const fixtures=Object.values(games).filter(game=>game.league===d.id&&game.stage==='playoff');
      const recorded=incidentGames(incidents);
      if(!current||current.status==='complete'||fixtures.some(game=>hasGameActivity(game)||recorded.has(game.id)))throw new Error('Playoff activity has started. The bracket teams are locked.');
      const assigned=fixtures.filter(game=>game.home||game.away);
      return {
        games:Object.fromEntries(assigned.map(game=>[game.id,{...game,home:null,away:null}])),
        leagues:{[d.id]:{...current,status:'season'}},
      };
    }),{summary:'Game dates and courts stay in place. Seed the bracket again after updating the regular-season schedule.',submitLabel:'Clear seeds'});
  },
  addSlots:d=>{const st=defaultSB();const sh=modal(`<h3>Add weekly time slots</h3><p class="muted">Teams sign up for one slot and play every week at those times against the other teams in it.</p><div id="sbx"></div><p class="err" id="ferr"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button><button class="pri" id="sa">Add slots</button></div>`);
    mountSlotBuilder(sh.querySelector('#sbx'),st);
    sh.querySelector('#sa').onclick=()=>{const p=builderPlan(st);if(typeof p==='string')return sh.querySelector('#ferr').textContent=p;const cur=S.leagues[d.id].slots||[],add=p.filter(v=>!cur.some(x=>x.day===v.day&&x.times.join()===v.times.join()));
      run(async()=>{await upd('leagues',d.id,{slots:[...cur,...add].sort((a,b)=>a.day-b.day||a.times[0].localeCompare(b.times[0]))});closeM();toast(`Added ${add.length} time slot${add.length===1?'':'s'}.`)})}},
  delSlot:d=>run(async()=>{
    let removed;
    await store.editMany('leagues',(leagues,{teams})=>{
      const league=leagues[d.id];
      if(!league||league.status==='complete')throw new Error('This league’s time slots are locked.');
      if(Object.values(teams).some(team=>team.league===d.id&&team.slot===d.s))throw new Error('Teams are signed up for this slot. Move them first.');
      removed=(league.slots||[]).find(slot=>slot.id===d.s);
      return {[d.id]:{...league,slots:(league.slots||[]).filter(slot=>slot.id!==d.s)}};
    },['teams']);
    if(removed)toast(`Removed ${slotLabel(removed)}.`,()=>run(()=>store.edit('leagues',d.id,league=>
      (league.slots||[]).some(slot=>slot.id===removed.id)?league:{...league,slots:[...(league.slots||[]),removed].sort((a,b)=>a.day-b.day||a.times[0].localeCompare(b.times[0]))})));
  }),
  addGame:d=>gameForm(d.id,null),
  editGame:d=>S.games[d.id]?.tour?tGameModal(d.id):gameForm(S.games[d.id].league,S.games[d.id]),
  assign:d=>officialsForm(d.id),
  pickup:d=>run(async()=>{
    if(role()!=='official')return;
    await saveLeagueOfficials(d.id,[me],S.games[d.id],{claim:true});
    render();
    $(`#main [data-act="sheet"][data-id="${CSS.escape(d.id)}"]`)?.focus();
    toast('Game assigned to you.');
  }),
  sheet:d=>gameSheet(d.id,d.section),
  player:d=>playerModal(d.p),
  lift:d=>clearSusp(d.id),
  delInc:d=>{
    const record=S.incidents[d.id];
    if(!record)return;
    const name=nm(record.player),type=record.type==='suspension'?'suspension':(INC[record.type]||'incident').toLowerCase();
    confirmM(`Delete the ${type} for ${name}?`,async()=>{await del('incidents',d.id);toast('Record deleted.')},{
      summary:isSusp(record)?`${name} can check in again once this is gone. To keep the record, clear the player instead.`:'This removes it from the player’s record.',submitLabel:'Delete record'});
  },
  addSusp:()=>pickPerson('Suspend which player?',p=>suspForm(p)),
  uploadRules:d=>{const i=document.createElement('input');i.type='file';i.accept='.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';i.onchange=()=>{if(i.files[0])run(()=>saveRules(d.id,i.files[0]))};i.click()},
  removeRules:d=>confirmM('Remove the uploaded rules document?',async()=>{
    let previous;
    await store.edit('sports',d.id,current=>{
      previous=current.rulesFile;
      return {...current,rulesFile:null};
    });
    await dropAsset(previous);
  }),
  addOfficial:()=>pickPerson(md()==='tour'?'Add staff':'Add an official',p=>run(async()=>{
    await put('roles',p,{role:'official'});
    closeM();
    toast(`${nm(p)} is now ${md()==='tour'?'on staff':'an official'}.`);
  }),p=>p!==me&&!isStaff(p)),
  rmStaff:({id})=>run(async()=>{
    const name=nm(id),previous=S.roles[id];
    if(!previous)return;
    await del('roles',id);
    const {id:_,...record}=previous;
    toast(`${name} is no longer ${md()==='tour'?'staff':'an official'}.`,()=>run(()=>put('roles',id,record)));
  }),
  demo:()=>run(showSampleSeason),
  reloadSample:()=>confirmM('Reset the sample leagues and tournaments?',async()=>{
    await store.resetSamples(sampleRemovals);
    if(md()==='im')await showSampleSeason();
    else{
      closeM();
      A.demoTour();
      toast('Sample tournaments reset.');
    }
  },{
    summary:'Local sample teams, schedules and results will reset. The published samples will use today’s date.',
    submitLabel:'Reset sample data',
  }),
  clearSample:()=>confirmM('Delete sample data?',async()=>{
    await clearSample();
    closeM();
    render();
    $('#main :is([data-act="demoTour"],[data-act="demo"])')?.focus();
    toast('Sample data deleted. You can load the original samples again.');
  },{
    summary:'Removes sample leagues, tournaments and their records from this browser. Local sample edits will be lost.',
    submitLabel:'Delete sample data',
  }),
  newTeam:d=>gate(d.id,()=>{const L=S.leagues[d.id];form(`New team in ${lgName(d.id)}`,[{k:'name',label:'Team name',req:1},{k:'visibility',label:'Who can join',type:'select',value:'private',options:TEAM_VISIBILITY},...slotField(L)],async x=>{
    const id=rid(),player=me,freeAgent=d.id+'_'+player;
    await store.editCollections(['leagues','teams','waivers','quizzes','fa'],records=>{
      const {leagues,teams,fa}=records,league=leagues[d.id];
      if(!league||league.tour)throw new Error('This league is no longer available.');
      const registration=regState(league);
      if(registration==='soon')throw new Error(`Registration opens ${fmtDate(league.regOpen)}.`);
      if(registration!=='open'||league.status==='complete')throw new Error('Team registration is closed for this league.');
      const current=Object.values(teams).filter(team=>team.league===d.id);
      if(current.some(team=>(team.members||[]).includes(player)))throw new Error('You’re already on a team in this league.');
      if(current.some(team=>team.name.toLowerCase()===x.name.toLowerCase()))throw new Error('That name is taken in this league.');
      if(+league.maxTeams&&current.length>=+league.maxTeams)throw new Error('This league is full.');
      const issue=slotCheck(league,x.slot,undefined,teams);
      if(issue)throw new Error(issue);
      checkLeagueSignup(d.id,player,records);
      return {
        teams:{[id]:{league:d.id,name:x.name,visibility:x.visibility,slot:x.slot||null,captain:player,members:[player],invites:[],requests:[],created:nowS()}},
        ...(fa[freeAgent]?{fa:{[freeAgent]:null}}:{}),
      };
    });
    openLeagueTeam(id);
  },{sub:'Create team',confirmCancel:true})}),
  fa:d=>{
    const key=d.id+'_'+me,listed=S.fa[key];
    if(listed)return run(async()=>{
      const {id:_,...record}=listed;
      await del('fa',key);
      toast('You’re off the free agent list.',()=>run(()=>put('fa',key,record)));
    });
    form('Join as a free agent',[{k:'note',label:'Note for captains (optional)',ph:'Positions, nights you can play'}],async x=>{
      await put('fa',key,{league:d.id,player:me,note:x.note,at:nowS()});
      toast('You’re on the free agent list.');
    },{sub:'Add me to the list',intro:`Captains in ${esc(lgName(d.id))} will see your name and can invite you.`,confirmCancel:true});
  },
  joinTeam:d=>campusJoinGate(d.id,()=>joinTeam(d.id)),
  reqTeam:d=>campusJoinGate(d.id,()=>requestCampusJoin(d.id)),
  cancelReq:d=>run(async()=>{
    const player=me;
    await store.edit('teams',d.id,team=>({...team,requests:(team.requests||[]).filter(id=>id!==player)}));
    render();
    $(`#main [data-act="reqTeam"][data-id="${CSS.escape(d.id)}"]`)?.focus({preventScroll:true});
    toast('Request canceled.');
  }),
  acceptInv:d=>campusJoinGate(d.id,()=>joinTeam(d.id)),
  declineInv:d=>run(async()=>{
    const recipient=me;
    const focused=document.activeElement;
    await store.edit('teams',d.id,team=>({...team,invites:(team.invites||[]).filter(player=>player!==recipient)}));
    render();
    if(tab==='home'&&(document.activeElement===focused||document.activeElement===document.body)){
      const next=$('#campus-invites-title')||$('#main h1');
      if(next){next.tabIndex=-1;next.focus({preventScroll:true});}
    }
    toast('Invitation declined.');
  }),
  invite:d=>{
    const team=S.teams[d.id];
    if((team?.members||[]).length>=(+sportOf(team?.league).maxRoster||99))return toast('That roster is full.');
    const available=player=>!campusInviteProblem(S.teams[d.id],player);
    if(!Object.keys(S.people).some(available))return toast('Everyone who can join is already on a team or invited.');
    pickPerson('Invite a player',player=>run(async()=>{
      await sendCampusInvite(d.id,player);
      closeM();
      toast(`Invited ${nm(player)}.`);
    }),available);
  },
  invFA:d=>run(async()=>{
    await sendCampusInvite(d.id,d.p);
    $('#campus-team-title')?.focus({preventScroll:true});
    toast(`Invited ${nm(d.p)}.`);
  }),
  editTeam:d=>{const t=S.teams[d.id],L=S.leagues[t.league],locked=arr('games').some(g=>g.home===t.id||g.away===t.id);
    form('Team settings',[{k:'name',label:'Team name',value:t.name,req:1},{k:'visibility',label:'Who can join',type:'select',value:t.visibility,options:TEAM_VISIBILITY},...(locked?[]:slotField(L,t))],async x=>{
      await store.editMany('teams',(teams,{leagues,games})=>{
        const current=teams[d.id],league=leagues[current?.league];
        if(!current||!league||current.captain!==me)throw new Error('This team can no longer be edited from your account.');
        const slotChanged=x.slot!==undefined&&x.slot!==(t.slot||'');
        if(slotChanged){
          if(Object.values(games).some(game=>game.home===t.id||game.away===t.id))throw new Error('Your schedule is set. Ask the league office to change your time slot.');
          if((current.slot||'')!==(t.slot||''))throw new Error('Your time slot changed in another tab. Reopen team settings to review it.');
          const problem=slotCheck(league,x.slot,t.id,teams);
          if(problem)throw new Error(problem);
        }
        return {[d.id]:{...current,name:x.name,visibility:x.visibility,...(slotChanged?{slot:x.slot||null}:{})}};
      },['leagues','games']);
    },{intro:locked&&L.slots?.length?'Your schedule is set, so ask the league office to change your time slot.':'',confirmCancel:true})},
  // Everything a captain can do with one player, opened from the roster row.
  member:d=>{
    const team=S.teams[d.id];
    if(team?.captain!==me||!team.members?.includes(d.p))return;
    const issues=[suspOf(d.p)?suspText(d.p):'',!signed(team.league,d.p)?'Hasn’t signed the waiver':'',!passedQuiz(team.league,d.p)?'Hasn’t passed the rules quiz':''].filter(Boolean);
    modal(`<h3>${esc(nm(d.p))}</h3><p class="muted">${esc(team.name)}. ${issues.length?esc(issues.join('. '))+'.':'Ready to play.'}</p>
      <div class="dialog-actions"><button type="button" class="btn" data-act="makeCap" data-id="${esc(d.id)}" data-p="${esc(d.p)}">Make captain</button>
      <button type="button" class="btn dan" data-act="kick" data-id="${esc(d.id)}" data-p="${esc(d.p)}">Remove from team</button></div>
      <div class="row end"><button type="button" class="ghost" data-act="close">Close</button></div>`);
  },
  makeCap:d=>confirmM(`Make ${nm(d.p)} the captain?`,async()=>{
    await editAsCaptain(d.id,team=>{
      if(!team.members?.includes(d.p))throw new Error('This player is no longer on the roster.');
      return {...team,captain:d.p};
    });
    toast(`${nm(d.p)} is now the captain.`);
  },{summary:'You stay on the team but can’t manage the roster anymore.',submitLabel:'Make captain'}),
  kick:d=>confirmM(`Remove ${nm(d.p)} from the team?`,async()=>{
    await editAsCaptain(d.id,team=>({...team,members:(team.members||[]).filter(player=>player!==d.p)}));
    toast(`${nm(d.p)} was removed from the team.`);
  },{summary:'You can invite them again later.',submitLabel:'Remove player'}),
  uninvite:d=>run(async()=>{
    await editAsCaptain(d.id,team=>({...team,invites:(team.invites||[]).filter(player=>player!==d.p)}));
    $('#campus-team-title')?.focus({preventScroll:true});
    toast(`Invitation for ${nm(d.p)} canceled.`,()=>run(()=>sendCampusInvite(d.id,d.p)));
  }),
  approve:d=>run(async()=>{
    await addLeaguePlayer(d.id,d.p,true);
    $('#campus-team-title')?.focus({preventScroll:true});
    toast(`${nm(d.p)} joined the team.`);
  }),
  deny:d=>run(async()=>{
    await editAsCaptain(d.id,team=>({...team,requests:(team.requests||[]).filter(player=>player!==d.p)}));
    $('#campus-team-title')?.focus({preventScroll:true});
    toast(`Declined ${nm(d.p)}’s request.`,()=>run(()=>editAsCaptain(d.id,team=>
      (team.requests||[]).includes(d.p)||(team.members||[]).includes(d.p)?team:{...team,requests:[...(team.requests||[]),d.p]})));
  }),
  // The organizer's look at one league team: who is on it and who still can't play.
  teamInfo:d=>{
    const team=S.teams[d.id],league=S.leagues[team?.league];
    if(!league||role()!=='admin')return;
    const members=team.members||[],scheduled=arr('games').some(game=>game.home===team.id||game.away===team.id);
    const rows=members.map(player=>{
      const problem=checkInIssue(league.id,player);
      return `<li><span class="who-name">${esc(nm(player))}</span><span class="row-end">${problem?`<span class="pill bad">${esc(problem)}</span>`:''}${player===team.captain?'<span class="pill">Captain</span>':''}</span></li>`;
    }).join('');
    const removal=league.status==='complete'?'':scheduled?'<p class="muted">This team is on the schedule. Remove its games before removing the team.</p>':'';
    modal(`<h3 class="with-crest">${teamCrest(team.id)}<span>${esc(team.name)}</span></h3><p class="muted">${esc([league.name,team.visibility==='public'?'Anyone can join':'Invite only'].filter(Boolean).join(' · '))}</p>
      ${league.slots?.length?`<label>Weekly time slot${leagueSlotSelect(league,team)}</label>`:''}
      ${rows?`<ul class="rows">${rows}</ul>`:'<p class="muted">No players yet.</p>'}${(team.invites||[]).length?`<p class="muted">Invited: ${esc(team.invites.map(nm).join(', '))}</p>`:''}${removal}
      <div class="row end">${league.status==='complete'||scheduled?'':`<button type="button" class="ghost dan" data-act="delTeam" data-id="${esc(team.id)}">Remove team</button>`}<button type="button" class="btn" data-act="close">Close</button></div>`);
  },
  leaveTeam:d=>{const t=S.teams[d.id];if(t.captain===me&&t.members.length>1)return toast('Make someone else captain before you leave.');
    if(t.captain===me)return confirmM(`Delete ${t.name}?`,async()=>{await deleteCampusTeam(t.id);toast(`${t.name} was deleted.`)},{summary:'You’re the only player, so the team goes away. This can’t be undone.',submitLabel:'Delete team'});
    const player=me;
    confirmM(`Leave ${t.name}?`,async()=>{
      await store.edit('teams',t.id,team=>{
        if(team.captain===player)throw new Error('You’re now the captain. Open My team to review the roster before leaving.');
        return {...team,members:(team.members||[]).filter(member=>member!==player)};
      });
      toast(`You left ${t.name}.`);
    },{summary:t.visibility==='public'?'You can join again while there’s room.':'You’ll need a new invitation to come back.',submitLabel:'Leave team'});
  }
};
const TEAM_VISIBILITY=[['private','Invite only'],['public','Anyone can join']];
/* A league goes with everything that points at it, in one write, so a failure never leaves half a league behind. */
function deleteLeague(id){
  return store.editCollections(['leagues','teams','games','incidents','fa'],({leagues,teams,games,incidents,fa})=>{
    if(!leagues[id]||leagues[id].tour)throw new Error('This league is no longer available.');
    const gone=(rows,match)=>Object.fromEntries(Object.values(rows).filter(match).map(row=>[row.id,null]));
    const removed=gone(games,game=>game.league===id);
    return {leagues:{[id]:null},teams:gone(teams,team=>team.league===id),games:removed,
      // A suspension that is still being served follows the player to their other leagues.
      incidents:gone(incidents,incident=>incident.game in removed&&!isSusp(incident)),fa:gone(fa,agent=>agent.league===id)};
  });
}
function editAsCaptain(id,change){
  const captain=me;
  return store.edit('teams',id,team=>{
    if(team.captain!==captain)throw new Error('Only the captain can change this roster.');
    return change(team);
  });
}
function deleteCampusTeam(id){
  const captain=me;
  return store.editMany('teams',(teams,{games})=>{
    const team=teams[id];
    if(team?.captain!==captain)throw new Error('Only the captain can delete this team.');
    if((team.members||[]).length>1)throw new Error('A player joined the team. Review the roster before deleting it.');
    if(Object.values(games).some(game=>game.home===id||game.away===id))throw new Error('This team has games scheduled. Ask an organizer to remove it.');
    return {[id]:null};
  },['games']);
}
function campusInviteProblem(team,player,{teams,leagues,roles,sports}=S){
  if(!team||!leagues[team.league]||leagues[team.league].status==='complete')return 'This team is no longer accepting players.';
  if((team.members||[]).length>=(+sports[leagues[team.league].sport]?.maxRoster||99))return 'That roster is full.';
  if(team.invites?.includes(player))return 'This player has already been invited.';
  if(!demoAccounts.some(profile=>profile.id===player&&profile.workspace==='im')||roles[player]?.role==='official'){
    return 'This profile can’t accept campus team invitations.';
  }
  if(Object.values(teams).some(item=>item.league===team.league&&item.members?.includes(player))){
    return 'This player is already on a team in this league.';
  }
  return '';
}
async function sendCampusInvite(id,player){
  const captain=me;
  await store.editMany('teams',(teams,records)=>{
    const team=teams[id];
    if(team?.captain!==captain)throw new Error('Only the captain can invite players.');
    const problem=campusInviteProblem(team,player,{...records,teams});
    if(problem)throw new Error(problem);
    return {[id]:{...team,invites:[...(team.invites||[]),player]}};
  },['leagues','roles','sports']);
}
function checkLeagueSignup(lid,player,records,approval=false){
  if(waitWaiver(records.leagues[lid]))throw new Error('The league waiver has not been posted yet.');
  if(!signed(lid,player,records))throw new Error(approval?`${nm(player)} hasn’t signed the league waiver yet.`:'Sign the current league waiver before joining.');
  if(!passedQuiz(lid,player,records))throw new Error(approval?`${nm(player)} hasn’t passed the rules quiz yet.`:'Pass the current rules quiz before joining.');
}
function campusJoinGate(id,action){
  const team=S.teams[id];
  if(!team)return toast('This team is no longer available.');
  gate(team.league,()=>run(action));
}
async function requestCampusJoin(id){
  const player=me;
  await store.editCollections(['teams','leagues','sports','waivers','quizzes'],records=>{
    const {teams,leagues,sports}=records,team=teams[id],league=leagues[team?.league];
    if(!team||!league||league.tour||league.status==='complete')throw new Error('This team is no longer accepting players.');
    if(team.visibility==='public'||team.invites?.includes(player))throw new Error('You can join this team directly. Choose Join in Leagues.');
    if(Object.values(teams).some(candidate=>candidate.league===league.id&&candidate.members?.includes(player)))throw new Error('You’re already on a team in this league.');
    if((team.members||[]).length>=(+sports[league.sport]?.maxRoster||99))throw new Error('That roster is full.');
    checkLeagueSignup(league.id,player,records);
    const requests=team.requests||[];
    return requests.includes(player)?{}:{teams:{[id]:{...team,requests:[...requests,player]}}};
  });
  if(tab==='leagues')render();
  const confirmation=document.getElementById('campus-request-'+id);
  if(confirmation){
    confirmation.focus({preventScroll:true});
    confirmation.scrollIntoView({block:'center'});
  }else announce('Join request sent.');
}
async function addLeaguePlayer(id,player,approval=false){
  const actor=me;
  await store.editCollections(['leagues','teams','sports','waivers','quizzes','fa'],records=>{
    const {teams,leagues,sports,fa}=records,team=teams[id];
    const league=leagues[team?.league];
    if(!team||!league||league.tour||league.status==='complete')throw new Error('This team is no longer accepting players.');
    const members=team.members||[],requests=team.requests||[],invites=team.invites||[];
    if(approval&&(team.captain!==actor||!requests.includes(player)))throw new Error('This join request is no longer available.');
    if(!approval&&team.visibility!=='public'&&!invites.includes(player))throw new Error('Ask the captain for an invitation to join this team.');
    if(Object.values(teams).some(candidate=>candidate.league===league.id&&(candidate.members||[]).includes(player)))throw new Error(approval?`${nm(player)} is already on a team in this league.`:'You’re already on a team in this league.');
    if(members.length>=(+sports[league.sport]?.maxRoster||99))throw new Error('That roster is full.');
    checkLeagueSignup(league.id,player,records,approval);
    const freeAgent=league.id+'_'+player;
    return {
      teams:{[id]:{...team,members:[...members,player],invites:invites.filter(id=>id!==player),requests:requests.filter(id=>id!==player)}},
      ...(fa[freeAgent]?{fa:{[freeAgent]:null}}:{}),
    };
  });
}
function openLeagueTeam(id){
  closeM();
  goCampus(()=>{ctx.team=id;ctx.league=S.teams[id]?.league||'';tab='team'});
  requestAnimationFrame(()=>$('#campus-team-title')?.focus({preventScroll:true}));
}
async function joinTeam(id){
  await addLeaguePlayer(id,me);
  openLeagueTeam(id);
  toast(`You joined ${tName(id)}.`);
}
function slotField(L,t){
  if(!L?.slots?.length)return [];
  const options=L.slots.map(slot=>{
    const left=slot.cap-slotUsed(L.id,slot.id,t?.id);
    return [slot.id,`${slotLabel(slot)} · ${left>0?`${left} spot${left===1?'':'s'} left`:'Full'}`,left<=0];
  });
  return [{k:'slot',label:'Weekly time slot',type:'select',value:t?.slot||'',options:[['','Pick the night and time your team can play'],...options]}];
}
function leagueSlotSelect(league,team){
  const options=league.slots.map(slot=>{
    const occupied=slotUsed(league.id,slot.id),selected=team.slot===slot.id;
    return `<option value="${esc(slot.id)}"${selected?' selected':occupied>=slot.cap?' disabled':''}>${esc(slotLabel(slot))} (${occupied}/${esc(slot.cap)})</option>`;
  }).join('');
  return `<select class="league-slot-select" data-ctl="teamSlot" data-t="${esc(team.id)}" data-slot="${esc(team.slot||'')}"
    aria-label="Weekly time slot for ${esc(team.name)}"${league.status==='complete'?' disabled':''}><option value="">Not picked</option>${options}</select>`;
}
async function changeLeagueSlot(control){
  const {t:id,slot:original}=control.dataset;
  const choice=control.value||null;
  try{
    await store.editMany('teams',(teams,{leagues})=>{
      const team=teams[id],league=leagues[team?.league];
      if(!team||!league||league.status==='complete')throw new Error('This time slot can no longer be changed.');
      if((team.slot||'')!==original&&team.slot!==choice)throw new Error('This assignment changed in another tab. Review the current weekly time slot.');
      if(team.slot===choice)return {};
      const problem=choice&&slotCheck(league,choice,id,teams);
      if(problem)throw new Error(problem);
      return {[id]:{...team,slot:choice}};
    },['leagues']);
    if(control.isConnected)control.dataset.slot=choice||'';
    toast(`${tName(id)}’s weekly time slot was saved.`);
  }catch(error){
    if(control.isConnected)control.value=S.teams[id]?.slot||'';
    toast(errMsg(error));
  }
}
function slotCheck(L,sid,except,teams=S.teams){
  if(!L?.slots?.length)return sid?'Weekly time slots changed. Reopen the form before saving.':'';
  if(!sid)return 'Pick a weekly time slot.';
  const slot=L.slots.find(item=>item.id===sid);
  if(!slot)return 'This weekly time slot is no longer available. Reopen the form to pick another one.';
  const assigned=Object.values(teams).filter(team=>team.league===L.id&&team.slot===sid&&team.id!==except).length;
  return assigned>=slot.cap?'That time slot is full. Pick another one.':'';
}
function leagueOfficialBooking(game,official,games,leagues){
  const start=scheduleMinute(game.when),end=start+leagueGameMinutes(leagues[game.league]);
  return games.find(other=>{
    if(other.tour||other.id===game.id||!(other.officials||[]).includes(official))return false;
    const from=scheduleMinute(other.when),to=from+leagueGameMinutes(leagues[other.league]);
    return from<end&&start<to;
  });
}
function saveLeagueOfficials(id,selected,original,{claim=false}={}){
  const actor=me;
  return store.editMany('games',(games,{leagues,roles})=>{
    const game=games[id];
    if(!game||game.tour||leagues[game.league]?.status==='complete')throw new Error('This game’s official assignments are locked.');
    if(claim){
      if(account?.role!=='organizer'&&roles[actor]?.role!=='official')throw new Error('Only an official can pick up a game.');
      if(!unstaffedLeagueGame(game))throw new Error('This game is unavailable to pick up. Ask the organizer about coverage.');
    }
    if(!original||!sameScheduleRecords([original],[game],['when','officials']))throw new Error('This game’s assignments changed. Reopen the game before making changes.');
    const officials=[...new Set(selected)];
    const fixtures=Object.values(games);
    for(const official of officials){
      if(official!==actor&&roles[official]?.role!=='official'&&!(game.officials||[]).includes(official))throw new Error(`${nm(official)} is no longer on the officials list.`);
      const clash=leagueOfficialBooking(game,official,fixtures,leagues);
      if(clash)throw new Error(`${nm(official)} is already booked ${fmtWhen(clash.when)}${clash.location?' at '+clash.location:''}. Choose an available official.`);
    }
    return {[id]:{...game,officials}};
  },['leagues','roles']);
}
function officialsForm(id){
  const game=S.games[id];
  if(!game)return;
  const officials=[...new Set([me,...(game.officials||[]),...Object.keys(S.roles).filter(person=>S.roles[person].role==='official')])];
  const fixtures=Object.values(S.games);
  const rows=officials.map(person=>{
    const booked=leagueOfficialBooking(game,person,fixtures,S.leagues);
    const assigned=(game.officials||[]).includes(person);
    return `<label class="check pick-row"><input type="checkbox" value="${esc(person)}"${assigned?' checked':booked?' disabled':''}>
      <span>${esc(nm(person))}${person===me?' <span class="muted">(you)</span>':''}${booked?`<small>Booked ${esc(fmtWhen(booked.when))}${booked.location?' at '+esc(booked.location):''}</small>`:''}</span></label>`;
  }).join('');
  const sheet=modal(`<h3>Officials for ${esc(teamLabel(game,'home'))} vs ${esc(teamLabel(game,'away'))}</h3>
    <p class="muted">${esc(fmtWhen(game.when))}${game.location?' · '+esc(game.location):''}</p>${rows}
    <p class="err" role="alert"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button><button class="pri" type="button">Save</button></div>`);
  const button=sheet.querySelector('.pri');
  button.onclick=async()=>{
    button.disabled=true;
    try{
      await saveLeagueOfficials(id,[...sheet.querySelectorAll('input:checked')].map(input=>input.value),game);
      if(sheet.isConnected)closeM();
      toast('Officials saved.');
    }catch(error){
      if(sheet.isConnected){sheet.querySelector('.err').textContent=errMsg(error);button.disabled=false;}
    }
  };
}
function slotCard(L){const sl=L.slots||[];
  const closed=L.status==='complete';
  const rows=sl.map(x=>{
    const used=slotUsed(L.id,x.id);
    return `<li><span><span class="who-name">${esc(slotLabel(x))}</span><span class="sub-line">${esc(x.locs.join(', '))}</span></span>
      <span class="row-end"><span class="num">${used}<small> of ${esc(x.cap)} teams</small></span>${closed||used?'':moreMenu([{act:'delSlot',id:L.id,icon:'close',label:'Remove slot',danger:true,attrs:{'data-s':x.id}}],{name:`More actions for ${slotLabel(x)}`,look:'ghost sm'})}</span></li>`;
  }).join('');
  return `<p class="muted">${rows?'Teams pick one slot when they sign up. Each slot plays as its own group, on its own night.':'Turn these on to give each team one night and time. Without them, you choose dates and times when you generate the schedule.'}</p>
    ${rows?`<ul class="rows">${rows}</ul>`:''}${closed?'':`<button class="btn" data-act="addSlots" data-id="${L.id}">${icon('plus')}Add time slots</button>`}`}
function slotDates(day,start,n,skip){let d=start;for(let i=0;i<7&&wday(d)!==day;i++)d=addDays(d,1);const out=[];for(let k=0;out.length<n&&k<200;k++){if(!skip.has(d))out.push(d);d=addDays(d,7)}return out}
function genSlots(lid){const L=S.leagues[lid],ts=lgTeams(lid),none=ts.filter(t=>!slotOf(t));
  const gs=L.slots.map(sl=>({sl,ids:ts.filter(t=>t.slot===sl.id).map(t=>t.id)})).filter(x=>x.ids.length);
  const alone=gs.filter(group=>group.ids.length<2).map(group=>tName(group.ids[0]));
  form('Generate schedule',[{k:'date',label:'Season starts the week of',type:'date',value:L.seasonStart||addDays(today(),7),req:1},{k:'weeks',label:'Weeks of regular season',type:'number',min:1,value:L.seasonStart&&L.seasonEnd?weeksBetween(L.seasonStart,L.seasonEnd):Math.max(3,...gs.map(x=>x.ids.length-(x.ids.length%2?0:1))),req:1},{k:'skip',label:'Dates to skip, like holidays (YYYY-MM-DD, comma-separated)',ph:'2027-03-16, 2027-03-17'},{k:'wipe',label:'Replace regular-season games without records',type:'check',value:true}],async x=>{
    const weeks=Math.min(+x.weeks||0,30);if(!weeks)return 'Enter the number of weeks.';if(list(x.skip).some(v=>!/^\d{4}-\d{2}-\d{2}$/.test(v)))return 'Write skip dates like 2027-03-16.';
    const skip=new Set(list(x.skip)),planned=[];
    for(const {sl,ids} of gs){
      if(ids.length<2)continue;
      const rounds=rr(ids),spots=sl.spots||sl.times.flatMap(time=>sl.locs.map(location=>[time,location]));
      const unique=[...new Map(spots.map(spot=>[JSON.stringify(spot),spot])).values()];
      if(Math.floor(ids.length/2)>unique.length){
        return `${slotLabel(sl)} needs ${Math.floor(ids.length/2)} game times per week for ${ids.length} teams. Add times or move teams to another slot.`;
      }
      slotDates(sl.day,x.date,weeks,skip).forEach((date,week)=>{
        const flip=Math.floor(week/rounds.length)%2;
        rounds[week%rounds.length].forEach(([home,away],index)=>{
          const [time,location]=unique[index];
          planned.push(blankGame(lid,flip?away:home,flip?home:away,{when:`${date}T${time}`,location}));
        });
      });
    }
    if(!planned.length)return 'Assign at least two teams to the same weekly slot.';
    const saved=await saveRegularSchedule(L,ts,planned,x.wipe);
    toast(scheduleSavedMessage(saved));},
  {sub:'Generate schedule',intro:`Each slot plays as its own group on its night. ${gs.map(g=>`${esc(slotLabel(g.sl))}: ${plural(g.ids.length,'team')}`).join(' · ')||'No teams have picked a slot yet.'}${none.length?` <b>${plural(none.length,'team hasn’t','teams haven’t')} picked a slot and won’t be scheduled.</b>`:''}${alone.length?` <b>${esc(alone.join(', '))} ${alone.length>1?'are each':'is'} alone in a slot and won’t be scheduled.</b>`:''}`})}
function saveLeagueBracket(league,brackets,bracket,replacement){
  const resetsGames=!replacement||+replacement.teams!==+bracket.teams;
  return store.editCollections(['leagues','games','incidents'],({leagues,games,incidents})=>{
    const current=leagues[league.id];
    if(!current||!sameScheduleRecords([league],[current],['brackets']))throw new Error('This bracket changed. Reopen it to review the current setup.');
    if(current.status==='complete')throw new Error('Reopen this season before changing its brackets.');
    const fixtures=Object.values(games).filter(game=>game.league===league.id&&game.stage==='playoff'&&bkey(game)===bracket.id);
    if(resetsGames&&fixtures.some(withGameRecords(incidents)))throw new Error('This bracket has check-ins, incidents, or results. You can still change its name.');
    const next=brackets.flatMap(entry=>entry.id===bracket.id?(replacement?[replacement]:[]):[entry]);
    return {leagues:{[league.id]:{...current,brackets:next}},...(resetsGames&&fixtures.length?{games:Object.fromEntries(fixtures.map(game=>[game.id,null]))}:{})};
  });
}

function postCard(L,seeded){const bs=bracketsOf(L.id),teams=lgTeams(L.id),games=lgGames(L.id),N=teams.length,seeding=leagueSeedOrder(L,teams,games);
  if(!bs.length)return `<div class="card"><h2>Pick a playoff format</h2><p class="muted">You can rename brackets and change their sizes afterwards.</p><div class="presets">${[['all','Everyone makes it',`One bracket with all ${N} teams. Top seeds get byes if the numbers don’t work out evenly.`],['top','Top teams only',`One bracket with the top ${Math.min(4,N)} teams. Change the number after.`],['split','Two brackets',`Upper bracket for the top half (${Math.ceil(N/2)} teams) and lower bracket for the bottom half (${Math.floor(N/2)}).`]].map(([k,t,x])=>`<button class="preset" data-act="preset" data-id="${L.id}" data-k="${k}"><b>${t}</b><span>${x}</span></button>`).join('')}</div><button class="btn" data-act="addBracket" data-id="${L.id}">Build a custom bracket</button></div>`;
  const locked=withGameRecords(S.incidents);
  const missingTimes=bs.find(b=>!bracketTimesReady(L.id,b));
  const timingAction=missingTimes?stepBtn({a:'schedBracket',b:missingTimes.id,l:'Set game times'},L.id):'';
  let st=1;const used=bs.reduce((n,b)=>n+(+b.teams||0),0);
  const rows=bs.map(b=>{const gs=bGames(L.id,b.id),ch=champOf(L.id,b.id),seeded=gs.some(g=>g.home||g.away),a=st;st+=+b.teams;
    const ready=bracketTimesReady(L.id,b);
    const status=ch?`Champion · ${esc(tName(ch))}`:!ready?(b===missingTimes?'':'Game times not set'):seeded?'Seeded':'Scheduled, waiting for seeds';
    const started=gs.some(locked);
    const lineup=ready&&(!started||needsEntrant(gs))&&!seeding.problem,on={'data-b':b.id};
    const main=!ready?(b===missingTimes?'':stepBtn({a:'schedBracket',b:b.id,l:'Set game times'},L.id,'btn sm')):
      lineup?`<button class="btn sm" data-act="arrange" data-id="${L.id}" data-b="${esc(b.id)}">${started?'Complete lineup':'Arrange teams'}</button>`:'';
    const more=moreMenu([ready&&{act:'schedBracket',id:L.id,attrs:on,icon:'games',label:'Change game times'},{act:'editBracket',id:L.id,attrs:on,icon:'pencil',label:started?'Rename bracket':'Edit bracket'},'-',
      !started&&{act:'delBracket',id:L.id,attrs:on,icon:'close',label:'Remove bracket',danger:true}],{name:`More actions for ${b.name}`,look:'ghost sm'});
    return `<li><span><span class="who-name">${esc(b.name)}</span><span class="sub-line">${esc(b.teams)} teams · seeds ${a}–${a+(+b.teams)-1}${status?' · '+status:''}</span></span><span class="row-end">${main}${more}</span></li>`}).join('');
  const started=games.some(game=>game.stage==='playoff'&&locked(game));
  const short=seeding.teams.length<used;
  const canRepair=bs.some(bracket=>needsEntrant(bGames(L.id,bracket.id)));
  const summary=started?(canRepair?'Fill the open seeds to complete the bracket.':bracketLineupLocked):seeding.problem||
    (short?`${seeding.teams.length} eligible teams for ${used} places. Review the standings or reduce the bracket size.`:missingTimes?'Seeds can be assigned after game times are set.':L.noSeason?'Teams are drawn at random.':'Seeds follow the final standings.');
  const blocked=short&&!seeding.problem&&!L.noSeason&&+L.minSport?standings(L.id,teams,games).filter(row=>row.gp&&(row.spAvg===null||row.spAvg<+L.minSport)):[];
  const ratings=blocked.filter(row=>row.spAvg===null);
  const low=blocked.filter(row=>row.spAvg!==null);
  const unratedGame=games.find(game=>game.stage!=='playoff'&&done(game)&&ratings.some(row=>game.home===row.t.id&&!game.spH||game.away===row.t.id&&!game.spA));
  const ratingDetails=ratings.length?`<div class="row sp"><p class="muted">Missing sportsmanship ratings for ${esc(ratings.map(row=>row.t.name).join(', '))}.</p>${unratedGame?`<button class="btn sm" data-act="sheet" data-id="${esc(unratedGame.id)}">Review game sheet</button>`:''}</div>`:'';
  const lowDetails=low.length?`<p class="muted">${esc(low.map(row=>`${row.t.name} (${row.spAvg.toFixed(1)})`).join(', '))} below the ${esc((+L.minSport).toFixed(1))} minimum.</p>`:'';
  const seedingLabel=L.noSeason?(seeded?'Redraw bracket':'Draw bracket'):(seeded?'Reseed from standings':'Seed from standings');
  const seedButton=started||missingTimes?'':`<button class="${seeded?'btn':'pri'}" data-act="seedAll" data-id="${L.id}"${seeding.problem||short?' disabled':''}>${seedingLabel}</button>`;
  const clearable=!started&&games.some(game=>game.stage==='playoff'&&(game.home||game.away));
  const tools=`<span class="row postseason-tools">${timingAction||seedButton}${moreMenu([{act:'addBracket',id:L.id,icon:'plus',label:'Add a bracket'},clearable&&{act:'clearPlayoffSeeds',id:L.id,icon:'close',label:'Clear seeds'}],{name:'More bracket actions',look:'ghost'})}</span>`;
  const note=`<p class="muted">${esc(summary)}</p>`;
  const content=`<div class="card-head postseason-heading"><div>${seeded?'':'<h2 tabindex="-1">Set up postseason</h2>'}${note}</div>${tools}</div>${ratingDetails}${lowDetails}<ul class="rows">${rows}</ul>`;
  return seeded?`<details class="card league-bracket-setup" data-keep-open><summary>Bracket setup</summary><div>${content}</div></details>`:`<div class="card league-bracket-setup">${content}</div>`;
}
const scheduleSavedMessage=({scheduled,preserved})=>`Scheduled ${scheduled} new ${scheduled===1?'game':'games'}.${preserved?` Kept ${preserved} existing ${preserved===1?'fixture':'fixtures'} with game records.`:''}`;
function leaguePlacementError(games,changes,leagues,{league,bracket,layout}={}){
  const scheduled=[...games.filter(game=>!changes.has(game.id)),...changes.values()].filter(game=>game?.when);
  if(scheduled.some(game=>changes.has(game.id)&&!Number.isFinite(scheduleMinute(game.when))))return 'Enter a valid date and start time.';
  const affected=new Set([...changes.values()].filter(game=>game?.stage==='playoff').map(game=>game.league));
  const brackets=layout?[{league,bracket,layout}]:[...affected].flatMap(lid=>bracketsOf(lid,leagues[lid],scheduled.filter(game=>game.league===lid))
    .map(b=>({league:lid,bracket:b.id,layout:shape(b)})));
  for(const entry of brackets){
    const {num}=entry.layout;
    const fixtures=scheduled.filter(game=>game.league===entry.league&&game.stage==='playoff'&&bkey(game)===entry.bracket&&num[`${game.round}_${game.slot}`]);
    const bySlot=new Map(fixtures.map(game=>[`${game.round}_${game.slot}`,game]));
    for(const game of fixtures){
      if(+game.round<2)continue;
      const round=+game.round-1;
      for(const slot of [2*game.slot,2*game.slot+1]){
        const feeder=bySlot.get(`${round}_${slot}`);
        if(feeder&&(changes.has(feeder.id)||changes.has(game.id))&&scheduleMinute(game.when)<scheduleMinute(feeder.when)+leagueGameMinutes(leagues[entry.league])){
          return `Game ${num[`${game.round}_${game.slot}`]} must start after Game ${num[`${round}_${slot}`]} ends.`;
        }
      }
    }
  }
  const ordered=scheduled.map(game=>({game,at:scheduleMinute(game.when),court:courtName(game.location)}))
    .filter(entry=>Number.isFinite(entry.at)).sort((a,b)=>a.at-b.at);
  for(const [index,{game,at,court}] of ordered.entries()){
    const end=at+leagueGameMinutes(leagues[game.league]);
    for(let next=index+1;next<ordered.length&&ordered[next].at<end;next++){
      const other=ordered[next];
      if(!changes.has(game.id)&&!changes.has(other.game.id))continue;
      if(court&&court===other.court)return `${game.location} is already booked at ${fmtWhen(game.when)}. Choose a court or time that does not overlap.`;
      const team=[game.home,game.away].find(id=>id&&(id===other.game.home||id===other.game.away));
      if(team)return `${tName(team)} already has a game at ${fmtWhen(game.when)}. Choose a time that does not overlap.`;
      const official=(game.officials||[]).find(id=>(other.game.officials||[]).includes(id));
      if(official)return `${nm(official)} already has an officiating assignment at ${fmtWhen(game.when)}. Move the game or change its officials.`;
    }
  }
  return '';
}
function bracketTimes(lid,b,initialRound=1){const sh=shape(b),{B,R}=sh,gs=bGames(lid,b.id),find=(r,i)=>gs.find(g=>+g.round===r&&+g.slot===i);
  const league=S.leagues[lid],tournament=S.tours[league?.tour];
  const fromPostseasonStep=document.activeElement?.matches('.postseason-heading [data-act="schedBracket"]');
  const courts=tournament?courtsOf(tournament).map(court=>court.key):[];
  const readOnly=tournament?tournament.status==='complete':league.status==='complete';
  const locked=game=>readOnly||gameStarted(game);
  const last=S.leagues[lid].playoffStart?addDays(S.leagues[lid].playoffStart,-7):lgGames(lid).filter(g=>g.stage!=='playoff').map(g=>(g.when||'').slice(0,10)).filter(Boolean).sort().pop()||today();
  const def={times:['18:00','19:00','20:00'],locs:['Court 1','Court 2'],per:6},pos=[];
  for(let r=1;r<=R;r++){let k=0;for(let i=0;i<B/2**r;i++){if(r===1&&sh.bye(i))continue;const g=find(r,i),d=g||tournament?{when:g?.when||'',location:g?.location||''}:slotAt(def,addDays(last,7*r),k);pos.push({r,i,k:k++,g,when:d.when,loc:d.location})}}
  const W=272,P=126,G=40,TOP=34,X=r=>(r-1)*W,top=[],bot=[],cnt=B/2;
  top[1]=Array.from({length:cnt},(_,i)=>TOP+i*(P+G));bot[1]=top[1].map(y=>y+P);
  for(let r=2;r<=R;r++){const c=B/2**r;top[r]=[];bot[r]=[];for(let i=0;i<c;i++){top[r][i]=(top[r-1][2*i]+bot[r-1][2*i])/2;bot[r][i]=(top[r-1][2*i+1]+bot[r-1][2*i+1])/2}}
  const H=TOP+cnt*(P+G),width=R*W+6;let ln='',tx='';
  const lab=(r,i,side)=>{const g=find(r,i);if(g&&g[side])return esc(tName(g[side]));const sd=r===1?sh.o[2*i+(side==='home'?0:1)]:(r===2&&sh.bye(2*i+(side==='home'?0:1))?sh.o[4*i+(side==='home'?0:2)]:'');return sd?`<i>${sd}</i>`:''};
  for(let r=1;r<=R;r++){tx+=`<section class="bracket-round-fields${r===1?' current-round':''}" data-round="${r}" aria-labelledby="edit-round-${r}"><h4 class="bk-h" id="edit-round-${r}" style="left:${X(r)}px;width:${W}px">${roundName(r,R)}</h4>`;
    for(let i=0;i<B/2**r;i++){if(r===1&&sh.bye(i))continue;const y1=top[r][i],y2=bot[r][i],x=X(r),p=pos.find(q=>q.r===r&&q.i===i),dn=locked(p.g),[d,t]=(p.when||'T').split('T');
      const matchup={league:lid,bracket:b.id,stage:'playoff',round:r,slot:i,...bracketSeedPositions(r,i,sh),...p.g};
      const number=sh.num[r+'_'+i];
      ln+=`<path d="M${x} ${y1}H${x+W}V${y2}H${x}${r<R?`M${x+W} ${(y1+y2)/2}H${x+2*W}`:''}"/>`;
      tx+=`<div class="bk-n" style="left:${x+4}px;top:${y1-20}px;width:${W-10}px">${lab(r,i,'home')}</div><div class="bk-n" style="left:${x+4}px;top:${y2-20}px;width:${W-10}px">${lab(r,i,'away')}</div>
      <div class="bk-e" style="left:${x+4}px;top:${y1+6}px;width:${W-16}px"><div class="ge-h">Game ${number}${gameStarted(p.g)?` · <span class="pill">${p.g.status==='live'?'Live':'Final'}</span>`:''}</div>
      <div class="bracket-edit-matchup"><b>${esc(teamLabel(matchup,'home',b))}</b><b>${esc(teamLabel(matchup,'away',b))}</b></div>
      <div class="ge-r"><input type="date" aria-label="Game ${number} date" data-g="${r}_${i}" data-f="d" value="${esc(d)}"${dn?' disabled':''}><input type="time" aria-label="Game ${number} time" data-g="${r}_${i}" data-f="t" value="${esc(t)}"${dn?' disabled':''}></div>
      ${tournament?`<select aria-label="Game ${number} location" data-g="${r}_${i}" data-f="l"${dn?' disabled':''}>
        ${[...new Set(['',...courts,p.loc])].map(location=>`<option value="${esc(location)}"${location===p.loc?' selected':''}>${esc(location||'Court TBD')}</option>`).join('')}</select>`
        :`<input aria-label="Game ${number} location" placeholder="Court or field" data-g="${r}_${i}" data-f="l" value="${esc(p.loc)}"${dn?' disabled':''}>`}</div>`}tx+='</section>';}
  const rounds=Array.from({length:R},(_,index)=>`<option value="${index+1}">${roundName(index+1,R)}</option>`).join('');
  const m=modal(`<header class="row sp schedule-builder-heading"><div><h3 style="margin:0">Game times</h3><p class="muted bracket-editor-title">${esc(b.name)}</p></div><button type="button" id="close-game-times" class="ghost close-x" aria-label="Close">${icon('close')}</button></header>
    <div class="schedule-builder-body">
    <details class="bracket-fill"${readOnly?' hidden':''}><summary>Fill a round</summary><div class="qf"><select id="qr" aria-label="Round to fill">${rounds}</select><input type="date" id="qd" aria-label="Date" value="${esc(tournament?.start||addDays(last,7))}"><input id="qt" aria-label="Start times" value="18:00, 19:00, 20:00" title="Start times, comma-separated"><input id="ql" aria-label="Locations" value="${esc(tournament?courts.slice(0,2).join(', '):'Court 1, Court 2')}" title="Locations, comma-separated"><button class="btn sm" id="qa">Fill round</button></div></details>
    <label class="bracket-editor-round"><span>Round</span><select id="bracket-editor-round" aria-label="Round" aria-controls="bracket-time-fields">${rounds}</select></label>
    <p class="muted bracket-scroll-hint" hidden>Scroll across to edit later rounds.</p><div class="scroll bracket-time-fields" id="bracket-time-fields"><div class="bk" style="width:${width}px;height:${H}px"><svg width="${width}" height="${H}" aria-hidden="true">${ln}</svg>${tx}</div></div>
    </div><footer class="schedule-builder-actions"${readOnly?' hidden':''}><p class="err" id="ferr" role="alert"></p><div class="row end"><button class="btn" type="button" id="review-game-times" hidden>Review current times</button><button class="pri" id="sv">Save game times</button></div></footer>`);
  m.classList.add('wide','schedule-builder','bracket-time-editor');
  const grid=m.querySelector('#bracket-time-fields');
  m.querySelector('.bracket-scroll-hint').hidden=grid.scrollWidth<=grid.clientWidth;
  const showRound=round=>{
    m.querySelector('#bracket-editor-round').value=String(round);
    m.querySelectorAll('[data-round]').forEach(section=>section.classList.toggle('current-round',section.dataset.round===String(round)));
  };
  showRound(initialRound);
  m.querySelector('#bracket-editor-round').onchange=event=>showRound(event.target.value);
  const inp=(k,f)=>m.querySelector(`[data-g="${k}"][data-f="${f}"]`);
  const save=m.querySelector('#sv'),review=m.querySelector('#review-game-times');
  const times=()=>JSON.stringify([...m.querySelectorAll('[data-g]')].map(control=>control.value)),opened=times();
  const requestClose=control=>{
    if(times()===opened)return closeM();
    confirmM('Discard these game times?',closeM,{submitLabel:'Discard changes',onCancel:()=>resumeModal(m,control)});
  };
  m.querySelector('#close-game-times').onclick=event=>requestClose(event.currentTarget);
  onDraftEscape(m,requestClose);
  const stale='This bracket changed. Review the current game times.';
  review.onclick=async()=>{
    review.disabled=true;
    try{
      await store.refreshMany(['leagues','games']);
      if(!m.isConnected)return;
      const latest=bracketsOf(lid).find(bracket=>bracket.id===b.id);
      if(!latest)throw new Error('This bracket is no longer available.');
      bracketTimes(lid,latest);
    }catch(error){if(m.isConnected)m.querySelector('#ferr').textContent=errMsg(error);}
    finally{review.disabled=false;}
  };
  m.querySelector('#qa').onclick=()=>{const r=+m.querySelector('#qr').value,v=slots({times:m.querySelector('#qt').value,locs:m.querySelector('#ql').value}),dt=m.querySelector('#qd').value,err=m.querySelector('#ferr');
    if(typeof v==='string')return err.textContent=v;if(!dt)return err.textContent='Pick a date for the round.';
    if(tournament&&v.locs.some(location=>!courts.includes(location)))return err.textContent='Enter the names of courts set up for this tournament.';
    err.textContent='';showRound(r);
    pos.filter(q=>q.r===r&&!locked(q.g)).forEach((q,k)=>{const x=slotAt(v,dt,k),[d,t]=x.when.split('T');inp(q.r+'_'+q.i,'d').value=d;inp(q.r+'_'+q.i,'t').value=t;inp(q.r+'_'+q.i,'l').value=x.location})};
  m.querySelector('#sv').onclick=async()=>{const err=m.querySelector('#ferr'),vals={};
    for(const q of pos){const k=q.r+'_'+q.i,d=inp(k,'d').value,t=inp(k,'t').value;if(!!d!==!!t)return err.textContent=`Game ${sh.num[k]} needs both a date and a time, or neither.`;vals[k]={when:d?`${d}T${t}`:'',location:inp(k,'l').value.trim()}}
    save.disabled=true;err.textContent='';
    try{
      const docs=bracketDocs(lid,b,()=>({when:'',location:''}));
      await store.editMany('games',(games,{tours,teams,leagues})=>{
        const event=tournament&&tours[tournament.id],currentLeague=leagues[lid];
        if(!currentLeague||tournament&&!event)throw new Error('This bracket is no longer available.');
        if(event?.status==='complete')throw new Error('The tournament is complete. Reopen it before changing game times.');
        if(!event&&currentLeague.status==='complete')throw new Error('Reopen this season before changing game times.');
        if(!sameScheduleRecords([league],[currentLeague],['brackets']))throw new Error(stale);
        const all=Object.values(games).filter(game=>event?game.tour===event.id:!game.tour);
        const currentBracket=all.filter(game=>game.league===lid&&bkey(game)===b.id&&game.stage==='playoff');
        const proposed=new Map();
        for(const doc of docs){
          const key=doc.round+'_'+doc.slot,original=find(doc.round,doc.slot),placement=vals[key];
          if(original&&(original.when||'')===placement.when&&(original.location||'')===placement.location)continue;
          const current=currentBracket.find(game=>+game.round===doc.round&&+game.slot===doc.slot);
          if(locked(current))throw new Error(`Game ${sh.num[key]} has started. Its time is locked.`);
          if(current?.id!==original?.id||(current&&(current.when!==original.when||current.location!==original.location)))throw new Error(stale);
          const problem=event&&tournamentPlacementError(event,placement);
          if(problem)throw new Error(`Game ${sh.num[key]}. ${problem}`);
          const fixture={...doc,...current,id:current?.id||rid(),...(event?{tour:event.id}:{}),...((event?.sample||currentLeague.sample)?{sample:true}:{})};
          const next=event?rescheduleTournamentGame(fixture,placement):{...fixture,...placement};
          proposed.set(next.id,next);
          if(!current)all.push(next);
        }
        if(event){
          const conflict=scheduleConflict(event,all,proposed,teams);
          if(conflict)throw new Error(conflict);
        }else{
          const keys=new Set(docs.map(doc=>doc.round+'_'+doc.slot));
          for(const original of gs.filter(game=>!keys.has(game.round+'_'+game.slot)&&!locked(game))){
            const current=games[original.id];
            if(!current)continue;
            if(locked(current)||!sameScheduleRecords([original],[current],['when','location','home','away']))throw new Error(stale);
            proposed.set(original.id,null);
          }
          const conflict=leaguePlacementError(all,proposed,leagues,{league:lid,bracket:b.id,layout:sh});
          if(conflict)throw new Error(conflict);
        }
        return Object.fromEntries(proposed);
      },['tours','teams','leagues']);
      if(m.isConnected){
        closeM();
        if(fromPostseasonStep&&tab==='manage'&&ctx.lp===lid&&ctx.lt==='post'){
          render();
          const next=$('.postseason-heading [data-act="schedBracket"]')||$('.postseason-tools [data-act="seedAll"]:enabled')||$('.postseason-heading h2');
          next?.focus({preventScroll:true});
          next?.scrollIntoView({block:'center'});
        }
      }
      toast(`${b.name} game times saved.`);
    }catch(error){
      if(m.isConnected){
        err.textContent=errMsg(error);
        if(error.message===stale||error.message.endsWith('Its time is locked.')){save.hidden=true;review.hidden=false;review.focus();}
        else save.disabled=false;
      }
    }
  };
}
function bracketDocs(lid,b,at){const sh=shape(b),out=[];for(let r=1;r<=sh.R;r++){let k=0;for(let i=0;i<sh.B/2**r;i++){if(r===1&&sh.bye(i))continue;
  out.push({...blankGame(lid,null,null,at(r,k++)),stage:'playoff',bracket:b.id,round:r,slot:i,...bracketSeedPositions(r,i,sh)});
}}return out}
function arrange(lid,bid){const league=S.leagues[lid],b=bracketsOf(lid).find(x=>x.id===bid),gs=bGames(lid,bid);
  if(!league||!b)return;
  if(!gs.length||!league.tour&&!bracketTimesReady(lid,b))return toast(`Set game times for ${b.name} first.`);
  const started=bracketLineupLocked;
  const repair=gs.some(withGameRecords(S.incidents));
  if(repair&&!needsEntrant(gs))return toast(started);
  const seeding=leagueSeedOrder(league,lgTeams(lid),lgGames(lid));
  if(seeding.problem)return toast(seeding.problem);
  const sh=shape(b);
  const cur={};
  for(const game of gs)for(const side of ['home','away']){
    const seed=entrantSeed(game,side);
    if(seed)cur[seed]=game[side]||'';
  }
  const other=new Set(lgGames(lid).filter(game=>game.stage==='playoff'&&bkey(game)!==bid).flatMap(game=>[game.home,game.away]));
  const assigned=new Set(Object.values(cur));
  const opts=seeding.teams.filter(team=>!other.has(team.id)&&(!repair||!assigned.has(team.id))).map(team=>[team.id,team.name]);
  const fields=Array.from({length:sh.n},(_,i)=>i+1).map(n=>{
    const locked=repair&&Boolean(cur[n]);
    const choices=locked?[[cur[n],tName(cur[n])]]:opts;
    return `<label class="row" style="gap:10px;margin:6px 0;flex-wrap:nowrap"><span style="flex:none;width:62px">Seed ${n+seedBase(lid,bid)}</span>
      <select data-seed="${n}" style="margin:0"${locked?' disabled':''}>${locked?'':`<option value="" disabled${cur[n]?'':' selected'}>Choose a team</option>`}
      ${choices.map(([id,name])=>`<option value="${esc(id)}"${cur[n]===id?' selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
  }).join('');
  const m=modal(`<h3>${repair?'Complete lineup':'Arrange teams'} · ${esc(b.name)}</h3><p class="muted" style="margin-top:0">${repair?'Fill the open seeds for upcoming games.':'Assign one team to every seed. Choosing a team already in this bracket swaps the two seeds.'}</p>${fields}<p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button><button class="pri" id="ok">Save bracket</button></div>`);
  const sels=[...m.querySelectorAll('[data-seed]')];
  const save=m.querySelector('#ok'),error=m.querySelector('#ferr');
  const valid=()=>sels.every(select=>select.value)&&new Set(sels.map(select=>select.value)).size===sels.length;
  save.disabled=!valid();
  sels.forEach(select=>{
    select.dataset.prev=select.value;
    select.onchange=()=>{
      const previous=sels.find(other=>other!==select&&!other.disabled&&other.value===select.value);
      if(previous){previous.value=select.dataset.prev;previous.dataset.prev=previous.value;}
      select.dataset.prev=select.value;
      error.textContent='';save.disabled=!valid();
    };
  });
  save.onclick=async()=>{
    if(!valid())return;
    save.disabled=true;error.textContent='';
    const lineup=Object.fromEntries(sels.map(select=>[select.dataset.seed,select.value||null]));
    try{
      await store.editMany('games',(games,{leagues,teams,incidents,tours})=>{
        const locked=withGameRecords(incidents);
        const fixtures=Object.values(games).filter(game=>game.league===lid);
        const current=fixtures.filter(game=>game.stage==='playoff'&&bkey(game)===bid);
        if(!repair&&current.some(locked))throw new Error(started);
        if(!leagues[lid]||leagues[lid].status==='complete'||tours[leagues[lid].tour]?.status==='complete'||JSON.stringify(leagues[lid].brackets)!==JSON.stringify(league.brackets)||
          !sameScheduleRecords(gs,current,['round','slot','when','location','home','away','hSeed','aSeed','hBye','aBye'])){
          throw new Error('The bracket changed. Open it again to review the current teams.');
        }
        const latest=leagueSeedOrder(leagues[lid],Object.values(teams).filter(team=>team.league===lid),fixtures);
        if(latest.problem)throw new Error(latest.problem);
        const eligible=new Set(latest.teams.map(team=>team.id));
        const occupied=new Set(fixtures.filter(game=>game.stage==='playoff'&&bkey(game)!==bid).flatMap(game=>[game.home,game.away]));
        if(Object.values(lineup).some(id=>id&&(!eligible.has(id)||occupied.has(id))))throw new Error('A team is no longer eligible or is in another bracket. Reopen this bracket to review the teams.');
        const changes={};
        for(const game of current){
          const update={};
          for(const side of ['home','away']){
            const seed=entrantSeed(game,side);
            if(!seed||game[side]===lineup[seed])continue;
            if(repair&&(game[side]||locked(game)))throw new Error(started);
            update[side]=lineup[seed];
          }
          if(Object.keys(update).length)changes[game.id]={...game,...update};
        }
        validatePlayoffPlacement(games,changes,leagues,teams,tours);
        return changes;
      },['leagues','teams','incidents','tours']);
      if(m.isConnected)closeM();
      toast(`${b.name} saved.`);
    }catch(problem){
      if(m.isConnected){error.textContent=errMsg(problem);save.disabled=problem.message===started;}
      else toast(errMsg(problem));
    }
  };
}
function seedAll(lid){const L=S.leagues[lid],bs=bracketsOf(lid),teams=lgTeams(lid),games=lgGames(lid),ms=+L.minSport||0,seeding=leagueSeedOrder(L,teams,games);
  if(seeding.problem)return toast(seeding.problem);
  const ordered=L.noSeason?seeding.teams.map(t=>({t,r:Math.random()})).sort((a,b)=>a.r-b.r).map(row=>row.t):seeding.teams;
  if(!bs.length)return toast('Set up the postseason first.');const need=bs.find(b=>!bracketTimesReady(lid,b));if(need)return toast(`Set game times for ${need.name} first.`);
  let st=0;const plan=bs.map(b=>{const sl=ordered.slice(st,st+(+b.teams));st+=+b.teams;return{b,sl}});const short=plan.find(p=>p.sl.length<+p.b.teams);
  if(short)return toast(`Not enough eligible teams to fill ${short.b.name}. Make it smaller or remove a bracket.`);
  if(bs.some(b=>bGames(lid,b.id).some(withGameRecords(S.incidents))))return toast(bracketLineupLocked);
  const sh=modal(`<h3>${L.noSeason?'Draw the bracket':'Seed the postseason'}</h3><p class="muted">${L.noSeason?'Teams were drawn in random order. Cancel to draw again.':'From the current standings'}${!L.noSeason&&ms?`, skipping teams below a ${esc(ms)} sportsmanship average`:''}.</p>${plan.map(p=>`<h4>${esc(p.b.name)}</h4><ol class="seed-list">${p.sl.map(team=>`<li>${esc(team.name)}</li>`).join('')}</ol>`).join('')}<p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button><button class="pri" id="ok">Seed brackets</button></div>`);
  saveSeedPreview(sh,[{L,teams,games,bs:plan}],()=>{
    if(tab!=='manage'||ctx.lp!==lid||ctx.lt!=='post'){
      saveCurrentView();
      tab='manage';ctx.lp=lid;ctx.lt='post';render();
      gameRoute('',{push:true,view:currentView()});
    }
  });
}
function playoffResultChanges(games,before,after,{league,event,teams,incidents}){
  const changes={[before.id]:after};
  const fixtures=Object.values(games).filter(game=>game.league===before.league);
  const playoffs=fixtures.filter(game=>game.stage==='playoff');
  const leagueTeams=Object.values(teams).filter(team=>team.league===before.league);
  if(before.stage!=='playoff'){
    if(!league||league.noSeason)return changes;
    if(['status','hs','as','forfeit','spH','spA'].every(field=>before[field]===after[field]))return changes;
    const latest=fixtures.map(game=>game.id===before.id?after:game),tour=event||S.tours[league.tour];
    const previous=leagueSeedOrder(league,leagueTeams,fixtures,tour),updated=leagueSeedOrder(league,leagueTeams,latest,tour);
    if(league.tour){
      const lineup=bracketLineup(league,playoffs),filled=lineup.some(Boolean),automatic=filled&&sameLineup(lineup,previous);
      // A lineup the director edited stays. An automatic one follows the standings.
      if(filled&&(!automatic||sameLineup(lineup,updated)))return changes;
      if(filled&&playoffs.some(withGameRecords(incidents)))throw new Error('This correction would change a bracket with check-ins, incidents, or results. The recorded score is still in place.');
      const seeded=updated.problem?{}:autoSeed({league,event:tour,teams,fixtures:latest,incidents,previous});
      if(filled&&!Object.keys(seeded).length)for(const game of playoffs)if(game.home||game.away)changes[game.id]={...game,home:null,away:null};
      return Object.assign(changes,seeded);
    }
    if(!playoffs.some(game=>game.home||game.away))return changes;
    const order=seeding=>seeding.teams.map(team=>team.id).join(',');
    if(previous.problem===updated.problem&&order(previous)===order(updated))return changes;
    if(playoffs.some(withGameRecords(incidents)))throw new Error('This correction would change a bracket with check-ins, incidents, or results. The recorded score is still in place.');
    for(const game of playoffs)if(game.home||game.away)changes[game.id]={...game,home:null,away:null};
    return changes;
  }
  const bracket=playoffs.filter(game=>bkey(game)===bkey(before));
  const round=+before.round,slot=+before.slot;
  const starting=!gameStarted(before)&&gameStarted(after);
  if(starting&&after.status==='live'&&event){
    const problem=scheduledMatchProblem(event,before,Object.values(games),teams);
    if(problem)throw new Error(`${problem} Ask the organizer to move the game.`);
  }
  if(starting&&league){
    const seeding=leagueSeedOrder(league,leagueTeams,fixtures);
    if(seeding.problem)throw new Error(seeding.problem);
    const eligible=new Set(seeding.teams.map(team=>team.id));
    if(!eligible.has(before.home)||!eligible.has(before.away))throw new Error('Review the bracket before starting. A team no longer qualifies.');
  }
  if(round>1&&starting){
    const unresolved=['home','away'].some((side,index)=>{
      if(before[side==='home'?'hBye':'aBye'])return false;
      const feederSlot=2*slot+index;
      const feeder=bracket.find(game=>+game.round===round-1&&+game.slot===feederSlot);
      if(!feeder)return Boolean(shape(bdef(before)).num[`${round-1}_${feederSlot}`]);
      const winner=result(feeder)?.winner;
      return !winner||winner!==before[side];
    });
    if(unresolved)throw new Error('Finish the feeder games before starting this round.');
  }
  const priorWinner=result(before)?.winner,winner=result(after)?.winner;
  if(priorWinner===winner)return changes;
  const side=slot%2===0?'home':'away',seedKey=side==='home'?'hSeed':'aSeed';
  const seed=winner?(winner===after.home?after.hSeed:after.aSeed)??null:null;
  const nextSlot=Math.floor(slot/2);
  const next=bracket.find(game=>+game.round===round+1&&+game.slot===nextSlot);
  if(next){
    if(gameStarted(next))throw new Error('The next playoff game has started. Its lineup depends on this result.');
    if(withGameRecords(incidents)(next))throw new Error('The next playoff game has check-ins or incidents. Its lineup depends on this result.');
    changes[next.id]={...next,[side]:winner||null,[seedKey]:seed};
  }else if(winner&&round<shape(bdef(before)).R){
    changes[rid()]={...blankGame(before.league,null,null,{when:'',location:''}),...(before.tour?{tour:before.tour}:{}),...(before.sample?{sample:true}:{}),
      stage:'playoff',bracket:bkey(before),round:round+1,slot:nextSlot,[side]:winner,[seedKey]:seed};
  }
  return changes;
}

function leagueForm(sport,step,pre={}){
  const sh=form(step?'New league · Step 2 of 2: the league':'New league',leagueFields({...pre,sport:sport||pre.sport||arr('sports')[0]?.id},true),async x=>{if(x.sport==='__new')return 'Pick a sport, or finish adding the new one.';const m=checkDates(x);if(m)return m.message;
    const id=rid();await put('leagues',id,{...x,status:'registration',created:nowS()});ctx.lp=id;ctx.lv='';ctx.lt='teams';ctx.league=id;tab='manage';toast('League created. Follow the next step at the top.')},{sub:'Create league',intro:'You can change any of this later in the league’s Settings.'});
  const sel=sh.querySelector('[name=sport]'),prev=sel.value;
  sel.onchange=()=>{if(sel.value!=='__new')return;const vals={};sh.querySelectorAll('[name]').forEach(el=>vals[el.name]=el.type==='checkbox'?el.checked:el.value);vals.sport=prev;
    form('Add a new sport',sportFields({}),async d=>{const id=rid();await put('sports',id,cleanSport(d));setTimeout(()=>leagueForm(id,step,vals),0)},{sub:'Save sport and go back',intro:'Roster rules are set once per sport and shared by every league of that sport. Your league details are kept.',onCancel:()=>leagueForm(prev,step,vals)})}}
function rulesDocHTML(sp){const f=sp?.rulesFile;if(!f)return '';
  if(f.kind==='pdf')return `<div class="row rules-doc">${pdfButton(f,'rules')}<span class="muted">${esc(f.name)}</span></div>`;
  return `<details class="rules-doc"><summary>Read the rules <span class="muted">${esc(f.name)}</span></summary><div class="rulestext">${esc(f.text)}</div></details>`}
let mamP;
function loadMammoth(){
  if(window.mammoth)return Promise.resolve(window.mammoth);
  if(mamP)return mamP;
  mamP=new Promise(resolve=>{
    const script=document.createElement('script');
    const finish=reader=>{
      clearTimeout(timeout);
      script.onload=script.onerror=null;
      if(!reader){script.remove();mamP=null;}
      resolve(reader);
    };
    const timeout=setTimeout(()=>finish(null),10000);
    script.src='https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js';
    script.onload=()=>finish(window.mammoth||null);
    script.onerror=()=>finish(null);
    document.head.appendChild(script);
  });
  return mamP;
}
async function fileToDoc(file){
  const name=file.name||'Document';
  const pdf=/\.pdf$/i.test(name)||file.type==='application/pdf',word=/\.docx$/i.test(name);
  if(/\.doc$/i.test(name))throw new Error('Open this file in Word and save it as .docx or PDF before uploading.');
  if(!pdf&&!word)throw new Error('Upload a PDF or a Word (.docx) file.');
  if(file.size>20*1024*1024)throw new Error('The file is over 20 MB. Choose a smaller document.');
  if(pdf){
    const prefix=await file.slice(0,1024).text();
    if(!prefix.includes('%PDF-'))throw new Error('This file could not be read as a PDF. Export it as PDF and upload it again.');
    const id=rid();
    await store.saveFile(id,new Blob([file],{type:'application/pdf'}));
    return {kind:'pdf',id,name,at:nowS()};
  }
  const reader=await loadMammoth();
  if(!reader)throw new Error('The Word reader could not load. Retry or upload a PDF.');
  let text;
  try{
    const document=await reader.extractRawText({arrayBuffer:await file.arrayBuffer()});
    text=document.value.replace(/\n{3,}/g,'\n\n').trim();
  }catch{
    throw new Error('This Word file could not be read. Export it as PDF and upload it again.');
  }
  if(!text)throw new Error('This document has no readable text.');
  if(text.length>180000)throw new Error('This document is too long for a text preview. Export it as PDF and upload it again.');
  return {kind:'word',name,text,at:nowS()};
}
async function dropAsset(file){if(file?.kind==='pdf'&&file.id)await store.removeFile(file.id).catch(error=>console.warn('Could not remove a local PDF',error))}
const pdfButton=(file,kind)=>`<button class="btn sm" type="button" data-act="downloadPdf" data-id="${esc(file.id)}" data-name="${esc(file.name)}">Download ${esc(kind)} (PDF)</button>`;
async function saveRules(sportId,file){
  toast('Uploading…');
  const document=await fileToDoc(file);
  let previous;
  try{
    await store.edit('sports',sportId,current=>{
      previous=current.rulesFile;
      return {...current,rulesFile:document};
    });
  }catch(problem){
    await dropAsset(document);
    throw problem;
  }
  await dropAsset(previous);
  toast('Rules document saved.');
}
function docView(f,what){if(!f)return '';if(f.kind==='pdf')return `<div class="row filebox" style="margin:10px 0"><span>Read the ${what} first:</span>${pdfButton(f,what)}</div>`;return `<div class="rulestext" style="max-height:42vh">${esc(f.text)}</div>`}
function needWaiver(lid,then){
  const league=S.leagues[lid];
  if(signed(lid,me))return then();
  const version=wKey(league),player=me;
  const stale='The waiver changed. Review the latest version before signing.';
  const sh=modal(`<h3>Waiver · ${esc(lgName(lid))}</h3><p class="muted">You need to sign this before joining a team in this league.</p>${league.waiverFile?docView(league.waiverFile,'waiver'):`<div class="rulestext" style="max-height:42vh">${esc(league.waiver)}</div>`}<form>
    <label class="chk" style="margin-top:14px"><input type="checkbox" id="wa"> I have read and agree to this waiver</label>
    <label>Type your full name to sign<input id="wn" autocomplete="name"></label><p class="err" id="ferr" role="alert"></p>
    <div class="row end"><button class="ghost" type="button" data-act="close">Cancel</button><button class="btn" type="button" id="review-waiver" hidden>Review latest waiver</button><button class="pri" type="submit" id="ws">Sign and continue</button></div></form>`);
  const submit=sh.querySelector('#ws'),review=sh.querySelector('#review-waiver'),err=sh.querySelector('#ferr');
  const agreement=sh.querySelector('#wa'),signature=sh.querySelector('#wn');
  const invalid=(control,message)=>{
    err.textContent=message;
    control.setAttribute('aria-invalid','true');
    control.setAttribute('aria-describedby','ferr');
    noteUnder(sh,control,err);
    control.focus();
  };
  review.onclick=()=>run(async()=>{
    await store.refresh('leagues');
    if(!sh.isConnected)return;
    closeM();
    if(!S.leagues[lid])return toast('This league is no longer available.');
    needWaiver(lid,then);
  });
  onDraftEscape(sh,closeM);
  sh.querySelector('form').onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    for(const control of [agreement,signature]){
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
    const name=signature.value.trim();
    if(!agreement.checked)return invalid(agreement,'Check the box to show you’ve read and agree to the waiver.');
    if(name.length<3)return invalid(signature,'Type your full name to sign.');
    submit.disabled=true;
    err.textContent='';
    try{
      await store.editMany('waivers',(waivers,{leagues})=>{
        const current=leagues[lid];
        if(!current)throw new Error('This league is no longer available.');
        if(!hasWaiver(current)||wKey(current)!==version)throw new Error(stale);
        return {[player]:{leagues:{...waivers[player]?.leagues,[lid]:{name,at:nowS(),v:version}}}};
      },['leagues']);
      if(sh.isConnected){closeM();then();}
    }catch(problem){
      if(!sh.isConnected)return;
      err.textContent=errMsg(problem);
      if(problem.message===stale){review.hidden=false;review.focus();}
      else submit.disabled=false;
    }
  };
}

function needQuiz(lid,then){
  const league=S.leagues[lid];
  if(passedQuiz(lid,me))return then();
  const quiz=league.quiz,questions=quiz.questions,sport=sportOf(lid),player=me;
  const version=hash(JSON.stringify(quiz));
  const stale='The rules quiz changed. Review the latest questions.';
  const sh=modal(`<h3>Rules quiz · ${esc(lgName(lid))}</h3><p class="muted">Get at least ${esc(quiz.pass)} of ${questions.length} right to join a team. You can retake it as many times as you need.</p>${sport.rulesFile?rulesDocHTML(sport):''}${sport.rules?`<details style="margin:6px 0"><summary style="cursor:pointer;font-weight:600">Rule highlights</summary><p style="white-space:pre-wrap">${esc(sport.rules)}</p></details>`:''}
    <ol class="quiz">${questions.map((question,index)=>`<li data-q="${index}"><b>${esc(question.q)}</b>${question.opts.map((option,answer)=>option?`<label class="opt"><input type="radio" name="qz${index}" value="${answer}"><span>${esc(option)}</span></label>`:'').join('')}</li>`).join('')}</ol>
    <p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button>
    <button class="btn" id="review-quiz" hidden>Review latest quiz</button><button class="pri" id="qs">Submit answers</button></div>`);
  const submit=sh.querySelector('#qs'),review=sh.querySelector('#review-quiz'),err=sh.querySelector('#ferr');
  review.onclick=()=>run(async()=>{
    await store.refresh('leagues');
    if(!sh.isConnected)return;
    closeM();
    if(!S.leagues[lid])return toast('This league is no longer available.');
    needQuiz(lid,then);
  });
  submit.onclick=async()=>{
    for(const answer of sh.querySelectorAll('input[aria-invalid]')){
      answer.removeAttribute('aria-invalid');
      answer.removeAttribute('aria-describedby');
    }
    const answers=questions.map((_,index)=>sh.querySelector(`[name=qz${index}]:checked`)?.value);
    const unanswered=answers.findIndex(answer=>answer==null);
    if(unanswered!==-1){
      err.textContent='Answer every question before submitting.';
      const first=sh.querySelector(`[name=qz${unanswered}]`);
      first.setAttribute('aria-invalid','true');
      first.setAttribute('aria-describedby','ferr');
      first.focus();
      return;
    }
    const wrong=questions.flatMap((question,index)=>+answers[index]===+question.a?[]:[index+1]);
    const score=questions.length-wrong.length,passed=score>=+quiz.pass;
    let keptPass=false;
    submit.disabled=true;
    err.textContent='';
    try{
      await store.editMany('quizzes',(quizzes,{leagues})=>{
        const current=leagues[lid];
        if(!current)throw new Error('This league is no longer available.');
        if(!quizOn(current)||hash(JSON.stringify(current.quiz))!==version)throw new Error(stale);
        const latest=quizzes[player]?.leagues?.[lid];
        if(!passed&&latest?.passed&&latest.v===version){keptPass=true;return {};}
        const result={score,of:questions.length,passed,v:version,at:nowS()};
        return {[player]:{leagues:{...quizzes[player]?.leagues,[lid]:result}}};
      },['leagues']);
      if(!sh.isConnected)return;
      if(passed||keptPass){
        closeM();
        toast(keptPass?'Your passing result was kept.':`You passed the rules quiz with ${score} of ${questions.length}.`);
        then();
      }else{
        sh.querySelectorAll('[data-q]').forEach(row=>row.classList.toggle('miss',wrong.includes(+row.dataset.q+1)));
        err.textContent=`You got ${score} of ${questions.length}. You need ${quiz.pass} to pass. Review question${wrong.length>1?'s':''} ${wrong.join(', ')} (marked in red) and try again.`;
        err.scrollIntoView({block:'center'});
        submit.disabled=false;
      }
    }catch(problem){
      if(!sh.isConnected)return;
      err.textContent=errMsg(problem);
      if(problem.message===stale){review.hidden=false;review.focus();}
      else submit.disabled=false;
    }
  };
}
const waitWaiver=L=>!!L?.waiverPending&&!hasWaiver(L);
const gate=(lid,then)=>needWaiver(lid,()=>needQuiz(lid,then));
function clearSusp(xid,after){const x=S.incidents[xid],left=suspLeft(x);
  confirmM(`Clear ${nm(x.player)} to play?`,async()=>{await upd('incidents',xid,{cleared:true,clearedBy:me,clearedAt:nowS()});if(after)after();else toast(`${nm(x.player)} is cleared to play.`)},{
    summary:left?`They still have ${plural(left,'game')} left on this suspension.`:'They’ve served the whole suspension.',submitLabel:'Clear player'})}
function confirmM(msg,fn,{summary='',submitLabel='Confirm',onCancel,onError}={}){
  const sh=modal(`<h3>${esc(msg)}</h3>${summary?`<p class="muted">${esc(summary)}</p>`:''}<p class="err" id="ferr" role="alert"></p>
    <div class="row end"><button class="ghost" type="button" ${onCancel?'data-confirm-cancel':'data-act="close"'}>Cancel</button><button class="pri" id="ok">${esc(submitLabel)}</button></div>`);
  if(onCancel)sh.querySelector('[data-confirm-cancel]').onclick=onCancel;
  const submit=sh.querySelector('#ok');
  submit.onclick=async()=>{
    if(submit.disabled)return;
    const ready=waitForDialogSave(sh,submit);
    try{await fn();}
    catch(error){
      ready();
      if(sh.isConnected){sh.querySelector('#ferr').textContent=errMsg(error);onError?.(error,sh);}
      return;
    }
    ready();
    if(sh.isConnected)closeM();
  };
  return sh;
}
function gameForm(lid,g){let ts=lgTeams(lid).map(t=>[t.id,t.name]);
  if(S.leagues[lid]?.status==='complete')return toast('Season complete. Reopen it before changing the schedule.');
  const lock=g?.stage!=='playoff'&&regularScheduleLock(lid,lgGames(lid),S.incidents);
  if(lock)return toast(lock);
  const recordedIncident=Object.values(S.incidents).some(incident=>incident.game===g?.id);
  const remove=()=>confirmM('Delete this game?',()=>store.editMany('games',(games,{leagues,incidents})=>{
    const current=games[g.id];
    if(!current)throw new Error('This game has already been removed.');
    if(leagues[lid]?.status==='complete')throw new Error('Reopen this season before changing the schedule.');
    if(current.stage==='playoff'||hasGameActivity(current)||Object.values(incidents).some(incident=>incident.game===g.id))throw new Error('This game is part of a bracket or already has a game record.');
    const lock=regularScheduleLock(lid,Object.values(games),incidents);
    if(lock)throw new Error(lock);
    return {[g.id]:null};
  },['leagues','incidents']),{submitLabel:'Delete game'});
  if(gameStarted(g)){
    modal(`<h3>${esc(teamLabel(g,'home'))} vs ${esc(teamLabel(g,'away'))}</h3><p class="muted">${esc(fmtWhen(g.when))} · ${esc(g.location||'Location TBD')}</p><p>The time and teams are locked once play starts. Use the game sheet to correct a result.</p><div class="row end"><button class="ghost" type="button" data-act="close">Close</button>${done(g)?'':`<button class="btn" type="button" data-act="assign" data-id="${esc(g.id)}">Change officials</button>`}<button class="pri" type="button" data-act="sheet" data-id="${esc(g.id)}">Open game sheet</button></div>`);
    return;
  }
  if(g?.stage==='playoff'){
    const bracket=bdef(g);
    const sheet=modal(`<h3>Edit playoff game</h3><p><b>${esc(teamLabel(g,'home',bracket))} vs ${esc(teamLabel(g,'away',bracket))}</b></p><p class="muted">${esc(fmtWhen(g.when))} · ${esc(g.location||'Location TBD')}</p><p>Playoff times are set in ${esc(bracket.name)} so the rounds stay in order.</p><div class="row end"><button class="ghost" type="button" data-act="close">Close</button>${g.home&&g.away?`<button class="btn" type="button" data-act="assign" data-id="${esc(g.id)}">Change officials</button>`:''}<button class="pri" type="button" data-bracket-times>Edit bracket times</button></div>`);
    sheet.querySelector('[data-bracket-times]').onclick=()=>bracketTimes(lid,bracket,+g.round);
    return;
  }
  if(ts.length<2)return toast('Need at least two teams.');
  const teamFields=[{k:'home',label:'Home',type:'select',value:g?.home,options:ts},{k:'away',label:'Away',type:'select',value:g?g.away||'':ts[1][0],options:ts}];
  form(g?'Edit game':'Add a game',[...teamFields,{k:'when',label:'Date and time',type:'datetime-local',value:g?.when||`${addDays(today(),7)}T18:00`,req:1},{k:'location',label:'Location',value:g?.location,ph:'Court 1'}],async x=>{
    if(x.home&&x.home===x.away)return 'Pick two different teams.';
    const placement={when:x.when,location:x.location};
    const lineup={home:x.home||null,away:x.away||null};
    const id=g?.id||rid();
    await store.editMany('games',(records,{teams,leagues,incidents})=>{
      if(!leagues[lid]||Object.values(lineup).some(team=>team&&teams[team]?.league!==lid))throw new Error('The team or league is no longer available.');
      if(leagues[lid].status==='complete')throw new Error('Reopen this season before changing the schedule.');
      const games=Object.values(records).filter(game=>!game.tour);
      const lock=regularScheduleLock(lid,games,incidents);
      if(lock)throw new Error(lock);
      let next;
      if(g){
        const current=records[id];
        if(!current)throw new Error('This game is no longer scheduled.');
        const changedTeams=lineup.home!==g.home||lineup.away!==g.away;
        const changedTime=placement.when!==g.when||placement.location!==(g.location||'');
        if(!changedTeams&&!changedTime)return {};
        if(gameStarted(current))throw new Error(changedTeams?'Keep the original teams once play starts.':'Game time and court are locked after play starts.');
        if(changedTeams&&(hasGameActivity(current)||Object.values(incidents).some(incident=>incident.game===id)))throw new Error('Keep the original teams once check-ins or incidents have been recorded.');
        if(changedTeams&&(current.home!==g.home||current.away!==g.away)||changedTime&&(current.when!==g.when||current.location!==g.location)){
          throw new Error('This game changed. Reopen it to review the current schedule.');
        }
        next={...current,...(changedTime?placement:{}),...(changedTeams?lineup:{})};
      }else{
        next={...blankGame(lid,lineup.home,lineup.away,placement),id};
      }
      const changes=new Map([[id,next]]);
      const problem=leaguePlacementError(games,changes,leagues);
      if(problem)throw new Error(problem);
      return {[id]:next};
    },['leagues','teams','incidents']);
  },{left:g?`<span class="form-left">${g.home&&g.away&&g.officials?.length?'<button type="button" class="btn" id="go">Change officials</button>':''}${!hasGameActivity(g)&&!recordedIncident?'<button type="button" class="ghost dan" id="dg">Delete game</button>':''}</span>`:'',confirmCancel:true});
  if($('#go'))$('#go').onclick=()=>officialsForm(g.id);
  if($('#dg'))$('#dg').onclick=remove;
}
function suspForm(p,game){form(`Suspend ${nm(p)}`,[{k:'games',label:'Number of games',type:'number',min:1,value:1,req:1},{k:'note',label:'Reason',type:'area'}],async x=>{
  if(!Number.isSafeInteger(+x.games)||+x.games<1)return {message:'Enter a whole number of games, 1 or more.',control:$('#modal [name="games"]')};
  await put('incidents',rid(),{player:p,type:'suspension',games:+x.games,note:x.note,by:me,at:nowS(),from:game?.when||nowS(),game:game?.id||''});
  toast(`${nm(p)} is suspended for ${plural(+x.games,'game')}.`);
},{sub:'Suspend player',confirmCancel:true})}

function playerModal(p){
  const xs=arr('incidents').filter(x=>x.player===p).sort((a,b)=>(b.at||'').localeCompare(a.at||''));const ts=arr('teams').filter(t=>(t.members||[]).includes(p));
  const att=arr('games').filter(g=>(g.checkins||[]).includes(p)).length;const s=suspOf(p);
  const sh=modal(`<h3>${esc(nm(p))}</h3><p>${s?`<span class="pill bad">${esc(suspText(p))}</span>`:'<span class="pill ok">Can play</span>'}</p>
    <dl class="facts"><div><dt>Games played</dt><dd>${att}</dd></div>${ts.map(t=>`<div><dt>${esc(lgName(t.league))}</dt><dd>${esc(t.name)}</dd></div>`).join('')||'<div><dt>Team</dt><dd>None</dd></div>'}</dl>
    <h4>Record</h4>${xs.length?`<ul class="rows">${xs.map(x=>`<li><span><span class="who-name">${esc(INC[x.type]||x.type)}${x.type==='suspension'?`, ${plural(+x.games||1,'game')}`:''}</span><span class="sub-line">${[fmtWhen(x.at),`Logged by ${nm(x.by)}`,x.type!=='suspension'?'':x.cleared?'Cleared':`${servedOf(x)} served`].filter(Boolean).map(esc).join(' · ')}</span>${x.note?`<span class="sub-line">${esc(x.note)}</span>`:''}</span></li>`).join('')}</ul>`:'<p class="muted">Nothing on record.</p>'}
    <div class="row end"><button class="ghost" data-act="close">Close</button>${role()==='admin'?'<button class="btn" id="su">Suspend</button>':''}${s&&offish()?'<button class="pri" id="cl">Clear to play</button>':''}</div>`);
  const b=sh.querySelector('#su');if(b)b.onclick=()=>suspForm(p);
  const c=sh.querySelector('#cl');if(c)c.onclick=()=>{const hs=holdsOf(p);const go=i=>i<hs.length?clearSusp(hs[i].id,()=>go(i+1)):toast(`${nm(p)} is cleared to play.`);go(0)};
}

function checkInIssue(league,player,records=S){
  if(Object.values(records.incidents).some(incident=>incident.player===player&&isSusp(incident)&&
    (ctx.showSample!==false||!incident.sample&&!records.games[incident.game]?.sample)))return 'Suspended';
  if(waitWaiver(records.leagues[league]))return 'Waiver not posted yet';
  if(!signed(league,player,records))return 'No waiver';
  if(!passedQuiz(league,player,records))return 'Quiz not passed';
  return '';
}
function gameSheet(id,section){
  if(!S.games[id]?.home||!S.games[id]?.away)return toast('The teams for this game aren’t set yet.');
  const g=S.games[id],sp=sportOf(g.league),L=S.leagues[g.league]||{},req=!!L.requireCheckin,H=S.teams[g.home]||{members:[]},W=S.teams[g.away]||{members:[]};
  let ci=new Set(g.checkins||[]),scoreManaged=Boolean(g.scoring);
  const closed=g.tour?S.tours[g.tour]?.status==='complete':L.status==='complete';
  const resultPreview=section==='summary'&&done(g),canEdit=!closed&&canEditGameSheet(g);
  const readOnly=resultPreview||!canEdit;
  const canClaim=readOnly&&!closed&&role()==='official'&&unstaffedLeagueGame(g);
  const readOnlyMessage=closed?`${g.tour?'Tournament':'Season'} complete. Results are locked.`:
    canClaim?'Pick up this game to record check-ins and results.':
    'Only assigned officials can edit this sheet. Ask the organizer to add you if you’re covering.';
  const tournamentGame=Boolean(g.tour);
  const ratingFloor=!g.tour&&g.stage!=='playoff'?+L.minSport||0:0;
  const rosterMinimum=req?+sp.minRoster||0:0;
  const currentTeams=()=>[S.teams[g.home]||H,S.teams[g.away]||W];
  const playerNames=new Map([H,W].flatMap(rosterFor).map(player=>[player.id,player.name]));
  const playerName=id=>playerNames.get(id)||nm(id);
  const rosterEntry=player=>{
    if(readOnly)return `<li class="game-roster-record"><span>${esc(playerName(player))}</span><small>${ci.has(player)?'Checked in':'Not checked in'}</small></li>`;
    const issue=checkInIssue(g.league,player),suspended=issue==='Suspended';
    return `<div class="ci game-roster-entry" data-row="${esc(player)}"><label class="ci"><input type="checkbox" data-ci="${esc(player)}"${ci.has(player)&&(!issue||done(g))?' checked':''}${issue?' disabled':''}> ${esc(playerName(player))}</label>${issue?`<span class="pill bad">${esc(suspended?suspText(player)||issue:issue)}</span>`:''}${suspended?`<button type="button" class="btn sm" data-clr="${esc(player)}">Clear</button>`:''}</div>`;
  };
  const roster=t=>{
    const members=membersOf(t),rows=members.map(rosterEntry).join('');
    return `<section class="game-roster" aria-labelledby="roster-${esc(t.id)}"><header class="game-roster-head"><h4 id="roster-${esc(t.id)}">${esc(t.name||'TBD')}</h4><span data-cnt="${esc(t.id)}">${readOnly?`${members.filter(id=>ci.has(id)).length} checked in`:''}</span></header>
      ${!readOnly&&!gameStarted(S.games[id]||g)&&members.length<rosterMinimum?`<p class="game-roster-short">${members.length} of ${rosterMinimum} registered</p>`:''}
      ${rows?(readOnly?`<ul class="game-roster-records">${rows}</ul>`:rows):'<p class="muted">No registered players.</p>'}</section>`;
  };
  const ppl=[...membersOf(H),...membersOf(W)];
  function incidentLabel(id,teams=currentTeams()) {
    if(!g.tour)return playerName(id);
    for(const team of teams){
      const player=rosterFor(team).find(person=>person.id===id);
      if(player)return `${team.name} · ${numberAndName(player.number,player.name)}`;
    }
    return playerName(id);
  }
  const playerOptions=players=>players.map(player=>`<option value="${esc(player)}">${esc(incidentLabel(player))}</option>`).join('');
  const ratings=[['','Not rated'],[5,'5, excellent'],[4,'4, good'],[3,'3, average'],[2,'2, poor'],[1,'1, unacceptable']];
  const attribution=!g.tour&&done(g)&&g.resultBy?`<p class="muted">Result recorded by ${esc(nm(g.resultBy))}.</p>`:'';
  const resultSummary=readOnly?`<div class="game-result-record">
    <p><b>${esc(g.status==='forfeit'?forfeitSummary(g):g.status==='final'?'Final':g.status==='live'?'In progress':'Scheduled')}</b></p>
    ${g.status!=='forfeit'? `<dl>${[[H.name,g.hs],[W.name,g.as]].map(([name,score])=>`<div><dt>${esc(name)}</dt><dd>${esc(score??'No score')}</dd></div>`).join('')}</dl>`:''}
    ${!g.tour||g.spH||g.spA?`<h4>Sportsmanship</h4><dl>${[[H.name,g.spH],[W.name,g.spA]].map(([name,rating])=>`<div><dt>${esc(name)}</dt><dd>${esc(ratings.find(([value])=>+value===+rating)?.[1]||'Not rated')}</dd></div>`).join('')}</dl>`:''}
    ${g.notes?`<h4>Game notes</h4><p class="game-notes-record">${esc(g.notes)}</p>`:''}
    ${scoreManaged? `<button type="button" class="btn sm" data-act="gdOpen" data-id="${esc(id)}">View scorebook</button>`:''}
  </div>`:'';
  const renderIncidents=()=>arr('incidents').filter(incident=>incident.game===id).map(incident=>`<div>${esc(incident.playerName||playerName(incident.player))} · <b>${esc(INC[incident.type])}</b>${incident.note?'. '+esc(incident.note):''}</div>`).join('')||(readOnly?'<p class="muted">No incidents recorded.</p>':'');
  const checkIn=`<h3 id="game-sheet-check-in" tabindex="-1">Check-in ${readOnly?'':`<span class="pill">${req?'Required':'Optional'}</span>`}</h3>${req&&!readOnly?`<p class="muted" style="margin-top:0">Each team needs ${rosterMinimum?`${rosterMinimum} registered players and `:''}${esc(+sp.minToPlay||1)} eligible players checked in to start.</p>`:''}<div id="game-sheet-rosters" class="two">${roster(H)}${roster(W)}</div>`;
  /* Tournaments don't use check-ins or sportsmanship ratings; the sections stay in the DOM, hidden, so the save logic is unchanged. */
  const checkInBlock=tournamentGame?`<div hidden>${checkIn}</div>`:checkIn;
  const jumps=(readOnly?[['result','Result'],['check-in','Check-in'],['incidents','Incidents']]:[['check-in','Check-in'],['result','Result'],['incidents','Incidents']]).filter(([target])=>!tournamentGame||target!=='check-in');
  const sh=modal(`<header class="game-sheet-heading"><h2>${esc(H.name)} vs ${esc(W.name)}</h2><p class="muted">${esc(fmtWhen(g.when))} · ${esc(g.location||'Location TBD')} · ${esc(lgName(g.league))}${g.stage==='playoff'?' · Playoffs':''}</p>
    ${!canEdit?`<p class="muted">${esc(readOnlyMessage)}</p>`:''}
    <div class="game-sheet-jumps" role="group" aria-label="Game sheet sections">
      ${jumps.map(([target,label])=>`<button class="ghost" type="button" data-sheet-jump="${target}">${label}</button>`).join('')}
    </div>${!readOnly&&req?`<div class="game-readiness" role="group" aria-label="Eligible check-ins" hidden>${[H,W].map(team=>
      `<div data-readiness="${esc(team.id)}"><b>${esc(team.name||'TBD')}</b><span role="status"></span></div>`).join('')}</div>`:''}</header>
  <div class="game-sheet-body">
  ${readOnly?'':checkInBlock}
  <h3 id="game-sheet-result" tabindex="-1" style="margin-top:${readOnly?0:12}px">Result</h3>${attribution}${readOnly?resultSummary+checkInBlock:`<p id="result-review" class="muted" role="status" hidden></p><div class="game-result-fields"><label class="game-result-status">Status<select id="st"><option value="scheduled">Scheduled</option><option value="live">In progress</option><option value="final">Final</option><option value="ffH">${esc(H.name)} forfeits</option><option value="ffA">${esc(W.name)} forfeits</option></select></label>
  <label data-result-score>${esc(H.name)} score<input id="hs" type="number" min="0" inputmode="numeric"></label><label data-result-score>${esc(W.name)} score<input id="as" type="number" min="0" inputmode="numeric"></label>
  ${ratingFloor?`<p class="game-result-status muted">Rate both teams before saving a final score. Teams need a ${esc(ratingFloor.toFixed(1))} average to qualify for playoffs.</p>`:''}
  <div class="game-ratings"${tournamentGame?' hidden':''}><label>${esc(H.name)} sportsmanship<select id="spH">${ratings.map(([v,l])=>`<option value="${v}"${String(g.spH??'')===String(v)?' selected':''}>${l}</option>`).join('')}</select></label>
  <label>${esc(W.name)} sportsmanship<select id="spA">${ratings.map(([v,l])=>`<option value="${v}"${String(g.spA??'')===String(v)?' selected':''}>${l}</option>`).join('')}</select></label></div></div>
  <label>Game notes<textarea id="nt" rows="2">${esc(g.notes||'')}</textarea></label>`}
  <h3 id="game-sheet-incidents" tabindex="-1" style="margin-top:12px">${readOnly?'Incidents':'Log an incident'}</h3>${readOnly?'':`<div id="game-incident-editor"${ppl.length?'':' hidden'}><div class="two"><label>Player<select id="ip">${playerOptions(ppl)}</select></label><label>Type<select id="it">${Object.entries(INC).filter(([k])=>k!=='suspension').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label></div><label>Details<input id="in" placeholder="What happened"></label><button class="btn" id="lg">Log incident</button><p id="incident-feedback" role="status" class="muted"></p></div><p class="muted" id="game-incident-empty"${ppl.length?' hidden':''}>No players on either roster.</p>`}<div id="il" class="list" style="margin-top:8px">${renderIncidents()}</div>
  </div><footer class="game-sheet-actions">${readOnly?`${canClaim?'<p class="err" id="pickup-error" role="alert"></p>':''}<div class="row end"><button class="${canEdit||canClaim?'ghost':'btn'}" type="button" data-act="close">Close</button>${canEdit?`<button class="pri" type="button" data-act="sheet" data-id="${esc(id)}" data-section="result">Edit result</button>`:canClaim?'<button class="pri" type="button" id="pick-up-from-sheet">Pick up game</button>':''}</div>`:`<p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" type="button" id="close-game-sheet">Close</button><button class="pri" type="button" id="review-check-in" hidden>Review check-in</button><button class="pri" type="button" id="review-result" hidden>Review current result</button><button class="pri" type="button" id="review-details" hidden>Review notes and ratings</button><button class="pri" type="button" id="sv">Save game</button></div>`}</footer>`);
  sh.classList.add('game-sheet');
  const body=sh.querySelector('.game-sheet-body');
  const jumpTo=sectionId=>{
    const section=sh.querySelector(`#game-sheet-${sectionId}`);
    body.scrollTop+=section.getBoundingClientRect().top-body.getBoundingClientRect().top-8;
    section.focus({preventScroll:true});
  };
  sh.querySelectorAll('[data-sheet-jump]').forEach(button=>{
    button.onclick=()=>jumpTo(button.dataset.sheetJump);
  });
  if(section==='result'||resultPreview)jumpTo('result');
  if(readOnly){
    const pickUp=sh.querySelector('#pick-up-from-sheet');
    if(pickUp)pickUp.onclick=async()=>{
      const error=sh.querySelector('#pickup-error');
      error.textContent='';
      const ready=waitForDialogSave(sh,pickUp,'Picking up…');
      try{
        await saveLeagueOfficials(id,[me],g,{claim:true});
      }catch(problem){
        ready();
        if(sh.isConnected)error.textContent=errMsg(problem);
        return;
      }
      ready();
      if(sh.isConnected){
        gameSheet(id);
        announce('Game assigned to you.');
      }
    };
    return;
  }
  const status=sh.querySelector('#st'),homeScore=sh.querySelector('#hs'),awayScore=sh.querySelector('#as');
  const save=sh.querySelector('#sv'),review=sh.querySelector('#review-result'),error=sh.querySelector('#ferr');
  const reviewCheckIn=sh.querySelector('#review-check-in'),reviewDetails=sh.querySelector('#review-details');
  const clearRecovery=control=>{
    if(control.hidden)return;
    control.hidden=true;
    save.hidden=false;
    save.disabled=false;
    error.textContent='';
  };
  const showRecovery=control=>{
    save.hidden=true;
    control.hidden=false;
    control.focus({preventScroll:true});
  };
  sh.addEventListener('change',event=>{
    if(event.target===status||event.target.matches('[data-ci]'))clearRecovery(reviewCheckIn);
  });
  const gameResult=game=>({
    status:game.status==='forfeit'?(game.forfeit===game.home?'ffH':'ffA'):(game.status||'scheduled'),
    home:game.status==='forfeit'?'':String(game.hs??''),away:game.status==='forfeit'?'':String(game.as??''),
  });
  const updateScoreFields=()=>{
    const forfeited=status.value==='ffH'||status.value==='ffA';
    for(const label of sh.querySelectorAll('[data-result-score]'))label.hidden=forfeited;
  };
  const setResult=({status:state,home,away})=>{status.value=state;homeScore.value=home;awayScore.value=away;updateScoreFields();};
  const draftResult=()=>({
    status:status.value,
    home:homeScore.closest('[data-result-score]').hidden?'':homeScore.value,
    away:awayScore.closest('[data-result-score]').hidden?'':awayScore.value,
  });
  const sameResult=(first,second)=>first.status===second.status&&first.home===second.home&&first.away===second.away;
  let baseline=gameResult(g);
  setResult(baseline);
  status.addEventListener('change',updateScoreFields);
  const lockScoreFields=()=>{
    for(const field of [status,homeScore,awayScore])field.disabled=true;
    const link=document.createElement('button');
    link.type='button';
    link.className='btn sm';
    link.textContent='Open scorekeeper';
    link.onclick=()=>requestClose(link,()=>A.gdOpen({id}));
    sh.querySelector('.game-result-fields').before(link);
    return link;
  };
  if(scoreManaged)lockScoreFields();
  const readiness=sh.querySelector('.game-readiness');
  const cnt=()=>{
    const current=S.games[id]||g;
    const minimum=req&&!gameStarted(current)?+sp.minToPlay||1:0;
    if(readiness)readiness.hidden=!minimum;
    for(const t of currentTeams()){
      const key=CSS.escape(t.id),el=sh.querySelector(`[data-cnt="${key}"]`);
      const n=membersOf(t).filter(p=>ci.has(p)&&(done(current)||!checkInIssue(g.league,p))).length;
      const ready=minimum>0&&n>=minimum;
      const wording=ready?`${n} eligible · Ready`:minimum?`${n} of ${minimum} eligible`:`${n} checked in`;
      el.textContent=wording;
      el.classList.toggle('ready',ready);
      const badge=readiness?.querySelector(`[data-readiness="${key}"]`);
      if(badge&&minimum){
        const label=badge.querySelector('[role="status"]');
        if(label.textContent!==wording)label.textContent=wording;
        badge.classList.toggle('ready',ready);
      }
    }
  };
  const il=()=>{sh.querySelector('#il').innerHTML=renderIncidents();};
  if(!done(g))for(const player of ppl)if(checkInIssue(g.league,player))ci.delete(player);
  const initialCheckins=new Set(ci);
  const updateRoster=player=>{
    if(!done(g)&&checkInIssue(g.league,player)){ci.delete(player);initialCheckins.delete(player);}
    const entry=sh.querySelector(`[data-row="${CSS.escape(player)}"]`);
    if(entry)entry.outerHTML=rosterEntry(player);
    cnt();
  };
  sh.addEventListener('change',event=>{const c=event.target;if(!c.matches('[data-ci]'))return;c.checked?ci.add(c.dataset.ci):ci.delete(c.dataset.ci);cnt();});
  cnt();il();
  sh.addEventListener('click',async event=>{const b=event.target.closest('[data-clr]');if(!b)return;const p=b.dataset.clr,hs=holdsOf(p),left=hs.reduce((n,x)=>n+suspLeft(x),0);
    if(!b.dataset.sure){b.dataset.sure=1;b.textContent=left?`${left} game${left>1?'s':''} left. Clear anyway?`:'Tap again to clear';return}
    b.disabled=true;try{
      await store.editMany('incidents',(incidents,records)=>{
        const current=records.games[id];
        if(!sameMatchup(current))throw new Error(matchupChanged);
        checkGameSheetEdit(current,records);
        return Object.fromEntries(hs.filter(hold=>incidents[hold.id]&&isSusp(incidents[hold.id])).map(hold=>[hold.id,{
          ...incidents[hold.id],cleared:true,clearedBy:me,clearedAt:nowS(),
        }]));
      },['games','leagues','tours','roles']);
      if(sh.isConnected){updateRoster(p);sh.querySelector(`[data-ci="${CSS.escape(p)}"]:enabled`)?.focus();}
      toast(`${playerName(p)}’s suspension was cleared.`);
    }catch(e){toast(errMsg(e));b.disabled=false}});
  const lg=sh.querySelector('#lg');
  if(lg)lg.onclick=async()=>{
    const player=sh.querySelector('#ip').value,type=sh.querySelector('#it').value,note=sh.querySelector('#in').value.trim();
    const feedback=sh.querySelector('#incident-feedback');
    lg.disabled=true;feedback.textContent='';
    try{
      await store.editCollections(['incidents','games','leagues','tours','teams','roles'],records=>{
        const {games,teams}=records,game=games[id];
        if(!sameMatchup(game))throw new Error(matchupChanged);
        checkGameSheetEdit(game,records);
        if(![...membersOf(teams[game.home]),...membersOf(teams[game.away])].includes(player))throw new Error('This player is no longer on either roster. Reopen the game sheet to review the teams.');
        const at=nowS(),incident={player,playerName:incidentLabel(player,[teams[game.home],teams[game.away]]),type,note,game:id,by:me,at};
        const changes={incidents:{[rid()]:incident}};
        if(type==='ejection'){
          changes.incidents[rid()]={...incident,type:'suspension',games:+sp.ejectionGames||0,note:'Automatic after ejection',from:game.when||at};
          if(!done(game)&&game.checkins?.includes(player))changes.games={[id]:{...game,checkins:game.checkins.filter(id=>id!==player)}};
        }
        return changes;
      });
      if(!sh.isConnected)return;
      if(type==='ejection')updateRoster(player);
      sh.querySelector('#in').value='';il();
      feedback.textContent=type==='ejection'?`${playerName(player)} was ejected and can’t check in until cleared.`:'Incident logged.';
    }catch(problem){if(sh.isConnected)feedback.textContent=errMsg(problem);}
    finally{lg.disabled=false;}
  };
  const resultChanges='The result changed in another tab. Review the current result before saving.';
  const matchupChanged='This matchup changed. Close this game sheet and open it again.';
  const sameMatchup=game=>game&&game.home===g.home&&game.away===g.away&&game.league===g.league&&game.stage===g.stage;
  const checkInCollections=['incidents','leagues','teams','waivers','quizzes','tours','sports','roles'];
  let rosterKey=ppl.join('\n');
  const refreshRosters=()=>{
    if(sh.hasAttribute('data-saving'))return;
    const current=S.games[id];
    if(!sameMatchup(current))return;
    const teams=currentTeams(),players=[...new Set(teams.flatMap(membersOf))];
    for(const player of teams.flatMap(rosterFor))playerNames.set(player.id,player.name);
    const eligible=new Set(players.filter(player=>done(current)||!checkInIssue(g.league,player)));
    // Keep this official’s unsaved check-ins while accepting changes committed in other tabs.
    const additions=[...ci].filter(player=>!initialCheckins.has(player)&&eligible.has(player));
    const removals=new Set([...initialCheckins].filter(player=>!ci.has(player)));
    initialCheckins.clear();
    for(const player of current.checkins||[])if(eligible.has(player))initialCheckins.add(player);
    ci=new Set([...initialCheckins].filter(player=>!removals.has(player)).concat(additions));

    const rosters=sh.querySelector('#game-sheet-rosters'),focused=document.activeElement;
    const focusPlayer=rosters.contains(focused)?focused.dataset.ci||focused.dataset.clr:null;
    const markup=document.createElement('template');
    markup.innerHTML=teams.map(roster).join('');
    updateLiveChildren(rosters,markup.content);
    for(const field of rosters.querySelectorAll('[data-ci]'))field.checked=ci.has(field.dataset.ci);
    cnt();
    if(players.join('\n')!==rosterKey){
      rosterKey=players.join('\n');
      announce('Game sheet roster updated.');
    }
    if(focusPlayer&&(!focused.isConnected||focused.disabled)){
      const replacement=rosters.querySelector(`[data-ci="${CSS.escape(focusPlayer)}"]:enabled`)||sh.querySelector('#game-sheet-check-in');
      replacement.focus({preventScroll:true});
    }

    const picker=sh.querySelector('#ip'),selected=picker.value;
    markup.innerHTML=playerOptions(players);
    updateLiveChildren(picker,markup.content);
    picker.value=players.includes(selected)?selected:players[0]||'';
    sh.querySelector('#game-incident-editor').hidden=!players.length;
    sh.querySelector('#game-incident-empty').hidden=Boolean(players.length);
    il();
  };
  sheetUpdates.set(sh,refreshRosters);
  reviewCheckIn.onclick=async()=>{
    reviewCheckIn.disabled=true;
    try{
      await store.refreshMany([...checkInCollections,'games']);
      if(!sh.isConnected)return;
      refreshRosters();clearRecovery(reviewCheckIn);jumpTo('check-in');
    }catch(problem){
      if(sh.isConnected)error.textContent=errMsg(problem);
    }finally{reviewCheckIn.disabled=false;}
  };
  const hasResultEdits=()=>!sameResult(draftResult(),baseline);
  const detailFields={spH:sh.querySelector('#spH'),spA:sh.querySelector('#spA'),notes:sh.querySelector('#nt')};
  const gameDetails=game=>({spH:String(game.spH??''),spA:String(game.spA??''),notes:String(game.notes??'').trim()});
  let detailBaseline=gameDetails(g);
  const changedDetails=()=>Object.entries(detailFields).map(([key,field])=>[key,field.value.trim()])
    .filter(([key,value])=>value!==detailBaseline[key]);
  const conflictingDetails=(draft,saved)=>draft.filter(([key,value])=>saved[key]!==detailBaseline[key]&&saved[key]!==value);
  const detailsChanged='Notes or ratings changed in another tab. Review those changes before saving.';
  const reviewChoices=(title,description,options,applyLabel,cancel,apply)=>{
    const resolution=modal(`<header class="schedule-builder-heading"><h3>${esc(title)}</h3></header><div class="form-scroll"><p class="muted">${esc(description)}</p>${options}</div><footer class="schedule-builder-actions"><div class="row end"><button class="ghost" type="button" id="cancel-sheet-review">Cancel</button><button class="pri" type="button" id="apply-sheet-review">${esc(applyLabel)}</button></div></footer>`);
    resolution.classList.add('pinned-form');
    resolution.querySelector('#cancel-sheet-review').onclick=cancel;
    onDraftEscape(resolution,cancel);
    resolution.querySelector('#apply-sheet-review').onclick=()=>apply(resolution);
  };
  reviewDetails.onclick=async()=>{
    reviewDetails.disabled=true;
    try{
      await store.refresh('games');
      if(!sh.isConnected)return;
      const current=S.games[id];
      if(!sameMatchup(current)){error.textContent=matchupChanged;return;}
      const saved=gameDetails(current),draft=changedDetails(),conflicts=conflictingDetails(draft,saved);
      const merged={...saved,...Object.fromEntries(draft)};
      const applyChoices=()=>{
        detailBaseline=saved;
        for(const [key,field] of Object.entries(detailFields))field.value=merged[key];
        clearRecovery(reviewDetails);
        if(sh.isConnected)save.focus();
        else resumeModal(sh,save);
        announce('Draft updated. Save game to apply your edits.');
      };
      if(!conflicts.length){applyChoices();return;}
      const label={spH:`${H.name} sportsmanship`,spA:`${W.name} sportsmanship`,notes:'Game notes'};
      const valueLabel=(key,value)=>key==='notes'?value||'No notes':ratings.find(([rating])=>String(rating)===value)?.[1]||'Not rated';
      const options=conflicts.map(([key,value])=>`<fieldset class="game-detail-options"><legend>${esc(label[key])}</legend>
        <label><input type="radio" name="detail-${key}" value="saved" checked><span><b>Use saved</b><span>${esc(valueLabel(key,saved[key]))}</span></span></label>
        <label><input type="radio" name="detail-${key}" value="draft"><span><b>Keep my edit</b><span>${esc(valueLabel(key,value))}</span></span></label>
      </fieldset>`).join('');
      reviewChoices('Review notes and ratings','Choose what to keep for each field. Your other edits stay in the draft.',options,'Apply choices',()=>resumeModal(sh,reviewDetails),resolution=>{
        for(const [key] of conflicts)if(resolution.querySelector(`[name="detail-${key}"]:checked`).value==='saved')merged[key]=saved[key];
        applyChoices();
      });
    }catch(problem){if(sh.isConnected)error.textContent=errMsg(problem);}
    finally{reviewDetails.disabled=false;}
  };
  const requestClose=(control,close=closeM)=>{
    const checkedIn=ci.size!==initialCheckins.size||[...ci].some(player=>!initialCheckins.has(player));
    if(!checkedIn&&!hasResultEdits()&&!changedDetails().length){close();return;}
    confirmM('Discard this game sheet draft?',close,{
      summary:'Unsaved check-ins, scores and notes will be lost.',
      submitLabel:'Discard changes',onCancel:()=>resumeModal(sh,control),
    });
  };
  const close=sh.querySelector('#close-game-sheet');
  close.onclick=()=>requestClose(close);
  onDraftEscape(sh,requestClose);
  review.onclick=async()=>{
    review.disabled=true;
    try{
      await store.refresh('games');
      if(!sh.isConnected)return;
      const current=S.games[id];
      if(!sameMatchup(current)){error.textContent=matchupChanged;return;}
      const draft=draftResult(),saved=gameResult(current);
      const stateName=result=>[...status.options].find(option=>option.value===result.status)?.textContent||'Scheduled';
      const feedback=sh.querySelector('#result-review');
      const scoreLabel=result=>result.home||result.away?`${result.home||0}–${result.away||0}`:'no score';
      if(current.scoring){
        scoreManaged=true;
        baseline=saved;
        setResult(saved);
        clearRecovery(review);
        const link=lockScoreFields();
        feedback.hidden=false;
        const info=current.status==='forfeit'?stateName(saved):`${stateName(saved)} · ${scoreLabel(saved)}`;
        feedback.textContent=`Current result: ${info}. Edit the score in Scorekeeper. Save game to keep your check-ins, ratings or notes.`;
        jumpTo('result');
        link.focus();
        return;
      }
      const applyResult=selected=>{
        baseline=saved;
        setResult(selected);
        clearRecovery(review);
        feedback.hidden=false;
        feedback.textContent=sameResult(selected,saved)?'Saved result loaded. Your other edits are still in the draft.':'Your result is selected. Save game to apply it.';
        if(sh.isConnected)save.focus();
        else resumeModal(sh,save);
      };
      if(sameResult(draft,saved)){applyResult(saved);return;}
      const option=(label,key,result)=>`<label><input type="radio" name="result-choice" value="${key}"${key==='saved'?' checked':''}><span><b>${label}</b><span>${esc(stateName(result))}</span>
        ${result.status.startsWith('ff')?'':`<span>${esc(H.name)}: ${esc(result.home||'no score')}<br>${esc(W.name)}: ${esc(result.away||'no score')}</span>`}</span></label>`;
      const options=`<fieldset class="game-detail-options"><legend>Result to keep</legend>${option('Use saved result','saved',saved)}${option('Use my result','draft',draft)}</fieldset>`;
      reviewChoices('Review current result','Choose the result to keep. Your other edits stay in the draft.',options,'Apply choice',()=>resumeModal(sh,review),resolution=>{
        applyResult(resolution.querySelector('[name="result-choice"]:checked').value==='saved'?saved:draft);
      });
    }catch(problem){if(sh.isConnected)error.textContent=errMsg(problem);}
    finally{review.disabled=false;}
  };
  const saveGame=async approvedPlacement=>{
    if(save.disabled)return;
    const editsResult=!scoreManaged&&hasResultEdits();
    const {status:st,home:hs,away:as}=draftResult();
    const result={hs:hs===''?null:+hs,as:as===''?null:+as,status:st,forfeit:null};
    if(st==='ffH'||st==='ffA')Object.assign(result,{status:'forfeit',forfeit:st==='ffH'?g.home:g.away,hs:null,as:null});
    if(editsResult){
      if([result.hs,result.as].some(score=>score!==null&&(!Number.isSafeInteger(score)||score<0)))return error.textContent='Enter non-negative whole numbers for scores.';
      if(result.status==='final'){
        if(hs===''||as==='')return error.textContent='Enter both scores to finalize.';
        if(+hs===+as&&(g.stage==='playoff'||!sp.allowTies))return error.textContent='Ties aren’t allowed here. Enter the final score after overtime.';
      }
    }
    const details=changedDetails();
    const before=new Set(initialCheckins),attendance=new Set(ci);
    let rejected=[],needsCheckIn=false,reseed='',missingRating='',earlyGame;
    reviewCheckIn.hidden=true;error.textContent='';
    const ready=waitForDialogSave(sh,save);
    try{
      await store.editMany('games',(games,records)=>{
        const current=games[id];
        if(!sameMatchup(current))throw new Error(matchupChanged);
        checkGameSheetEdit(current,records);
        if(editsResult&&(current.scoring||!sameResult(gameResult(current),baseline)))throw new Error(resultChanges);
        if(conflictingDetails(details,gameDetails(current)).length)throw new Error(detailsChanged);
        const checkins=new Set(current.checkins||[]);
        const latest={...records,games};
        const home=records.teams[current.home],away=records.teams[current.away];
        const members=new Set([...membersOf(home),...membersOf(away)]);
        const issue=player=>members.has(player)?checkInIssue(g.league,player,latest):'No longer on the roster';
        const additions=[...attendance].filter(player=>!before.has(player));
        rejected=additions.filter(player=>issue(player));
        if(rejected.length)throw new Error(`${rejected.map(playerName).join(', ')} can’t check in. Review the roster before saving.`);
        if(!done(current))for(const player of checkins)if(issue(player))checkins.delete(player);
        for(const player of before)if(!attendance.has(player))checkins.delete(player);
        for(const player of additions)checkins.add(player);
        const league=records.leagues[current.league];
        if(editsResult&&league?.requireCheckin&&!gameStarted(current)&&['live','final'].includes(result.status)){
          const sport=records.sports[league.sport],teams=[home||H,away||W];
          const minimumRoster=+sport?.minRoster||0;
          const shortRosters=teams.filter(team=>membersOf(team).length<minimumRoster);
          if(shortRosters.length){
            needsCheckIn=true;
            const counts=shortRosters.map(team=>`${team.name}: ${membersOf(team).length} of ${minimumRoster}`).join(' · ');
            throw new Error(`Rosters short. ${counts} registered.`);
          }
          const minimum=+sport?.minToPlay||1;
          const short=teams.map(team=>({
            name:team.name||'Unnamed team',count:membersOf(team).filter(player=>checkins.has(player)&&!issue(player)).length,
          })).filter(team=>team.count<minimum);
          if(short.length){
            needsCheckIn=true;
            const needs=short.map(({name,count})=>{
              const remaining=minimum-count;
              return `${name} needs ${remaining} more eligible ${remaining===1?'player':'players'}.`;
            }).join(' ');
            throw new Error(`Check-ins needed to start. ${needs}`);
          }
        }
        const updatedAt=nowS(),finished=done(result);
        const resultUpdate=editsResult?{
          ...result,...(!current.tour?{resultBy:finished?me:null,resultAt:finished?new Date().toISOString():null}:{}),
        }:{};
        const updated={...current,...Object.fromEntries(details),...resultUpdate,checkins:[...checkins],loggedBy:me,updated:updatedAt};
        if(!current.tour&&current.stage!=='playoff'&&+league?.minSport>0&&updated.status==='final'&&
          (editsResult||details.some(([field])=>field==='spH'||field==='spA'))){
          missingRating=['spH','spA'].find(field=>!(+updated[field]>=1&&+updated[field]<=5));
          if(missingRating)throw new Error('Rate both teams’ sportsmanship before saving the final score.');
        }
        if(editsResult&&!gameStarted(current)&&result.status!=='scheduled'&&current.when>nowS()&&scheduleVersion(current)!==approvedPlacement){
          earlyGame=current;
          throw new Error('This game is scheduled for later.');
        }
        const changes=playoffResultChanges(games,current,updated,{league,event:records.tours[current.tour],teams:records.teams,incidents:records.incidents});
        const others=Object.values(changes).filter(game=>game.id!==current.id);
        reseed=current.stage!=='playoff'&&others.length?others.some(game=>game.home||game.away)&&current.tour?'filled':'cleared':'';
        return changes;
      },checkInCollections);
      ready();
      const message=reseed==='filled'?'Game saved. The bracket now matches the final standings.':reseed?'Game saved. Standings changed, so the bracket teams were cleared.':'Game saved.';
      if(sh.isConnected){
        closeM();
        if(tab==='work'&&S.games[id]&&done(S.games[id])){
          render();
          const target=$(`#main [data-act="sheet"][data-id="${CSS.escape(id)}"]`)||$('#official-work-title');
          target?.focus({preventScroll:true});
          target?.scrollIntoView({block:'center'});
          if(reseed)toast(message);
          else announce(message);
          return;
        }
      }
      toast(message);
    }catch(problem){
      ready();
      if(!sh.isConnected){toast(errMsg(problem));return;}
      if(earlyGame){
        confirmM(result.status==='live'?'Start this game early?':'Save this result early?',()=>{
          resumeModal(sh,save);
          return saveGame(scheduleVersion(earlyGame));
        },{
          summary:`${H.name} vs ${W.name} is scheduled for ${fmtWhen(earlyGame.when)} · ${earlyGame.location||'Court TBD'}.`,
          submitLabel:result.status==='live'?'Start game':'Save result',onCancel:()=>resumeModal(sh,save),
        });
        return;
      }
      error.textContent=errMsg(problem);
      if(needsCheckIn)showRecovery(reviewCheckIn);
      if(missingRating)sh.querySelector(`#${missingRating}`).focus();
      if(problem.message===resultChanges)showRecovery(review);
      if(problem.message===detailsChanged)showRecovery(reviewDetails);
      if(rejected.length){
        await store.refreshMany([...checkInCollections,'games']).catch(()=>{});
        if(sh.isConnected)for(const player of rejected){ci.delete(player);updateRoster(player);}
      }
    }
  };
  save.onclick=()=>saveGame();
}

async function showSampleSeason(){
  if(!sampleL().length)await store.restoreSamples();
  closeM();
  ctx.showSample=true;
  ctx.league=sampleL()[0]?.id||'';
  ctx.lp='';
  tab='overview';
  renderWorkspacePage();
  toast('Sample season is showing.');
}
const isSample=c=>Object.values(S[c]).filter(x=>x.sample);
function sampleRemovals(current){
  const sample=name=>Object.values(current[name]).filter(record=>record.sample);
  const tours=sample('tours'),tourIds=new Set(tours.map(tour=>tour.id));
  const leagues=Object.values(current.leagues).filter(league=>league.sample||tourIds.has(league.tour));
  const leagueIds=new Set(leagues.map(league=>league.id));
  const attached=record=>record.sample||leagueIds.has(record.league)||tourIds.has(record.tour);
  const games=Object.values(current.games).filter(attached);
  const gameIds=new Set(games.map(game=>game.id));
  const retainedPlayers=new Set(Object.values(current.teams).filter(team=>!attached(team)).flatMap(team=>team.members||[]));
  const usedSports=new Set([
    ...Object.values(current.leagues).filter(league=>!leagueIds.has(league.id)).map(league=>league.sport),
    ...Object.values(current.tours).filter(tour=>!tourIds.has(tour.id)).map(tour=>tour.sport),
  ]);
  const removals={
    games,leagues,tours,
    teams:Object.values(current.teams).filter(attached),
    people:sample('people').filter(player=>leagueIds.has(player.league)&&!retainedPlayers.has(player.id)),
    tix:Object.values(current.tix).filter(attached),
    squads:sample('squads'),squadGames:sample('squadGames'),squadMembers:sample('squadMembers'),
    sports:sample('sports').filter(sport=>!usedSports.has(sport.id)),
    incidents:Object.values(current.incidents).filter(incident=>gameIds.has(incident.game)),
    fa:Object.values(current.fa).filter(agent=>leagueIds.has(agent.league)),
  };
  return Object.fromEntries(Object.entries(removals).filter(([,items])=>items.length)
    .map(([name,items])=>[name,Object.fromEntries(items.map(record=>[record.id,null]))]));
}
const clearSample=()=>store.editCollections(['games','leagues','tours','teams','people','tix','sports','incidents','fa','squads','squadGames','squadMembers'],sampleRemovals);

/* ---------- tournaments ----------
   A tournament (collection "tours") is a weekend event. Each division is stored as a league with a `tour` field,
   so pool games, brackets, game sheets and automatic advancement reuse the league machinery.
   Teams carry tour, pool, coach details, roster [{num,name}] and paid ('card' | 'cash' | ''). */
// Schedule colors. They steer clear of brand orange, home blue, away red and status green (see DESIGN.md).
const TCOL=['#7c5cdb','#0f9aa8','#d99a00','#c2479a','#6f8f2a','#8a6d3b','#5f7190','#3f51a3'];
const toMin=t=>{const[h,m]=String(t||'0:0').split(':').map(Number);return (h||0)*60+(m||0)};
const fromMin=n=>`${pad(Math.floor(n/60))}:${pad(n%60)}`;
const hm=t=>{const m=toMin(t),h=Math.floor(m/60);return `${(h%12)||12}:${pad(m%60)} ${h<12?'AM':'PM'}`};
const money=n=>'$'+(+n||0).toLocaleString(undefined,{minimumFractionDigits:(+n||0)%1?2:0,maximumFractionDigits:2});
const tDates=(a,b)=>{const o=[];if(!a)return o;let d=a;while(d<=(b&&b>=a?b:a)&&o.length<7){o.push(d);d=addDays(d,1)}return o};
const dayName=d=>{const[y,m,da]=d.split('-').map(Number);return new Date(y,m-1,da).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})};
const tRange=T=>{if(!T.start)return 'Dates TBD';const a=fmtDate(T.start),[y]=T.start.split('-');if(!T.end||T.end===T.start)return `${a}, ${y}`;const sm=T.start.slice(0,7)===T.end.slice(0,7);return `${a}–${sm?+T.end.slice(8):fmtDate(T.end)}, ${y}`};
const tDivs=tid=>Object.values(S.leagues).filter(l=>l.tour===tid&&!(ctx.showSample===false&&l.sample)).sort((a,b)=>(a.order??0)-(b.order??0)||a.name.localeCompare(b.name));
// Formats in use. Every division can have its own.
const tFormats=T=>{const divisions=tDivs(T.id);return divisions.length?divisions.map(d=>rulesFor(T,d).bracket):[T.bracket]};
const allFormat=(T,format)=>tFormats(T).every(value=>value===format);
const straightBracket=(T,lid)=>rulesFor(T,S.leagues[lid]).bracket==='only';
const tTeams=tid=>arr('teams').filter(t=>t.tour===tid).sort((a,b)=>a.name.localeCompare(b.name));
const tGames=tid=>arr('games').filter(g=>g.tour===tid).sort(byWhen);
const coachKey=team=>team&&`coach:${(team.email||'').trim().toLowerCase()||team.coach||team.id}`;
function courtsOf(event){
  const courts=new Map();
  for(const venue of event.venues||[])for(const name of venue.courts||[]){
    const key=`${venue.name} · ${name}`,identity=courtName(key);
    if(!courts.has(identity))courts.set(identity,{v:venue.name,c:name,key});
  }
  return [...courts.values()];
}
const tournamentHasSchedule=(id,games=S.games)=>Object.values(games).some(game=>game.tour===id);
const deadlinePassed=T=>Boolean(T.regClose&&today()>T.regClose);
const eventEnded=T=>today()>(T.end||T.start||'9');
const tReg=(T,games)=>!T.allowReg||T.status==='complete'||eventEnded(T)||tournamentHasSchedule(T.id,games)||deadlinePassed(T)?'closed':'open';
const dColor=lid=>TCOL[(+S.leagues[lid]?.order||0)%TCOL.length];
// Color says which division a game is in. With a single division it says which pool instead.
const oneDivision=tour=>tDivs(tour).length<2;
const poolColor=pool=>pool&&pool!=='X'?TCOL[Math.max(0,pool.charCodeAt(0)-65)%TCOL.length]:'var(--mut)';
const bracketColor=(g,b=bdef(g))=>/silver/i.test(b.name)?'#aeb9c9':'#e0ab2b';
const gameColor=g=>!oneDivision(g.tour)?dColor(g.league):g.stage==='playoff'?bracketColor(g):poolColor(g.pool);
const gameTag=(g,text)=>`<b class="game-tag${g.stage==='playoff'?' playoff-game':''}">${g.stage==='playoff'?icon('trophy'):''}${esc(text)}</b>`;
// With one division and one pool, color says nothing.
const sortedByColor=tid=>tDivs(tid).length>1||new Set(tGames(tid).filter(g=>g.stage!=='playoff').map(g=>g.cross?'cross':g.pool||'')).size>1;
// Key above the schedule. Only lists what's on it.
function scheduleKey(T,games){
  if(!sortedByColor(T.id))return '';
  const item=(color,label)=>`<li><i style="background:${color}"></i>${esc(label)}</li>`,single=oneDivision(T.id),pool=games.filter(g=>g.stage!=='playoff'),playoff=games.filter(g=>g.stage==='playoff');
  const items=single?[...[...new Set(pool.filter(g=>!g.cross&&g.pool).map(g=>g.pool))].sort().map(p=>item(poolColor(p),`Pool ${p}`)),
      ...(pool.some(g=>g.cross)?[item('var(--mut)','Crossover')]:[]),...[...new Map(playoff.map(g=>[bdef(g).name,bracketColor(g)]))].map(([name,color])=>item(color,name))]
    :tDivs(T.id).filter(d=>games.some(g=>g.league===d.id)).map(d=>item(dColor(d.id),d.name));
  if(playoff.length&&pool.length)items.push('<li><i class="key-pool"></i>Pool play</li>',`<li><i class="key-bracket">${icon('trophy')}</i>Bracket game</li>`);
  return items.length>1?`<ul class="schedule-key" aria-label="Schedule colors">${items.join('')}</ul>`:'';
}
const tCap=T=>tDivs(T.id).reduce((n,l)=>n+(+l.maxTeams||0),0);
const spotsLeft=L=>L.maxTeams?Math.max(0,+L.maxTeams-lgTeams(L.id).length):99;
const tournamentHasTeamSpots=T=>tDivs(T.id).some(division=>spotsLeft(division)>0);
const tournamentRegistration=T=>tReg(T)==='closed'?'closed':tournamentHasTeamSpots(T)?'open':'full';
// Anonymous orders and team drafts belong to this browser's demo wallet.
const walletOwner=()=>me||store?.owner||'local-visitor';
const mineT=t=>t.coach&&t.coach===walletOwner();
const TST={registration:'Registration',pool:'Pool play',bracket:'Bracket play',complete:'Complete'};
// Guaranteed games, split so directors see both parts: pool games they choose, plus bracket games the format guarantees.
const bracketGuarantee=fmt=>fmt==='all'||fmt==='gold'||fmt==='only'?1:0;
const pl1=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
function guaranteeParts(T){const pool=poolTarget(T),bracket=bracketGuarantee(T.bracket);
  const note=T.bracket==='top2'?'Only teams that advance play bracket games, so no bracket games are guaranteed.':T.bracket==='none'?'No bracket, so pool play is every game.':'Every team plays at least one bracket game. Winners keep playing.';
  return {pool,bracket,total:pool+bracket,note,text:!pool?'1 bracket game':bracket?`${pl1(pool,'pool game')} + ${pl1(bracket,'bracket game')} = ${pl1(pool+bracket,'game')}`:pl1(pool,'pool game')};}

function tStage(T){if(T.status==='complete')return 'complete';const gs=tGames(T.id);if(!gs.length)return 'registration';
  const pool=gs.filter(g=>g.stage!=='playoff'),br=gs.filter(g=>g.stage==='playoff');
  if(pool.some(g=>!done(g)))return 'pool';if(!br.length||br.every(done))return 'complete';return 'bracket'}
function tProgress(T){const order=['registration','pool','bracket','complete'],ci=order.indexOf(tStage(T)),N=tTeams(T.id).length,cap=tCap(T),gs=tGames(T.id);
  const pool=gs.filter(g=>g.stage!=='playoff'),br=gs.filter(g=>g.stage==='playoff'),pc=(a,b)=>b?Math.min(100,Math.round(a/b*100)):0,pd=pool.filter(done).length,bd=br.filter(done).length;
  return [{k:'registration',p:ci>0?100:pc(N,cap),sub:cap?`${N} of ${cap} team spots`:`${N} teams registered`},
    {k:'pool',skip:allFormat(T,'only'),p:ci>1?100:pc(pd,pool.length),sub:allFormat(T,'only')?'No pool play':pool.length?`${pd} of ${pool.length} games`:'Not scheduled yet'},
    allFormat(T,'none')?{k:'bracket',p:0,sub:'Pool play only',skip:1}:{k:'bracket',p:ci>2?100:pc(bd,br.length),sub:br.length?`${bd} of ${br.length} games`:'Not scheduled yet'},
    {k:'complete',p:ci===3?100:0,sub:ci===3?'Champions crowned':''}].map((x,i)=>({...x,cls:x.skip?'skip':i<ci?'past':i===ci?'on':''}))}
const tSteps=(T,sm)=>`<div class="steps${sm?' sm':''}" aria-label="Tournament progress">${tProgress(T).map(x=>`<div class="st ${x.cls}"><div class="pbar" role="progressbar" aria-valuenow="${x.p}" aria-valuemin="0" aria-valuemax="100" aria-label="${TST[x.k]}"><i style="width:${x.p}%"></i></div><b>${TST[x.k]}</b>${sm?'':`<small>${esc(x.sub)}</small>`}</div>`).join('')}</div>`;
const poolsDone=lid=>{const p=lgGames(lid).filter(g=>g.stage!=='playoff');return p.length&&p.every(done)};
const bSeeded=lid=>bracketsOf(lid).every(b=>bGames(lid,b.id).some(g=>g.home||g.away));
// What a tournament from another system needs next. Its schedule, sign-ups and brackets are handled over there.
const sourceNext=T=>{const left=tGames(T.id).filter(g=>!done(g)).length;return T.status==='complete'?{t:'Tournament complete',s:'Results stay up for teams and families.'}:
  left?{t:`${pl1(left,'game')} left`,s:''}:{t:'Every game has a result',s:'Close out the tournament to lock it and mark it complete.',a:'tDone',l:'Mark complete'}};
function linkCard(T){
  const link=links[T.id]||{},off=T.source.sendScores===false,games=tGames(T.id),waiting=unsentScores(T).length,sent=games.filter(game=>game.outside?.at&&!game.clash).length,clashes=games.filter(game=>game.clash);
  const line=[link.busy?'Checking for changes…':`Checked ${fmtWhen(link.at||T.source.at)}`,off?'Scores aren’t sent':waiting?`${plural(waiting,'score')} to send`:sent?`${plural(sent,'score')} sent`:''].filter(Boolean).join(' · ');
  const problem=link.problem||!off&&waiting&&link.unsent;
  return `<section class="card source-card"><div><h2>Connected to ${esc(sourceName(T.source))}${infoTip('Make schedule changes in Exposure Events. They show up here by themselves within a minute or two while QuantaTracker is open. Final scores you enter here are sent there. Forfeits aren’t, so enter those in both places.','How updates work')}</h2>${problem?`<p class="err" role="alert">${esc(problem)}</p>`:`<p class="muted" role="status">${esc(line)}</p>`}</div><button type="button" class="btn" data-act="${link.keys?'tImport':'tCheck'}" data-id="${esc(T.id)}"${link.busy?' disabled':''}>${link.keys?'Connect again':'Check now'}</button>
    ${clashes.length?`<ul class="score-clashes">${clashes.map(game=>{
      const ours=`${game.hs}–${game.as}`,none=game.clash==='none',theirs=game.clash.replace('-','–'),pick=(keep,text)=>`<button type="button" class="btn" data-act="tScore" data-id="${esc(game.id)}" data-keep="${keep}">${text}</button>`;
      return `<li><div><b>${esc(tName(game.home))} vs ${esc(tName(game.away))}</b><span>${none?`${ours} here. No score in ${esc(sourceName(T.source))}.`:`${ours} here, ${theirs} in ${esc(sourceName(T.source))}. Which is right?`}</span></div><div class="row">${none?pick(1,'Send again'):`${pick(1,ours)}${game.scoring?'':pick('',theirs)}`}</div></li>`}).join('')}</ul>`:''}</section>`;
}
const sourceCard=T=>!T.source||T.status==='complete'?'':connected(T)?linkCard(T):`<section class="card source-card"><div><h2>Schedule from ${esc(sourceName(T.source))}${infoTip('Make schedule changes there, then update here. Games you’ve already scored in QuantaTracker stay as they are.','How updates work')}</h2><p class="muted">Updated ${esc(fmtWhen(T.source.at))}${T.source.name?` · ${esc(T.source.name)}`:''}</p></div><button type="button" class="btn" data-act="tImport" data-id="${esc(T.id)}">Update schedule</button></section>`;
function tNext(T){if(T.source)return sourceNext(T);const ts=tTeams(T.id),N=ts.length,gs=tGames(T.id),st=tStage(T),divs=tDivs(T.id);
  if(st==='complete'){if(T.status==='complete')return{t:'Tournament complete',s:'Results and brackets stay up for teams and families.'};return{t:'Every game has a result',s:'Close out the tournament to lock it and mark it complete.',a:'tDone',l:'Mark complete'}}
  if(!gs.length){
    if(T.scheduleDraft&&!eventEnded(T))return{t:'Schedule draft in progress',s:'Only you can see it until you publish.',a:'tGen',l:'Open schedule draft'};
    if(eventEnded(T))return{t:'Event dates have passed',s:'Update the dates if the tournament is being rescheduled.',a:'tEdit',l:'Edit tournament'};
    if(tReg(T)==='closed'&&scheduleFit(T,divs,ts).over)return{t:'Registration closed',s:'Not every game fits yet. Add court time or lower the team limits.'};
    if(N<2&&tReg(T)==='closed')return{t:'Open team registration',s:'Coaches can register once registration is open.',a:'tRegToggle',state:'open',l:deadlinePassed(T)?'Reopen registration':'Open registration'};
    if(N<2)return{t:`Waiting for teams · ${N} registered`,s:`Share the tournament with coaches so they can register and pay.${T.regClose?' Registration closes '+fmtDate(T.regClose)+'.':''}`};
    return{t:`${N} teams are in. Build the schedule`,s:'Build it randomly or place games yourself. Nobody else sees it until you publish.',a:'tGen',l:'Build schedule'}}
  if(st==='pool'){const left=gs.filter(g=>g.stage!=='playoff'&&!done(g)).length;return{t:`Pool play · ${left} game${left===1?'':'s'} left`,s:'Results update pool standings for everyone as they’re entered.',a:'tLate',l:'Running late?'}}
  const un=divs.filter(l=>bracketsOf(l.id).length&&poolsDone(l.id)&&!bSeeded(l.id));
  if(un.length)return{t:'Pool play is finished. Choose the bracket teams',s:'This bracket couldn’t be filled automatically. Review the seeds, then save.',a:'tSeed',l:'Choose teams'};
  const left=gs.filter(g=>g.stage==='playoff'&&!done(g)).length;return{t:`Bracket play · ${left} game${left===1?'':'s'} left`,s:'Winners move on automatically as results come in.',a:'tLate',l:'Running late?'}}
function tWarn(T){if(T.status==='complete')return [];const ts=tTeams(T.id),out=[],un=ts.filter(t=>entryDue(T,t)>0),nr=ts.filter(t=>!(t.roster||[]).length);
  if(un.length){const partial=un.filter(t=>entryPaid(T,t)>0).length;out.push({t:`${un.length} team${un.length>1?'s still owe':' still owes'} entry fees`,s:`${money(un.reduce((sum,team)=>sum+entryDue(T,team),0))} outstanding${partial?`, including ${partial} partial payment${partial>1?'s':''}`:''}`,tip:'Coaches can pay online from their team page, or you can record cash and check payments yourself.',a:'ttab',tab:'teams',f:'owing',l:'View teams that owe'})}
  if(nr.length)out.push({t:`${nr.length} team${nr.length>1?'s have':' has'} no roster yet`,tip:'Add player names and jerseys before tracking individual shots.',a:'ttab',tab:'teams',f:'noroster',l:'View these teams'});
  if(!tGames(T.id).length)tDivs(T.id).forEach(l=>{const n=lgTeams(l.id).length;if(n===1)out.push({t:`${l.name} has only one team`,tip:'It won’t get any games unless more teams register or you move this team to another division.'})});
  return out}

/* ----- scheduler -----
   Pools: snake draw. Pool games: round robin, plus crossover games for anyone short of the guarantee.
   Placement: greedy, earliest court-slot first. A team can play only after its last game ended plus the rest time,
   at most maxPerDay games a day, never before its requested start on day one, and teams that share a coach never overlap.
   Bracket games wait for the division's pool play (or the last day) and for both feeder games plus rest. */
function rankTeams(ts,gs){const R={};ts.forEach(t=>R[t.id]={t,w:0,l:0,pf:0,pa:0,gp:0,vs:{}});
  gs.forEach(g=>{if(g.stage==='playoff'||!done(g))return;const H=R[g.home],A=R[g.away];if(!H||!A)return;const r=result(g);H.gp++;A.gp++;
    const hv=H.vs[g.away]||={w:0,l:0,gp:0},av=A.vs[g.home]||={w:0,l:0,gp:0};hv.gp++;av.gp++;
    if(g.status==='final'){H.pf+=+g.hs||0;H.pa+=+g.as||0;A.pf+=+g.as||0;A.pa+=+g.hs||0}
    if(r&&!r.tie){R[r.winner].w++;R[r.loser].l++;R[r.winner].vs[r.loser].w++;R[r.loser].vs[r.winner].l++}});
  return Object.values(R).map(r=>({...r,pct:r.gp?r.w/r.gp:0,diff:r.pf-r.pa}))}
// Seeds: every pool winner, then every second-place team, and so on. A row is `tied` when no tiebreaker separated it.
function seedOrder2(ts,gs,rules,places){
  const rows=rankTeams(ts,gs),pools=[...new Set(ts.map(t=>t.pool||''))].sort();
  return advanceOrder(pools.map(p=>rankRows(rows.filter(r=>(r.t.pool||'')===p),rules)),rules,places);
}
// How many pool places count before the rest are ranked by record. Every place, unless the director chose otherwise.
function placesFor(T,L,teams=lgTeams(L.id)){
  const rules=rulesFor(T,L);
  return rules.bracket==='top2'||rules.advance?placesPerPool(rules,new Set(teams.map(t=>t.pool).filter(Boolean)).size):Infinity;
}
function seedFill(games,plans){
  const changes={};
  for(const {b,sl} of plans){
    const layout=shape(b),assigned=new Set();
    for(const game of games.filter(game=>bkey(game)===b.id)){
      const defaults=bracketSeedPositions(+game.round,+game.slot,layout),update={...defaults};
      for(const [side,key] of [['home','hSeed'],['away','aSeed']]){
        if(!defaults[key])continue;
        const seed=game[key]??defaults[key],team=sl[seed-1];
        if(!team||assigned.has(seed))throw new Error(`Check the seed positions in ${b.name} before continuing.`);
        update[key]=seed;update[side]=team.id;assigned.add(seed);
      }
      if(Object.keys(update).length)changes[game.id]={...game,...update};
    }
    if(assigned.size!==layout.n)throw new Error(`Open game times to create the missing slots in ${b.name}.`);
  }
  return changes;
}
// The team in every seed of a division, across its brackets. Open spots are undefined.
function bracketLineup(league,playoffs){
  return (league.brackets||[]).flatMap(b=>{
    const at={};
    playoffs.filter(game=>bkey(game)===b.id).forEach(game=>['home','away'].forEach(side=>{const seed=entrantSeed(game,side);if(seed&&game[side])at[seed]=game[side]}));
    return Array.from({length:+b.teams},(_,i)=>at[i+1]);
  });
}
const sameLineup=(lineup,seeding)=>!seeding.problem&&lineup.every((id,i)=>id===seeding.teams[i]?.id);
// Fills a tournament division's brackets from its final pool standings. `previous` is the seeding before this change:
// a lineup that doesn't match it was edited by the director, so it stays as they set it.
function autoSeed({league,event,teams,fixtures,incidents,previous}){
  const playoffs=fixtures.filter(game=>game.stage==='playoff');
  if(!league?.tour||!event||event.status==='complete'||league.noSeason||!league.brackets?.length||!playoffs.length)return {};
  const leagueTeams=Object.values(teams).filter(team=>team.league===league.id),seeding=leagueSeedOrder(league,leagueTeams,fixtures,event);
  if(seeding.problem)return {};
  const lineup=bracketLineup(league,playoffs);
  if(seeding.teams.length<lineup.length||sameLineup(lineup,seeding))return {};
  if(lineup.some(Boolean)&&!(previous&&sameLineup(lineup,previous)))return {};
  if(playoffs.some(withGameRecords(incidents)))return {};
  let at=0;
  const plan=league.brackets.map(b=>({b,sl:seeding.teams.slice(at,at+=+b.teams)}));
  try{
    const changes=seedFill(playoffs,plan);
    validatePlayoffPlacement(Object.fromEntries(fixtures.map(game=>[game.id,game])),changes,{[league.id]:league},teams,{[event.id]:event});
    return changes;
  }catch(problem){return {}} // The director gets a prompt to choose the teams instead.
}
// Covers pool play that finished before automatic seeding existed, and results that didn't come through the scorebook.
const seedAttempts=new Set();
async function seedReadyBrackets(T){
  await store.editMany('games',(games,{tours,leagues,teams,incidents})=>Object.assign({},...Object.values(leagues).filter(league=>league.tour===T.id).map(league=>{
    const fixtures=Object.values(games).filter(game=>game.league===league.id);
    return bracketLineup(league,fixtures.filter(game=>game.stage==='playoff')).some(Boolean)?{}:autoSeed({league,event:tours[T.id],teams,fixtures,incidents});
  })),['tours','leagues','teams','incidents']);
}
function seedWhenReady(T){
  const key=T.id+tGames(T.id).map(game=>game.status[0]).join('');
  if(seedAttempts.has(key))return;
  seedAttempts.add(key);
  setTimeout(()=>seedReadyBrackets(T).catch(()=>{}));
}
// Seeds a tournament's brackets. Starts from the pool standings (or the current lineup when redoing it), and the
// director can put any team in any seed, because tiebreakers differ between tournaments.
const ord=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]||'th');
function seedModal(T,only,redo=false){
  const ds=tDivs(T.id).filter(l=>(!only||l.id===only)&&bracketsOf(l.id).length&&poolsDone(l.id)&&(redo||!bSeeded(l.id)));
  if(!ds.length)return toast('No bracket is ready to seed. Pool play has to finish first.');
  const plan=ds.map(L=>{
    const games=lgGames(L.id),teams=lgTeams(L.id),brackets=bracketsOf(L.id);
    const played=new Set(games.filter(game=>game.stage!=='playoff'&&done(game)).flatMap(game=>[game.home,game.away]));
    const entrants=teams.filter(team=>played.has(team.id)),rules=tieOrder(T),seeded=seedOrder2(entrants,games,rules,placesFor(T,L)),size=brackets[0]?.teams||0,automatic=placesFor(T,L)>0&&rulesFor(T,L).bracket!=='all',wild=new Set(seeded.slice(0,size).filter(row=>automatic&&row.wild).map(row=>row.t.id)),standing=seeded.map(row=>row.t.id);
    const rows=rankTeams(entrants,games),level=new Set(seeded.filter(row=>row.tied).map(row=>row.t.id)),info={};
    [...new Set(entrants.map(t=>t.pool||''))].forEach(pool=>rankRows(rows.filter(r=>(r.t.pool||'')===pool),rules).forEach((r,i)=>{
      info[r.t.id]=`${pool?`Pool ${pool}, `:''}${ord(i+1)} · ${r.w}–${r.l} · ${r.diff>0?'+':''}${r.diff}${wild.has(r.t.id)?' · Wild card':''}${level.has(r.t.id)?' · Still tied, your call':''}`}));
    let order=standing;
    const playoffs=games.filter(game=>game.stage==='playoff'),fixed=new Set();
    if(redo){
      const now=bracketLineup(L,playoffs);
      if(now.every(id=>standing.includes(id))&&new Set(now).size===now.length)order=[...now,...standing.filter(id=>!now.includes(id))];
      // Teams stay put once their first bracket game has check-ins, an incident or a score.
      const locked=withGameRecords(S.incidents);
      playoffs.filter(locked).forEach(game=>['home','away'].forEach(side=>{if(entrantSeed(game,side)&&game[side])fixed.add(game[side])}));
    }
    return {L,games,teams,brackets,info,standing,fixed,order:[...order],size:brackets.reduce((sum,b)=>sum+(+b.teams||0),0),bs:[]};
  });
  if(plan.every(entry=>entry.order.slice(0,entry.size).every(id=>entry.fixed.has(id))))return toast('Every team has already started bracket play.');
  const short=plan.find(entry=>entry.order.length<entry.size);
  if(short)return toast(`${short.L.name} needs ${short.size} teams in its bracket. Only ${short.order.length} completed pool play.`);
  const plural=plan.length>1||plan[0].brackets.length>1?'s':'';
  const body=()=>plan.map((entry,p)=>{
    let at=0;
    const lists=entry.brackets.map(b=>{const from=at;at+=+b.teams;
      return `<div class="seed-list"><h4>${esc(b.name)}</h4>${entry.order.slice(from,at).map((id,i)=>`<label class="seed-row"><b><span class="vh">Seed </span>${from+i+1}</b><span><select data-seed-at="${p}:${from+i}"${entry.fixed.has(id)?' disabled':''}>${entry.standing.filter(t=>t===id||!entry.fixed.has(t)).map(t=>`<option value="${esc(t)}"${t===id?' selected':''}>${esc(tName(t))}</option>`).join('')}</select><small>${esc(entry.info[id])}${entry.fixed.has(id)?' · Already playing':''}</small></span></label>`).join('')}</div>`}).join('');
    const out=entry.order.slice(entry.size);
    return `<section class="seed-division">${plan.length>1?`<h3>${esc(entry.L.name)}</h3>`:''}<div class="seed-lists">${lists}</div>${out.length?`<p class="muted"><b>Not in the bracket:</b> ${out.map(id=>`${esc(tName(id))} (${esc(entry.info[id])})`).join(', ')}</p>`:''}</section>`;
  }).join('');
  const sh=modal(`<div class="row sp"><h3 style="margin:0">${redo?'Edit bracket teams':`Seed the bracket${plural}`} ${infoTip((plan.length>1?'Each division follows its own seeding choice.':seedOrderText(rulesFor(T,plan[0].L)))+' Ties go to '+tieText(T)+'. Change any seed here if you need to.','How seeding works')}</h3><button class="ghost sm" type="button" data-seed-reset>Use standings order</button></div>
    <p class="muted">Choose a team for any seed. The two teams swap places.${plan.some(entry=>entry.fixed.size)?' Teams that have started bracket play can’t move.':''}</p>
    <div data-seed-body>${body()}</div>
    <p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button><button class="pri" id="ok">${redo?'Save teams':`Seed bracket${plural}`}</button></div>`);
  const holder=sh.querySelector('[data-seed-body]'),reset=sh.querySelector('[data-seed-reset]');
  const sync=()=>{
    plan.forEach(entry=>{let at=0;entry.bs.splice(0,entry.bs.length,...entry.brackets.map(b=>{const sl=entry.order.slice(at,at+(+b.teams)).map(id=>S.teams[id]);at+=+b.teams;return {b,sl}}))});
    reset.hidden=plan.some(entry=>entry.fixed.size)||plan.every(entry=>entry.order.every((id,i)=>id===entry.standing[i]));
  };
  holder.onchange=e=>{
    const spot=e.target.dataset.seedAt;if(!spot)return;
    const [p,i]=spot.split(':').map(Number),order=plan[p].order,from=order.indexOf(e.target.value);
    [order[i],order[from]]=[order[from],order[i]];
    holder.innerHTML=body();sync();holder.querySelector(`[data-seed-at="${spot}"]`).focus({preventScroll:true});
    announce(`${tName(order[i])} is now seed ${i+1}.`);
  };
  reset.onclick=()=>{plan.forEach(entry=>{entry.order=[...entry.standing]});holder.innerHTML=body();sync();holder.querySelector('select').focus({preventScroll:true})};
  sync();
  saveSeedPreview(sh,plan,()=>{ctx.tt='divs';render();});
}
function saveSeedPreview(sheet,plan,afterSave){
  const save=sheet.querySelector('#ok');
  save.onclick=async()=>{
    save.disabled=true;
    try{
      await store.editCollections(['games','leagues','teams','incidents','tours'],({games,leagues,teams,incidents,tours})=>{
        const gameChanges={},leagueChanges={};
        const locked=withGameRecords(incidents);
        for(const entry of plan){
          const {L,bs}=entry,division=leagues[L.id];
          const currentGames=Object.values(games).filter(game=>game.league===L.id);
          const currentTeams=Object.values(teams).filter(team=>team.league===L.id);
          const playoffGames=currentGames.filter(game=>game.stage==='playoff');
          if(division?.status==='complete'||tours[division?.tour]?.status==='complete')throw new Error('Results are locked. Reopen the competition before seeding.');
          if(!division||!sameScheduleRecords([L],[division],['brackets','minSport','noSeason'])||
            !sameScheduleRecords(entry.games,currentGames,['status','home','away','when','location','hs','as','forfeit','spH','spA','stage','bracket','round','slot','hSeed','aSeed','hBye','aBye'])||
            !sameScheduleRecords(entry.teams,currentTeams,['name','pool'])){
            throw new Error('Teams or results changed. Open the bracket again to review the latest seeds.');
          }
          const filled=Object.values(seedFill(playoffGames,bs)).filter(game=>['home','away','hSeed','aSeed'].some(field=>(game[field]??null)!==(games[game.id][field]??null)));
          if(filled.some(game=>locked(games[game.id])))throw new Error(bracketLineupLocked);
          Object.assign(gameChanges,Object.fromEntries(filled.map(game=>[game.id,game])));
          leagueChanges[L.id]={...division,status:'playoffs'};
        }
        validatePlayoffPlacement(games,gameChanges,leagues,teams,tours);
        return {games:gameChanges,leagues:leagueChanges};
      });
      if(!sheet.isConnected){toast('Bracket teams saved.');return;}
      closeM();afterSave?.();render();
      const heading=$(`[data-bracket-title="${CSS.escape(plan[0].L.id)}"]`);
      if(heading){
        heading.focus({preventScroll:true});
        // The heading alone may be at the fold while the first matchup is still out of view.
        const card=heading.closest('.card').getBoundingClientRect();
        const inset=$('.top').getBoundingClientRect().bottom+12;
        if(card.top<inset||card.bottom>innerHeight)scrollBy(0,card.top-inset);
        announce('Bracket teams saved.');
      }else toast('Bracket teams saved.');
    }catch(error){
      if(sheet.isConnected){sheet.querySelector('#ferr').textContent=errMsg(error);save.disabled=false;}
      else toast(errMsg(error));
    }
  };
}
function slotCount(T){const gl=+T.gameLen||50,step=gl+(+T.buffer||0),c=courtsOf(T).length;return tDates(T.start,T.end).reduce((n,d)=>{const dy=(T.days||[]).find(x=>x.date===d)||{start:'08:00',end:'20:00'},span=toMin(dy.end)-toMin(dy.start);return n+(span>=gl?Math.floor((span-gl)/step)+1:0)*c},0)}
function tournamentCapacity(event,divisions,teams=[]){
  const counts=new Map();
  for(const team of teams)counts.set(team.league,(counts.get(team.league)||0)+1);
  const needed=divisions.reduce((sum,division)=>sum+estGames(rulesFor(event,division),Math.max(2,+division.maxTeams||0,counts.get(division.id)||0),division.poolSize),0);
  const slots=slotCount(event);
  return {needed,slots,over:needed>slots};
}
// Runs the real scheduler on a full field (every division at its team limit) to see whether every game gets a court and time.
// Unlike the slot estimate, it accounts for bracket rounds waiting on earlier games and team rest.
function scheduleFit(event,divisions,teams=[]){
  const field=[];
  divisions.forEach(d=>{const own=teams.filter(t=>t.league===d.id);field.push(...own);for(let i=own.length;i<(+d.maxTeams||0);i++)field.push({id:`fit-${d.id}-${i}`,league:d.id,name:`Team ${i+1}`})});
  try{
    const P=planTour(event,divisions,field);
    const needed=P.games.length,placed=P.games.filter(g=>g.when&&g.location).length;
    return {teams:field.length,needed,slots:P.slots,placed,short:needed-placed,over:needed>placed};
  }catch(e){const c=tournamentCapacity(event,divisions,teams);return {teams:field.length,needed:c.needed,slots:c.slots,placed:Math.min(c.needed,c.slots),short:Math.max(0,c.needed-c.slots),over:c.over}}
}
// Info bubble: an (i) button next to a heading. Hover, focus or tap shows the details, so screens stay short.
// Use it for explanations and how-to text; keep the key fact itself on screen.
const infoTip=(text,label='More info')=>`<span class="info-tip"><button type="button" class="info-tip-btn" aria-label="${esc(label)}" aria-expanded="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.01"/></svg></button><span class="info-tip-body" role="tooltip">${text}</span></span>`;
// Numbers shown to directors always add up: games needed − game times you can use = games short.
// "Usable" means a court slot a game can actually be placed in; some slots come too early or too late for bracket games.
const fitStats=f=>`<div class="fit-stats"><span><b>${f.needed}</b> games needed</span><span><b>${f.placed}</b> game times available</span><span class="short"><b>${f.short}</b> short</span></div>`;
const fitLine=f=>`A full field of ${pl1(f.teams,'team')} needs ${pl1(f.needed,'game')}, but your courts, hours and rules only have room for ${f.placed}.`;
const fitWhy=f=>{const unusable=f.slots-f.placed;
  return unusable>0
    ?`You have ${pl1(f.slots,'court slot')}, but ${unusable===1?'1 comes':unusable+' come'} too early or too late to use. Bracket games have to wait until the earlier round is done and teams have rested, so they can’t go in those slots.`
    :`You have ${pl1(f.slots,'court slot')}, and every one is used.`};
const fitFix='Add hours or another day, shorten the time per game or rest, or lower the team limits.';
function courtCapacitySummary({needed,slots}){
  return `${needed.toLocaleString()} estimated ${needed===1?'game':'games'} · ${slots} court ${slots===1?'slot':'slots'}`;
}
// Games against other pools, for teams whose own pool doesn't give them enough. Tries a few pairings and keeps the
// one with the fewest games, so nobody gets a game they don't need. `met` holds pairs that already play each other.
function extraGames(teams,pools,played,met,target){
  const key=(a,b)=>a<b?a+'|'+b:b+'|'+a,owes=(count,id)=>Math.max(0,target-count[id]);
  const owedBy=count=>{const owed={};teams.forEach(t=>owed[pools[t.id]]=(owed[pools[t.id]]||0)+owes(count,t.id));return owed};
  const start=Object.values(owedBy(played)),fewest=Math.max(Math.ceil(start.reduce((sum,n)=>sum+n,0)/2),...start);
  let best=null;
  for(let attempt=0;attempt<60&&(!best||best.length>fewest);attempt++){
    const count={...played},seen=new Set(met),games=[];
    for(let guard=0;guard<300;guard++){
      // Shuffle every time, so equal choices don't fall into the same dead end on each attempt.
      const owed=owedBy(count),order=[...teams].sort(()=>Math.random()-.5),first=order.filter(t=>owes(count,t.id)).sort((a,b)=>owed[pools[b.id]]-owed[pools[a.id]]||count[a.id]-count[b.id])[0];
      if(!first)break;
      const other=order.filter(t=>t.id!==first.id&&!seen.has(key(first.id,t.id))).sort((a,b)=>(count[a.id]>=target)-(count[b.id]>=target)
        ||(pools[a.id]===pools[first.id])-(pools[b.id]===pools[first.id])||owed[pools[b.id]]-owed[pools[a.id]]||count[a.id]-count[b.id])[0];
      games.push([first.id,other.id]);count[first.id]++;count[other.id]++;seen.add(key(first.id,other.id));
    }
    if(!best||games.length<best.length)best=games;
  }
  return best;
}
function planTour(T,divs,teams,o={}){
  const gl=+T.gameLen||50,step=gl+(+T.buffer||0),rest=+T.minRest||0,mpd=+T.maxPerDay||3,dates=tDates(T.start,T.end),warn=[],slots=[];
  dates.forEach((d,di)=>{const dy=(T.days||[]).find(x=>x.date===d)||{start:'08:00',end:'20:00'},e=toMin(dy.end);courtsOf(T).forEach((ct,ci)=>{for(let m=toMin(dy.start);m+gl<=e;m+=step)slots.push({di,d,m,t:di*1440+m,loc:ct.key,ci})})});
  const reserved=o.reserved||reservations(S.tours,Object.values(S.games),S.teams);
  const unavailable=(s,...ids)=>reserved(T,`${s.d}T${fromMin(s.m)}`,s.loc,...ids);
  const seeds={},straight=L=>rulesFor(T,L).bracket==='only';
  slots.sort((a,b)=>a.t-b.t||a.ci-b.ci);
  for(let i=slots.length-1;i>=0;i--)if(unavailable(slots[i]))slots.splice(i,1);
  const pools={},brk={},items=[],tm={},key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
  divs.forEach((L,dx)=>{const ts=teams.filter(t=>t.league===L.id);brk[L.id]=[];if(ts.length<2){if(ts.length)warn.push(`${L.name} has one team, so it has no games.`);ts.forEach(t=>pools[t.id]='A');return}
    const rules=rulesFor(T,L),gu=poolTarget(rules);
    if(straight(L)){
      seeds[L.id]=ts.map(t=>t.id);
      ts.forEach(t=>pools[t.id]='');
      brk[L.id]=bracketDefs(rules,ts.length,0);
      return;
    }
    const target=Math.min(gu,ts.length-1);
    if(target<gu)warn.push(`${L.name} can schedule ${target} pool game${target===1?'':'s'} per team with ${ts.length} teams. The target is ${gu}.`);
    const np=poolCount(ts.length,L.poolSize),P=Array.from({length:np},(_,i)=>String.fromCharCode(65+i));
    const placed=t=>t.pool&&P.includes(t.pool);
    if(!o.redraw&&ts.some(placed)){
      // Keep pools the director set; put everyone else in whichever pool is smallest.
      const size=Object.fromEntries(P.map(p=>[p,0]));
      ts.filter(placed).forEach(t=>{pools[t.id]=t.pool;size[t.pool]++});
      [...ts.filter(t=>!placed(t))].sort(()=>Math.random()-.5).forEach(t=>{const p=P.reduce((a,b)=>size[b]<size[a]?b:a);pools[t.id]=p;size[p]++});
    }else{const sh=[...ts].sort(()=>Math.random()-.5);sh.forEach((t,i)=>{const r=Math.floor(i/np),k=i%np;pools[t.id]=P[r%2?np-1-k:k]})}
    if(includesBracket(rules)){
      const groups=P.map(p=>ts.filter(t=>pools[t.id]===p).map(t=>t.id));
      const draws=groups.every(g=>g.length>target)?groups:[groups.flat()];
      for(const draw of draws)for(const [h,a] of targetPairs(draw,target)){
        const cross=pools[h]!==pools[a];
        items.push({L,dx,pool:cross?'X':pools[h],cross,h,a,r:0});
      }
      brk[L.id]=bracketDefs(rules,ts.length,np);
      return;
    }
    const cnt={},met=new Set();ts.forEach(t=>cnt[t.id]=0);let maxR=0;
    P.forEach(p=>rr(ts.filter(t=>pools[t.id]===p).map(t=>t.id)).forEach((pr,r)=>{maxR=Math.max(maxR,r+1);pr.forEach(([h,a])=>{items.push({L,dx,pool:p,h,a,r});cnt[h]++;cnt[a]++;met.add(key(h,a))})}));
    extraGames(ts,pools,cnt,met,target).forEach(([x,y])=>items.push({L,dx,pool:pools[x]===pools[y]?pools[x]:'X',cross:true,h:x,a:y,r:maxR}));
    brk[L.id]=bracketDefs(rules,ts.length,np)});
  const grp={},cEnd={},tEnd={},perDay={},nb={};teams.forEach(t=>{grp[t.id]=coachKey(t);tEnd[t.id]=-1e9;perDay[t.id]={};nb[t.id]=t.notBefore?toMin(t.notBefore):0});
  const ok=(id,s)=>tEnd[id]+rest<=s.t&&(perDay[id][s.di]||0)<mpd&&!(s.di===0&&s.m<nb[id])&&(cEnd[grp[id]]??-1e9)<=s.t;
  const used=new Set(),out=[],ends={};let pi=items.sort((a,b)=>a.r-b.r||a.dx-b.dx||a.pool.localeCompare(b.pool));
  const doc=(g,s)=>({...blankGame(g.L.id,g.h,g.a,s?{when:`${s.d}T${fromMin(s.m)}`,location:s.loc}:{when:'',location:''}),stage:'pool',pool:g.pool,tour:T.id,...(g.cross?{cross:true}:{})});
  const lastDay=Math.max(0,dates.length-1),lastStart=lastDay*1440+toMin(((T.days||[]).find(x=>x.date===dates[lastDay])||{start:'08:00'}).start);
  const bEnd={};let bMiss=0,incompletePools=new Set();
  const placeBrackets=wanted=>{const bdocs=[];divs.forEach((L,dx)=>wanted(L)&&brk[L.id].forEach((b,bi)=>bracketDocs(L.id,b,()=>({when:'',location:''})).forEach(d=>bdocs.push({d:{...d,tour:T.id},L,dx,bi}))));
  bdocs.sort((a,b)=>a.d.round-b.d.round||a.dx-b.dx||a.bi-b.bi||a.d.slot-b.d.slot);
  bdocs.forEach(({d,L})=>{
    const only=straight(L);
    if(only){
      d.home=seeds[L.id][d.hSeed-1]||null;
      d.away=seeds[L.id][d.aSeed-1]||null;
    }
    const entrants=[d.home,d.away].filter(Boolean),feeders=[];
    let e=only?0:(ends[L.id]??0)+rest;if(!only&&T.bracketStart==='last'&&lastDay>0)e=Math.max(e,lastStart);
    let blocked=incompletePools.has(L.id);
    if(d.round>1)[2*d.slot,2*d.slot+1].forEach(i=>{
      const f=bEnd[L.id+d.bracket+(d.round-1)+'_'+i];
      if(f===null)blocked=true;
      else if(f!==undefined){e=Math.max(e,f.end+rest);feeders.push(f)}
    });
    const key=L.id+d.bracket+d.round+'_'+d.slot;
    const depth=s=>1+Math.max(0,...feeders.map(f=>f.day===s.di?f.depth:0));
    const si=blocked?-1:slots.findIndex((s,i)=>!used.has(i)&&s.t>=e&&(!only||depth(s)<=mpd)
      &&entrants.every(id=>ok(id,s))&&!unavailable(s,...entrants));
    if(si<0){bMiss++;bEnd[key]=null;out.push(d);return;}
    const s=slots[si];used.add(si);d.when=`${s.d}T${fromMin(s.m)}`;d.location=s.loc;bEnd[key]={end:s.t+gl,day:s.di,depth:depth(s)};
    entrants.forEach(id=>cEnd[grp[id]]=s.t+gl);
    out.push(d);
  });};
  // A straight bracket can only be played in round order, so it picks its times before pool games fill in around it.
  placeBrackets(straight);
  slots.forEach((s,si)=>{if(!pi.length||used.has(si))return;const k=pi.findIndex(g=>ok(g.h,s)&&ok(g.a,s)&&!unavailable(s,g.h,g.a));if(k<0)return;const g=pi.splice(k,1)[0];used.add(si);
    [g.h,g.a].forEach(id=>{tEnd[id]=s.t+gl;perDay[id][s.di]=(perDay[id][s.di]||0)+1;cEnd[grp[id]]=s.t+gl});ends[g.L.id]=Math.max(ends[g.L.id]||0,s.t+gl);out.push(doc(g,s))});
  if(pi.length){warn.push(`${pi.length} pool game${pi.length>1?'s still need':' still needs'} a time. Add courts or hours, or lower the rest time.`);pi.forEach(g=>out.push(doc(g,null)))}
  incompletePools=new Set(pi.map(game=>game.L.id));
  placeBrackets(L=>!straight(L));
  if(bMiss)warn.push(`${bMiss} bracket game${bMiss>1?'s still need':' still needs'} a time. Check court hours, rest and earlier rounds.`);
  return{games:out,pools,brk,warn,slots:slots.length,used:used.size}}

/* ----- views ----- */
const canPurchase=()=>role()==='player'&&!guestPreview();
const canBuyAs=(demo,tournament)=>['guest','coach','parent'].includes(demo.role)&&
  (canSeeTournamentStats(demo,tournament)||localGuestEvent(demo,tournament));
const canStartPurchase=tournament=>guestPreview()||
  (account?canPurchase()&&canBuyAs(account,tournament):store.hasPublishedTournament(tournament));

function previewDone(title,...lines){
  modal(`<h3>${esc(title)}</h3>
    <p><b>Preview only. Nothing was saved.</b></p>
    ${lines.map(line=>`<p>${esc(line)}</p>`).join('')}
    <div class="row end"><button class="pri" type="button" data-act="close">Done</button></div>`);
}
function purchaseButton(T,intent,label,title='',secondary=false){
  const action=intent==='ticket'?'tBuy':'tRegister';
  return `<button type="button" class="${title?'btn sm':secondary?'btn':'pri'}" data-act="${action}" data-id="${esc(T.id)}"${title?` aria-describedby="${title}"`:''}>${icon(intent==='ticket'?'ticket':'people')}${label}</button>`;
}
function eventPreview(T,registration,live,upcoming){
  if(live){
    return `<div class="event-preview">${courtAgenda([live],'',{list:true})}</div>`;
  }
  // Once teams are set, the next game on the schedule fills the card.
  const next=()=>upcoming?`<div class="event-preview event-next"><b>${tGames(T.id).some(done)?'Next game':'First game'}</b>${courtAgenda([upcoming],'',{list:true,day:T.end>T.start})}</div>`:'';
  if(!['open','full'].includes(registration))return next();
  const divisions=tDivs(T.id);
  if(!divisions.length||divisions.some(d=>!+d.maxTeams))return next();
  const remaining=divisions.reduce((n,d)=>n+spotsLeft(d),0);
  // Each division and how full it is, so coaches can see where there's room.
  const total=divisions.reduce((n,d)=>n+ +d.maxTeams,0);
  const rows=divisions.map(d=>{const filled=+d.maxTeams-spotsLeft(d);return `<small class="capacity-division"><b>${esc(d.name)}</b> ${filled} of ${esc(d.maxTeams)} spots filled${spotsLeft(d)?'':' · Full'}</small>`}).join('');
  return `<div class="event-preview capacity-preview">
    <strong>${remaining}</strong><span>${remaining===1?'spot':'spots'} left${rows}</span><i class="spots" style="--full:${(total-remaining)/total}" aria-hidden="true"></i>
  </div>`;
}
function registrationQuote(T){
  const price=+T.fee ? `${money(T.fee)} per team` : 'Free team registration';
  return T.regClose ? `${price} · Register by ${esc(fmtDate(T.regClose))}` : price;
}
// While teams are still signing up, show the size of the field ("Up to 8 teams") rather than how many have joined so far.
function fieldSize(T,reg,divisions,teams){
  const cap=tCap(T),capped=divisions&&tDivs(T.id).every(d=>+d.maxTeams);
  if(capped&&['open','full'].includes(reg))return `Up to ${cap} teams`;
  return `${pl1(divisions,'division')} · ${pl1(teams,'team')}`;
}
function tourCard(T){const ts=tTeams(T.id),n=tNext(T),A=role()==='admin',reg=tournamentRegistration(T),mine=ts.filter(mineT),title=`tournament-${esc(T.id)}`,divisions=tDivs(T.id).length;
  const canStart=canStartPurchase(T.id),selling=canStart&&tixOn(T),available=selling&&tixLeft(T)>0;
  const viewLabel=A?'Open tournament':tournamentHasSchedule(T.id)?'View schedule':'View event';
  const registration=reg==='open'?registrationQuote(T):'';
  const admissions=selling?(available?ticketQuote(T):'Admission sold out'):'';
  // Nothing has been played and the first day is still ahead.
  const unplayed=T.start>today()&&tGames(T.id).length>0&&!tGames(T.id).some(g=>done(g)||g.status==='live');
  const phase=tStage(T),status=reg==='open'?'Registration open':reg==='full'?'Registration full':phase==='complete'&&T.status!=='complete'?'Results final':phase==='registration'?'Registration closed':unplayed?'Schedule ready':TST[phase];
  const next=unplayed&&status==='Schedule ready'?pl1(tGames(T.id).length,'game'):n.t===status?'':n.t.startsWith(status+' · ')?n.t.slice(status.length+3):n.t;
  const detail=A?esc(next):mine.length?`Your team${mine.length>1?'s':''} <b>${mine.map(team=>esc(team.name)).join(', ')}</b>`:registration||admissions;
  const live=tGames(T.id).find(g=>g.status==='live'&&gameDay.canOpen(g));
  const upcoming=tGames(T.id).filter(g=>g.when>=nowS()&&!done(g)&&g.status!=='live').sort((a,b)=>a.when.localeCompare(b.when))[0];
  const venue=T.venues?.length>1?T.venues.length+' venues':T.venues?.[0]?.name||T.city||'Venue TBD';
  const register=canStart&&reg==='open';
  return `<article class="card tcard" aria-labelledby="${title}">
    <div class="event-cover">${eventArt(T)}
      <div class="event-date">${esc(tRange(T))}${T.sample?'<small>Demo</small>':''}</div>
      <h2 id="${title}">${esc(T.name)}</h2>
      <p>${esc(venue)}</p>
    </div>
    <div class="event-entry">
      <div class="event-name"><strong>${status}</strong><span>${fieldSize(T,reg,divisions,ts.length)}</span></div>
      ${eventPreview(T,reg,live,upcoming)}
      ${detail?`<p class="event-details">${detail}</p>`:''}
      <div class="event-actions">
        ${register?purchaseButton(T,'entry','Register a team',title):''}
        <button class="${A||register?'btn':'pri'} sm" data-act="tOpen" data-id="${esc(T.id)}" aria-describedby="${title}">${viewLabel}</button>
        ${available?purchaseButton(T,'ticket','Buy tickets',title):''}
      </div>
    </div>
  </article>`;
}

function directory(events){
  const options=[
    ['all','All',events],
    ['live',showingSavedSchedule()?'Saved':'Live',events.filter(t=>tGames(t.id).some(g=>g.status==='live'))],
    ['open','Registration open',events.filter(t=>tournamentRegistration(t)==='open')],
    ['past','Completed',events.filter(t=>tStage(t)==='complete')],
  ].filter(([key,,list])=>key==='all'||list.length>0&&list.length<events.length);
  const [key,,visible]=options.find(([id])=>id===ctx.eventFilter)||options[0];
  // With only a few events, they are all in view already.
  const filters=options.length>1&&events.length>3?`<div class="seg division-filter" role="group" aria-label="Filter tournaments">
    ${options.map(([id,label,list])=>`<button type="button" data-act="tFilterEvents" data-id="${id}" aria-pressed="${key===id}">${label} <span>${list.length}</span></button>`).join('')}
  </div>`:'';
  return `${filters}<div class="tour-index" data-tour-index="events">${visible.map(tourCard).join('')}</div>`;
}
/* ---------- Following a team ---------- */
const followStore=followingStore(()=>localStorage);
const canFollow=()=>role()==='player'&&!leagueSpace();
const following=()=>canFollow()?followStore.read(me).filter(({team})=>S.teams[team]&&tournamentVisible(S.tours[S.teams[team].tour])):[];
const followsTeam=id=>following().some(item=>item.team===id);
// A parent's own players: linked to their account, or on a team whose coach said yes.
const kidIds=()=>[...new Set([...account?.children||[],...account&&!account.real?myPlayers().filter(item=>item.status==='in'&&item.playerId).map(item=>item.playerId):[]])];
// A parent who has no team yet sees what a visitor sees, with Find your team as the main button.
const newParent=()=>account?.role==='parent'&&!account.real&&canFollow()&&!hosted&&!guestPreview()&&!following().length&&!myPlayers().length&&!account.children?.length;
const seesDemo=()=>!hosted&&!leagueSpace()&&(!account||newParent());
// The demo's players are made up, so everyone can read their names in it.
let inDemo=false;
const withNames=work=>{const was=inDemo;inDemo=true;try{return work()}finally{inDemo=was}};
// Coaches see full names on their own team, and so do parents once the coach says yes. Anyone can follow a team without
// being asked who they are, so followers see jersey numbers, like on every other team. Directors and staff see every name.
hideNames(id=>{
  const team=S.teams[id];
  if(inDemo&&S.tours[team?.tour]?.sample)return false;
  // Demo players are made up, so a visitor can read their names.
  if(!account&&!hosted&&S.tours[team?.tour]?.sample)return false;
  if(!team?.tour||role()!=='player'||mineT(team))return false;
  const kids=kidIds();
  return !(team.roster||[]).some(player=>kids.includes(player.playerId));
});
const isBasketballEvent=T=>/^basketball$/i.test(S.sports[T.sport]?.name?.trim());
const canPickPlayer=T=>isBasketballEvent(T)&&canSeeTournamentStats(gameDayAccount(),T.id);
// Everyone's crest in a row. One tap follows a team, and a long list ends in a search.
function followPrompt(tour=''){
  const events=arr('tours').filter(T=>tournamentVisible(T)&&T.status!=='complete'&&!eventEnded(T)&&(!tour||T.id===tour));
  const teams=events.flatMap(T=>tTeams(T.id)).sort((a,b)=>a.name.localeCompare(b.name)),shown=teams.slice(0,teams.length>12?11:12);
  if(!teams.length)return '';
  return `<section class="follow-prompt" aria-labelledby="follow-title"><div><h2 id="follow-title">Follow your team</h2><p>Their games come first.</p></div>
    <ul>${shown.map(team=>`<li><button type="button" data-act="followPick" data-id="${esc(team.id)}" aria-label="Follow ${esc(team.name)}">${crest(team.id,team.name)}<span>${esc(team.name)}</span></button></li>`).join('')}
    ${teams.length>shown.length?`<li><button type="button" data-act="followFind" data-id="${esc(tour)}"><i>${icon('people')}</i><span>All teams</span></button></li>`:''}</ul></section>`;
}
function followingCard(){
  const list=following();
  if(!list.length)return '';
  return block('Following',`<ul class="follow-card">${list.map(({team:id})=>{
    const team=S.teams[id],T=S.tours[team.tour],rows=rankTeams(lgTeams(team.league),lgGames(team.league)),record=rows.find(row=>row.t.id===id);
    return `<li style="${matchColors(id,id)}"><button type="button" class="team-tile" data-act="tTeam" data-id="${esc(id)}" aria-label="Open ${esc(team.name)}">
      ${crest(id,team.name)}<span><b>${esc(team.name)}</b><small>${esc([record?.gp?`${record.w}–${record.l}`:'',S.leagues[team.league]?.name,T.name].filter(Boolean).join(' · '))}</small></span>${goIcon()}</button></li>`}).join('')}</ul>`,`<button type="button" class="ghost see-all" data-act="followFind">Add a team${icon('plus')}</button>`);
}
// Every team this person could follow, by tournament. Choosing one opens its page, where they can pick their player.
function followDialog(tour){
  const all=arr('tours').filter(T=>tournamentVisible(T)&&tTeams(T.id).length),open=all.filter(T=>T.status!=='complete'&&!eventEnded(T));
  const events=tour?all.filter(T=>T.id===tour):open.length?open:all;
  const sh=modal(`<div class="row sp"><h3 style="margin:0">Find your team</h3><button class="ghost sm" type="button" data-act="close">Close</button></div>
    ${events.length?'<label class="vh" for="follow-query">Team name</label><input id="follow-query" type="search" placeholder="Team name" autocomplete="off">':''}
    <div class="follow-list">${events.map(T=>`<section><h4>${esc(T.name)}</h4><ul class="rows">${tTeams(T.id).sort((a,b)=>a.name.localeCompare(b.name)).map(team=>`<li data-search="${esc(gameDayModule.searchText([team.name,team.club,S.leagues[team.league]?.name].filter(Boolean).join(' ')))}">
      <button type="button" class="row-open" data-act="followPick" data-id="${esc(team.id)}" aria-label="${followsTeam(team.id)?'Open':'Follow'} ${esc(team.name)}"></button>${crest(team.id,team.name)}<span><span class="who-name">${esc(team.name)}</span><span class="sub-line">${esc(S.leagues[team.league]?.name||'')}</span></span><span class="row-end">${followsTeam(team.id)?`<span class="muted">Following</span>`:goIcon()}</span></li>`).join('')}</ul></section>`).join('')}</div>
    <p class="muted follow-none" role="status"${events.length?' hidden':''}>${events.length?'No teams match that name.':'Teams show up here once a tournament is published.'}</p>
    ${account?.real||hosted?'':'<div class="follow-missing"><span>Can’t find your team?</span><button type="button" class="ghost" data-act="coachInvite">Invite the coach</button></div>'}`);
  sh.classList.add('follow-dialog');
  const input=sh.querySelector('#follow-query');
  input?.addEventListener('input',()=>{
    const terms=gameDayModule.searchTerms(input.value);
    sh.querySelectorAll('[data-search]').forEach(row=>{row.hidden=!gameDayModule.matchesSearch(row.dataset.search,terms)});
    sh.querySelectorAll('.follow-list > section').forEach(section=>{section.hidden=!section.querySelector('[data-search]:not([hidden])')});
    sh.querySelector('.follow-none').hidden=Boolean(sh.querySelector('[data-search]:not([hidden])'));
  });
}
/* ---------- Home and Games for tournaments ---------- */
// Every game with two teams that this person may see. Bracket places nobody has earned yet stay on the tournament's own schedule.
const eventGames=()=>arr('games').filter(g=>g.tour&&g.home&&g.away&&!S.tours[g.tour]?.archive&&(gameDay.canOpen(g)||tournamentVisible(S.tours[g.tour]))).sort(byWhen);
const seeAll=(id,label)=>`<button type="button" class="ghost see-all" data-act="tab" data-id="${id}">${label}${icon('right')}</button>`;
const keepsScore=game=>offish()&&gameDay.canOpen(game)&&S.tours[game.tour]?.status!=='complete';
/* The one game that matters most right now, with one button. */
function leadGame(game,ours,{top='',below=''}={}){
  const live=game.status==='live',over=done(game),saved=showingSavedSchedule(),winner=over?result(game)?.winner:'';
  const mine=ours&&followedTeams(game.tour).find(team=>[game.home,game.away].includes(team.id)),named=mine&&canFollow()?`${esc(mine.name)}: `:'';
  const title=named+(live?(saved?'In progress when last saved':named&&hosted?'playing now':liveScheduleLabel()):over?(named?'latest result':'Latest result'):named?'next game':ours?'Your next game':'Next game');
  const label=live&&keepsScore(game)?'Keep score':live?'Follow the game':'Open game';
  const points=game.status==='forfeit'?[game.home,game.away].map(id=>game.forfeit===id?'FF':'–'):live||over?[game.hs??0,game.as??0]:null;
  const lost=winner?[game.home,game.away].find(id=>id!==winner):'',open=gameDay.canOpen(game),{when,day}=stageWhen(game);
  const chip=live?game.scoring?periodLabel(scoringState(game).period):'Live':game.status==='forfeit'?'Forfeit':over?'Final':'';
  const button=open?`<button type="button" class="pri lead-main" data-act="gdOpen" data-id="${esc(game.id)}">${label}</button>`:'';
  // The court shows the shots this person may see. The newest one flies again if the cameras tracked it.
  const shots=open?shotsOf(game):[],latest=[...shots].reverse().find(event=>event.trace?.length>1),[home,away]=[tName(game.home),tName(game.away)];
  const floor=arena({kind:'full',shots,latest,court:shots.findLast?.(event=>event.court)?.court||homeCourt,teams:{home,away},name:`${shots.length?`${pl1(shots.length,'shot')} so far. `:''}${home} vs ${away}`,
    describe:event=>`${event.side==='away'?away:home}, ${event.made?'made':'missed'}`}).replace('<svg',`<svg data-shot="${esc(latest?.id||'')}" preserveAspectRatio="xMidYMid meet"`);
  const row=(id,i)=>`<li class="tile-team${lost===id?' lost':''}">${crest(id,tName(id))}<b>${esc(tName(id))}</b>${points?`<strong data-score="${i?'away':'home'}" role="group" aria-label="${esc(tName(id))} score">${esc(points[i])}</strong>`:''}</li>`;
  const detail=[S.tours[game.tour]?.name,courtText(game),over?fmtWhen(game.when):''].filter(Boolean).map(esc).join(' · ');
  const pitch=!account&&!hosted&&!named;
  const words=pitch?`<div><h2 id="home-hero-title">Every shot,<br>tracked.</h2><p>AI cameras at the hoop turn every game into live scores, shot maps and stats.</p></div>
      <div class="home-hero-actions">${button.replace(label,live?'Watch the live game':label)}<button type="button" class="btn" data-act="tab" data-id="play">Shoot around</button></div>`
    :`<div>${top}<h2 id="home-hero-title" class="home-hero-state">${live&&!saved?'<i class="live-dot"></i>':''}${esc(title)}${chip&&(live||game.status==='forfeit')?`<span>${esc(chip)}</span>`:''}</h2>
      <ol class="home-hero-teams">${row(game.home,0)}${row(game.away,1)}</ol>
      <p>${points?'':`<b>${esc([day,when].filter(Boolean).join(', '))}</b>`}${detail}</p></div>${button?`<div class="home-hero-actions">${button}</div>`:''}`;
  return `<section class="home-hero lead-game${live&&!saved?' live':''}${pitch?' pitch':''}" aria-labelledby="home-hero-title"><div class="home-hero-in"><div class="home-court">${floor}</div>
    <div class="home-hero-text">${words}</div>${pitch?`<div class="home-hero-chip"><b>${esc(title)}</b>${courtAgenda([game],'',{day:true,list:true})}</div>`:''}</div>${below}</section>`;
}
const shotsOf=game=>(game.scoring?.events||[]).filter(event=>event.type==='shot'&&event.spot&&!event.voided);
// Once for each new shot, never again on a redraw.
let flown='';
function flyHomeShot(){
  const svg=$('.home-court svg[data-shot]'),id=svg?.dataset.shot;
  if(!id||id===flown)return;
  flown=id;
  const game=arr('games').find(item=>item.scoring?.events?.some(event=>event.id===id)),event=game?.scoring.events.find(item=>item.id===id);
  if(event)fly(wake(svg,event.court||homeCourt),event);
}
/* A part of a page: its name, where the rest is, and what's in it. The heading sits on the page, not in a box. */
const block=(title,body,more='',cls='')=>`<section class="block${cls?' '+cls:''}"><header class="block-head"><h2>${title}</h2>${more}</header>${body}</section>`;
// A tournament's picture: the lines of a court and the crests of the teams in it. Nobody has to find a photo.
function eventArt(T){
  const teams=tTeams(T.id).sort((a,b)=>a.name.localeCompare(b.name)),shown=teams.length>8?7:teams.length;
  return `<span class="event-art" aria-hidden="true">${shown?`<span class="event-crests" style="--per:${Math.max(2,Math.ceil(Math.min(teams.length,8)/2))}">${teams.slice(0,shown).map(team=>crest(team.id,team.name)).join('')}${teams.length>shown?`<i>+${teams.length-shown}</i>`:''}</span>`:''}</span>`;
}
function posterRow(events,detail){
  return `<ul class="posters">${events.map(T=>`<li class="poster"><button type="button" data-act="tOpen" data-id="${esc(T.id)}" aria-label="Open ${esc(T.name)}">
    ${eventArt(T)}<small>${esc(tRange(T))}</small><b>${esc(T.name)}</b><span>${esc(detail(T))}</span></button></li>`).join('')}</ul>`;
}
// Coaches, parents and anyone with their own account see their own games, and the tournaments those teams are in.
// Everyone else, such as a visitor, sees everything that's on.
const ownGamesOnly=()=>role()==='player'&&Boolean(account)&&!hosted&&!guestPreview()&&!leagueSpace()&&(account.real||account.role==='coach'||account.role==='parent'&&!newParent());
const childTeams=id=>[...new Set(arr('tours').filter(T=>tournamentVisible(T)&&!T.archive).flatMap(T=>tTeams(T.id)).filter(team=>(team.roster||[]).some(player=>player.playerId===id)).map(team=>team.name))].join(' · ');
// Their teams or players, then their games, then what else is on in the same tournaments.
// Two short lists side by side, or one by itself as cards.
const pairUp=(one,two)=>one&&two?`<div class="home-pair">${one}${two}</div>`:one+two;
// Stats on Home: the latest game with recorded plays, and one player in it. A parent sees their own player's season, and a
// coach their own team's box score.
function statsBlock(teams){
  if(leagueSpace()||!account)return '';
  const every=account.children||[],kids=every.includes(ctx.homePlayer)?[ctx.homePlayer]:every;
  const kidOn=id=>kids.find(kid=>rosterFor(S.teams[id]).some(player=>player.id===kid));
  const has=(game,id)=>scoringEvents(game).some(event=>game[event.side]===id&&event.playerId&&event.type==='shot'&&(!kidOn(id)||event.playerId===kidOn(id)));
  const own=id=>kids.length?Boolean(kidOn(id)):!teams||teams.has(id);
  const side=game=>['home','away'].filter(key=>own(game[key])&&has(game,game[key])).sort((a,b)=>(b==='home'?game.hs:game.as)-(a==='home'?game.hs:game.as))[0];
  const game=eventGames().filter(item=>countsForPlayers(item)&&(item.status==='final'||item.status==='live'&&teams)&&seesPlayer(item.home)&&side(item)).at(-1);
  if(!game)return '';
  const shown=ctx.homeSide||side(game),picked=ctx.homePlayer||kidOn(game[shown]);
  const season=(team,id)=>{const games=playerGames(S,team,id,countsForPlayers),year=playerSeason(games.at(-1)?.game.when);return games.filter(row=>playerSeason(row.game.when)===year)};
  const people=every.length?every.map(id=>({id,name:arr('teams').filter(team=>team.tour&&seesPlayer(team.id)).flatMap(rosterFor).find(player=>player.id===id)?.name})).filter(({name})=>name):null;
  return block(every.length?'This season':'Latest box score',homeStats({one:every.length>0,people,game,side:shown,picked,teams:S.teams,esc,season,when:when=>nearDay(when.slice(0,10))||fmtDate(when.slice(0,10)),canOpen:item=>gameDay.canOpen(item),seesPlayer}),'','home-stats');
}
// What a visitor sees first: a demo tournament's game, told shot by shot. Its players are made up.
const demoStory=()=>{
  if(!seesDemo())return null;
  const games=eventGames().filter(game=>S.tours[game.tour].sample&&['live','final'].includes(game.status)&&countsForPlayers(game)&&gameDay.canOpen(game)).reverse();
  for(const game of [...games.filter(game=>game.status==='live'),...games]){const story=withNames(()=>storyOf(game,S.teams));if(story)return story}
  return null;
};
// A demo player with a season behind them. Working it out takes a while, so it's only done again when a result changes.
let seasonKnown={key:''};
const demoSeason=()=>{
  if(!seesDemo())return null;
  const visible=game=>game.status==='final'&&Boolean(S.tours[game.tour]?.sample)&&countsForPlayers(game);
  const key=Object.values(S.games).filter(visible).map(game=>[game.id,game.hs,game.as].join()).join('|');
  if(key!==seasonKnown.key)seasonKnown={key,story:key?withNames(()=>seasonStory(S,visible,demoStory()?.names.home)):null};
  return seasonKnown.story;
};
function visitorHero(story){
  if(account)return homeLive({story,esc,actions:`<button type="button" class="pri lead-main" data-act="followFind">Find your team</button><button type="button" class="btn" data-act="gdOpen" data-id="${esc(story.game.id)}">Watch the ${story.game.status==='live'?'live ':''}game</button>`});
  return homeLive({story,esc,actions:`<button type="button" class="pri lead-main" data-act="gdOpen" data-id="${esc(story.game.id)}">Watch the ${story.game.status==='live'?'live ':''}game</button><button type="button" class="btn" data-act="tab" data-id="play">Shoot around</button>`});
}
function ownHome({lead,live,next,results,ours,teams,several,tiles,kids,tournaments}){
  const own=mySeasonGames(),seasonNext=own.filter(game=>!done(game)),scored=own.filter(game=>done(game)&&game.hs!=null);
  const now=live.filter(game=>ours(game)&&game!==lead),upcoming=[...next.filter(game=>ours(game)&&game!==lead),...seasonNext].sort(byWhen),latest=[...results.filter(ours),...scored].sort(byWhen).reverse().slice(0,3);
  const entered=[...new Set([...teams].map(id=>S.teams[id].tour))].map(id=>S.tours[id]).filter(T=>T.status!=='complete'&&!eventEnded(T)).sort((a,b)=>(a.start||'9').localeCompare(b.start||'9'));
  const others=entered.map(T=>{
    const games=[...live,...next].filter(game=>game.tour===T.id&&!ours(game)).slice(0,3);
    return games.length?block(`More in ${esc(T.name)}`,courtAgenda(games,'',{day:true,list:true}),`<button type="button" class="ghost see-all" data-act="squadSchedule" data-id="${esc(T.id)}">Full schedule${icon('right')}</button>`):'';
  }).join('');
  const coach=account.role==='coach',waiting=!lead&&!now.length&&!upcoming.length&&(teams.size||scheduleTeams().length);
  return `<h1 class="vh" tabindex="-1">Home</h1><div class="event-home" data-home="${esc(me)}">
    ${lead?leadGame(lead,true):''}
    ${squadsCard()}${kids}${followingCard()}
    ${!coach&&!account.real&&!teams.size&&!familyTeams().length&&canFollow()?followPrompt():''}
    ${now.length?block('Also playing now',tiles(now)):''}
    ${pairUp(upcoming.length?block('Upcoming games',tiles(upcoming.slice(0,latest.length?4:6)),scheduleTeams().length?`<button type="button" class="ghost see-all" data-act="seasonOpen" data-id="${esc(scheduleTeams()[0].id)}">Full schedule${icon('right')}</button>`:upcoming.length>6?seeAll('games','All my games'):''):'',latest.length?block('Latest scores',tiles(latest)):'')}
    ${statsBlock(teams)}
    ${waiting?`<section class="card empty no-games"><h2>No upcoming games</h2><p class="muted">${entered.length?'New games show up here once they’re scheduled.':coach?'Add your schedule, or enter a tournament.':'Your team’s games show up here once they’re scheduled.'}</p>${mySquads().length?`<button class="pri" type="button" data-act="seasonOpen" data-id="${esc(mySquads()[0].id)}">Add your schedule</button>`:''}</section>`:''}
    ${others}${tournaments}
  </div>`;
}
/* A parent's Home is the visitor's Home about their own team: the game on now or their last one, then the season.
   Their player comes in once the coach says yes. */
let heroStory=null;
const squadWithCoach=team=>{const id=team.squad?.id||team.entries.map(item=>item.squad).find(id=>S.squads?.[id]?.coach);return id&&S.squads[id]?{...S.squads[id],id}:null};
const firstName=name=>String(name||'').trim().split(/\s+/)[0];
function playerAsk(team,approved){
  if(approved)return `<h3>${esc(firstName(approved.name))}</h3><p>Stats show up here after the first game.</p>`;
  const squad=squadWithCoach(team),waiting=squad&&myPlayers().find(item=>item.squad===squad.id&&item.status==='waiting');
  if(waiting)return `<h3>Sent to the coach</h3><p>${esc(firstName(waiting.player))}’s stats show up here once ${esc(coachOf(squad))} says yes.</p><button type="button" class="btn" data-act="playerLeave" data-id="${esc(waiting.id)}">Take back request</button>`;
  return squad?'<h3>Your player</h3><p>See their points, shots and heat map.</p>'+`<button type="button" class="pri" data-act="playerAdd" data-id="${esc(squad.id)}">Add your player</button>`
    :`<h3>Your player</h3><p>The coach isn’t on QuantaTracker yet.</p><button type="button" class="pri" data-act="coachInvite" data-id="${esc(team.entries[0]?.id||'')}">Invite the coach</button>`;
}
function parentHome(teams){
  const team=teams.find(item=>item.key===ctx.homeTeam)||teams[0],entry=S.teams[team.id]||team.entries[0],ids=teamIds(team);
  const mine=game=>ids.has(game.home)||ids.has(game.away),kids=kidIds();
  const onTeam=Object.values(S.teams).filter(item=>ids.has(item.id)).flatMap(item=>rosterFor(item)).filter((player,i,all)=>kids.includes(player.id)&&all.findIndex(other=>other.id===player.id)===i);
  const kid=onTeam.find(player=>player.id===ctx.homePlayer)||onTeam[0];
  const games=Object.values(S.games).filter(game=>mine(game)&&S.tours[game.tour]&&(!S.tours[game.tour].archive||S.tours[game.tour].sample)).sort(byWhen);
  const shown=games.filter(game=>!S.tours[game.tour].archive&&(gameDay.canOpen(game)||tournamentVisible(S.tours[game.tour])));
  const live=shown.find(game=>game.status==='live'),last=games.findLast(game=>game.status==='final'&&countsForPlayers(game)&&shotsOf(game).length);
  const coming=[...shown.filter(game=>!done(game)&&game.status!=='live'),...team.squad?seasonGames(team.squad).filter(game=>!done(game)):[]].sort(byWhen),next=coming[0];
  const told=live&&shotsOf(live).length?live:!live&&last;
  const story=heroStory=told?storyOf(told,S.teams,true):null;
  const season=entry?teamStory(S,entry,game=>game.status==='final'&&countsForPlayers(game),kid?.id):null;
  const switcher=teams.length>1?`<div class="seg" role="group" aria-label="Team">${teams.map(item=>`<button type="button" data-act="homeTeam" data-id="${esc(item.key)}" aria-pressed="${item===team}">${esc(item.name)}</button>`).join('')}</div>`:'';
  let hero='';
  if(story){
    const side=ids.has(told.home)?'home':'away';
    story.live=told===live;
    if(kid)story.kid={playerId:kid.id,playerName:kid.name,jersey:kid.number,side};else story.ask=playerAsk(team);
    const opponent=game=>game.season?game.names[game.home===team.squad?.id?'away':'home']:tName(ids.has(game.home)?game.away:game.home),date=next?.when?.slice(0,10),day=date&&[nearDay(date)||shortDay(next.when),next.untimed?'':hm(next.when.slice(11))].filter(Boolean).join(', ');
    const line=live?`<b>Playing now</b>vs ${esc(opponent(live))}`:next?`<b>${esc(day?`Next: ${day}`:'Next game')}</b>vs ${esc(opponent(next))}${next.location?` · ${esc(next.location)}`:''}`:'No games coming up.';
    hero=homeLive({story,esc,label:live?'Live':'Last game',titles:{feed:'Play-by-play',feedNote:live?'Every play, as it happens':`${fmtDate(told.when.slice(0,10))}, the last few shots`,playerNote:live?'Right up to the last shot':'In this game'},
      words:`<div>${switcher}<h2 id="home-hero-title">${esc(team.name)}</h2><p>${line}</p></div>`,
      actions:`${gameDay.canOpen(told)&&!S.tours[told.tour].archive?`<button type="button" class="pri lead-main" data-act="gdOpen" data-id="${esc(told.id)}">${live?'Watch the game':'See the game'}</button>`:''}<button type="button" class="btn" data-act="tab" data-id="games">All games</button>`});
  }else{
    const lead=live||shown.find(game=>!done(game)),ask=`<div class="hl-panels one"><section>${playerAsk(team,kid)}</section></div>`;
    hero=lead?leadGame(lead,true,{top:switcher,below:ask}):`<section class="home-hero bare" aria-labelledby="home-hero-title"><div class="home-hero-in"><div class="home-hero-text"><div>${switcher}<h2 id="home-hero-title">${esc(team.name)}</h2><p>No games coming up.</p></div></div></div>${ask}</section>`;
  }
  const tiles=list=>courtAgenda(list,'',{day:true,list:true,several:true});
  const scored=team.squad?seasonGames(team.squad).filter(game=>done(game)&&game.hs!=null):[],latest=[...shown.filter(done),...scored].sort(byWhen).reverse().slice(0,3);
  const event=shown.length&&S.tours[(live||shown.find(game=>!done(game))||shown.at(-1)).tour],others=event?eventGames().filter(game=>game.tour===event.id&&!mine(game)&&!done(game)).sort((a,b)=>(b.status==='live')-(a.status==='live')||byWhen(a,b)).slice(0,3):[];
  return `<h1 class="vh" tabindex="-1">Home</h1><div class="event-home" data-home="${esc(me)}">${hero}
    ${season?homeSeason({story:season,esc,people:onTeam}):''}
    ${pairUp(coming.length?block('Upcoming games',tiles(coming.slice(0,latest.length?3:6)),team.squad?`<button type="button" class="ghost see-all" data-act="seasonOpen" data-id="${esc(team.squad.id)}">Full schedule${icon('right')}</button>`:''):'',latest.length?block('Latest scores',tiles(latest)):'')}
    ${others.length?block(`More in ${esc(event.name)}`,tiles(others),`<button type="button" class="ghost see-all" data-act="squadSchedule" data-id="${esc(event.id)}">Full schedule${icon('right')}</button>`):''}
    ${kids.length||myPlayers().length?familyBlock(childRows()):''}${followingCard()||block('Follow another team','',`<button type="button" class="ghost see-all" data-act="followFind">Add a team${icon('plus')}</button>`)}</div>`;
}
const childRows=()=>(account?.children||[]).filter(id=>S.people[id]).map(id=>`<li><button type="button" class="row-open" data-act="openChild" data-id="${esc(id)}" aria-label="Open ${esc(nm(id))}’s history"></button>
      <span><span class="who-name">${esc(nm(id))}</span><span class="sub-line">${esc(childTeams(id)||'Games, stats and shots')}</span></span><span class="row-end">${goIcon()}</span></li>`);
function eventHome(){
  agendaWarnings=new Map();
  heroStory=null;
  if(account?.role==='parent'&&ownGamesOnly()&&!account.real){const teams=gamesTeams();if(teams.length)return parentHome(teams)}
  const all=eventGames(),R=role(),groups=Object.fromEntries(groupAgenda(all,nowS()).map(({key,games})=>[key,games]));
  const {live=[],result:late=[],next=[],done:over=[]}=groups;
  const tours=arr('tours').filter(tournamentVisible),teams=new Set(R==='player'?tours.flatMap(T=>followedTeams(T.id)).map(team=>team.id):[]);
  const ours=game=>teams.has(game.home)||teams.has(game.away),results=[...over].reverse();
  // Someone with their own team sees that team first, even while other games are on.
  const personal=ownGamesOnly(),story=heroStory=demoStory(),season=story&&demoSeason();
  // A game the coach typed in can come first. Then the list below starts with it.
  const coming=next.find(ours),sooner=personal&&coming&&mySeasonGames().some(game=>!done(game)&&game.when&&game.when<coming.when);
  const lead=personal?live.find(ours)||(sooner?null:coming):live.find(ours)||next.find(ours)||results.find(ours)||live[0]||next[0]||results[0];
  const rest=[...live,...next,...results].filter(game=>game!==lead),theirs=rest.filter(ours).slice(0,3),shown=new Set([lead,...theirs]);
  // Everything else: what's on, what's next and what just finished. A heading names the day when its games share one.
  const several=new Set(all.map(game=>game.tour)).size>1,tiles=(games,enter=false,day=true)=>courtAgenda(games,'',{day,list:true,several,enter});
  const wall=[['Also live',live],['Up next',next],['Latest scores',results]].map(([title,list])=>[title,list.filter(game=>!shown.has(game)).slice(0,3)]).filter(([,list])=>list.length);
  const allGames=all.length>1?seeAll('games','All games'):'';
  const walls=wall.map(([title,list],i)=>{
    const days=new Set(list.map(game=>(game.when||'').slice(0,10))),[day]=days,one=day&&days.size===1&&title!=='Also live';
    return block(title+(one?` <small>${esc(nearDay(day)||dayName(day))}</small>`:''),tiles(list,false,!one),i?'':allGames);
  });
  // What's next and what just finished stand side by side.
  const also=wall[0]?.[0]==='Also live'?walls.shift():'',pair=also+pairUp(walls[0]||'',walls[1]||'');
  const phase=T=>{const status=tournamentRegistration(T);return (account?.real&&T.sample?'Demo · ':'')+(R==='admin'?tNext(T).t:status==='open'&&!eventEnded(T)?'Registration open':T.venues?.[0]?.name||T.city||'')};
  const open=tours.filter(T=>T.status!=='complete'&&!eventEnded(T)).sort((a,b)=>(a.start||'9').localeCompare(b.start||'9'));
  const events=(open.length?open:tours).slice(0,3);
  const kids=familyBlock(childRows());
  if(personal)return ownHome({lead,live,next,results,ours,teams,several,tiles,kids,tournaments:events.length?block('Tournaments',posterRow(events,phase),tours.length>events.length?seeAll('tours','All tournaments'):''):''});
  return `<h1 class="vh" tabindex="-1">Home</h1><div class="event-home" data-home="${esc(me)}">
    ${story?visitorHero(story):lead?leadGame(lead,ours(lead)):''}${season?withNames(()=>homeSeason({story:season,esc})):''}
    ${canFollow()&&!teams.size&&!newParent()&&tours.some(T=>tTeams(T.id).length)?followPrompt():''}${squadsCard()}${followingCard()}
    ${offish()&&late.length?block('Needs a result',tiles(late.slice(0,3),true)):''}
    ${theirs.length?block(teams.size===1?`More ${esc(S.teams[[...teams][0]].name)} games`:'More of your teams’ games',tiles(theirs)):''}
    ${pair}${statsBlock()}
    ${events.length?block('Tournaments',posterRow(events,phase),tours.length>events.length?seeAll('tours','All tournaments'):''):''}
    ${lead||events.length?'':`<section class="card empty"><h2>No games yet</h2><p class="muted">Games and tournaments show up here once they’re scheduled.</p>${R==='admin'?`<button class="pri" data-act="tNew">${newTourLabel()}</button>`:''}</section>`}
  </div>`;
}
// Until a visitor picks a team, the site shows what following one is like, with the team from the demo game.
const demoTeam=()=>{if(!canFollow()||account&&!newParent()||following().length)return null;const story=demoStory();return story&&S.teams[story.game.home]||null};
const plainName=name=>String(name||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// The teams this person's Games page can be about. A team in several tournaments, or with a season of its own, is one team.
function gamesTeams(){
  if(role()!=='player'||leagueSpace())return [];
  const demo=demoTeam(),entered=demo?[demo]:arr('tours').filter(T=>!T.archive).flatMap(T=>followedTeams(T.id)),out=new Map();
  for(const squad of scheduleTeams())out.set(squad.id,{key:squad.id,id:squad.id,name:squad.name,squad,entries:[]});
  for(const team of entered){
    const key=team.squad&&out.has(team.squad)?team.squad:`${team.sample?'sample:':team.coach+':'}${plainName(team.name)}`;
    if(!out.has(key))out.set(key,{key,id:team.id,name:team.name,entries:[]});
    const item=out.get(key);
    // A tournament team has the colors people know, so it stands in for the saved one.
    if(!item.entries.length)item.id=team.id;
    item.entries.push(team);
  }
  return [...out.values()];
}
// Every game that team has this season, seen from its side. A demo team's games in past demo tournaments come along.
// The same team in every tournament, and in the demo's finished league.
function teamIds(team){
  const ids=new Set([team.id,team.squad?.id,...team.entries.map(item=>item.id)].filter(Boolean));
  if(team.entries.some(item=>item.sample))for(const item of Object.values(S.teams))if(item.sample&&item.tour&&S.tours[item.tour]?.archive&&plainName(item.name)===plainName(team.name))ids.add(item.id);
  return ids;
}
function teamSeason(team){
  const ids=teamIds(team);
  const games=[...Object.values(S.games).filter(game=>game.tour&&game.home&&game.away&&(ids.has(game.home)||ids.has(game.away))&&(S.tours[game.tour]?.archive?S.tours[game.tour].sample:gameDay.canOpen(game)||tournamentVisible(S.tours[game.tour]))),...team.squad?seasonGames(team.squad):[]];
  return [...new Map(games.map(game=>[game.id,game])).values()].sort(byWhen).map(game=>{
    const home=ids.has(game.home),other=game[home?'away':'home'],live=game.status==='live',over=done(game),scored=live||over&&game.hs!=null&&game.as!=null,winner=over&&scored?result(game)?.winner:'',own=scored?(home?game.hs:game.as)??0:null,against=scored?(home?game.as:game.hs)??0:null;
    return {id:game.id,when:game.when,untimed:game.untimed,live,over,own,against,outcome:!over||!scored?'':game.season?own===against?'T':own>against?'W':'L':!winner?'T':ids.has(winner)?'W':'L',
      opponent:{id:other,name:game.season?game.names[home?'away':'home']:tName(other)},event:game.season?game.event:S.tours[game.tour]?.name,place:String(game.location||'').split(' · ')[0],
      period:live&&game.scoring?periodLabel(scoringState(game).period):'',open:!game.season&&!S.tours[game.tour]?.archive&&gameDay.canOpen(game)};
  });
}
function teamGamesView(teams,team){
  const games=teamSeason(team),current=team.entries.filter(item=>{const T=S.tours[item.tour];return T&&!T.archive&&T.status!=='complete'&&!eventEnded(T)}).sort((a,b)=>(S.tours[a.tour].start||'9').localeCompare(S.tours[b.tour].start||'9'))[0];
  const T=current&&S.tours[current.tour],table=current&&tGames(T.id).length?poolOrder(T,rankTeams(lgTeams(current.league),lgGames(current.league)).filter(row=>row.t.pool===current.pool),tGames(T.id)):[];
  const mine=new Set(team.entries.map(item=>item.id)),others=T?eventGames().filter(game=>game.tour===T.id&&!mine.has(game.home)&&!mine.has(game.away)):[];
  const more=[...others.filter(game=>game.status==='live'),...others.filter(game=>!done(game)&&game.status!=='live')].slice(0,6),shown=more.length?more:others.filter(done).slice(-6).reverse();
  return `<div class="tg-page" data-team-games="${esc(team.key)}">${teamGames({team,games,colors:team.entries.length?matchColors(team.id):nameColors(team.name),edit:team.squad?.coach===me?team.squad.id:'',tour:T,standings:table.length>1?{title:current.pool?`Pool ${current.pool}`:S.leagues[current.league]?.name||'Standings',own:current.id,rows:table.map(row=>({id:row.t.id,name:row.t.name,w:row.w,l:row.l}))}:null,esc,day:when=>when?shortDay(when):'Date TBD',words:dayWords,clock:when=>hm(when.slice(11))})}
    ${shown.length?block(`More in ${esc(T.name)}`,courtAgenda(shown,'',{day:true,list:true}),`<button type="button" class="ghost see-all" data-act="gamesMine" data-id="all">All games${icon('right')}</button>`):''}</div>`;
}
/* Every tournament game on one page: what's on and coming up, or what's finished. */
V.games=()=>{
  agendaWarnings=new Map();
  const teams=gamesTeams(),picked=ctx.gmine==='all'?null:teams.find(team=>team.key===ctx.gmine)||teams[0],demo=demoTeam();
  const whose=teams.length?`<div class="seg games-whose" role="group" aria-label="Whose games">${[...teams.map(team=>[team.key,team.name]),['all',ownGamesOnly()?'My tournaments':'All games']].map(([id,label])=>`<button type="button" data-act="gamesMine" data-id="${esc(id)}" aria-pressed="${id===(picked?.key||'all')}">${esc(label)}</button>`).join('')}</div>`:'';
  if(picked)return `<div class="gd-heading games-heading"><h1 tabindex="-1">Games</h1>${whose}${demo?`<div class="games-demo"><span>Demo team</span><button type="button" class="pri" data-act="followFind">Follow your team</button></div>`:''}</div>
    <section data-games="team">${teamGamesView(teams,picked)}</section>`;
  const mineOnly=new Set(role()==='player'?arr('tours').flatMap(T=>followedTeams(T.id)).map(team=>team.id):[]);
  // Games in tournaments they have nothing to do with stay on those tournaments' own pages.
  const inTours=new Set([...mineOnly].map(id=>S.teams[id].tour)),every=[...eventGames().filter(game=>!ownGamesOnly()||inTours.has(game.tour)),...mySeasonGames()].sort(byWhen);
  const all=every;
  const searchable=all.length>SEARCHABLE_GAMES,query=searchable?ctx.gq||'':'',terms=gameDayModule.searchTerms(query);
  const text=g=>searchText([...g.season?[g.names.home,g.names.away,g.event]:[tName(g.home),tName(g.away)],g.location,S.tours[g.tour]?.name].filter(Boolean).join(' '));
  const found=all.filter(g=>gameDayModule.matchesSearch(text(g),terms));
  const groups=groupAgenda(found,nowS()),upcoming=groups.filter(({key})=>key!=='done'),results=(groups.find(({key})=>key==='done')?.games||[]).slice().reverse();
  const view=ctx.gv||(all.some(g=>!done(g))?'next':'done'),several=new Set(all.map(g=>g.tour)).size>1;
  const options={day:true,byDay:true,list:true,several};
  const none=ownGamesOnly()&&!every.length?'No games yet. Your games show up here once you’re in a tournament.':terms.length?`No games match “${esc(query.trim())}”.`:view==='done'?'No results yet.':'No games coming up.';
  const body=agendaGroups(view!=='done'?upcoming:results.length?[{key:'done',games:results}]:[],options);
  return `<div class="gd-heading games-heading"><h1 tabindex="-1">Games</h1>
    <div class="seg" role="group" aria-label="Show">${[['next','Schedule'],['done','Results']].map(([id,label])=>`<button type="button" data-act="gamesView" data-id="${id}" aria-pressed="${id===view}">${label}</button>`).join('')}</div>
    ${whose}
    ${searchable?`<input id="games-query" class="games-search" type="search" data-ctl="gamesQuery" value="${esc(query)}" placeholder="Find a team or court" aria-label="Find a team or court" autocomplete="off">`:''}</div>
  <section class="schedule-list" data-games="${view}">${body||`<div class="card empty"><p class="muted" role="status">${none}</p></div>`}</section>`;
};

V.tours=()=>{const A=role()==='admin',T=S.tours[ctx.tp];if(tournamentVisible(T))return tourPage(T);
  const params=new URL(location.href).searchParams;
  const invitation=guestInvitation(ctx.tp,params);
  if(invitation)return `<div class="gd-heading"><h1 tabindex="-1">${esc(invitation.name)}</h1></div>
    <section class="card"><p>Sign in as Tournament guest to open this event in this browser.</p>
    <button class="pri" type="button" data-act="signIn" data-id="${esc(invitation.id)}" data-guest-only="true">Sign in as Tournament guest</button></section>`;
  if(ctx.tp&&params.get('event')===ctx.tp&&params.get('demo')==='guest')return `<div class="gd-heading"><h1>Open this event in the organizer’s browser</h1></div>
    <section class="card"><p>This demo event is saved in the browser where it was created. In that browser, open the tournament and choose Open guest tab.</p><button type="button" class="btn" data-act="tOpen" data-id="">Browse published tournaments</button></section>`;
  if(ctx.tp&&params.get('event')===ctx.tp)return `<div class="gd-heading"><h1>Tournament unavailable</h1></div>
    <section class="card"><p>This link may be out of date. Browse published tournaments to find the current event.</p><button type="button" class="pri" data-act="tOpen" data-id="">Browse tournaments</button></section>`;
  const ts=arr('tours').filter(tournamentVisible).sort((a,b)=>(a.sample?1:0)-(b.sample?1:0)||(a.start||'').localeCompare(b.start||''));
  if(!ts.length)return `<section class="card empty"><h1>No tournaments</h1>
    ${A?`<div class="row" style="justify-content:center"><button class="pri" data-act="tNew">${newTourLabel()}</button><button class="btn" data-act="tImport">Import tournament</button>
      ${hosted||realDirector()?'':`<button class="btn" data-act="${ctx.showSample===false?'toggleSamples':'demoTour'}">${ctx.showSample===false?'Show sample tournaments':'Load sample tournament'}</button>`}</div>`:''}</section>`;
  const more=moreMenu([
    ts.filter(t=>!t.sample).length>=2&&{act:'tShared',icon:'games',label:'Schedule shared courts'},
    !hosted&&!realDirector()&&!isSample('tours').length&&{act:'demoTour',icon:'trophy',label:'Load a sample tournament'},
  ],{name:'More tournament actions'});
  return `<div class="gd-heading directory-heading"><h1 tabindex="-1">Tournaments</h1>${A?`<div class="row director-actions"><button class="pri" data-act="tNew">${icon('plus')}${newTourLabel()}</button><button class="btn" data-act="tImport">${icon('download')}Import</button>${more}</div>`:''}</div>${directory(ts)}`};

// Existing events can still have registration open when the estimated field no longer fits.
function capacityAlert(T,teams,games,admin){
  if(!admin||tournamentHasSchedule(T.id,games)||eventEnded(T)||T.status==='complete')return '';
  const f=scheduleFit(T,tDivs(T.id),teams);if(!f.over)return '';
  const open=tReg(T)==='open';
  const tip=`${fitLine(f)} ${fitWhy(f)} ${open?'Registration is open, so teams can sign up for games that can’t be played. ':''}To fix it: ${fitFix.charAt(0).toLowerCase()+fitFix.slice(1)}`;
  return `<div class="cap-alert" role="alert"><div>
    <h2>Not enough court time ${infoTip(esc(tip),'Why, and how to fix it')}</h2>
    ${fitStats(f)}
  </div><div class="row"><button class="pri" data-act="tEdit" data-id="${esc(T.id)}" data-b="courts">Edit courts & hours</button>${moreMenu([
    {act:'tEdit',id:T.id,icon:'gear',label:'Edit game rules',attrs:{'data-b':'rules'}},
    {act:'tEdit',id:T.id,icon:'people',label:'Edit divisions',attrs:{'data-b':'divs'}},
  ],{name:'More ways to make the games fit'})}</div></div>`;
}
function tourPage(T){
  const R=role(),admin=R==='admin',staff=R==='official'&&md()==='tour';
  const teams=tTeams(T.id),games=tGames(T.id),drafting=draftOpen(T);
  // A draft shows on the director's Schedule tab only.
  const boardGames=drafting?draftGames(T).filter(g=>!draftNeedsTime(T,g)).sort(byWhen):games;
  agendaWarnings=!admin?new Map():drafting?draftWarnings(T):scheduleWarnings(T,games);
  const registration=tournamentRegistration(T),tickets=myTix(T.id);
  const mine=teams.filter(mineT),next=tNext(T);
  if(admin&&!hosted&&T.status!=='complete'&&tDivs(T.id).some(l=>bracketsOf(l.id).length&&poolsDone(l.id)&&!bSeeded(l.id)))seedWhenReady(T);
  const info=['info',admin?'Overview':'Event info',()=>admin?tOverview(T,games,next):tInfo(T)];
  const infoFirst=admin||R==='player'&&registration==='open';
  const tabs=[
    infoFirst?info:null,
    ['board','Schedule',()=>drafting?draftBar(T)+tBoard(T,boardGames,schedule):tBoard(T,games,schedule)],
    ticketing&&staff&&!T.source?['door','Door check-in',()=>tDoor(T)]:null,
    ['divs',T.source?'Standings':allFormat(T,'only')?'Bracket':'Pools & brackets',()=>tDivView(T)],
    /^basketball$/i.test(S.sports[T.sport]?.name?.trim()) && games.length ?
      ['stats','Stats',()=>tStats(T,games)] : null,
    admin?['teams',`Teams (${teams.length})`,()=>tTeamsAdmin(T)]:mine.length?['teams','My teams',()=>tTeamsCoach(T)]:null,
    ticketing&&admin&&!T.source?['tickets','Tickets',()=>tTixAdmin(T)]:tickets.length?['mytix','My tickets',()=>tMyTix(T)]:null,
    ticketing&&admin&&!T.source?['door','Door check-in',()=>tDoor(T)]:null,
    infoFirst?null:info,
  ].filter(Boolean);
  if(!tabs.some(([key])=>key===ctx.tt))ctx.tt=!admin&&games.length?'board':'info';
  // The director has seven sections. The three used least wait under More, unless one of them is open.
  const seldom=admin&&ticketing?['tickets','door','stats'].map(name=>tabs.find(([key])=>key===name)).filter(Boolean):[];
  const later=seldom.filter(([key])=>key!==ctx.tt);
  const current=tabs.find(([key])=>key===ctx.tt);
  const schedule=ctx.tt==='board'?tournamentScheduleSelection(T,boardGames):null;
  const liveMatches=admin&&schedule?schedule.gs.filter(game=>game.status==='live'&&gameDay.canOpen(game)):[];
  const live=liveMatches.length===1?liveMatches[0]:null;
  const actions=[],published=store.hasPublishedTournament(T.id);
  const nextInView=ctx.tt==='board'&&next.a==='tGen'||ctx.tt==='divs'&&next.a==='tSeed'&&tDivs(T.id).length===1;
  if(admin&&ctx.tt==='tickets'){
    actions.push(`<button class="pri" data-act="ttab" data-tab="door" data-id="${esc(T.id)}">Door check-in</button>`);
  }else if(ctx.tt!=='door'){
    if(admin&&ctx.tt==='board'&&live)actions.push(`<button class="pri" data-act="gdOpen" data-id="${esc(live.id)}">${showingSavedSchedule()?'Open saved game':'Open live scorekeeper'}</button>`);
    else if(!live&&admin&&next.a&&next.a!=='tLate'&&!nextInView)actions.push(stepBtn(next,T.id));
  }
  // The event introduces itself on its first tab. After that the header steps back, and so do the sign-up buttons.
  const compact=current!==tabs[0]&&ctx.tt!=='info',canStart=canStartPurchase(T.id)&&!['divs','stats'].includes(ctx.tt);
  if(canStart&&registration==='open')actions.push(`<div class="tour-signup">
    ${purchaseButton(T,'entry',mine.length?'Register another team':'Register a team','',mine.some(team=>entryDue(T,team)>0))}<small>${registrationQuote(T)}</small>
  </div>`);
  if(canStart&&ctx.tt!=='mytix'&&tixOn(T)){
    actions.push(tixLeft(T)>0?purchaseButton(T,'ticket',tickets.length?'Buy more tickets':'Buy tickets','',registration==='open'):admissionSoldOut);
  }
  const share=published&&!admin&&!staff;
  const more=admin?moreMenu([
    linked(T)&&{act:'tSendScores',id:T.id,icon:'share',label:T.source.sendScores===false?'Send scores to Exposure':'Stop sending scores',hint:T.source.sendScores===false?'Final scores only':'Exposure keeps the ones it has'},
    T.source&&T.status!=='complete'&&(connected(T)?{act:'tCheck',id:T.id,icon:'download',label:'Check for changes',hint:`From ${sourceName(T.source)}`}:{act:'tImport',id:T.id,icon:'download',label:'Update schedule',hint:`From ${sourceName(T.source)}`}),
    !T.source&&games.some(game=>!done(game))&&{act:'tLate',id:T.id,icon:'timeline',label:'Running late',hint:'Push back upcoming games'},
    !T.source&&{act:'tEdit',id:T.id,icon:'pencil',label:'Edit tournament'},
    // Other people can't open a tournament in a director's account yet, so there's no link to share.
    T.owner?null:published?{act:'tShare',id:T.id,icon:'share',label:'Share event'}:
      {icon:'user',label:'Open guest tab',href:guestTabUrl(T),attrs:{target:'_blank',rel:'noopener'}},
    T.status==='complete'&&{act:'tReopen',id:T.id,icon:'lock',label:'Reopen tournament'},
    ...(hosted||T.owner?[]:[...testScoreItems(T),...testStatItems(T)]),
    '-',{act:'tDel',id:T.id,icon:'close',label:'Delete tournament',danger:true},
  ],{name:`More actions for ${T.name}`,id:'tour-more'}):'';
  const venues=(T.venues||[]).map(v=>v.name);
  const venueSummary=venues.length>1?`${venues.length} venues`:venues[0]||T.city;
  const saved=admin&&ctx.tt==='board'&&publishedSchedule===T.id?'<p class="tour-schedule-saved">Schedule published · registration closed</p>':'';
  const status=T.status==='complete'?'<span class="pill ok">Tournament complete</span>':tStage(T)==='complete'?'<span class="pill">Results final</span>':registration==='full'?'<span class="pill">Registration full</span>':'';
  const visitor=!admin&&!staff;
  const quote=visitor&&canStart&&tixOn(T)&&tixLeft(T)>0&&ctx.tt!=='mytix'?ticketQuote(T):'';
  document.title=T.name+' · '+current[1]+' | QuantaTracker';
  return `<header class="tour-heading${compact?' compact':''}${ctx.tt==='door'?' tour-door-heading':''}${visitor?' event-hub':''}">
    <div class="event-title">
      <div class="event-links">
        <button class="back" data-act="tOpen" data-id="">${icon('right')}Tournaments</button>
        ${share?`<button type="button" data-act="tShare" data-id="${esc(T.id)}" aria-haspopup="dialog" aria-label="Share event">${icon('share')}Share</button>`:more}
      </div>
      <div class="tour-heading-row">
      <div><h1 tabindex="-1">${esc(T.name)}</h1>${compact?'':`<p>${[tRange(T),venueSummary].filter(Boolean).map(esc).join(' · ')}</p>`}${status}${saved}</div>
      ${actions.length?`<div class="row tour-head-actions">${actions.join('')}${quote?`<small>${esc(quote)}</small>`:''}</div>`:''}
      </div>
    </div>
    ${moreMenu(later.map(([key,label])=>({act:'ttab',icon:{tickets:'ticket',door:'scan',stats:'stats'}[key],label,attrs:{'data-tab':key,id:`tour-tab-${key}`}})),
      {label:'More',name:'More tournament sections',look:'tour-tabs-more'})}
    <div class="tour-tabs" role="tablist" aria-label="Tournament">
      ${[...tabs.filter(tab=>!seldom.includes(tab)),...seldom.filter(tab=>!later.includes(tab))].map(([key,label])=>`<button id="tour-tab-${key}" role="tab" type="button" data-act="ttab" data-tab="${key}" aria-controls="tour-panel" aria-selected="${ctx.tt===key}" tabindex="${ctx.tt===key?'0':'-1'}">${label}</button>`).join('')}
    </div>
  </header>
  ${['tickets','door','stats'].includes(ctx.tt)||drafting&&ctx.tt==='board'?'':capacityAlert(T,teams,games,admin)}
  <div class="tour-panel" id="tour-panel" role="tabpanel" tabindex="0" aria-labelledby="tour-tab-${current[0]}" data-tournament-view="${esc(`${T.id}:${current[0]}`)}"${current[0]==='divs'?` data-tour-brackets="${esc(T.id)}"`:''}>
    ${current[2]()}
  </div>`;
}

function divChips(T){const ds=tDivs(T.id);if(ctx.tdiv&&!ds.some(l=>l.id===ctx.tdiv))ctx.tdiv='';if(ds.length<2)return '';
  if(ds.length>3)return `<label class="tour-filter"><span>Division</span><select id="tour-division" data-ctl="tourDivision">
    <option value="">All divisions</option>${ds.map(l=>`<option value="${esc(l.id)}"${l.id===ctx.tdiv?' selected':''}>${esc(l.name)}</option>`).join('')}</select></label>`;
  return `<div class="seg division-filter" role="group" aria-label="Division">${[['','All divisions'],...ds.map(l=>[l.id,l.name])].map(([id,nmx])=>`<button data-act="tdiv" data-id="${id}" aria-pressed="${(ctx.tdiv||'')===id}">${id?`<i style="background:${dColor(id)}"></i>`:''}${esc(nmx)}</button>`).join('')}</div>`}
function gTag(g,brackets=draftBrackets(g)){if(S.tours[g.tour]?.source)return g.stage==='playoff'?g.label||'Bracket':g.pool?`Pool ${g.pool}`:'Pool play';if(g.stage==='playoff'){const b=brackets?.find(item=>item.id===bkey(g))||bdef(g),R=shape(b).R;return `${(brackets||bracketsOf(g.league)).length>1?b.name.replace(' bracket',''):'Bracket'} · ${roundName(+g.round,R).replace('Semifinals','Semi').replace('Quarterfinals','Quarter')}`}return g.cross?'Crossover':`Pool ${g.pool||''}`}
function tournamentGameAction(game){
  if(role()==='admin')return 'tGame';
  if(gameDay.canOpen(game))return 'gdOpen';
  return md()==='tour'&&role()==='official'&&game.home&&game.away?'sheet':'';
}
function previousScheduleText(game,short=false){
  const previous=game?.previousSchedule;
  if(!previous?.when||!game.when||game.status!=='scheduled')return '';
  const parts=[];
  if(previous.when!==game.when)parts.push(short&&previous.when.slice(0,10)===game.when.slice(0,10)?hm(previous.when.slice(11)):fmtWhen(previous.when));
  if(previous.location&&previous.location!==game.location)parts.push(previous.location);
  return parts.length?`Previously ${parts.join(' · ')}`:'';
}
const scheduleVersion=game=>`${game.when||''}|${game.location||''}`;
function rescheduleTournamentGame(game,placement){
  const updated={...game,...placement};
  if(game.when&&(game.when!==updated.when||game.location!==updated.location)){
    updated.previousSchedule={when:game.when,location:game.location||''};
  }
  return updated;
}

// Directors see ⚠ on games that break a tournament rule (set per render by tourPage and the schedule builder).
let agendaWarnings=new Map();
const warnBadge=list=>list?.length?`<small class="fixture-warn" title="${esc(list.join(' '))}"><span aria-hidden="true">⚠</span> ${esc(list[0])}${list.length>1?` <span class="muted">+${list.length-1} more</span>`:''}</small>`:'';
// One venue is already named in the event header, so its games only need the court.
function courtText(game){
  const venues=S.tours[game.tour]?.venues||[],prefix=venues.length===1?`${venues[0].name} · `:'';
  return !game.location?'Court TBD':prefix&&game.location.startsWith(prefix)?game.location.slice(prefix.length):game.location;
}
function agendaRow(game,options){return game.season?seasonTile(game,options):tournamentRow(game,options)}
function tournamentRow(game,{previewBrackets,previewTime,shared=false,enter=false,day=false,list=false,several=false,grouped=false}={}){
  const action=previewBrackets?null:list&&gameDay.canOpen(game)?'gdOpen':tournamentGameAction(game);
  const brackets=previewBrackets?.[game.league],bracket=brackets?.find(item=>item.id===bkey(game));
  const live=game.status==='live'&&!showingSavedSchedule(),over=done(game),score=game.status==='live'||game.status==='final';
  const period=live&&game.scoring&&/^basketball$/i.test(S.sports[S.leagues[game.league]?.sport||S.tours[game.tour]?.sport]?.name?.trim())?periodLabel(scoringState(game).period):'';
  const winner=over?result(game)?.winner:'';
  const division=game.tour&&tDivs(game.tour).length>1?S.leagues[game.league]?.name:'';
  const change=previewBrackets?'':previousScheduleText(game,true),warning=warnBadge(agendaWarnings.get(game.id||game._pid));
  // Color and pool names only help when there is more than one to tell apart.
  const coded=game.tour&&!list&&(shared||previewBrackets||sortedByColor(game.tour)),tagged=game.tour&&(game.stage==='playoff'||coded);
  const team=side=>{
    const id=game[side];
    return {id,name:teamLabel(game,side,bracket),won:Boolean(winner&&winner===id),lost:Boolean(winner&&winner!==id),
      score:score?game[side==='home'?'hs':'as']??0:game.status==='forfeit'&&game.forfeit===id?'FF':''};
  };
  const time=game.when?esc(hm(game.when.slice(11))):'Time TBD',date=day&&game.when?esc(shortDay(game.when)):'';
  const top=game.status==='live'?`<b class="tile-live${live?'':' saved'}">${live?'Live':'Saved'}${period?` <i>${esc(period)}</i>`:''}</b>`:`<b>${over&&!grouped?game.status==='forfeit'?'Forfeit':'Final':over&&game.status==='forfeit'?'Forfeit':over&&date||time}</b>`;
  const tag=tagged?`<span${coded?` style="--dc:${gameColor(game)}"`:''}>${gameTag(game,gTag(game,brackets))}</span>`:'';
  const about=[shared||list&&several?S.tours[game.tour]?.name:'',shared||list?'':division].filter(Boolean).map(esc).join(' · ');
  // A pool or round on its own fits under the court. With more to say, the notes get their own row.
  const notes=[
    about,about?tag:'',
    previewBrackets&&game.when?`<small class="fixture-change" data-preview-start="${esc(game.when)}"${game.when<previewTime?'':' hidden'}>Start time passed</small>`:'',
    change?`<small class="fixture-change">${esc(change)}</small>`:'',warning,
  ].filter(Boolean).join(' ');
  const scoreIt=enter&&action&&canEditGameSheet(game);
  return gameTile({home:game.home,away:game.away,first:team('home'),second:team('away'),live,over,top,
    lines:[over?grouped&&game.status!=='forfeit'?'':date||time:game.status==='live'?'':date,shared?esc(game.location||'Court TBD'):esc(courtText(game)),about?'':tag],
    notes,cls:game.stage==='playoff'?'playoff-game':'',
    open:action?`data-act="${action}" data-id="${esc(game.id)}" data-schedule-version="${esc(scheduleVersion(game))}"`:'',
    after:scoreIt?`<button class="btn sm agenda-enter" type="button" data-act="tResult" data-id="${esc(game.id)}">Enter result<span class="vh"> for ${esc(teamLabel(game,'home'))} vs ${esc(teamLabel(game,'away'))}</span></button>`:''});
}
const courtAgenda=(games,emptyMessage,options)=>games.length?`<ol class="tiles">${games.map(game=>agendaRow(game,options)).join('')}</ol>`:`<p class="muted">${esc(emptyMessage)}</p>`;
const AGENDA_GROUPS={live:'Live now',result:'Needs a result',next:'Up next',done:'Final'};
function groupedAgenda(games,emptyMessage,minutes){
  const groups=groupAgenda(games,nowS(),minutes);
  if(groups.length<2&&!['live','result'].includes(groups[0]?.key))return courtAgenda(games,emptyMessage);
  return agendaGroups(groups);
}
// With `byDay`, what's coming up and what's finished sit under the day they're played.
function agendaGroups(groups,{limit=Infinity,byDay=false,...options}={}){
  const staff=role()!=='player';
  const days=({key,games:list})=>[...list.reduce((map,game)=>{const day=(game.when||'').slice(0,10);return map.set(day,[...map.get(day)||[],game])},new Map())].map(([day,games])=>({key,day,games}));
  return groups.flatMap(group=>byDay&&['next','done'].includes(group.key)?days(group):group).map(({key,day,games:list})=>`<section class="agenda-group group-${key}" aria-labelledby="agenda-${key}${day||''}">
    <h2 id="agenda-${key}${day||''}">${day!==undefined?dayWords(day).map((part,i)=>part&&i?`<small>${esc(part)}</small>`:esc(part)).join(' '):key==='live'&&showingSavedSchedule()?'In progress when saved':key==='result'&&!staff?'Waiting for a result':AGENDA_GROUPS[key]} <span>${list.length}</span></h2>
    ${courtAgenda(list.slice(0,limit),'',{enter:key==='result',grouped:key==='done'&&day===undefined,...options,...day!==undefined&&{day:false}})}</section>`).join('');
}
// Coaches and parents came for their own team's next game, so it sits above the full schedule.
const followedTeams=tid=>tTeams(tid).filter(team=>mineT(team)||followsTeam(team.id)||kidIds().some(id=>rosterFor(team).some(player=>player.id===id)));
function nextGameCard(T,all,listed=[]){
  const teams=role()==='player'?followedTeams(T.id):[];
  if(canFollow()&&!teams.length&&!following().length&&!eventEnded(T)&&T.status!=='complete')return followPrompt(T.id);
  const game=teams.length&&nextGameFor(new Set(teams.map(team=>team.id)),all,nowS(),+T.gameLen||50);
  // A short list already puts this game a glance away.
  if(!game||listed.length<4&&listed.includes(game))return '';
  const team=teams.find(item=>[game.home,game.away].includes(item.id));
  return block(`${esc(team.name)}: ${game.status==='live'?'playing now':'next game'}`,courtAgenda([game],'',{day:true}),'','tour-next-game');
}

const SEARCHABLE_GAMES=6;
const TBD_COURT='__unassigned';
// Only the director sees a draft, on their own Schedule tab.
const draftOpen=T=>role()==='admin'&&Boolean(T.scheduleDraft)&&!tGames(T.id).length&&!eventEnded(T);
function tournamentScheduleSelection(T,all){
  const dates=tDates(T.start,T.end);
  if(!dates.length||!all.length&&!draftOpen(T))return {dates,gs:[]};
  const liveDay=all.find(game=>game.status==='live'&&dates.includes(game.when?.slice(0,10)))?.when.slice(0,10);
  if(!dates.includes(ctx.tday))ctx.tday=liveDay||(dates.includes(today())?today():dates[0]);
  const configured=courtsOf(T),courtKeys=new Set(configured.map(court=>court.key));
  const unassigned=TBD_COURT;
  const courtKey=game=>game.location||unassigned;
  const extras=[...new Set(all.map(courtKey).filter(key=>!courtKeys.has(key)))];
  const courts=[...configured,...extras.map(key=>({key,v:'',c:key===unassigned?'Court TBD':key}))];
  if(!courts.some(court=>court.key===ctx.tCourt))ctx.tCourt='';
  const divisionFilter=divChips(T);
  const teamQuery=all.length>SEARCHABLE_GAMES?ctx.tScheduleQuery||'':'';
  const teamTerms=teamSearchTerms(teamQuery);
  const matches=game=>(!ctx.tdiv||game.league===ctx.tdiv)&&(!ctx.tCourt||courtKey(game)===ctx.tCourt)&&
    (!teamTerms.length||['home','away'].some(side=>matchesTeamSearch(searchText(teamLabel(game,side)),teamTerms)));
  const dayGames=all.filter(game=>(game.when||'').startsWith(ctx.tday));
  const gs=dayGames.filter(matches),tbd=all.filter(game=>!game.when&&matches(game));
  const outside=all.filter(game=>game.when&&!dates.includes(game.when.slice(0,10))&&matches(game));
  return {dates,courts,courtKey,divisionFilter,teamQuery,teamTerms,dayGames,gs,tbd,outside};
}

function tBoard(T,all,schedule){
  const {dates,courts,courtKey,divisionFilter,teamQuery,teamTerms,dayGames,gs,tbd,outside}=schedule;
  if(!dates.length)return '<div class="card"><p class="muted">Add tournament dates first.</p></div>';
  const admin=role()==='admin';
  if(!all.length&&!draftOpen(T)){
    const description=!admin?'Games will appear here once the director publishes the schedule.':
      eventEnded(T)?'Update the tournament dates before adding games.':tTeams(T.id).length<2?
        'Register at least two teams to build the schedule.':'';
    if(admin&&!description)return buildChoices(T);
    return `<section class="card empty" data-tour-schedule="${esc(T.id)}"><h2>No schedule yet</h2><p class="muted">${description}</p></section>`;
  }
  const gl=+T.gameLen||50,dy=(T.days||[]).find(x=>x.date===ctx.tday)||{start:'08:00',end:'20:00'};
  const narrowBoard=matchMedia('(max-width: 680px)').matches;
  const editing=draftOpen(T)||admin&&grid.moving;
  const layout=ctx.tLayout||(editing||admin&&all.length>3&&!narrowBoard?'courts':'list');
  const emptyMessage=ctx.tCourt||ctx.tdiv||teamTerms.length?'No games match these filters.':'No games on this day.';
  const times=gs.map(game=>toMin(game.when.slice(11)));
  const first=times[0],last=(times.at(-1)??0)+gl;
  const start=toMin(dy.start),end=toMin(dy.end);
  const compactTimes=times.length>0&&!editing&&(narrowBoard||ctx.tCourt||ctx.tdiv||teamTerms.length);
  const s0=compactTimes?Math.floor(first/30)*30:Math.floor(Math.min(start,first??start)/60)*60;
  const s1=compactTimes?Math.ceil(last/30)*30:Math.ceil(Math.max(end,last)/60)*60;
  const PX=Math.max(1.6,74/gl),H=(s1-s0)*PX;
  const cols=courts.filter(court=>!ctx.tCourt||court.key===ctx.tCourt);
  const several=tDivs(T.id).length>1;
  const card=g=>{const m=toMin(g.when.slice(11)),r=result(g),w=r?.winner,me2=[g.home,g.away].some(id=>id&&mineT(S.teams[id]||{})),act=tournamentGameAction(g),tag=act&&!g.draft?'button':'div';
    const home=teamLabel(g,'home'),away=teamLabel(g,'away');
    const labels=matchupTeamLabels?.(home,away)||{home:{name:home},away:{name:away}};
    const row=side=>{
      const id=g[side],score=g.status==='final'||g.status==='live'?(side==='home'?g.hs:g.as)??0:g.status==='forfeit'&&g.forfeit===id?'FF':'';
      const {name,prefix,leading,variant,trailing}=labels[side];
      const team=prefix?`<span class="cb-team-name" title="${esc(name)}"><span>${esc(leading)} </span><strong>${esc(variant)}</strong>${trailing?`<span> ${esc(trailing)}</span>`:''}</span>`
        :`<span title="${esc(name)}">${esc(name)}</span>`;
      return `<div class="tm${w&&w===id?' w':''}${id?'':' tbd'}">${team}<b>${esc(score)}</b></div>`;
    };
    const change=previousScheduleText(g,true);
    const changeLabel=g.previousSchedule?.when===g.when?'Court changed':'Time changed';
    const outcome=g.status==='forfeit'?'Forfeit':g.status==='final'?'Final':gTag(g);
    const spokenStatus=g.status==='forfeit'?forfeitSummary(g):g.status==='scheduled'?'Scheduled':'';
    return `<${tag} class="cb-g${g.stage==='playoff'?' playoff-game':''}${me2?' me':''}${g.status==='live'?' live':''}"${g===gs[0]?' data-first-court-game':''}${g.draft?` data-id="${esc(g.id)}"`:act?` data-act="${act}" data-id="${esc(g.id)}" data-schedule-version="${esc(scheduleVersion(g))}"`:''} data-at="${m}" style="top:${(m-s0)*PX+2}px;height:${gl*PX-4}px;--dc:${gameColor(g)}"><div class="tg"><span>${agendaWarnings.get(g.id)?.length?`<b class="cb-warn" title="${esc(agendaWarnings.get(g.id).join(' '))}" aria-label="Rule warning: ${esc(agendaWarnings.get(g.id).join(' '))}">⚠</b> `:''}${esc(hm(g.when.slice(11)))} ${several?' · '+esc(S.leagues[g.league]?.name||''):''}</span><span>${g.status==='live'?showingSavedSchedule()?'Saved':'<b class="agenda-live">Live</b>':change?`<b class="fixture-change" title="${esc(change)}">${changeLabel}</b>`:g.status==='scheduled'?gameTag(g,outcome):esc(outcome)}</span></div>${g.draft?`<button type="button" class="cb-edit" data-act="tGame" data-id="${esc(g.id)}" aria-label="Edit ${esc(draftTitle(g))}" title="Edit">${icon('pencil')}</button>`:''}${row('home')}${row('away')}${spokenStatus||change?`<span class="vh">${esc([spokenStatus,change].filter(Boolean).join(' · '))}</span>`:''}</${tag}>`};
  let ax='';for(let m=s0;m<s1;m+=60)ax+=`<span style="top:${(m-s0)*PX}px">${esc(hm(fromMin(m)).replace(':00',''))}</span>`;
  const nowM=toMin(nowS().slice(11)),nowOn=ctx.tday===today()&&nowM>=s0&&nowM<=s1,nowL=lb=>nowOn?`<div class="cb-now" style="top:${(nowM-s0)*PX}px">${lb?'<span>Now</span>':''}</div>`:'';

  const compact=matchMedia('(max-width: 480px)').matches;
  const courtFilter=courts.length>1?`<label class="tour-filter"><span>Court</span><select id="tour-court" data-ctl="tourCourt">
    <option value="">All courts</option>${courts.map(court=>`<option value="${esc(court.key)}"${court.key===ctx.tCourt?' selected':''}>${esc(court.v?`${court.c} · ${court.v}`:court.c)}</option>`).join('')}
  </select></label>`:'';
  const dayControl=dates.length>3||(compact&&dates.length>2)?`<label class="tour-filter"><span class="vh">Date</span><select id="tour-day" data-ctl="tourDay">
    ${dates.map(d=>`<option value="${esc(d)}"${d===ctx.tday?' selected':''}>${esc(dayName(d))}</option>`).join('')}</select></label>`
    :dates.length===1?`<span class="single-date">${icon('games')}${esc(dayName(dates[0]))}</span>`
    :`<div class="seg schedule-dates" aria-label="Game day" role="group">${dates.map(d=>`<button data-act="tday" data-id="${d}" aria-pressed="${d===ctx.tday}">${esc(dayName(d))}</button>`).join('')}</div>`;
  const viewControl=`<div class="seg schedule-view" role="group" aria-label="Schedule layout">
      ${[['list','List'],['courts','Courts']].map(([id,label])=>`<button data-act="tLayout" data-id="${id}" aria-pressed="${layout===id}">${icon(id==='list'?'list':'court')}<span>${label}</span></button>`).join('')}
    </div>`;
  const teamFilter=all.length>SEARCHABLE_GAMES?`<label class="tour-filter tour-schedule-search"><span>Find a team</span>
    <input id="schedule-team-query" type="search" data-ctl="scheduleTeamQuery" value="${esc(teamQuery)}" placeholder="Team name" autocomplete="off"></label>`:'';
  const divisions=divisionFilter?`<div class="tour-filter"><span>Division</span>${divisionFilter}</div>`:'';
  const chosenCourt=courts.find(court=>court.key===ctx.tCourt);
  const courtLabel=chosenCourt?.v?`${chosenCourt.c} · ${chosenCourt.v}`:chosenCourt?.c;
  const scope=[teamQuery.trim(),ctx.tdiv&&S.leagues[ctx.tdiv]?.name,courtLabel].filter(Boolean);
  const count=scope.length&&gs.length!==dayGames.length?`${gs.length} of ${dayGames.length} games`:pl1(gs.length,'game');
  const gameCount=`<span id="schedule-game-count">${count}</span>`;
  // One line of controls: the day, then everything else under Filters.
  const filters=`<details class="tour-schedule-disclosure" data-keep-open><summary>Filters${scope.length?` <b class="filter-count">${scope.length}<span class="vh"> on</span></b>`:''}</summary>
      <div class="tour-schedule-filters">${teamFilter}${courtFilter}${divisions}<div class="tour-filter"><span>Layout</span>${viewControl}</div></div>
      <p class="schedule-meta">${scope.length?'':gameCount}<span>Court hours ${esc(hm(dy.start))}–${esc(hm(dy.end))}</span></p></details>`;
  return `${nextGameCard(T,all,layout==='list'?gs:[])}<div class="${layout==='list'?'':'card '}schedule-${layout}" data-tour-schedule="${esc(T.id)}"><div class="schedule-tools">
    <div class="schedule-options">${dayControl}${stepButtons(T)}</div>${filters}</div>
    ${scope.length?`<div class="tour-active-filters">${gameCount}<ul aria-label="Active schedule filters">${scope.map(label=>`<li>${esc(label)}</li>`).join('')}</ul><button class="ghost sm" type="button" data-act="tClearScheduleFilters">Clear filters</button></div>`:''}
  ${layout==='list'?'':scheduleKey(T,all)}
  ${layout==='list'?all[0]?.draft?courtAgenda(gs,emptyMessage):groupedAgenda(gs,emptyMessage,gl):gs.length||editing?`<p id="court-board-hint" class="schedule-meta" hidden>Scroll sideways to see all courts.</p><section id="court-board" data-day="${esc(ctx.tday)}" data-from="${s0}" data-scale="${PX}" aria-label="Court schedule" class="cbwrap" tabindex="0"><div class="cb" style="--court-count:${cols.length};--hr:${60*PX}px"><div class="cb-corner" aria-hidden="true"></div>${cols.map(c=>`<div class="cb-h">${c.v&&courts.some(other=>other.v!==c.v)?`<small>${esc(c.v)}</small>`:''}<b>${esc(c.c)}</b></div>`).join('')}<div class="cb-ax" style="height:${H}px">${ax}${nowL(1)}</div>${cols.map(c=>`<div class="cb-col" data-court="${c.key===TBD_COURT?'':esc(c.key)}" style="height:${H}px">${gs.filter(g=>courtKey(g)===c.key).map(card).join('')}${nowL(0)}</div>`).join('')}</div></section>`:`<p class="muted">${esc(emptyMessage)}</p>`}</div>
  ${tbd.length?`<div class="card"><h3>Time TBD · ${tbd.length}</h3>${gameList(tbd,'')}</div>`:''}
  ${outside.length?`<section class="card"><h3>Games outside the event dates</h3>${agendaByDate(outside)}</section>`:''}`}

function agendaByDate(games){
  const byDate=new Map();
  for(const game of games){
    const date=game.when?.slice(0,10)||'';
    if(!byDate.has(date))byDate.set(date,[]);
    byDate.get(date).push(game);
  }
  return [...byDate].sort(([first],[second])=>(first||'9').localeCompare(second||'9')).map(([day,matches])=>
    `<h4>${day?esc(dayName(day)):'Time TBD'}</h4>${courtAgenda([...matches].sort(byWhen),'')}`).join('');
}

function revealFirstCourtGame(board=$('#court-board')){
  if(!board||!matchMedia('(max-width: 680px)').matches)return;
  const first=board.querySelector('[data-first-court-game]');
  if(!first)return;
  const bounds=board.getBoundingClientRect(),game=first.getBoundingClientRect();
  const railEnd=board.querySelector('.cb-ax').getBoundingClientRect().right+6;
  if(game.right>bounds.right-4)board.scrollLeft+=game.right-bounds.right+4;
  else if(game.left<railEnd)board.scrollLeft+=game.left-railEnd;
}

function poolCard(L,p,rows,places=0){return `<div class="pool"><h4>${oneDivision(L.tour)?`<i class="pool-dot" style="background:${poolColor(p)}"></i>`:''}Pool ${esc(p)}</h4><table><thead><tr><th>Team</th><th class="n">W</th><th class="n">L</th><th class="n"><abbr title="Points for">PF</abbr></th><th class="n"><abbr title="Points against">PA</abbr></th><th class="n">Diff</th></tr></thead><tbody>${rows.map((r,i)=>`<tr${i<places?` class="advancing${i===places-1&&i<rows.length-1?' cut':''}"`:''}><td><span class="pool-team"><b>${i+1}</b>${crest(r.t.id,r.t.name)}<button class="team-link" type="button" data-act="tTeam" data-id="${esc(r.t.id)}">${esc(r.t.name)}</button></span></td><td class="n">${r.w}</td><td class="n">${r.l}</td><td class="n">${r.pf}</td><td class="n">${r.pa}</td><td class="n">${r.diff>0?'+':''}${r.diff}</td></tr>`).join('')}</tbody></table></div>`}
// The teams still in the running for a wild card, best first, with a line under the last one in.
function wildCardRace(T,L,teams,games,spots){
  const gold=rulesFor(T,L).bracket==='gold';
  const places=placesFor(T,L),all=seedOrder2(teams,games,tieOrder(T),places).filter(row=>row.wild),rows=all.slice(0,spots+3);
  if(!spots||!rows.length||!rows.some(row=>row.gp))return '';
  const uneven=new Set(all.map(row=>row.gp)).size>1,finished=poolsDone(L.id);
  const title=places?'Wild cards':'Best records',points=(row,value)=>uneven?(row.gp?value/row.gp:0).toFixed(1):value;
  return `<div class="pool wild-cards"><h4>${title} ${infoTip(`${places?'The best teams left in any pool':'Teams from every pool'}, by winning percentage. Ties go to ${tieText(T)}.${uneven?' Points are shown per game because teams have played a different number of games.':''}`,'How this is ranked')}${uneven?'<small>Points per game</small>':''}</h4>
    <table><thead><tr><th>Team</th><th class="n">W</th><th class="n">L</th><th class="n"><abbr title="Points for${uneven?' per game':''}">PF</abbr></th><th class="n"><abbr title="Points against${uneven?' per game':''}">PA</abbr></th><th class="n">Diff</th></tr></thead><tbody>${rows.map((row,i)=>`<tr${i<spots?` class="advancing${i===spots-1&&i<rows.length-1?' cut':''}"`:''}><td><span class="pool-team"><b>${i+1}</b>${crest(row.t.id,row.t.name)}<span class="wild-team"><button class="team-link" type="button" data-act="tTeam" data-id="${esc(row.t.id)}">${esc(row.t.name)}</button><small>Pool ${esc(row.t.pool)}${i<spots?`<span class="vh">, ${finished?(gold?'plays in Gold':'advances'):gold?'in Gold for now':'advancing for now'}</span>`:''}</small></span></span></td><td class="n">${row.w}</td><td class="n">${row.l}</td><td class="n">${points(row,row.pf)}</td><td class="n">${points(row,row.pa)}</td><td class="n">${row.diff>0?'+':''}${points(row,row.diff)}</td></tr>`).join('')}</tbody></table></div>`;
}
// Director's view before the schedule is published: the pools, and each bracket with its games.
function tDivPlan(T){
  const filters=divChips(T),divs=tDivs(T.id).filter(d=>!ctx.tdiv||d.id===ctx.tdiv),draft=T.scheduleDraft&&T.scheduleDraft.basis===draftBasis(T)&&!eventEnded(T)?T.scheduleDraft:null;
  const ready=divs.filter(d=>lgTeams(d.id).length>=2),waiting=divs.filter(d=>!ready.includes(d));
  const plan=Object.fromEntries(ready.map(d=>{
    if(draft)return [d.id,{brk:draft.brk[d.id]||[],games:draftGames(T).filter(g=>g.league===d.id&&g.stage==='playoff')}];
    const n=lgTeams(d.id).length,rules=rulesFor(T,d),brk=bracketDefs(rules,n,rules.bracket==='only'?0:poolCount(n,d.poolSize));
    return [d.id,{brk,games:brk.flatMap(b=>bracketDocs(d.id,b,()=>({when:'',location:''})).map(g=>({...g,tour:T.id})))}];
  }));
  let brackets='';
  try{bracketPlan=plan;brackets=ready.filter(d=>plan[d.id].brk.length).map(d=>`<section class="bracket-plan"><div class="dhead"><i style="background:${dColor(d.id)}"></i><h2>${esc(d.name)} ${plan[d.id].brk.length>1?'brackets':'bracket'}</h2></div>${draft?'':`<p class="muted">Based on the ${pl1(lgTeams(d.id).length,'team')} registered so far. Times are set when you build the schedule.</p>`}${rulesFor(T,d).bracket==='top2'?`<p class="muted">${esc(advanceText(rulesFor(T,d),poolCount(lgTeams(d.id).length,d.poolSize),'advance'))} to this bracket.</p>`:''}${bracket(d.id)}</section>`).join('')}
  finally{bracketPlan=null}
  return `${filters}${tPoolsCard(T,tTeams(T.id),draft,ready)}${brackets}${waiting.length?`<div class="card"><p class="muted">${waiting.map(d=>`${esc(d.name)} needs at least two teams before it has pools or a bracket.`).join(' ')}</p></div>`:''}`;
}
function tStats(T,games){
  const players=canSeeTournamentStats(gameDayAccount(),T.id),team=S.teams[ctx.statTeam];
  if(team?.tour===T.id){
    const place=team.pool?poolOrder(T,rankTeams(lgTeams(team.league),lgGames(team.league)).filter(row=>row.t.pool===team.pool),tGames(T.id)).findIndex(row=>row.t.id===team.id)+1:0;
    return teamStatsPanel(games,S.teams,team.id,players,esc,{when:fmtWhen,signedIn:Boolean(account),canOpen:game=>gameDay.canOpen(game)&&!T.archive,
      pool:[S.leagues[team.league]?.name,team.pool?`${ord(place)} in Pool ${team.pool}`:''].filter(Boolean).join(' · ')});
  }
  return divChips(T)+statsPanel(games.filter(g=>!ctx.tdiv||g.league===ctx.tdiv),S.teams,players,esc,Boolean(account),game=>gameDay.canOpen(game)&&!T.archive);
}
function tDivView(T){if(role()==='admin'&&!tournamentHasSchedule(T.id)&&T.status!=='complete')return tDivPlan(T);
  const filters=divChips(T),all=tDivs(T.id),ds=all.filter(l=>!ctx.tdiv||l.id===ctx.tdiv),A=role()==='admin';
  return `${filters}${ds.map(L=>{const ts=lgTeams(L.id),gs=lgGames(L.id),rows=rankTeams(ts,gs),pools=[...new Set(ts.map(t=>t.pool).filter(Boolean))].sort(),cr=gs.filter(g=>g.cross).length;
    const rules=rulesFor(T,L),topOnly=(rules.bracket==='top2'||rules.bracket==='gold'&&rules.advance&&bracketsOf(L.id).length>1)&&pools.length&&bracketsOf(L.id).length,places=topOnly?placesFor(T,L):0,sure=pools.reduce((sum,p)=>sum+Math.min(places,ts.filter(t=>t.pool===p).length),0),spots=topOnly&&pools.length>1?Math.max(0,bracketsOf(L.id)[0].teams-sure):0,played=rows.some(row=>row.gp);
    const brackets=bracketsOf(L.id).length,ready=A&&poolsDone(L.id)&&brackets&&!bSeeded(L.id);
    const order=pools.length&&gs.length?outsideOrder(T,tGames(T.id)):'',orderNote=order==='theirs'?`Same order as Exposure Events, checked ${fmtWhen(links[T.id]?.at||localISO(new Date(T.source.at)))}.`:order==='old'&&role()==='admin'?connected(T)?'Scores have changed since Exposure Events last sent its order. It updates here by itself.':'Scores have changed since we last checked Exposure Events. Choose Update schedule to get its order.':'';
    const standings=`<section class="card division-card"><div class="row sp division-head"><h2>${all.length<2?esc(L.name):pools.length&&gs.length?'Pools':'Teams'}${pools.length&&gs.length?infoTip(`${outsideOrder(T,tGames(T.id))==='theirs'?'Teams are in the order Exposure Events gives them.':`Teams are ranked by winning percentage. Ties go to ${tieText(T)}.`} PF is points for and PA is points against.`,'How teams are ranked'):''}</h2><span class="muted">${pl1(ts.length,'team')}</span></div>
    ${ready?`<div class="next"><b>Pool play is finished</b><button class="${all.length===1?'pri':'btn'}" data-act="tSeed" data-id="${esc(T.id)}" data-b="${esc(L.id)}">Choose bracket teams<span class="vh"> for ${esc(L.name)}</span></button></div>`:''}
    ${topOnly&&gs.length?`<p class="muted advance-note">${esc(advanceText({...rules,wild:spots},pools.length,rules.bracket==='gold'?'play':'advance'))} ${rules.bracket==='gold'?'in Gold. The rest play in Silver.':'to the bracket.'}</p>`:''}
    ${pools.length&&gs.length?`<div class="pools${pools.length===1?' single-pool':''}">${pools.map(p=>poolCard(L,p,poolOrder(T,rows.filter(r=>r.t.pool===p),tGames(T.id)),played?places:0)).join('')}${wildCardRace(T,L,ts,gs,spots)}</div>${orderNote?`<p class="muted division-note">${esc(orderNote)}</p>`:''}${cr?`<p class="muted division-note">Includes ${pl1(cr,'crossover game')} between pools.</p>`:''}`
    :`<ul class="team-rows">${ts.map(t=>`<li><button class="team-row-button" type="button" data-act="tTeam" data-id="${esc(t.id)}">${crest(t.id,t.name)}<span><b>${esc(t.name)}</b>${t.club?`<small>${esc(t.club)}</small>`:''}</span>${A?entryPill(T,t):''}${icon('right')}</button></li>`).join('')||'<li class="muted">No teams registered yet.</li>'}</ul>`}</section>`;
    // Once pools are settled the bracket is what everyone came for, so it moves to the top.
    const bracketFirst=gs.length&&brackets&&(straightBracket(T,L.id)||poolsDone(L.id)&&bSeeded(L.id));
    const finals=T.source?gs.filter(g=>g.stage==='playoff').sort(byWhen):[];
    const tree=T.source?finals.length?`<section class="schedule-list"><h2>Bracket games</h2>${courtAgenda(finals,'')}</section>`:'':gs.length?bracket(L.id):'';
    const title=all.length>1?`<h2 class="division-title"><i style="background:${dColor(L.id)}" aria-hidden="true"></i>${esc(L.name)}</h2>`:'';
    return title+(bracketFirst?tree+standings:standings+tree)}).join('')||'<div class="card"><p class="muted">No divisions yet.</p></div>'}`}

const teamSearchTerms=query=>searchText(query).split(' ').filter(Boolean);
const teamSearchText=team=>[team.name,team.club,team.coachName,team.email].map(value=>searchText(value||'')).join('\n');
const matchesTeamSearch=(text,terms)=>text.split('\n').some(field=>terms.every(term=>
  /^\d+$/.test(term)?` ${field} `.includes(` ${term} `):field.includes(term)));
const teamResultCount=(shown,total)=>shown===total?`${total} ${total===1?'team':'teams'}`:`${shown} of ${total} teams`;
let teamSearchAnnouncement;

function filterTournamentTeams(input){
  ctx.tTeamQuery=input.value;
  const section=input.closest('.tour-team-list');
  const terms=teamSearchTerms(input.value),rows=[...section.querySelectorAll('[data-team-search]')];
  let shown=0;
  for(const row of rows){
    row.hidden=!matchesTeamSearch(row.dataset.teamSearch,terms);
    if(!row.hidden)shown++;
  }
  section.querySelector('table').hidden=shown===0;
  section.querySelector('.tour-team-empty').hidden=shown>0;
  const status=section.querySelector('.tour-team-count');
  status.textContent=teamResultCount(shown,rows.length);
  clearTimeout(teamSearchAnnouncement);
  teamSearchAnnouncement=setTimeout(()=>{
    if(status.isConnected)announce(status.textContent);
  },300);
  remember();
}

const teamEntryFee=(event,team)=>+(team.entryFee??(team.paid?team.amount:null)??event.fee)||0;
const paidEntryAmount=(event,team)=>+(team.amount??teamEntryFee(event,team))||0;
/* Entry-fee ledger. team.payments=[{amount,method,note,at}]; older records with only paid/amount read as one payment.
   team.paid stays set (to the latest method) only once the balance is cleared, so existing paid checks keep meaning "paid in full". */
const PAY_METHODS={card:hosted?'Online':'Online (demo)',cash:'Cash',check:'Check',cardip:'Card in person',other:'Other'};
const cents=n=>Math.round((+n||0)*100)/100;
const entryPayments=(event,team)=>Array.isArray(team.payments)?team.payments:team.paid?[{amount:paidEntryAmount(event,team),method:team.paid,note:'',at:team.paidAt||''}]:[];
const entryPaid=(event,team)=>cents(entryPayments(event,team).reduce((sum,payment)=>sum+(+payment.amount||0),0));
const entryDue=(event,team)=>Math.max(0,cents(teamEntryFee(event,team)-entryPaid(event,team)));
const entryState=(event,team)=>!teamEntryFee(event,team)&&!entryPaid(event,team)?'free':entryDue(event,team)<=0?'paid':entryPaid(event,team)>0?'partial':'unpaid';
const entryLedger=(event,team,payments)=>{
  const fee=teamEntryFee(event,team),paid=cents(payments.reduce((sum,payment)=>sum+(+payment.amount||0),0)),last=payments.at(-1);
  return {...team,entryFee:fee,payments,amount:paid,paid:fee&&paid>=fee?(last?.method||'cash'):'',paidAt:last?.at||''};
};
const entryPill=(event,team)=>{const state=entryState(event,team);
  return state==='paid'?'<span class="pill ok">Paid</span>':state==='partial'?`<span class="pill partial">Partial · ${money(entryDue(event,team))} due</span>`:state==='unpaid'?'<span class="pill bad">Unpaid</span>':'<span class="pill">Free</span>'};

function guestTabUrl(event){
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('event',event.id);
  url.searchParams.set('demo','guest');
  return url.pathname+url.search;
}
const TEAM_FILTERS={owing:{label:'Teams that owe entry fees',hint:'Open a team to record a payment, full or partial, or copy the coaches’ emails to send a reminder.'},noroster:{label:'Teams with no roster',hint:'Open a team to add players yourself, or copy the coaches’ emails and ask them to add players with jersey numbers.'}};
const teamFilterMatch=(event,team)=>ctx.tf==='owing'?entryDue(event,team)>0:ctx.tf==='noroster'?!(team.roster||[]).length:true;
// TESTING ONLY: lets a director fill a tournament with made-up teams to try the scheduler.
// It's hidden on the real hosted app. Delete this block (and A.tTestTeams, A.tTestScores) before launch.
const TEST_PLACES=['Lakeside','Summit','River City','Northside','Prairie','Harbor','Oak Grove','Westfield','Cedar','Bayview','Eastgate','Pine Ridge','Granite','Riverbend','Maple','Sunset'];
const TEST_MASCOTS=['Lightning','Select','Hawks','Rush','Storm','Wolves','Blaze','Titans','Comets','Falcons','Bulldogs','Jets','Knights','Panthers','Vipers','Rockets'];
const TEST_FIRST=['Ava','Nia','Jordan','Malik','Sofia','Eli','Kai','Maya','Leo','Zoe','Omar','Ivy','Theo','Lena','Cruz','Remy'];
const TEST_LAST=['Lane','Park','Brooks','Diaz','Reed','Kim','Hayes','Cole','Nguyen','Price','Ford','Shaw','Ruiz','Webb','Bell','Ross'];
const pick=list=>list[Math.floor(Math.random()*list.length)];
const testScoreGames=(T,games=arr('games'))=>games.filter(g=>g.tour===T.id&&g.stage!=='playoff'&&g.status==='scheduled'&&g.home&&g.away);
// Made-up plays that add up to a game's final score, so the stats pages have something to show.
function testPlays(game,teams){
  const events=[],pick=list=>list[Math.floor(Math.random()*list.length)];
  for(const side of ['home','away']){
    const players=rosterFor(teams[game[side]]),target=+(side==='home'?game.hs:game.as)||0;
    if(!players.length)continue;
    const add=play=>{const player=pick(players);events.push({side,playerId:player.id,playerName:player.name,jersey:player.number,period:1+Math.floor(Math.random()*4),id:rid(),at:nowS(),actor:me,version:0,...play})};
    for(let points=0;points<target;){
      const value=[1,2,2,2,3][Math.floor(Math.random()*5)],made=Math.random()<(value===1?.7:value===2?.48:.34)&&points+value<=target;
      add({type:'shot',value,made});if(made)points+=value;
    }
    for(let i=0;i<18+Math.random()*14;i++)add({type:'rebound'});
    for(let i=0;i<target/5;i++)add({type:'assist'});
  }
  return {opening:{home:0,away:0},period:4,events:events.sort((a,b)=>a.period-b.period),audit:[]};
}
const testStatGames=(T,teams=S.teams,games=arr('games'))=>games.filter(g=>g.tour===T.id&&g.status==='final'&&!g.scoring&&rosterFor(teams[g.home]).length&&rosterFor(teams[g.away]).length);
function testStatItems(T){
  const n=T.status==='complete'?0:testStatGames(T).length;
  return n?['-',{act:'tTestStats',id:T.id,icon:'stats',label:`Fill in player stats (${pl1(n,'game')})`,hint:'Demo tool. Made-up plays. Final scores stay the same.'}]:[];
}
function testScoreItems(T){
  const n=T.status==='complete'?0:testScoreGames(T).length;
  return n?['-',{act:'tTestScores',id:T.id,icon:'court',label:`Fill in ${pl1(n,'pool score')}`,hint:'Demo tool. Made-up scores, so you can see the brackets fill in.'}]:[];
}
function testTeamItems(T){
  const open=tDivs(T.id).reduce((n,d)=>n+(+d.maxTeams?spotsLeft(d):0),0);
  if(!open&&tDivs(T.id).every(d=>+d.maxTeams))return [];
  const item=(label,n)=>({act:'tTestTeams',id:T.id,icon:'people',label,hint:'Demo tool. Made-up teams.',attrs:{'data-n':n}});
  return ['-',item('Add 1 test team','1'),open>1&&item(`Fill every division (${open})`,'all')];
}
// Directors can place teams in pools by hand before the schedule is built. Unplaced teams are filled in when it's built.
const poolLetters=(division,count)=>Array.from({length:poolCount(count,division.poolSize)},(_,i)=>String.fromCharCode(65+i));
function tPoolsCard(T,all,draft,divisions){
  const poolOf=t=>draft?draft.pools[t.id]||'':t.pool||'',locked=Boolean(draft);
  const groups=divisions.filter(d=>!straightBracket(T,d.id)).map(d=>({d,teams:all.filter(t=>t.league===d.id).sort((a,b)=>a.name.localeCompare(b.name))})).filter(g=>g.teams.length>=2);
  if(!groups.length)return '';
  const body=groups.map(({d,teams})=>{
    const letters=draft?[...new Set(teams.map(poolOf).filter(Boolean))].sort():poolLetters(d,teams.length),placed=teams.some(t=>letters.includes(t.pool)),cols=[...letters.map(p=>[p,`Pool ${p}`]),['','Not placed yet']];
    const col=([p,label])=>{const members=teams.filter(t=>(letters.includes(poolOf(t))?poolOf(t):'')===p);if(!p&&!members.length)return '';
      return `<div class="pool-pick-col${p?'':' unplaced'}"><h4><span>${p&&oneDivision(T.id)?`<i class="pool-dot" style="background:${poolColor(p)}"></i>`:''}${label}</span><small>${pl1(members.length,'team')}</small></h4>${members.map(t=>`<div class="pool-pick-team">${crest(t.id,t.name)}<span>${esc(t.name)}</span>${locked?'':`<select data-ctl="teamPool" data-id="${esc(t.id)}" aria-label="Pool for ${esc(t.name)}"><option value="">Not placed</option>${letters.map(l=>`<option value="${l}"${t.pool===l?' selected':''}>Pool ${l}</option>`).join('')}</select>`}</div>`).join('')||'<p class="muted">No teams yet.</p>'}</div>`};
    return `<div class="pool-division"><div class="row sp"><h3 tabindex="-1" data-pool-division="${esc(d.id)}">${esc(d.name)} <small class="muted">${pl1(teams.length,'team')} · ${pl1(letters.length,'pool')}</small></h3>${locked?'':`<div class="row"><button class="btn sm" type="button" data-act="tPoolDraw" data-id="${esc(d.id)}">${placed?'Redraw':'Draw randomly'}</button>${placed?`<button class="ghost sm" type="button" data-act="tPoolDraw" data-id="${esc(d.id)}" data-b="clear">Clear</button>`:''}</div>`}</div>
      <div class="pool-pick-cols">${cols.map(col).join('')}</div></div>`;
  }).join('');
  return `<section class="card tour-pools"><div><h2>Pools ${draft?'':infoTip('Optional. Teams you don’t place go into the smallest pool when you build the schedule. The number of pools comes from the division’s setup and how many teams have joined.','How pools are filled')}</h2>${draft?'<p class="muted">From your schedule draft. To change pools, choose Start over on the Schedule tab.</p>':''}</div>${body}</section>`;
}
const saveTeamPools=async(division,assign)=>{
  if(tournamentHasSchedule(S.leagues[division]?.tour))throw new Error('Pools are set once the schedule is saved.');
  await store.editMany('teams',teams=>{const out={};Object.values(teams).filter(t=>t.league===division).forEach(t=>{const pool=assign(t);if((t.pool||'')!==pool)out[t.id]={...t,pool}});return out});
};
// A button can disappear once its job is done. Keep keyboard focus nearby instead of dropping it to the page.
const keepFocus=selector=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(document.activeElement===document.body)$(selector)?.focus({preventScroll:true});
}));
function tTeamsAdmin(T){
  if(ctx.tf&&!TEAM_FILTERS[ctx.tf])ctx.tf='';
  const all=tTeams(T.id),divisionFilter=ctx.tf?'':divChips(T),teams=all.filter(t=>(!ctx.tdiv||t.league===ctx.tdiv)&&teamFilterMatch(T,t)),filter=TEAM_FILTERS[ctx.tf];
  const scheduled=tournamentHasSchedule(T.id),open=tReg(T)==='open',hasSpots=tournamentHasTeamSpots(T),fee=+T.fee||0;
  const collected=cents(all.reduce((sum,team)=>sum+entryPaid(T,team),0));
  const due=cents(all.reduce((sum,team)=>sum+entryDue(T,team),0));
  const hasFees=fee>0||collected>0||due>0;
  const dense=all.length>8,query=dense?ctx.tTeamQuery||'':'';
  const terms=teamSearchTerms(query),shown=teams.filter(t=>matchesTeamSearch(teamSearchText(t),terms)).length;
  const ended=eventEnded(T),canToggle=!scheduled&&!ended,registrationAction=open?'Close registration':deadlinePassed(T)?'Reopen registration':'Open registration';
  const status=T.source?`From ${sourceName(T.source)}`:open?hasSpots?`Registration open${T.regClose?' until '+fmtDate(T.regClose):''}`:'All divisions are full':
    `Registration closed${!scheduled&&!ended&&deadlinePassed(T)?' '+fmtDate(T.regClose):''}`;
  const capacity=canToggle?scheduleFit(T,tDivs(T.id),all):null;
  const addTeam=!canToggle||!hasSpots?'':`<button class="${all.length>=2||capacity?.over?'btn':'pri'}" type="button" data-act="tAddTeam" data-id="${esc(T.id)}">${icon('plus')}Add team</button>`;
  const more=moreMenu([
    canToggle&&{act:'tRegToggle',id:T.id,icon:open?'lock':'check',label:registrationAction,attrs:{'data-state':open?'closed':'open'}},
    all.some(team=>team.email)&&{act:'tCopyCoachEmails',id:T.id,icon:'share',label:'Copy coach emails'},
    ...(hosted||scheduled||T.owner?[]:testTeamItems(T)),
  ],{name:'More team actions'});
  const facts=T.source?status:[status,fee?`${money(fee)} per team`:'Free to enter',hosted||!hasFees?'':'Demo payments'].filter(Boolean).join(' · ');
  return `${filter?`<section class="card team-filter-note" aria-live="polite"><div><h2>${esc(filter.label)}</h2><p class="muted">${teams.length?`Showing ${teams.length} of ${all.length} teams`:'All caught up. No teams match.'}${teams.length?infoTip(esc(filter.hint),'What to do next'):''}</p></div>
    <div class="row">${teams.length?`<button class="btn" type="button" data-act="tCopyCoachEmails" data-id="${esc(T.id)}">Copy coach emails</button>`:''}<button class="btn" type="button" data-act="tTeamFilter" data-id="">Show all teams</button></div></section>`:''}
  <section class="card tour-team-list" data-tour-roster="${esc(T.id)}"><header class="tour-team-head"><div><h2 tabindex="-1">Teams</h2><p class="muted">${esc(facts)}</p></div>
    ${hasFees?`<dl class="tour-fees"><div><dt>Collected</dt><dd>${money(collected)}</dd></div><div${due?' class="due"':''}><dt>Outstanding</dt><dd>${money(due)}</dd></div></dl>`:''}
    ${addTeam||more?`<div class="row">${addTeam}${more}</div>`:''}</header>
  ${dense?`<div class="tour-team-filters"><label class="tour-filter"><span class="vh">Find a team</span>
    <input id="tour-team-query" data-ctl="tourTeamQuery" type="search" autocomplete="off" placeholder="Find a team or coach" value="${esc(query)}" aria-controls="tour-team-results"></label>${divisionFilter}
    <p class="tour-team-count muted">${teamResultCount(shown,teams.length)}</p></div>
    <p class="tour-team-empty muted"${shown?' hidden':''}>No teams match.</p>`:divisionFilter}
  ${dense||teams.length?`<table class="tour-team-table" id="tour-team-results"${dense&&!shown?' hidden':''}>
    <thead><tr><th scope="col">Team</th><th scope="col">Division</th><th scope="col">Coach</th><th scope="col" class="n">Players</th>
      ${hasFees?'<th scope="col">Entry fee</th>':''}${ctx.tf==='owing'?'<td></td>':''}</tr></thead>
    <tbody>${teams.map(t=>{
      const division=S.leagues[t.league];
      const name=esc(t.name),id=esc(t.id);
      const amount=teamEntryFee(T,t);
      const coach=`<span>${esc(t.coachName||'No coach listed')}</span>${t.email?`<small>${esc(t.email)}</small>`:''}${t.phone?`<small>${esc(t.phone)}</small>`:''}`;
      const search=dense?teamSearchText(t):'';
      return `<tr class="team-row" data-id="${id}" data-act="tTeam"${dense?` data-team-search="${esc(search)}"${matchesTeamSearch(search,terms)?'':' hidden'}`:''}>
        <th scope="row" data-col="team"><span class="team-cell">${crest(t.id,t.name)}<span><button class="team-link" type="button" data-act="tTeam" data-id="${id}">${name}</button>${t.club?`<small>${esc(t.club)}</small>`:''}</span></span></th>
        <td data-col="division"><span>${esc(division?.name||'No division')}</span>${t.pool?`<small>Pool ${esc(t.pool)}</small>`:''}</td>
        <td data-col="coach">${coach}</td>
        <td data-col="roster" class="n">${(t.roster||[]).length}</td>
        ${hasFees?`<td data-col="payment">${entryPill(T,t)}${amount?`<small>${entryState(T,t)==='partial'?`${money(entryPaid(T,t))} of ${money(amount)}`:money(amount)}</small>`:''}</td>`:''}
        ${ctx.tf==='owing'?`<td data-col="actions"><button class="btn sm" type="button" data-act="tPaid" data-id="${id}">Record payment<span class="vh"> for ${name}</span></button></td>`:''}
      </tr>`;
    }).join('')}</tbody>
  </table>`:'<p class="muted">No teams yet. Coaches can register once registration is open, or you can add a team yourself.</p>'}</section>
  `;
}
function tTeamsCoach(T){const mine=tTeams(T.id).filter(mineT);
  return mine.map(t=>{const L=S.leagues[t.league],gs=lgGames(t.league).filter(g=>g.home===t.id||g.away===t.id),r=rankTeams(lgTeams(t.league),lgGames(t.league)).find(x=>x.t.id===t.id);
    const fee=teamEntryFee(T,t),due=entryDue(T,t),paidSoFar=entryPaid(T,t),name=esc(t.name),id=esc(t.id),title=`entry-team-${id}`;
    const edit=guestPreview()||hosted?'':`<button class="btn sm" data-act="tEditTeam" data-id="${id}">Edit team & roster<span class="vh"> for ${name}</span></button>`;
    return `<section class="card coach-team" aria-labelledby="${title}"><header><h2 id="${title}" tabindex="-1">${crest(t.id,t.name)}${name}</h2>${r&&r.gp?`<b class="coach-record" aria-label="${r.w} wins, ${r.l} losses">${r.w}–${r.l}</b>`:''}
      <p class="muted">${[esc(L?.name||''),t.pool?'Pool '+esc(t.pool):'',t.club?esc(t.club):''].filter(Boolean).join(' · ')}</p></header>
    ${fee&&due>0?`<div class="next"><div><b>${money(due)} entry fee due</b><span class="muted">${paidSoFar>0?`${money(paidSoFar)} of ${money(fee)} paid. `:''}Your spot is held.</span></div>${guestPreview()?'':`<button class="pri" data-act="tPay" data-id="${id}">Pay ${money(due)}<span class="vh"> entry fee balance for ${name}</span></button>`}</div>`:''}
    <div class="coach-cols"><div class="schedule-list" data-tour-coach="${esc(T.id)}"><h3>Games</h3>${gs.length?agendaByDate(gs):'<p class="muted">Games show up here once the director builds the schedule.</p>'}</div>
    <div><div class="row sp"><h3>Roster</h3>${edit}</div>${(t.roster||[]).length?`<ol class="coach-roster">${byNumber(t.roster).map(p=>`<li><b>${esc(p.num||'–')}</b><span>${esc(p.name)}</span></li>`).join('')}</ol>`:'<p class="muted">No players yet. Add names and jersey numbers so live stats credit the right player.</p>'}
    ${fee&&due<=0&&paidSoFar>0?`<p class="muted coach-paid">Entry fee paid in full${hosted?'':' (demo)'}: ${money(paidSoFar)}</p>`:''}</div></div></section>`}).join('')}
// The director's first screen: what needs attention, what is live, what is next. The event's details fold away below.
function tOverview(T,games,next){
  const groups=groupAgenda(games,nowS(),+T.gameLen||50).filter(({key})=>key!=='done');
  const shown=groups.reduce((n,{games:list})=>n+Math.min(3,list.length),0);
  const closed=T.status==='complete';
  return `<section class="card tour-event-status" data-tournament="${esc(T.id)}"><h2>${closed?'Results are locked':esc(next.t)}</h2>
    ${T.source?'':tSteps(T)}
    ${closed?'':tWarn(T).map(item=>`<div class="warn"><div><b>${esc(item.t)}${item.tip?infoTip(esc(item.tip),'What to do about it'):''}</b>${item.s?`<p class="muted">${esc(item.s)}</p>`:''}</div>${stepBtn(item,T.id,'btn')}</div>`).join('')}</section>
  ${sourceCard(T)}
  ${groups.length?`<section class="schedule-list tour-next-up">${agendaGroups(groups,{limit:3,day:true})}
    ${shown<games.length?`<button class="btn show-all" type="button" data-act="ttab" data-tab="board">View all ${games.length} games</button>`:''}</section>`:''}
  <details class="card tour-event-info" data-keep-open${games.length?'':' open'}><summary>Event details</summary>${eventFacts(T)}</details>`;
}
const tInfo=T=>`<section class="tour-event-info"><h2 class="vh">Event info</h2>${eventFacts(T)}</section>`;
function eventFacts(T){
  const detail=(key,value)=>`<div><dt>${key}</dt><dd>${value}</dd></div>`;
  const registration=tournamentRegistration(T);
  const capacities=tDivs(T.id).map(division=>{
    const count=lgTeams(division.id).length,max=+division.maxTeams;
    const total=max?`${count} of ${max} teams`:`${count} team${count===1?'':'s'}`;
    return `<span class="info-division">${esc(division.name)} <small>${total}</small></span>`;
  });
  const hours=tDates(T.start,T.end).map(date=>{
    const day=tournamentHours(T,date);
    return detail(esc(dayName(date)),esc(hm(day.start))+' – '+esc(hm(day.end)));
  });
  const signUp=registration==='open'&&canStartPurchase(T.id);
  const formats=tDivs(T.id).map(d=>{const rules=rulesFor(T,d);return {name:d.name,label:rules.bracket==='only'?'Single elimination':rules.bracket==='none'?'Pool play only':'Pool play to bracket',g:guaranteeParts(rules),advance:rules.bracket==='top2'?advanceText(rules,d.maxTeams?poolCount(+d.maxTeams,d.poolSize):2,'advance'):''}});
  const sameFormat=new Set(formats.map(f=>f.label+f.g.text+f.advance)).size<2;
  const g=formats[0]?.g||guaranteeParts(T),fee=+T.fee?money(T.fee):'Free';
  const regText=registration==='open'?`Open${T.regClose?` until ${esc(fmtDate(T.regClose))}`:''}`:registration==='full'?'Full':'Closed';
  const several=(T.venues||[]).length>1;
  const fact=(art,name,main,rows,more='')=>`<section class="fact"><h3>${icon(art)}${name}</h3><strong>${main}</strong><dl>${rows.filter(Boolean).join('')}</dl>${more}</section>`;
  const crests=tTeams(T.id).slice(0,24).map(t=>`<li><button type="button" data-act="tTeam" data-id="${esc(t.id)}" aria-label="${esc(t.name)}" title="${esc(t.name)}">${crest(t.id,t.name)}</button></li>`).join('');
  const venues=T.venues||[],capped=tDivs(T.id).every(d=>+d.maxTeams),filled=tTeams(T.id).length;
  return `<div class="event-facts">
    ${fact('games','When',esc(tRange(T)),hours)}
    ${fact('pin','Where',several?`${venues.length} venues`:esc(venues[0]?.name||T.city||'Venue TBD'),[
      several?'':detail('Courts',(venues[0]?.courts||[]).map(esc).join(', ')||'To be announced'),
      ...(several?venues.map(v=>detail(esc(v.name),(v.courts||[]).map(esc).join(', ')||'Courts to be announced')):[]),T.city?detail('City',esc(T.city)):''])}
    ${fact('people','Teams',capped&&capacities.length?`${filled} of ${tCap(T)} teams`:pl1(filled,'team'),[
      detail(capacities.length===1?'Division':'Divisions',capacities.join('')||'None'),T.source?'':detail('Entry fee',+T.fee?`${esc(fee)} per team`:'Free'),signUp||T.source?'':detail('Registration',regText)],crests?`<ul class="crest-wall">${crests}</ul>`:'')}
    ${T.source?fact('trophy','Format',capacities.length>1?`${capacities.length} divisions`:'Pool play',[detail('Time per game',esc(+T.gameLen||50)+' minutes')]):fact('trophy','Format',sameFormat?`${pl1(g.total,'game')} guaranteed`:'By division',[
      ...(!sameFormat?formats.map(f=>detail(esc(f.name),`${f.label}<small>${esc(pl1(f.g.total,'game'))} guaranteed${f.advance?`. ${esc(f.advance)}`:''}</small>`)):
        [detail('Format',`${esc(formats[0]?.label||'Pool play to bracket')}${formats[0]?.advance?`<small>${esc(formats[0].advance)}</small>`:''}`),g.bracket&&g.pool?detail('Games',`${pl1(g.pool,'pool game')} and ${pl1(g.bracket,'bracket game')}`):'']),
      detail('Time per game',esc((+T.gameLen||50)+(+T.buffer||0))+' minutes'),detail('Team rest','At least '+esc(T.minRest||0)+' minutes'),
      detail('Daily limit',esc(T.maxPerDay||3)+(allFormat(T,'only')?' games per team':' pool games per team'))])}
  </div>`}

/* ----- setup wizard ----- */
const TWZ=[['event','Event'],['courts','Courts & hours'],['divs','Divisions'],['rules','Game rules'],['reg','Registration'],['review','Review']];
const includesPools=bracket=>bracket!=='only';
function tournamentDivisionUpdates({leagues,teams,games},event,previous,drafts){
  const current=Object.values(leagues).filter(division=>division.tour===event.id);
  const byId=new Map(previous.map((division,order)=>[division.id,{division,order}]));
  const staged=new Set(drafts.map(division=>division.id));
  const updates={};
  const stale='The divisions changed in another tab. Reopen the editor to review them.';
  if(current.length!==previous.length||current.some(division=>!byId.has(division.id)))throw new Error(stale);
  for(const division of current){
    if(staged.has(division.id))continue;
    if(Object.values(teams).some(team=>team.league===division.id))throw new Error(`${division.name} has registered teams. Move or remove them before deleting the division.`);
    if(Object.values(games).some(game=>game.league===division.id))throw new Error(`${division.name} has scheduled games. Remove them before deleting the division.`);
    updates[division.id]=null;
  }
  const settings=(division,order)=>{
    const {bracket,basis,guarantee,advance,wild}=rulesFor(event,division),top=includesPools(bracket)&&bracket!=='none';
    return {name:division.name,maxTeams:+division.maxTeams||'',poolSize:+division.poolSize||4,order,bracket,basis:basis||'pool',guarantee:+guarantee||3,advance:top&&+advance||0,wild:top&&+wild||0};
  };
  const names=new Set();
  drafts.forEach((draft,order)=>{
    const existing=leagues[draft.id],entry=byId.get(draft.id),desired=settings(draft,order);
    let division;
    if(existing){
      const prior=settings(entry.division,entry.order);
      const saved=settings(existing,existing.order??entry.order);
      const changed=Object.entries(desired).filter(([key,value])=>value!==prior[key]);
      if(changed.some(([key,value])=>saved[key]!==prior[key]&&saved[key]!==value))throw new Error(stale);
      division={...existing,...Object.fromEntries(changed)};
      const registered=Object.values(teams).filter(team=>team.league===division.id).length;
      if(+division.maxTeams&&+division.maxTeams<registered&&+division.maxTeams!==+existing.maxTeams){
        throw new Error(`${division.name} has ${registered} registered teams. Set a team limit of at least ${registered}.`);
      }
      // With one bracket for every team, these only set the seeds, so the games stay the same.
      const fixedByGames=['bracket','basis','guarantee',...(desired.bracket==='all'?[]:['advance','wild'])];
      if(changed.some(([key])=>fixedByGames.includes(key))&&Object.values(games).some(game=>game.league===division.id)){
        throw new Error(`Remove the existing schedule before changing the format or games for ${division.name}.`);
      }
      if(changed.length)updates[draft.id]=division;
    }else{
      division={...desired,tour:event.id,sport:event.sport,status:'registration',allowTeams:false,
        requireCheckin:false,noPlayoffs:desired.bracket==='none',created:nowS(),...(event.sample?{sample:true}:{})};
      updates[draft.id]=division;
    }
    const name=division.name.toLowerCase();
    if(names.has(name))throw new Error(`Two divisions are named ${division.name}. Give each division a unique name.`);
    names.add(name);
  });
  return updates;
}

const divisionRules=({bracket,basis,guarantee,advance,wild})=>({bracket,basis,guarantee,advance,wild});
function saveTournamentSetup(id,original,changes,previous,drafts){
  return store.editCollections(['tours','games','teams','leagues','sports','incidents'],records=>{
    const {tours,games,teams,sports}=records;
    const current=tours[id];
    const updates={};
    if(!original){
      let sport=Object.values(sports).find(item=>/basket/i.test(item.name)&&!item.sample)?.id;
      if(!sport){
        sport=rid();
        updates.sports={[sport]:{name:'Basketball',minRoster:5,maxRoster:15,minToPlay:5,ejectionGames:1,allowTies:false}};
      }
      const allowReg=!tournamentCapacity(changes,drafts).over&&!scheduleFit({...changes,id},drafts).over;
      const event={...changes,id,sport,allowReg,status:'',created:nowS(),...ownedBy()};
      return {...updates,tours:{[id]:event},leagues:tournamentDivisionUpdates(records,event,previous,drafts)};
    }
    if(!current)throw new Error('This tournament is no longer available.');
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    if(Object.entries(changes).some(([key,value])=>!same(current[key],original[key])&&!same(current[key],value))){
      throw new Error('Tournament settings changed in another tab. Reopen the editor to review them.');
    }
    const next={...current,...changes};
    const scheduled=Object.values(games).filter(game=>game.tour===current.id&&game.when);
    if(['start','end','days','venues','gameLen'].some(field=>Object.hasOwn(changes,field))){
      for(const game of scheduled){
        const day=game.when.slice(0,10);
        const matchup=`${teams[game.home]?.name||'TBD'} vs ${teams[game.away]?.name||'TBD'}`;
        const problem=tournamentPlacementError(next,game);
        if(problem&&problem!==tournamentPlacementError(current,game)){
          throw new Error(`${matchup} is on the published schedule for ${dayName(day)}. Keep that date and court available for its game.`);
        }
      }
    }
    if(['start','gameLen','buffer','minRest','maxPerDay'].some(field=>Object.hasOwn(changes,field))){
      const placements=new Map(scheduled.map(game=>[game.id,game]));
      const problem=scheduleConflict(next,scheduled,placements,teams);
      if(problem&&problem!==scheduleConflict(current,scheduled,placements,teams))throw new Error(problem);
    }
    const divisions=tournamentDivisionUpdates(records,next,previous,drafts);
    if(tReg(current,games)==='open'){
      const registered=Object.values(teams).filter(team=>team.tour===id);
      const before=tournamentCapacity(current,previous,registered);
      const after=tournamentCapacity(next,drafts.map(draft=>divisions[draft.id]||records.leagues[draft.id]),registered);
      if(after.over&&(before.needed!==after.needed||before.slots!==after.slots)){
        throw new Error(`${courtCapacitySummary(after)}. Add court time, lower the team limits, or close registration first.`);
      }
    }
    if(Object.keys(divisions).length)updates.leagues=divisions;
    if(Object.keys(changes).length)updates.tours={[id]:next};
    if(changes.tiebreakers){
      const reseeded=Object.assign({},...previous.map(({id:lid})=>records.leagues[lid]).filter(Boolean).map(league=>{
        const fixtures=Object.values(games).filter(game=>game.league===league.id);
        const before=leagueSeedOrder(league,Object.values(teams).filter(team=>team.league===league.id),fixtures,current);
        return autoSeed({league,event:next,teams,fixtures,incidents:records.incidents,previous:before});
      }));
      if(Object.keys(reseeded).length)updates.games=reseeded;
    }
    if(next.fee!==current.fee){
      const registered=Object.values(teams).filter(team=>team.tour===current.id&&team.entryFee==null);
      if(registered.length)updates.teams=Object.fromEntries(registered.map(team=>[team.id,{
        ...team,entryFee:teamEntryFee(current,team),...(team.paid&&team.amount==null?{amount:paidEntryAmount(current,team)}:{}),
      }]));
    }
    return updates;
  });
}

async function setTournamentRegistration(original,open,replacement){
  await store.editMany('tours',(tours,{games,leagues,teams})=>{
    const event=tours[original.id];
    if(!event)throw new Error('This tournament is no longer available.');
    if(tournamentHasSchedule(event.id,games)||event.status==='complete')throw new Error('Team registration closed when the schedule was set.');
    if(open&&eventEnded(event))throw new Error('Update the tournament dates before reopening registration.');
    if(open&&replacement===undefined&&deadlinePassed(event))throw new Error('The deadline has passed. Open registration again to set a new deadline.');
    if(replacement!==undefined&&event.regClose!==original.regClose&&event.regClose!==replacement){
      throw new Error('The registration deadline changed. Close this form and review the current date.');
    }
    if(replacement&&(replacement<today()||replacement>(event.end||event.start))){
      throw new Error('Choose a deadline between today and the last tournament day.');
    }
    return {[event.id]:{...event,allowReg:open,...(replacement!==undefined?{regClose:replacement}:{})}};
  },['games','leagues','teams']);
  toast(open?'Registration is open.':'Registration closed.');
}

// A new tournament's setup can be saved part-way and finished later (kept in this browser).
const tourDraftKey='quantatracker-tournament-draft';
const tourDraft=()=>{try{return JSON.parse(localStorage.getItem(tourDraftKey)||'null')}catch(e){return null}};
const setTourDraft=d=>{try{d?localStorage.setItem(tourDraftKey,JSON.stringify(d)):localStorage.removeItem(tourDraftKey)}catch(e){}};
const newTourLabel=()=>{const d=tourDraft();return d?`Continue ${d.w?.name?'“'+esc(d.w.name)+'”':'draft'}`:'New tournament'};
const newDivision=(like={bracket:'gold',basis:'pool',guarantee:3})=>({id:rid(),name:'',maxTeams:8,poolSize:4,...divisionRules(like)});
function tourWizard(T,initialStep='event',{onCancel,onSave}={}){const edit=!!T,od=edit?tDivs(T.id):[];
  const w=edit?{...JSON.parse(JSON.stringify(T)),divs:od.map(l=>({id:l.id,name:l.name,maxTeams:l.maxTeams||'',poolSize:l.poolSize||4,...divisionRules(rulesFor(T,l)),saved:true,n:lgTeams(l.id).length})),venues:(T.venues||[]).map(v=>({id:v.id,name:v.name,courts:(v.courts||[]).length,names:v.courts})),gameLen:(+T.gameLen||50)+(+T.buffer||0),buffer:0}
    :{name:'',city:'',start:'',end:'',divs:[newDivision()],venues:[{id:rid(),name:'',courts:2}],days:[],gameLen:60,buffer:0,minRest:60,maxPerDay:3,bracketStart:'last',tiebreakers:[...NEW_TIEBREAKERS],fee:'',regClose:''};
  let step=edit?Math.max(0,TWZ.findIndex(([key])=>key===initialStep)):0,seen=edit?TWZ.length-1:0;
  const saved=edit?null:tourDraft(),resumed=Boolean(saved?.w);let showResumed=resumed;
  if(resumed){Object.assign(w,saved.w);
    // Drafts saved before divisions had their own format.
    w.divs=w.divs.map(d=>({bracket:w.bracket||'gold',basis:w.basis||'pool',guarantee:w.guarantee||3,...d}));step=Math.min(Math.max(0,+saved.step||0),TWZ.length-1);seen=Math.max(step,Math.min(+saved.seen||0,TWZ.length-1))}
  const keepDraft=()=>{if(!edit)setTourDraft({w,step,seen,at:nowS()})};
  const syncDays=()=>{w.days=tDates(w.start,w.end).map(d=>(w.days||[]).find(x=>x.date===d)||{date:d,start:'08:00',end:'20:00'})};syncDays();
  const poolSetup=d=>{
    const n=+d.maxTeams||0,size=Math.min(6,Math.max(3,Math.round(+d.poolSize)||4)),pools=n>1?poolCount(n,d.poolSize):0;
    const small=pools?Math.floor(n/pools):size,large=pools?Math.ceil(n/pools):size,poolmates=Math.max(1,small-1);
    // Playing fewer games than there are pool-mates only works when every team goes on to a bracket.
    const from=['all','gold'].includes(d.bracket)?1:poolmates,to=pools===1?poolmates:Math.min(pools?n-1:9,poolmates+3);
    const games=Math.min(Math.max(to,from),Math.max(from,includesBracket(d)?+d.guarantee-1:Math.max(+d.guarantee||3,poolmates)));
    // Top teams only: every choice leaves at least one team out, or it would be "every team". Gold leaves two for Silver.
    const gold=d.bracket==='gold',limit=n-(gold?2:1),half=Math.ceil(n/2),none=+d.advance===BEST_RECORDS&&pools!==1;
    const most=pools===1?Math.max(2,limit):pools?Math.max(1,Math.min(small,Math.floor(limit/pools))):size-1,least=pools===1?2:1;
    const usual=!gold?(pools===1?4:2):pools===1?half:Math.floor(half/(pools||1));
    const advance=none?BEST_RECORDS:Math.min(most,Math.max(least,+d.advance||usual));
    const leastWild=none?2:0,mostWild=none?(pools?limit:16):pools===1?0:pools?Math.max(0,limit-advance*pools):4;
    const wild=Math.min(mostWild,Math.max(leastWild,+d.advance?+d.wild||0:gold&&pools?half-advance*pools:+d.wild||0));
    return {n,size,pools,small,large,poolmates,from,to:Math.max(to,from),games,least,most,advance,leastWild,mostWild,wild};
  };
  const finalRules=d=>{
    if(d.bracket==='only')return {bracket:'only',basis:'pool',guarantee:1};
    const kept={bracket:d.bracket,basis:includesBracket(d)?'total':'pool',guarantee:+d.guarantee||3},{n,games,poolmates,advance,wild}=poolSetup(d),top=d.bracket==='top2'||d.bracket==='gold'&&n>=6?{advance,wild}:{advance:d.bracket==='all'&&[1,BEST_RECORDS].includes(+d.advance)?+d.advance:0,wild:0};
    // A division that already exists keeps its saved rules until someone changes them here.
    if(d.saved&&!d.touched&&!(n>1&&poolTarget(kept)>=n))return {...kept,advance:d.advance,wild:d.wild};
    return {...(games<poolmates?{bracket:d.bracket,basis:'total',guarantee:games+1}:{bracket:d.bracket,basis:'pool',guarantee:games}),...top};
  };
  const finalDivisions=()=>w.divs.map(d=>{const {saved,touched,n,...rest}=d;return {...rest,...finalRules(d)}});
  const uses=test=>w.divs.some(d=>test(d.bracket));
  const eventDetails=()=>({
    name:w.name,city:w.city,start:w.start,end:w.end||w.start,
    venues:w.venues.map(v=>({id:v.id,name:v.name,courts:Array.from({length:Math.min(20,+v.courts)||0},(_,i)=>v.names?.[i]||'Court '+(i+1))})),
    days:w.days.map(day=>({...day})),...(edit&&+w.gameLen===(+T.gameLen||50)+(+T.buffer||0)?{gameLen:T.gameLen,buffer:T.buffer}:{gameLen:+w.gameLen,buffer:0}),minRest:+w.minRest,
    maxPerDay:+w.maxPerDay,...(edit?{}:finalRules(w.divs[0]||newDivision())),bracketStart:w.bracketStart||'last',tiebreakers:tieOrder(w),
    fee:+w.fee||0,regClose:w.regClose||'',
  });
  const initial=edit?eventDetails():null;
  const wizardDraft=()=>JSON.stringify([eventDetails(),w.venues.map(v=>String(v.courts)),
    w.divs.map(d=>[d.id,d.name,String(d.maxTeams),+d.poolSize,d.bracket,d.basis,String(d.guarantee),+d.advance||0,+d.wild||0])]);
  const originalDraft=wizardDraft();
  // How pool results turn into seeds, in the terms of this division: which finishers make Gold, or who seeds first.
  const seedNote=d=>{
    const {n,pools}=poolSetup(d);
    if(d.bracket==='none')return 'This sets the order of each pool.';
    if(+d.advance===BEST_RECORDS)return 'Pool finish doesn’t count, only this order.';
    if(d.bracket==='all'&&+d.advance===1)return 'Pool winners get the top seeds. This order sets the rest.';
    if(pools===1)return `Teams are seeded in this order.${d.bracket==='gold'&&!n?' The top half play in Gold.':''}`;
    if(d.bracket!=='all'&&n)return `This sets each pool’s places${poolSetup(d).wild?' and who gets the wild cards':''}.`;
    return `Pool winners get the top seeds, then second-place teams, and so on.${d.bracket==='gold'&&!n?' The top half play in Gold.':''}`;
  };
  let rankOpen=false;
  const tieList=d=>{
    const used=tieOrder(w),spare=NEW_TIEBREAKERS.filter(rule=>!used.includes(rule));
    return `<section class="rank-rules"><div class="row tie-head"><h4>How teams are ranked</h4>${infoTip('This decides pool places, wild cards and bracket seeds. The app starts at the top of the list. If teams are still tied, it moves to the next one. Head-to-head only counts if all the tied teams played each other. Changing this later updates the standings and the bracket, unless you have edited the bracket teams or a bracket game has started.','How ranking works')}<button type="button" class="btn sm" data-x="rankOpen" aria-expanded="${rankOpen}">${rankOpen?'Done':'Change'}</button></div>
    ${rankOpen?'':`<ol class="rank-line">${['Winning percentage',...used.map(rule=>TIEBREAKERS[rule].label)].map(label=>`<li>${label}</li>`).join('')}</ol>`}<p class="hint">${seedNote(d)} If teams are tied, the next rule decides.${w.divs.length>1?' Every division uses the same order.':''}</p>
    ${rankOpen?`<ol class="tie-list"><li class="tie-first"><b class="tie-rank">1</b><span class="tie-name"><b>Winning percentage</b><small>Always first. Everything below breaks ties.</small></span></li>${used.map((rule,i)=>`<li data-tie="${rule}"><span class="tie-grip" aria-hidden="true">⠿</span><b class="tie-rank">${i+2}</b><span class="tie-name"><b>${TIEBREAKERS[rule].label}</b><small>${TIEBREAKERS[rule].note}</small></span>
      <button type="button" class="btn sm" data-x="tieUp" data-i="${i}" aria-label="Move ${TIEBREAKERS[rule].label} up"${i?'':' disabled'}>↑</button><button type="button" class="btn sm" data-x="tieDown" data-i="${i}" aria-label="Move ${TIEBREAKERS[rule].label} down"${i<used.length-1?'':' disabled'}>↓</button><button type="button" class="ghost sm" data-x="tieOff" data-i="${i}" aria-label="Don’t use ${TIEBREAKERS[rule].label}"${used.length>1?'':' disabled'}>×</button></li>`).join('')}</ol>
    ${spare.length?`<div class="tie-spare"><span>Not used:</span>${spare.map(rule=>`<button type="button" class="btn sm" data-x="tieOn" data-rule="${rule}">+ ${TIEBREAKERS[rule].label}</button>`).join('')}</div>`:''}
    <p class="hint">If teams are still tied after all of these, you choose.</p>`:''}</section>`;
  };
  const redrawTies=(sh,focus)=>{sh.querySelector('.rank-rules').outerHTML=tieList(w.divs.find(d=>d.id===openDivision));if(focus)(sh.querySelector(`[data-tie="${focus[0]}"] [data-x="${focus[1]}"]:not(:disabled)`)||sh.querySelector(`[data-tie="${focus[0]}"] button:not(:disabled)`)||sh.querySelector('.tie-list button:not(:disabled)')).focus({preventScroll:true})};
  const dragTies=sh=>{
    sh.onpointerdown=e=>{
      const item=e.target.closest('.tie-list [data-tie]');if(!item||e.target.closest('button')||e.button)return;
      // On touch only the grip drags, so the list can still be scrolled.
      if(e.pointerType!=='mouse'&&!e.target.closest('.tie-grip'))return;
      e.preventDefault();item.classList.add('dragging');
      const move=ev=>{
        const others=[...item.parentElement.children].filter(li=>li!==item&&li.dataset.tie);
        const next=others.find(li=>{const box=li.getBoundingClientRect();return ev.clientY<box.top+box.height/2})||null;
        if(item.nextElementSibling!==next)item.parentElement.insertBefore(item,next);
      };
      const drop=()=>{
        removeEventListener('pointermove',move);removeEventListener('pointerup',drop);removeEventListener('pointercancel',drop);
        w.tiebreakers=[...item.parentElement.children].map(li=>li.dataset.tie).filter(Boolean);
        if(item.isConnected)redrawTies(sh);
      };
      addEventListener('pointermove',move);addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
    };
  };
  const inp=(k,label,type='text',x='')=>`<label>${label}<input data-k="${k}" type="${type}" value="${esc(w[k]??'')}"${x}></label>`;
  const fake=()=>({...w,venues:w.venues.map(v=>({name:v.name||'Venue',courts:Array.from({length:Math.min(20,+v.courts)||0},(_,i)=>'Court '+(i+1))}))});
  const capacity=()=>tournamentCapacity(fake(),finalDivisions(),edit?tTeams(T.id):[]);
  let openDivision=w.divs.length===1||!edit?w.divs[0]?.id:'';
  // Most events keep the same hours, so the days share one row until someone asks for more.
  let eachDay=false;
  const sameHours=()=>!eachDay&&w.days.length>0&&w.days.every(d=>d.start===w.days[0].start&&d.end===w.days[0].end);
  const playKind=d=>d.bracket==='only'?'bracket':d.bracket==='none'?'pools':'both';
  const lastBracket=new Map();
  const oneOrMore=(a,b)=>a===b?`${a}`:`${a} or ${b}`;
  // What the choices add up to, so nothing is left to work out.
  const divisionPlan=d=>{
    const {n,pools,size,small,large,poolmates,games,advance,wild}=poolSetup(d),spots=Math.max(0,advance)*pools+wild,rules=finalRules(d),total=n>1?estGames(rules,n,d.poolSize):0;
    const advancing=advanceText({advance,wild},pools||2,'move'),bracketTeams=pools?spots:'teams';
    const all=total?` ${pl1(total,'game')} in this division if it fills up.`:'';
    if(d.bracket==='only')return {short:'Bracket only',strong:'Every team plays until it loses.',rest:all.trim()};
    const poolGames=games===poolmates?oneOrMore(small-1||1,large-1||1):games>poolmates&&(small!==large||n*(games-poolmates)%2)?`${games} or more`:games,setup=pools?poolText(n,pools):`Pools of about ${size}`;
    const next={all:'one bracket for every team',gold:n&&n<6?'one bracket':'Gold and Silver',top2:`top ${bracketTeams} to a bracket`}[d.bracket];
    const least=games+(['all','gold'].includes(d.bracket)?1:0);
    return {
      short:d.bracket==='none'?`${setup}, no bracket`:`${setup}, then ${next}`,
      strong:`Every team plays at least ${pl1(least,'game')}.`,
      rest:`${poolGames} in pool play${{all:', then 1 or more in the bracket.',gold:n>=6?`, then 1 or more in a bracket. ${advanceText({advance,wild},pools,'play')} in Gold, and the other ${n-spots} in Silver.`:', then 1 or more in a bracket.',top2:`. ${advancing} on${pools?` to ${/^(8|11|18)$/.test(bracketTeams)?'an':'a'} ${bracketTeams}-team bracket`:''}.`,none:'.'}[d.bracket]}${all}`,
      note:d.bracket==='gold'&&n&&n<6?'Gold and Silver need at least 6 teams, so this would be one bracket.':'',
    };
  };
  const sketch={
    both:'<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M4 7h14M4 13h14M4 19h14M4 25h14M26 16h6m-3-3 3 3-3 3M40 9h8v14h-8M48 16h12"/></svg>',
    bracket:'<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M8 5h10v8H8M8 19h10v8H8M18 9h12v14H18M30 16h16"/><circle cx="51" cy="16" r="4"/></svg>',
    pools:'<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M8 7h20M8 13h20M8 19h20M8 25h20M38 7h18M38 13h18M38 19h18M38 25h18"/></svg>',
  };
  const kinds=[['both','Pools, then a bracket','Small groups first, then playoffs.'],['bracket','Bracket only','Lose once and you’re out.'],['pools','Pools only','No playoffs. Best record wins.']];
  const whoPlays=[['all','Every team','One bracket. The pool results set the seeds.'],['gold','Every team, split in two','The best play for Gold, the rest for Silver. You choose who.'],['top2','Top teams only','You choose how many. The rest are done after pool play.']];
  const divisionDetails=(d,i)=>{
    const {n,pools,size,small,large,poolmates,from,to,games,least,most,advance,leastWild,mostWild,wild}=poolSetup(d),kind=playKind(d),plan=divisionPlan(d);
    const options=(list,value)=>list.map(([v,label])=>`<option value="${v}"${String(v)===String(value)?' selected':''}>${label}</option>`).join('');
    const poolList=pools?options(poolChoices(n,pools).map(count=>[count,poolText(n,count)]),pools):options([3,4,5,6].map(each=>['size'+each,`About ${each} teams each`]),'size'+size);
    const gameList=options(Array.from({length:to-from+1},(_,x)=>from+x).map(k=>[k,k===poolmates?`${oneOrMore(small-1||1,large-1||1)} (everyone in their pool)`:k<poolmates?`${k} (not everyone in their pool)`:`${k} (their pool, plus ${k-poolmates} from another pool)`]),games);
    const choice=(name,list,value)=>list.map(([v,title,text])=>`<label class="play-option"><input type="radio" name="${name}-${i}" data-choice="${name}" data-i="${i}" value="${v}"${v===value?' checked':''}>${name==='kind'?sketch[v]:''}<span><b>${title}</b><small>${text}</small></span></label>`).join('');
    const gold=d.bracket==='gold',choosing=d.bracket==='top2'||gold&&n>=6;
    // Byes go to the top seeds when the bracket isn't 2, 4, 8 or 16 teams.
    const bracketNote=teams=>{const byes=2**Math.ceil(Math.log2(teams))-teams;return `${teams} teams, ${byes?`${byes} get${byes===1?'s':''} a first-round bye`:'no byes'}`};
    const placeList=options(Array.from({length:Math.max(1,most-least+1)},(_,x)=>least+x).map(k=>[k,k===1?'The winner':`The top ${k}`]).concat(pools===1?[]:[[BEST_RECORDS,'Best records, any pool']]),advance);
    const wildList=options(Array.from({length:mostWild-leastWild+1},(_,x)=>leastWild+x).map(k=>{const teams=Math.max(0,advance)*pools+k;return [k,`${k||'None'}${pools&&teams>1?` (${gold?`${teams} in Gold, ${n-teams} in Silver`:bracketNote(teams)})`:''}`]}),wild);
    return `<div data-details="${i}"><fieldset class="play-choice"><legend>How do they play?</legend>${choice('kind',kinds,kind)}</fieldset>
      ${kind==='bracket'?'':`<div class="two"><label>Pools<select data-choice="pools" data-i="${i}">${poolList}</select></label><label>Pool games per team<select data-choice="games" data-i="${i}">${gameList}</select></label></div>`}
      ${kind==='both'?`<fieldset class="play-choice"><legend>Who makes the bracket?</legend>${choice('who',whoPlays,d.bracket)}</fieldset>`:''}
      ${choosing?`<div class="two advance-choice"><label>${gold?(pools===1?'Who plays in Gold':'Gold: from each pool'):pools===1?'Who advances':'From each pool'}<select data-choice="advance" data-i="${i}">${placeList}</select></label>${pools===1?'':`<div><label for="wild-${i}">${advance===BEST_RECORDS?'How many':'Wild cards'}</label>${infoTip((advance===BEST_RECORDS?'The best teams from any pool, wherever they finished in it.':'Extra spots for the best teams left in any pool.')+' They are ranked by winning percentage, then your tiebreakers. If pools are different sizes, points are compared per game.',advance===BEST_RECORDS?'How this is decided':'What wild cards are')}<select id="wild-${i}" data-choice="wild" data-i="${i}">${wildList}</select></div>`}</div>`:''}
      ${d.bracket==='all'&&pools!==1?`<label class="seed-choice">Top seeds<select data-choice="advance" data-i="${i}">${options([[0,'By pool finish: winners, then second place, and so on'],[1,'Pool winners first, then best records'],[BEST_RECORDS,'Best records, whatever the pool finish']],[1,BEST_RECORDS].includes(+d.advance)?+d.advance:0)}</select></label>`:''}
      ${kind==='bracket'?'':tieList(d)}
      <p class="division-plan"><b>${esc(plan.strong)}</b> ${esc(plan.rest)}${plan.note?` <span>${esc(plan.note)}</span>`:''}</p></div>`;
  };
  const divisionList=()=>w.divs.map((d,i)=>{
    const title=d.name||`Division ${i+1}`,n=+d.maxTeams,dot=`<i style="background:${TCOL[i%TCOL.length]}" aria-hidden="true"></i>`;
    if(d.id!==openDivision)return `<button type="button" class="division-row" data-x="openDiv" data-i="${i}" aria-expanded="false">${dot}<span><b>${esc(title)}</b><small>${esc([n?`Up to ${pl1(n,'team')}`:'No team limit',divisionPlan(d).short].join(' · '))}</small></span><em>Edit</em></button>`;
    return `<section class="division-setup" aria-label="${esc(title)}"><header>${dot}<h3>${esc(title)}</h3>${w.divs.length>1?`<button type="button" class="ghost sm dan" data-x="rmDiv" data-i="${i}" aria-label="Remove ${esc(title)}">Remove</button>`:''}</header>
      <div class="division-names"><label>Division name<input data-dv="${i}:name" value="${esc(d.name)}" placeholder="${['14U Boys','16U Boys','15U Girls','17U Boys'][i%4]}"></label>${bump('Max teams',`data-dv="${i}:maxTeams" placeholder="Any"`,d.maxTeams,{min:2})}</div>
      ${d.n?`<p class="hint">${pl1(d.n,'team')} registered so far.</p>`:''}${divisionDetails(d,i)}</section>`;
  }).join('');
  const capState=()=>{
    const alerts=feasibility(w,finalDivisions().map((d,i)=>({...d,name:d.name||`Division ${i+1}`}))),f=scheduleFit({...fake(),id:edit?T.id:'wizard-draft'},finalDivisions(),edit?tTeams(T.id):[]),{needed,slots,over}=f,spare=slots-needed;
    const status=!over&&alerts.length?'Check team limits':over?`Short: ${pl1(f.short,'game')} won’t fit`:spare>0?`Everything fits · ${pl1(spare,'slot')} to spare`:'Everything fits, with no slots to spare';
    const copy=over
      ?`${fitLine(f)} ${fitWhy(f)} ${fitFix}${edit?'':' Registration starts closed until it fits, and you’ll be warned if you open it anyway.'}`
      :alerts.length?'':'Checked by building a test schedule with every division full. Coach availability and other bookings can still use up slots.';
    const bar=`<div class="prog"><i style="width:${slots?Math.min(100,Math.round(needed/slots*100)):100}%"></i></div>`;
    return {f,over,alerts,bar,head:`${esc(status)}${copy?' '+infoTip(esc(copy)):''}`,warnings:alerts.map(a=>`<strong class="capacity-warning">${esc(a)}</strong>`).join('')};
  };
  const fitCounts=(f,over)=>over?`${f.needed} games needed · ${f.placed} game times available · ${f.short} short`:`${f.needed} games needed · ${pl1(f.slots,'court slot')}`;
  const capBox=()=>{
    const {f,over,bar,head,warnings}=capState();
    return `<div class="cap${over?' over':''}"><b>${head}</b><span style="font-size:14px">${fitCounts(f,over)} · full field of ${f.teams} teams</span>${bar}${warnings}</div>`;
  };
  // Before there are divisions to check, the Courts step shows how many games the courts can hold.
  const divisionStep=TWZ.findIndex(([key])=>key==='divs');
  // The most teams that fit in divisions of about 8 (three pool games, then a bracket), checked with test schedules.
  const roomForTeams=(event,slots)=>{
    const typical={...newDivision(),poolSize:4},rules=finalRules({...typical,maxTeams:8});
    const split=n=>{const count=Math.max(1,Math.round(n/8));return Array.from({length:count},(_,i)=>({...typical,...rules,id:`room-${i}`,name:`Room ${i+1}`,maxTeams:Math.floor((n+i)/count)}))};
    let n=Math.min(64,Math.floor(slots/2));
    while(n>=6&&(tournamentCapacity(event,split(n)).over||scheduleFit(event,split(n)).over))n--;
    return n>=6?n:0;
  };
  const roomBox=()=>{
    if(seen>=divisionStep)return capBox();
    const event={...fake(),id:'wizard-draft'},slots=slotCount(event),courts=courtsOf(event).length,teams=roomForTeams(event,slots);
    return `<div class="cap"><b>Room for ${pl1(slots,'game')} ${infoTip('Every court, for every hour it’s open, divided by the time per game. Rest and bracket rounds can leave some of these slots unused. The number of teams comes from test schedules with divisions of about 8, where everyone plays 3 pool games and then a bracket. The next step checks your own divisions.','How this is counted')}</b><span style="font-size:14px">${pl1(courts,'court')} · ${pl1(w.days.length,'day')}${teams?` · ${teams===64?'more than 60':`about ${teams}`} teams`:''}</span></div>`;
  };
  // The Divisions step keeps the court space in view while team limits change.
  const capMeter=()=>{
    const open=w.divs.filter(d=>!+d.maxTeams),slots=slotCount(fake());
    if(open.length===w.divs.length)return `<div class="cap cap-meter"><b>Room for ${pl1(slots,'game')}</b><span>Enter max teams to see if they fit.</span></div>`;
    const {f,over,bar,head,warnings}=capState();
    return `<div class="cap cap-meter${over?' over':''}"><b>${head}</b><span>${fitCounts(f,over)}</span>${bar}${warnings}${open.length?`<span class="cap-open">Not counted: ${esc(open.map(d=>d.name||`Division ${w.divs.indexOf(d)+1}`).join(', '))}, because there’s no team limit.</span>`:''}</div>`;
  };
  const body=k=>{
    if(k==='event')return `<div class="two event-fields">${inp('name','Tournament name','text',' placeholder="Winter Hoops Classic" required')}${inp('city','City or host site','text',' placeholder="Springfield, IL"')}<div class="date-pair">${inp('start','First day','date')}${inp('end','Last day','date')}</div></div><p class="hint">Up to seven days.</p>`;
    if(k==='divs')return `<p class="step-lead">Add one for each age group or skill level. Teams only play others in their division.</p><div class="division-list">${divisionList()}</div>
      <button type="button" class="division-add" data-x="addDiv">${icon('plus')}<span><b>Add another division</b><small>Starts with the same settings, so you only change what’s different.</small></span></button>`;
    if(k==='courts'){
      const same=sameHours(),hours=(key,label,d)=>`<div class="wrow d"><span class="dl">${label}</span><label>First game<input data-dy="${key}:start" type="time" value="${esc(d.start)}"></label><label>Done by<input data-dy="${key}:end" type="time" value="${esc(d.end)}"></label></div>`;
      return `<div class="fl">Where</div>${w.venues.map((v,i)=>`<div class="wrow v${w.venues.length>1?' many':''}"><label>Venue name<input data-vn="${i}:name" value="${esc(v.name)}" placeholder="${i?'Westside Rec Center':'North Arena'}"></label>${bump('Courts',`data-vn="${i}:courts"`,v.courts,{min:1,max:20})}${w.venues.length>1?`<button type="button" class="x" data-x="rmVen" data-i="${i}" aria-label="Remove ${esc(v.name||'venue')}">${icon('close')}</button>`:''}</div>`).join('')}<button type="button" class="btn sm" data-x="addVen">${icon('plus')}Add a venue</button>
      <div class="fl">When ${infoTip('The first game can start at the opening time. The last game has to finish by closing.','About game hours')}</div>${!w.days.length?'<p class="muted">Pick dates on the Event step first.</p>':same?hours('all',w.days.length>1?`Every day<small>${esc(tRange(w))}</small>`:esc(dayName(w.days[0].date)),w.days[0]):w.days.map((d,i)=>hours(i,esc(dayName(d.date)),d)).join('')}${w.days.length>1?`<button type="button" class="btn sm" data-x="${same?'eachDay':'everyDay'}">${same?'Set each day':'Same hours every day'}</button>`:''}
      <div class="fl">How long</div><div class="court-time">${bump('Minutes per game','data-k="gameLen"',w.gameLen,{by:5,min:10,max:240})}<p class="hint">Include warm-up and time to clear the court.</p></div>${roomBox()}`;
    }
    if(k==='rules')return `<div class="two">${bump('Rest between a team’s games, in minutes','data-k="minRest"',w.minRest,{by:5,max:300})}${bump(!uses(format=>format!=='only')?'Most games per team per day':'Most pool games per team per day','data-k="maxPerDay"',w.maxPerDay,{min:1,max:6})}</div>
      ${w.days.length>1&&uses(format=>!['only','none'].includes(format))?`<div class="fl">When brackets start</div>${[['last','On the last day','Pool play fills the first day(s); every bracket game is on the final day.'],['asap','Right after pool play','A division’s bracket starts as soon as its pool games and rest time are done.']].map(([v,t,s])=>`<label class="opt"><input type="radio" name="bs" data-k="bracketStart" value="${v}"${(w.bracketStart||'last')===v?' checked':''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}`:''}${capBox()}`;
    if(k==='reg')return `<div class="two">${inp('fee','Entry fee per team ($, blank = free)','number',' min="0" step="0.01" placeholder="395"')}${inp('regClose','Registration closes','date',` min="${today()}"`)}</div><p class="hint">Fee changes apply to new registrations. You can record cash and check payments from Teams.</p>${hosted?'':'<p class="hint">Payments are simulated in this demo.</p>'}`;
    const F=fake(),dl=(a,b)=>`<dt>${a}</dt><dd>${b}</dd>`;
    const divisions=w.divs.map(d=>{
      const limit=d.maxTeams?`Up to ${d.maxTeams} teams`:'No team limit';
      const plan=divisionPlan(d);
      return `<b>${esc(d.name)}</b> <span class="muted">${esc(limit)} · ${esc(plan.short)}<br>${esc(plan.strong)}</span>`;
    }).join('<br>');
    return `<dl class="rv">${dl('Tournament',esc(w.name)+(w.city?' · '+esc(w.city):''))}${dl('Dates',esc(tRange(w)))}${dl('Divisions',divisions)}${dl('Courts',F.venues.map(v=>`${esc(v.name)}: ${v.courts.length}`).join(' · '))}${dl('Hours',sameHours()&&w.days.length>1?`Every day ${esc(hm(w.days[0].start))}–${esc(hm(w.days[0].end))}`:w.days.map(d=>`${esc(dayName(d.date))} ${esc(hm(d.start))}–${esc(hm(d.end))}`).join('<br>'))}${dl('Games',`${esc(w.gameLen)} minutes each · ${esc(w.minRest)} minutes rest · up to ${esc(w.maxPerDay)} a day`)}${!uses(format=>format!=='only')?'':dl('Ranked by',esc(['Winning percentage',...tieOrder(w).map(rule=>TIEBREAKERS[rule].label)].join(' → ')))}${dl('Entry fee',+w.fee?money(w.fee):'Free')}${dl('Registration',w.regClose?'Closes '+esc(fmtDate(w.regClose)):'Open until you close it')}</dl>${capBox()}`};
  const read=sh=>{sh.querySelectorAll('[data-k]').forEach(el=>{if(el.type==='checkbox')w[el.dataset.k]=el.checked;else if(el.type==='radio'){if(el.checked)w[el.dataset.k]=el.value}else w[el.dataset.k]=el.value.trim()});
    sh.querySelectorAll('[data-dv]').forEach(el=>{const[i,f]=el.dataset.dv.split(':');w.divs[i][f]=el.value.trim()});
    sh.querySelectorAll('[data-vn]').forEach(el=>{const[i,f]=el.dataset.vn.split(':');w.venues[i][f]=el.value.trim()});
    sh.querySelectorAll('[data-dy]').forEach(el=>{const[i,f]=el.dataset.dy.split(':');for(const day of i==='all'?w.days:[w.days[i]])day[f]=el.value});syncDays()};
  const error=(message,field)=>({message,field});
  const check=i=>{
    const key=TWZ[i][0],num=(value,min,max)=>value!==''&&Number.isSafeInteger(+value)&&+value>=min&&+value<=max;
    if(key==='event'){
      if(!w.name)return error('Name the tournament.','[data-k="name"]');
      if(!w.start)return error('Pick the first day.','[data-k="start"]');
      if(w.end&&w.end<w.start)return error('The last day can’t be before the first day.','[data-k="end"]');
      if(w.end&&tDates(w.start,w.end).at(-1)!==w.end)return error('Tournaments can run up to seven days.','[data-k="end"]');
    }
    if(key==='divs'){
      if(!w.divs.length)return error('Add a division before continuing.');
      const names=new Set();
      for(const [index,division] of w.divs.entries()){
        const shown=openDivision;openDivision=division.id; // A problem opens the division it's in.
        if(!division.name)return error('Name every division.',`[data-dv="${index}:name"]`);
        if(division.maxTeams!==''&&!num(division.maxTeams,2,Number.MAX_SAFE_INTEGER)){
          return error(`${division.name} needs a whole-number team limit of at least 2.`,`[data-dv="${index}:maxTeams"]`);
        }
        const name=division.name.toLowerCase();
        if(names.has(name))return error('Give each division a unique name.',`[data-dv="${index}:name"]`);
        names.add(name);
        openDivision=shown;
      }
    }
    if(key==='courts'){
      if(!w.venues.length)return error('Add a venue before continuing.');
      const names=new Set();
      for(const [index,venue] of w.venues.entries()){
        const field=`[data-vn="${index}:name"]`,name=courtName(venue.name);
        if(!name)return error('Name every venue.',field);
        if(names.has(name))return error('Give each venue a unique name. Add courts within the same venue.',field);
        names.add(name);
        if(!num(venue.courts,1,20))return error(`Enter a whole number of courts from 1 to 20 for ${venue.name}.`,`[data-vn="${index}:courts"]`);
      }
      if(!w.days.length)return error('Pick dates on the Event step first.');
      if(!num(w.gameLen,10,240))return error('Set time per game from 10 to 240 whole minutes.','[data-k="gameLen"]');
      for(const [index,day] of w.days.entries()){
        if(!day.start||!day.end||toMin(day.end)-toMin(day.start)<(+w.gameLen||50)){
          return error(`${dayName(day.date)} needs enough time for at least one game.`,`[data-dy="${sameHours()?'all':index}:${day.start?'end':'start'}"]`);
        }
      }
    }
    if(key==='rules'){
      if(!num(w.minRest,0,300))return error('Set rest time from 0 to 300 whole minutes.','[data-k="minRest"]');
      if(!num(w.maxPerDay,1,6))return error('Set a daily limit from 1 to 6 whole games.','[data-k="maxPerDay"]');
    }
    if(key==='reg'){
      if(w.fee!==''&&(!/^\d+(?:\.\d{0,2})?$|^\.\d{1,2}$/.test(w.fee)||!Number.isSafeInteger(Math.round(+w.fee*100)))){
        return error('Enter a dollar amount with up to two decimal places.','[data-k="fee"]');
      }
      if(w.regClose&&w.regClose<today()&&!(edit&&w.regClose===T.regClose))return error('Choose today or a later date. To stop registration now, use Close registration on the tournament page.','[data-k="regClose"]');
      if(w.regClose&&w.regClose>(w.end||w.start))return error('Registration must close by the last tournament day.','[data-k="regClose"]');
    }
  };
  const draw=(problem)=>{if(!edit&&(step>0||resumed))keepDraft();const sh=modal(`<header class="row sp schedule-builder-heading"><h3>${edit?'Edit tournament':'New tournament'}</h3><button type="button" data-wizard-close class="ghost close-x" aria-label="Close">${icon('close')}</button></header>
    <div class="tour-setup-body">${stepBars(TWZ,step,seen,'Tournament',i=>`data-x="go" data-i="${i}"`)}${showResumed?'<div class="filebox row sp"><span>Draft restored.</span><button type="button" class="ghost sm" data-x="fresh">Start over</button></div>':''}<h2>${TWZ[step][1]}</h2>${body(TWZ[step][0])}</div>
    <footer class="schedule-builder-actions">${TWZ[step][0]==='divs'?capMeter():''}<p class="err" id="ferr" role="alert" tabindex="-1"></p><div class="row sp"><div class="row">${step?'<button type="button" class="btn" data-x="back">Back</button>':''}${edit?'':'<button type="button" class="ghost" data-x="later">Finish later</button>'}</div><div class="row">${edit&&step<TWZ.length-1?'<button type="button" class="btn" data-x="next">Next</button><button type="button" class="pri" data-x="save">Save changes</button>':`<button type="button" class="pri" data-x="next">${step===TWZ.length-1?(edit?'Save changes':capacity().over?'Create with registration closed':'Create tournament'):'Next'}</button>`}</div></div></footer>`);
    sh.classList.add('wide','tour-setup-sheet');dragTies(sh);
    const close=sh.querySelector('[data-wizard-close]');
    const cancel=()=>onCancel?onCancel():closeM();
    const requestClose=control=>{
      read(sh);
      if(!edit&&(resumed||wizardDraft()!==originalDraft)){keepDraft();cancel();render();toast('Draft saved. You can finish it later from Tournaments.');return;}
      if(wizardDraft()===originalDraft){cancel();return;}
      confirmM('Discard these tournament changes?',cancel,{
        submitLabel:'Discard changes',onCancel:()=>resumeModal(sh,control),
      });
    };
    close.onclick=()=>requestClose(close);
    onDraftEscape(sh,requestClose);
    sh.onchange=e=>{
      const {choice,i:row}=e.target.dataset;
      if(choice){
        read(sh);
        const d=w.divs[row],value=e.target.value;
        if(choice==='kind'){
          if(playKind(d)==='both')lastBracket.set(d.id,d.bracket);
          d.bracket={bracket:'only',pools:'none',both:lastBracket.get(d.id)||'gold'}[value];
          if(!(+d.guarantee>1))Object.assign(d,{guarantee:3,basis:'pool'});
        }
        // Each format has its own meaning for these, so a new format starts from its usual numbers.
        if(choice==='kind'||choice==='who')Object.assign(d,{advance:0,wild:0});
        if(choice==='who')d.bracket=value;
        if(choice==='advance'&&d.bracket==='all')Object.assign(d,{advance:+value,wild:0});
        else if(choice==='advance'||choice==='wild'){
          const {pools,advance,wild}=poolSetup(d),next={advance,wild,[choice]:+value},open=+value===BEST_RECORDS||advance===BEST_RECORDS;
          // Gold keeps its size when the number per pool changes; so does any bracket when best records are switched on.
          if(choice==='advance'&&(d.bracket==='gold'||open))next.wild=pools?Math.max(0,Math.max(0,advance)*pools+wild-Math.max(0,+value)*pools):+value===BEST_RECORDS?8:0;
          Object.assign(d,next);
        }
        // Remember the average size, so the number of pools still makes sense if fewer teams join.
        if(choice==='pools')d.poolSize=value.startsWith('size')?+value.slice(4):+d.maxTeams/+value;
        if(choice==='games')Object.assign(d,+value<poolSetup(d).poolmates?{basis:'total',guarantee:+value+1}:{basis:'pool',guarantee:+value});
        if(choice!=='pools')d.touched=true;
        updateMeter();
        sh.querySelector(`[data-details="${row}"]`).outerHTML=divisionDetails(d,+row);
        sh.querySelector(`[data-choice="${choice}"][data-i="${row}"]${e.target.type==='radio'?':checked':''}`).focus({preventScroll:true});
        return;
      }
      const live=['rules','courts'].includes(TWZ[step][0]);if(e.target.matches('[data-k=start],[data-k=end]')||live&&e.target.matches('input')){read(sh);if(e.target.dataset.k==='start'&&(!w.end||w.end<w.start)){w.end=w.start;const e2=sh.querySelector('[data-k=end]');if(e2)e2.value=w.end}syncDays();if(live){const c=sh.querySelector('.cap');if(c)c.outerHTML=TWZ[step][0]==='courts'?roomBox():capBox()}}};
    let meterTimer=0;
    const updateMeter=()=>{clearTimeout(meterTimer);meterTimer=setTimeout(()=>{const meter=sh.querySelector('.cap-meter');if(meter?.isConnected)meter.outerHTML=capMeter()},200)};
    // Pools and the summary follow the team limit as it's typed.
    sh.oninput=e=>{
      const [i,field]=(e.target.dataset.dv||'').split(':');
      if(!field)return;
      read(sh);
      if(field==='maxTeams')sh.querySelector(`[data-details="${i}"]`).outerHTML=divisionDetails(w.divs[i],+i);
      if(field==='maxTeams')updateMeter();
      if(field==='name')sh.querySelector('.division-setup h3').textContent=w.divs[i].name||`Division ${+i+1}`;
    };
    sh.onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;read(sh);const x=b.dataset.x,i=+b.dataset.i;if(x!=='fresh')showResumed=false;
      if(x==='rankOpen'){rankOpen=!rankOpen;redrawTies(sh);sh.querySelector('[data-x=rankOpen]').focus({preventScroll:true});return}
      if(x==='tieUp'||x==='tieDown'){
        const order=tieOrder(w),to=i+(x==='tieUp'?-1:1);[order[i],order[to]]=[order[to],order[i]];w.tiebreakers=order;
        redrawTies(sh,[order[to],x]);announce(`${TIEBREAKERS[order[to]].label} is now number ${to+2}.`);return;
      }
      if(x==='tieOff'||x==='tieOn'){
        const order=tieOrder(w),rule=x==='tieOn'?b.dataset.rule:order[i];
        w.tiebreakers=x==='tieOn'?[...order,rule]:order.filter(item=>item!==rule);
        redrawTies(sh,[rule,'tieUp']);announce(`${TIEBREAKERS[rule].label} ${x==='tieOn'?'added':'removed'}.`);return;
      }
      const drawAt=selector=>{draw();$(`.tour-setup-sheet ${selector}`)?.focus()};
      if(x==='addDiv'){const like=w.divs.at(-1),added={...newDivision(like),maxTeams:like.maxTeams,poolSize:like.poolSize};w.divs.push(added);openDivision=added.id;return drawAt(`[data-dv="${w.divs.length-1}:name"]`)}
      if(x==='rmDiv'){if(w.divs[i].n)return draw(error(`${w.divs[i].name} has registered teams. Remove or move them first.`));w.divs.splice(i,1);openDivision=w.divs[Math.min(i,w.divs.length-1)].id;return drawAt('.division-setup input')}
      if(x==='openDiv'){openDivision=w.divs[i].id;const top=sh.querySelector('.tour-setup-body').scrollTop;drawAt(`[data-dv="${i}:name"]`);$('.tour-setup-body').scrollTop=top;$('.division-setup').scrollIntoView({block:'nearest'});return}
      if(x==='addVen'){w.venues.push({id:rid(),name:'',courts:2});return drawAt(`[data-vn="${w.venues.length-1}:name"]`)}
      if(x==='eachDay'||x==='everyDay'){eachDay=x==='eachDay';if(!eachDay)for(const day of w.days)Object.assign(day,{start:w.days[0].start,end:w.days[0].end});return drawAt('[data-dy]')}
      if(x==='rmVen'){w.venues.splice(i,1);return drawAt('[data-x="addVen"]')}
      if(x==='back'){step--;return draw()}
      if(x==='save'){const m=check(step);if(m)return draw(m);return save(b)}
      if(x==='later'){keepDraft();cancel();render();toast('Draft saved. You can finish it later from Tournaments.');return}
      if(x==='fresh'){return confirmM('Start over? This deletes the saved draft.',()=>{setTourDraft(null);closeM();render();tourWizard()},{submitLabel:'Delete draft',onCancel:()=>resumeModal(sh,b)})}
      if(x==='go'){if(i>step){for(let j=step;j<i;j++){const m=check(j);if(m){step=j;return draw(m)}}}step=i;return draw()}
      if(x==='next'){const m=check(step);if(m)return draw(m);if(step<TWZ.length-1){step++;seen=Math.max(seen,step);return draw()}save(b)}};
    if(problem)presentFormIssue(sh,problem);
    // On touch screens, focusing a field would cover the step with the keyboard.
    else if(!edit&&matchMedia('(pointer: fine)').matches)sh.querySelector('input:not([type=radio],[type=checkbox])')?.focus({preventScroll:true});
  };
  const save=async b=>{for(let j=0;j<TWZ.length;j++){const m=check(j);if(m){step=j;return draw(m)}}b.disabled=true;
    try{
      const id=T?.id||rid(),details=eventDetails();
      const changes=edit?Object.fromEntries(Object.entries(details).filter(([key,value])=>JSON.stringify(value)!==JSON.stringify(initial[key]))):details;
      await saveTournamentSetup(id,T,changes,od,finalDivisions());
      if(!edit){setTourDraft(null);ctx.eventFilter='all'}
      if(!edit)saveCurrentView();
      closeM();
      if(!edit)Object.assign(ctx,{tp:id,tt:'teams',tdiv:'',tday:'',tCourt:'',tf:'',tTeamQuery:'',tScheduleQuery:''});
      tab='tours';render();
      if(!edit){gameRoute('',{push:true,view:currentView()});scrollTo(0,0);$('#main h1')?.focus({preventScroll:true});}
      if(onSave)onSave();
      else toast(edit?'Tournament updated.':tReg(S.tours[id])==='open'?'Tournament created. Registration is open.':'Tournament created. Registration is closed.');
    }catch(error){
      if(b.isConnected){b.disabled=false;presentFormIssue(b.closest('.sheet'),{message:errMsg(error)});}
      else toast(errMsg(error));
    }
  };
  draw()}

/* ----- registration, payment, teams ----- */
// `fresh` starts with empty rows to fill. Rows left empty are dropped, and Enter moves down the list.
// `folded` shows a saved roster as one line until someone wants to change it.
function rosterEditor(sheet,players,{fresh=false,folded=false,onChange=()=>{}}={}){
  const section=document.createElement('section');
  section.className='team-roster-editor';
  section.innerHTML=`<h4>Roster</h4>
    <p class="muted">${fresh?'Live stats credit players by jersey number. You can paste a whole list into any box.':'Edit a row to keep that player’s history. Remove the row and add a player to replace them.'}</p>
    <div class="team-roster-rows"></div><p class="muted" data-roster-empty>No players on this roster.</p>
    <button class="btn" type="button" data-roster-add>${icon('plus')}Add player</button>`;
  sheet.querySelector('#f .two').after(section);
  const rows=section.querySelector('.team-roster-rows'),empty=section.querySelector('[data-roster-empty]');
  const add=section.querySelector('[data-roster-add]');
  let count=0;
  const append=({id=rid(),name='',number=''}={})=>{
    const row=document.createElement('fieldset');
    row.className='team-roster-player';
    row.dataset.playerId=id;
    row.innerHTML=`<legend class="vh">Player ${++count}</legend>
      <label>Jersey<input data-jersey inputmode="numeric" pattern="[0-9]{1,2}" value="${esc(number??'')}" autocomplete="off"></label>
      <label>Player name<input data-player-name value="${esc(name)}" autocomplete="off"${fresh?'':' required'}></label>
      <button class="ghost sm" type="button" aria-label="Remove player ${count}">Remove</button>`;
    rows.append(row);
    empty.hidden=true;
    row.querySelector('button').onclick=()=>{
      const next=row.nextElementSibling||row.previousElementSibling;
      row.remove();
      empty.hidden=rows.childElementCount>0;
      (next?.querySelector(fresh?'[data-jersey]':'[data-player-name]')||add).focus();
      onChange();
    };
    return row;
  };
  players.forEach(append);
  if(folded){
    const summary=document.createElement('div');
    summary.className='roster-summary';
    summary.innerHTML=`<div><h4>Roster</h4><p class="muted">${esc(players.map(({name,number})=>[number&&`#${number}`,name].filter(Boolean).join(' ')).join(', '))}</p></div><button class="btn sm" type="button" data-roster-unfold>Edit roster</button>`;
    section.classList.add('folded');
    section.prepend(summary);
    summary.querySelector('button').onclick=()=>{section.classList.remove('folded');summary.remove();rows.querySelector('input').focus()};
  }
  // A list copied from a spreadsheet or a message fills one row per player, using up empty rows first.
  rows.addEventListener('paste',event=>{
    const text=event.clipboardData?.getData('text/plain')||'',list=/\n/.test(text.trim())?readRoster(text):[];
    if(list.length<2||!event.target.matches('input'))return;
    event.preventDefault();
    const blank=[...rows.children].filter(row=>[...row.querySelectorAll('input')].every(input=>!input.value.trim()));
    for(const {num,name} of list){
      const row=blank.shift()||append();
      row.querySelector('[data-jersey]').value=num;
      row.querySelector('[data-player-name]').value=name;
    }
    announce(`${plural(list.length,'player')} added.`);
    rows.lastElementChild.querySelector('[data-player-name]').focus({preventScroll:true});
    add.scrollIntoView({block:'nearest'});
    onChange();
  });
  // The button stays under the last player, so several can be added without scrolling.
  add.onclick=()=>{append().querySelector(fresh?'[data-jersey]':'[data-player-name]').focus({preventScroll:true});add.scrollIntoView({block:'nearest'});onChange();};
  rows.addEventListener('input',event=>{
    // Jerseys are one or two digits. Anything else never shows up in the box, typed or pasted.
    const box=event.target,digits=box.matches('[data-jersey]')&&box.value.replace(/[^0-9]/g,'').slice(0,2);
    if(digits!==false&&digits!==box.value){
      const at=box.value.slice(0,box.selectionStart).replace(/[^0-9]/g,'').length;
      box.value=digits;
      box.setSelectionRange(at,at);
    }
    onChange();
  });
  if(fresh)rows.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||!event.target.matches('input'))return;
    event.preventDefault();
    const row=event.target.closest('.team-roster-player');
    if(event.target.matches('[data-jersey]'))return row.querySelector('[data-player-name]').focus();
    const next=row.nextElementSibling;
    if(next)next.querySelector('[data-jersey]').focus();
    else{append().querySelector('[data-jersey]').focus();onChange();}
  });
  return ()=>[...rows.children].map(row=>({
    playerId:row.dataset.playerId,
    num:row.querySelector('[data-jersey]').value.trim(),
    name:row.querySelector('[data-player-name]').value.trim(),
  })).filter(player=>!fresh||player.num||player.name);
}

// The first problem in a roster, and the box to fix it in.
function rosterProblem(sheet,roster){
  const issue=rosterIssue(roster);
  if(issue)sheet.querySelector('[data-roster-unfold]')?.click();
  return issue&&{message:issue.message,control:sheet.querySelector(`[data-player-id="${CSS.escape(issue.player.playerId)}"] ${issue.field==='name'?'[data-player-name]':'[data-jersey]'}`)};
}
// Players in jersey order, with the ones who have no number yet at the end.
const byNumber=roster=>[...roster||[]].sort((a,b)=>(a.num===''||a.num==null?999:+a.num)-(b.num===''||b.num==null?999:+b.num));
const emptyRows=count=>Array.from({length:Math.max(0,count)},()=>({}));

/* ----- a coach's own teams: one roster, used by every tournament they enter ----- */
// A real account keeps its teams on AWS. A demo account keeps them in this browser.
let cloudSquads={},cloudGames={},cloudInvites={},cloudMembers=[],cloudPlayers=[],cloudProblem='',cloudLoaded=false;
const squadsNow=()=>account?.real?cloudSquads:S.squads;
async function loadSquads(){
  try{[cloudSquads,cloudGames,cloudInvites,cloudMembers,cloudPlayers]=await Promise.all([cloud.loadTeams(),cloud.loadGames(),cloud.loadInvites(),cloud.loadMembers(),cloud.loadPlayers()]);cloudProblem=''}
  catch(error){cloudProblem=errMsg(error);throw error}
  finally{cloudLoaded=true;queue()}
}
// Saves a coach's teams together with the tournament records that go with them. `transform` can run twice: once to
// check the change, and again on the latest records in this browser.
async function saveWithSquads(names,transform){
  if(!account?.real)return store.editCollections([...names,'squads'],transform);
  await loadSquads();
  const before=cloudSquads,planned=transform({...S,squads:before});
  const saved=await Promise.all(Object.entries(planned.squads).map(([id,team])=>cloud.saveTeam({...team,id})));
  cloudSquads={...before,...Object.fromEntries(saved.map(team=>[team.id,team]))};
  await store.editCollections(names,records=>{const {squads,...rest}=transform({...records,squads:before});return rest});
  queue();
}
const mySquads=()=>Object.values(squadsNow()).filter(squad=>squad.coach===me).sort((a,b)=>a.name.localeCompare(b.name));
// Coaches always have the page. Anyone else gets it once they have saved a team.
const keepsSquads=()=>!hosted&&Boolean(account)&&role()==='player'&&!guestPreview()&&!leagueSpace()&&(account.role==='coach'||mySquads().length>0);
const squadEntries=id=>Object.values(S.teams).filter(team=>team.squad===id&&team.coach===me&&S.tours[team.tour]&&!S.tours[team.tour].archive)
  .sort((a,b)=>(S.tours[b.tour].start||'').localeCompare(S.tours[a.tour].start||''));
const takesRoster=tours=>team=>{const event=tours[team.tour];return Boolean(event)&&!event.archive&&event.status!=='complete'&&!eventEnded(event)};
const blankedNote=names=>names.length?` Add a new number for ${andList(names)} there. Theirs was taken.`:'';
const saveSquadRecords=(records,options)=>saveSquad(records,{coach:me,at:nowS(),open:takesRoster(records.tours),...options});
function squadsCard(){
  if(!keepsSquads())return '';
  const squads=mySquads();
  if(!squads.length)return account.real&&(cloudProblem||!cloudLoaded)?'':`<section class="card empty"><h2>Add your team once</h2><p class="muted">Its roster fills in every tournament you enter.</p><button class="pri" type="button" data-act="squadNew">Add your team</button></section>`;
  return block('My teams',`<ul class="rows card">${squads.map(squad=>`<li><button type="button" class="row-open" data-act="tab" data-id="squads" aria-label="Open ${esc(squad.name)}"></button>
    <span class="with-crest">${crest(squad.id,squad.name)}<span><span class="who-name">${esc(squad.name)}</span><span class="sub-line">${squad.roster.length?plural(squad.roster.length,'player'):'No players yet'}</span></span></span><span class="row-end">${waitingOn(squad.id).length?`<span class="pill partial">${plural(waitingOn(squad.id).length,'request')}</span>`:''}${goIcon()}</span></li>`).join('')}</ul>`);
}
V.squads=()=>{
  if(account?.real&&!cloudLoaded)return workspaceHeading('My teams')+'<p class="muted" role="status">Loading your teams…</p>';
  const squads=mySquads(),canEnter=arr('tours').some(T=>tournamentVisible(T)&&tournamentRegistration(T)==='open'&&canStartPurchase(T.id));
  const add=`<button class="${squads.length?'btn':'pri'}" type="button" data-act="squadNew">${icon('plus')}Add team</button>`;
  const cards=squads.map(squad=>{
    const id=esc(squad.id),name=esc(squad.name),entries=squadEntries(squad.id),open=entries.filter(takesRoster(S.tours));
    const roster=byNumber(squad.roster);
    return `<section class="team-hero squad" aria-labelledby="squad-${id}"><header class="team-band" style="${nameColors(squad.name)}"><div class="team-dialog-head">${crest(squad.id,squad.name)}<div><h2 id="squad-${id}">${name}</h2><p>${[squad.club?esc(squad.club):'',plural(roster.length,'player')].filter(Boolean).join(' · ')}</p></div></div></header>
      <div class="squad-body"><div><section><header class="block-head"><h3>Roster</h3><span class="row"><button class="btn sm" type="button" data-act="squadEdit" data-id="${id}">Edit roster<span class="vh"> for ${name}</span></button>${moreMenu([{act:'squadDelete',id:squad.id,icon:'close',label:'Delete team',danger:true}],{name:`More actions for ${squad.name}`,look:'ghost sm'})}</span></header>
        ${roster.length?`<ol class="coach-roster">${roster.map(player=>`<li><b>${esc(player.num||'–')}</b><span>${esc(player.name)}</span></li>`).join('')}</ol>`:'<p class="muted">No players yet. Add them once and they’re ready for every tournament.</p>'}</section>
      ${parentsPart(squad)}</div><div>
      <section><header class="block-head"><h3>Schedule</h3></header>${seasonGlance(squad)}</section>
      <section><header class="block-head"><h3>Tournaments${infoTip('Changes you make here reach every tournament that isn’t over. Players who already played in one stay on its roster.','How rosters carry over')}</h3></header>
        ${entries.length?`<ul class="rows">${entries.map(team=>{const T=S.tours[team.tour];return `<li><button type="button" class="row-open" data-act="squadEntry" data-id="${esc(T.id)}" aria-label="Open ${esc(T.name)}"></button><span><span class="who-name">${esc(T.name)}</span><span class="sub-line">${esc(tRange(T))}${open.includes(team)?'':' · Finished'}</span></span><span class="row-end">${goIcon()}</span></li>`}).join('')}</ul>`:'<p class="muted">Not in a tournament yet.</p>'}
        ${canEnter?`<button class="btn" type="button" data-act="tab" data-id="tours">Find a tournament</button>`:''}</section></div></div></section>`;
  }).join('');
  const problem=account?.real&&cloudProblem;
  return `<header class="gd-heading workspace-heading"><h1 tabindex="-1">My teams</h1>${squads.length?add:''}</header>${problem?`<div class="warn" role="alert"><b>${esc(problem)}</b><button class="btn" type="button" data-act="squadsRetry">Try again</button></div>`:''}${problem&&!cards?'':cards?`<div class="squads">${cards}</div>`:
    `<section class="card empty"><h2>Add your team once</h2><p class="muted">Its roster fills in every tournament you enter, so you never type it again.</p>${add}</section>`}`;
};
/* ----- parents: the coach shares a link, the parent asks for their player, and the coach approves ----- */
// A parent never gets the roster, because it holds other children's names. They type their own player's name.
const inviteCode=id=>account?.real?cloudInvites[id]:S.squadInvites?.[id]?.code;
const allMembers=()=>account?.real?cloudMembers:Object.entries(S.squadMembers||{}).map(([id,item])=>({...item,id}));
const parentsOf=id=>allMembers().filter(item=>item.squad===id);
const waitingOn=id=>parentsOf(id).filter(item=>item.status==='waiting');
const teamFor=squad=>({id:squad.id,name:squad.name,club:squad.club,coachName:squad.coachName});
function myPlayers(){
  if(account?.real)return cloudPlayers;
  return account?allMembers().filter(item=>item.parent===me&&S.squads?.[item.squad]).map(item=>{
    const squad=S.squads[item.squad],listed=item.status==='in'&&squad.roster.find(player=>player.playerId===item.playerId);
    return {...item,player:listed?.name||item.player,number:listed?listed.num:item.number,team:teamFor({...squad,id:item.squad})};
  }):[];
}
// Teams a parent was approved for. A coach's own team is already theirs.
const familyTeams=()=>[...new Map(myPlayers().filter(item=>item.status==='in'&&squadsNow()?.[item.squad]?.coach!==me).map(item=>[item.squad,item.team])).values()].sort((a,b)=>a.name.localeCompare(b.name));
const scheduleTeams=()=>[...keepsSquads()?mySquads():[],...hosted?[]:familyTeams()];
const coachOf=team=>team.coachName?/^coach\b/i.test(team.coachName)?team.coachName:`Coach ${team.coachName}`:'the coach';
async function saveMember(id,change){
  if(!account?.real)return store.editCollections(['squadMembers'],({squadMembers})=>({squadMembers:{[id]:change?{...squadMembers[id],...change}:null}}));
  if(change)await cloud.approveMember(id,change.playerId);else await cloud.removeMember(id);
  await loadSquads();
}
// On a coach's My teams page: who's waiting, then who's in.
function parentsPart(squad){
  const members=parentsOf(squad.id).sort((a,b)=>(a.status==='in')-(b.status==='in')||a.parentName.localeCompare(b.parentName)),onRoster=item=>squad.roster.find(player=>player.playerId===item.playerId)?.name||item.player;
  return `<section class="squad-parents"><header class="block-head"><h3>Parents</h3><button class="btn sm" type="button" data-act="inviteParents" data-id="${esc(squad.id)}">Invite parents<span class="vh"> to ${esc(squad.name)}</span></button></header>
    ${members.length?`<ul class="rows">${members.map(item=>`<li><span><span class="who-name">${esc(item.parentName)}</span><span class="sub-line">${item.status==='in'?esc(onRoster(item)):`Wants to join for ${esc(item.player)}${item.number?` #${esc(item.number)}`:''}`}</span>${item.email&&item.status!=='in'?`<span class="sub-line">${esc(item.email)} · Verified</span>`:''}</span><span class="row-end">${item.status==='in'
      ?moreMenu([{act:'memberRemove',id:item.id,icon:'close',label:'Remove from team',danger:true}],{name:`More actions for ${item.parentName}`,look:'ghost sm'})
      :`<button class="pri sm" type="button" data-act="memberApprove" data-id="${esc(item.id)}">Review<span class="vh"> ${esc(item.parentName)}</span></button>`}</span></li>`).join('')}</ul>`:'<p class="muted">Parents you approve can see this team’s schedule.</p>'}</section>`;
}
async function makeInvite(id){
  if(account.real){const code=await cloud.makeInvite(id);cloudInvites={...cloudInvites,[id]:code};return code}
  const code=crypto.randomUUID().replaceAll('-','');
  await store.editCollections(['squadInvites'],()=>({squadInvites:{[id]:{code,coach:me}}}));
  return code;
}
// A short message someone sends themselves, from their own phone or group chat.
const messageFields=message=>{
  const phone=matchMedia('(pointer: coarse)').matches,canShare=typeof navigator.share==='function';
  return `<label class="field">Message<textarea rows="4" data-message>${esc(message)}</textarea></label><p class="err" role="alert"></p>
    <div class="row">${phone||canShare?`<button type="button" class="pri" data-send>${phone?'Text or share':'Share'}</button>`:''}<button type="button" class="${phone||canShare?'btn':'pri'}" data-copy>Copy message</button><span role="status"></span></div>`;
};
function shareMessage(sheet,link){
  const canShare=typeof navigator.share==='function';
  sheet.classList.add('invite-dialog');
  const box=sheet.querySelector('[data-message]'),note=sheet.querySelector('[role="status"]');
  // They can change the words. The link always goes along.
  const text=()=>{const words=box.value.trim();return words.includes(link)?words:`${words} ${link}`.trim()};
  const copy=async()=>{
    try{await navigator.clipboard.writeText(text());note.textContent='Copied. Paste it into a text or group chat.'}
    catch{box.value=text();box.focus();box.select();note.textContent='Select and copy the message.'}
  };
  sheet.querySelector('[data-copy]').onclick=copy;
  const send=sheet.querySelector('[data-send]');
  if(send)send.onclick=async()=>{
    // The phone's own share screen lists Messages and every chat app. Without one, open a new text.
    if(!canShare){location.href=`sms:?&body=${encodeURIComponent(text())}`;return}
    try{await navigator.share({text:text()})}
    catch(error){if(error.name!=='AbortError')await copy()}
  };
}
// For a team whose coach has no account yet, or that isn't here at all.
function coachInvite(id){
  const name=S.teams[id]?.name,link=`${location.origin}/`;
  const sheet=modal(`<div class="gd-sign-head"><h2>Invite the coach</h2><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>
    <p class="muted">Text this to your coach.</p>${messageFields(`Hi Coach! ${name?`${name} is on QuantaTracker.`:'Can you add our team to QuantaTracker?'} Parents can see live scores, shots and stats once you ${name?'make an account':'join'}: ${link}`)}`);
  shareMessage(sheet,link);
}
async function inviteDialog(id,fresh=false){
  const squad=squadsNow()[id];
  if(squad?.coach!==me)return;
  const code=!fresh&&inviteCode(id)||await makeInvite(id),url=new URL(location.pathname,location.origin);
  url.searchParams.set('join',code);
  // One short message that fits in a text. The link comes last, so messaging apps show its picture.
  const message=`Join ${squad.name} on QuantaTracker to see our schedule: ${url.href}`;
  const sheet=modal(`<div class="gd-sign-head"><h2>Invite parents</h2><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></div>
    <p class="muted">Text this to your parents or a group chat. You approve each one before they see the schedule.</p>
    ${messageFields(message)}
    <div class="invite-more"><button type="button" class="ghost" data-new>Make a new link</button><button type="button" class="ghost" data-off>Turn off link</button></div>`);
  shareMessage(sheet,url.href);
  sheet.querySelector('[data-new]').onclick=()=>confirmM('Make a new link?',()=>{setTimeout(()=>run(()=>inviteDialog(id,true)))},{summary:'The old link stops working. Parents who already joined stay.',submitLabel:'Make a new link'});
  sheet.querySelector('[data-off]').onclick=()=>run(async()=>{
    if(account.real){await cloud.removeInvite(id);const {[id]:_,...rest}=cloudInvites;cloudInvites=rest}
    else await store.editCollections(['squadInvites'],()=>({squadInvites:{[id]:null}}));
    closeM();toast('Link turned off. Parents who already joined stay.');
  });
}
function approveForm(id){
  const member=allMembers().find(item=>item.id===id),squad=squadsNow()[member?.squad];
  if(squad?.coach!==me)return;
  const roster=byNumber(cleanRoster(squad.roster)),same=roster.find(player=>player.name.toLowerCase()===member.player.toLowerCase());
  const sheet=form(`Approve ${member.parentName}?`,[{k:'playerId',label:'Which player is theirs?',type:'select',req:1,value:same?.playerId||(roster.length?'':'new'),
    options:[...same||!roster.length?[]:[['','Choose a player']],...roster.map(player=>[player.playerId,`${player.num?`#${player.num} `:''}${player.name}`]),...same?[]:[['new',`Add ${member.player} to the roster`]]]}],async({playerId})=>{
    if(playerId==='new'){
      playerId=crypto.randomUUID();
      const taken=roster.some(player=>player.num&&+player.num===+member.number&&member.number),player={playerId,num:taken?'':member.number,name:member.player};
      await saveWithSquads(['teams','tours','games'],records=>{const saved=saveSquadRecords(records,{id:squad.id,before:roster,after:[...roster,player]});return {squads:saved.squads,teams:saved.teams}});
    }
    await saveMember(id,{status:'in',playerId});
    toast(`${member.parentName} can see the team now.`);
  },{sub:'Approve',intro:`${member.email?`<b>${esc(member.parentName)}</b> (${esc(member.email)}, verified) says <b>${esc(member.player)}</b>${member.number?` #${esc(member.number)}`:''} is their kid. ${same?'That name is on your roster.':'That name isn’t on your roster.'}`:`They asked to join for <b>${esc(member.player)}</b>${member.number?` #${esc(member.number)}`:''}.`} Only approve people you know.`,left:'<button type="button" class="ghost danger" data-decline>Decline</button>'});
  sheet.querySelector('[data-decline]').onclick=()=>run(async()=>{await saveMember(id,null);closeM();toast('Request declined.')});
}
// The page a coach's link opens.
let joinCode='',invitedTo;
// A parent who followed a demo team asks from there, without a link.
const fromTeam=()=>joinCode.startsWith('team-');
function openJoin(value){joinCode=/^team-[\w-]+$/.test(value||'')?value:String(value||'').toLowerCase().replace(/[^0-9a-f]/g,'').slice(0,32);invitedTo=undefined;tab='join'}
async function findInvite(){
  const code=joinCode;
  invitedTo=null;
  let found;
  try{
    if(fromTeam()){const id=code.slice(5);found=S.squads?.[id]&&!account?.real?teamFor({...S.squads[id],id}):null}
    else if(cloud.available)found=await cloud.openInvite(code);
    else{const [id]=Object.entries(S.squadInvites||{}).find(([,invite])=>invite.code===code)||[];found=id&&S.squads[id]?teamFor({...S.squads[id],id}):null}
  }catch(error){found={problem:errMsg(error)}}
  if(code===joinCode){invitedTo=found||{missing:true};queue()}
}
const playerRow=item=>{const open=item.status==='in';return `<li>${open?`<button type="button" class="row-open" data-act="seasonOpen" data-id="${esc(item.squad)}" aria-label="Open ${esc(item.team.name)}’s schedule"></button>`:''}
  <span class="with-crest">${crest(item.squad,item.team.name)}<span><span class="who-name">${esc(item.player)}</span><span class="sub-line">${esc(item.team.name)}${open&&item.number?` · #${esc(item.number)}`:''}</span></span></span><span class="row-end">${open?'':'<span class="pill">Waiting</span>'}${moreMenu([{act:'playerLeave',id:item.id,icon:'close',label:open?'Leave team':'Take back request',danger:true}],{name:`More actions for ${item.player}`,look:'ghost sm'})}</span></li>`};
// Every player a parent has: on teams they joined, and any linked to a tournament.
function familyBlock(rows){
  const joined=myPlayers(),all=[...joined.map(playerRow),...rows];
  if(all.length)return block(all.length>1?'My players':'My player',`<ul class="rows card">${all.join('')}</ul>`,account.role==='parent'?`<button type="button" class="ghost see-all" data-act="joinOpen">Add a player${icon('plus')}</button>`:'');
  return account?.role==='parent'&&(!account.real||cloudLoaded&&!cloudProblem)?`<section class="card empty"><h2>Join your player’s team</h2><p class="muted">Ask the coach for their team link, then open it on this device.</p><button class="pri" type="button" data-act="joinOpen">I have a link</button></section>`:'';
}
V.join=()=>{
  if(!joinCode)return `<div class="join-page"><div class="gd-heading"><h1 tabindex="-1">Join a team</h1></div><form class="card" id="join-link"><label class="field">Team link from the coach<input name="link" required autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste it here"></label><p class="err" role="alert"></p><button class="pri">Continue</button></form>${account?.role==='parent'&&!account.real?'<div class="follow-missing"><span>No link?</span><button type="button" class="ghost" data-act="followFind">Find your team</button></div>':''}</div>`;
  if(invitedTo===undefined)findInvite();
  if(!invitedTo||account?.real&&!cloudLoaded)return workspaceHeading('Join a team')+'<p class="muted" role="status">Opening your invite…</p>';
  if(invitedTo.missing||invitedTo.problem)return `<div class="join-page"><section class="card empty"><h1 tabindex="-1">${invitedTo.problem?'This link didn’t open':'This link no longer works'}</h1><p class="muted">${esc(invitedTo.problem||'Ask the coach for a new one.')}</p>${invitedTo.problem?'<button class="pri" type="button" data-act="joinRetry">Try again</button>':'<button class="btn" type="button" data-act="joinOpen">Use another link</button>'}</section></div>`;
  const team=invitedTo,mine=myPlayers().filter(item=>item.squad===team.id),signedIn=cloud.available&&!fromTeam()?account?.real:Boolean(account),own=squadsNow()?.[team.id]?.coach===me&&signedIn;
  const demo=!cloud.available&&account?.id!=='demo-parent'?'<button class="pri" type="button" data-act="joinDemo">Continue as the demo parent</button>':'';
  const body=own?`<h2>This is your team’s link</h2><p class="muted">Send it to your parents. This is the page they’ll see.</p>${demo}`
    :!signedIn?`<h2>See your player’s schedule</h2><p class="muted">Sign in, then tell ${esc(coachOf(team))} which player is yours.</p>${cloud.available?'<button class="pri" type="button" data-act="joinSignIn">Sign in or create an account</button>':demo}`
    :account.real&&account.role==='guest'?'<h2>First, tell us your name</h2><p class="muted">The coach needs to know who’s asking.</p><button class="pri" type="button" data-act="accountDetails">Add your name</button>'
    :`${mine.length?`<ul class="rows">${mine.map(playerRow).join('')}</ul>${mine.some(item=>item.status==='in')?`<button class="pri" type="button" data-act="seasonOpen" data-id="${esc(team.id)}">See the schedule</button>`:`<p class="muted">You’ll see the schedule once ${esc(coachOf(team))} says yes.</p>`}`:''}
      <form id="join-form"><h2>${mine.length?'Another player on this team?':'Who’s your player?'}</h2>${account.real?'<p class="muted">We’re still testing. Please use made-up player names for now.</p>':''}
        <div class="join-fields"><label class="field">Player’s name<input name="player" required maxlength="80" autocomplete="off" placeholder="First and last name"></label><label class="field">Jersey number<input name="number" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="Optional" data-digits></label></div>
        ${account.real||!account.email?'':`<p class="muted">${esc(coachOf(team).replace(/^the/,'The'))} will see your name and email, ${esc(account.email)}.</p>`}<p class="err" role="alert"></p><button class="${mine.length?'btn':'pri'}">Ask the coach</button></form>`;
  return `<div class="join-page"><section class="team-hero squad" aria-labelledby="join-team"><header class="team-band" style="${nameColors(team.name)}"><div class="team-dialog-head">${crest(team.id,team.name)}<div><h1 id="join-team" tabindex="-1">${esc(team.name)}</h1><p>${esc([team.club,team.coachName?coachOf(team):''].filter(Boolean).join(' · ')||'You’re invited')}</p></div></div></header><div class="join-body">${body}</div></section></div>`;
};
function useJoinLink(sheet){
  const text=sheet.elements.link.value.trim();
  let code='';
  try{code=new URL(text).searchParams.get('join')||''}catch{code=text}
  if(!/^[0-9a-f]{32}$/i.test(code)){sheet.querySelector('.err').textContent='That isn’t a team link. Copy the whole link from the coach’s message.';sheet.elements.link.focus();return}
  openJoin(code);render();gameRoute('',{view:currentView()});
}
async function askToJoin(sheet){
  const button=sheet.querySelector('button'),problem=sheet.querySelector('.err'),player=sheet.elements.player.value.replace(/\s+/g,' ').trim(),number=sheet.elements.number.value.replace(/\D/g,''),team=invitedTo;
  problem.textContent='';
  if(!player||button.disabled)return;
  if(myPlayers().some(item=>item.squad===team.id&&item.player.toLowerCase()===player.toLowerCase())){problem.textContent=`You already asked about ${player}.`;return}
  button.disabled=true;
  try{
    if(account.real){await cloud.joinTeam({code:joinCode,player,number});await loadSquads().catch(()=>{})}
    else await store.editCollections(['squadMembers'],()=>({squadMembers:{[crypto.randomUUID()]:{squad:team.id,parent:me,parentName:nm(me),...account.email&&{email:account.email},player,number,playerId:'',status:'waiting'}}}));
    // Their Home shows that team while they wait.
    if(account.role==='parent'&&!account.real){const entry=arr('teams').find(item=>item.squad===team.id&&tournamentVisible(S.tours[item.tour])&&!S.tours[item.tour].archive);if(entry){followStore.write(me,followTeam(followStore.read(me),entry.id));ctx.homeTeam=gamesTeams().find(item=>item.entries.some(({id})=>id===entry.id))?.key}}
    sheet.reset();
    toast(account.real?`Sent. ${coachOf(team).replace(/^the/,'The')} will confirm it’s you.`:'Sent to the coach.');
    // The answer shows up on Home, where the team is.
    if(fromTeam()){tab='home';gameRoute('',{view:currentView()});render();scrollTo(0,0);$('#main h1')?.focus({preventScroll:true})}else render();
  }catch(error){problem.textContent=errMsg(error)}
  finally{button.disabled=false}
}
document.addEventListener('input',({target})=>{if(target.matches?.('[data-digits]')&&/\D/.test(target.value))target.value=target.value.replace(/\D/g,'')});
/* ----- a team's season: games at any gym, typed in or uploaded, beside the ones in our tournaments ----- */
const seasonGamesNow=()=>account?.real?cloudGames:S.squadGames||{};
const seasonOf=id=>Object.entries(seasonGamesNow()).filter(([,game])=>game.squad===id&&(game.coach===me||familyTeams().some(team=>team.id===id))).map(([id,game])=>({...game,id}));
const seasonKey='quantatracker-season-team';
let seasonTeamId='',seasonFile=null;
function openSeason(id){seasonTeamId=id;seasonFile=null;try{sessionStorage.setItem(seasonKey,id)}catch{}}
function seasonSquad(){
  let saved='';try{saved=sessionStorage.getItem(seasonKey)||''}catch{}
  const squads=scheduleTeams();
  return squads.find(squad=>squad.id===(seasonTeamId||saved))||squads[0];
}
// This team's games in QuantaTracker tournaments. Those have the scores and stats, so a copy the coach typed in steps aside.
const enteredGames=id=>{const ids=new Set(squadEntries(id).map(team=>team.id));return ids.size?eventGames().filter(game=>ids.has(game.home)||ids.has(game.away)).map(game=>{
  const them=ids.has(game.home)?game.away:game.home;return {game,when:game.when||'',opponent:S.teams[them]?.name||''}}):[]};
// The shape a list of games expects. A game without a time stays on its day until the day is over.
function seasonGame(squad,game){
  const away=game.side==='away',us={id:squad.id,name:squad.name,score:game.us},them={id:`vs:${game.opponent}`,name:game.opponent,score:game.them},[first,second]=away?[them,us]:[us,them];
  const untimed=game.when.length<11,when=untimed?`${game.when}T23:59`:game.when,over=game.us!=null||Date.parse(when)<Date.now()-90*6e4;
  return {id:game.id,season:true,squad:squad.id,home:first.id,away:second.id,names:{home:first.name,away:second.name},when,untimed,location:game.place,event:game.event,status:over?'final':'scheduled',hs:first.score,as:second.score};
}
const seasonGames=squad=>{const entered=enteredGames(squad.id);return seasonOf(squad.id).filter(game=>!entered.some(other=>sameGame(other,game))).map(game=>seasonGame(squad,game))};
const mySeasonGames=()=>scheduleTeams().flatMap(seasonGames);
function seasonTile(game,{day=false,grouped=false}={}){
  const mine=squadsNow()[game.squad]?.coach===me,over=done(game),scored=game.hs!=null,time=game.untimed?'Time TBD':esc(hm(game.when.slice(11))),date=day?esc(shortDay(game.when)):'';
  const team=(side,other)=>({id:game[side],name:game.names[side],score:game[side==='home'?'hs':'as']??'',won:scored&&game.hs!==game.as&&(side==='home')===(game.hs>game.as),lost:scored&&game.hs!==game.as&&(side==='home')===(game.hs<game.as)});
  return gameTile({home:game.home,away:game.away,first:team('home'),second:team('away'),over:over&&scored,top:`<b>${over?scored?grouped?date:'Final':mine?'Add score':'Played':time}</b>`,
    lines:[over?grouped&&scored?'':date||(game.untimed?'':time):date,esc(game.location||'')],notes:game.event?`<small>${esc(game.event)}</small>`:'',
    open:mine?`data-act="seasonGame" data-id="${esc(game.id)}"`:'',label:`Edit ${game.names.home} vs ${game.names.away}, ${dayName(game.when.slice(0,10))}`});
}
const wholeSeason=squad=>[...enteredGames(squad.id).map(({game})=>game),...seasonGames(squad)].sort(byWhen);
// The next few games on the My teams page.
function seasonGlance(squad){
  const games=wholeSeason(squad),next=games.filter(game=>!done(game)).slice(0,3),id=esc(squad.id);
  return `${next.length?courtAgenda(next,'',{day:true,list:true}):`<p class="muted">${games.length?'No upcoming games.':'Add your season once. Any gym, any league.'}</p>`}
    <button class="btn" type="button" data-act="seasonOpen" data-id="${id}">${games.length?'Full schedule':'Add your schedule'}<span class="vh"> for ${esc(squad.name)}</span></button>`;
}
const seasonBack=(act,id,label)=>`<button type="button" class="ghost import-back" data-act="${act}" data-id="${esc(id)}">${icon('right')}${esc(label)}</button>`;
V.season=()=>{
  if(account?.real&&!cloudLoaded)return workspaceHeading('Schedule')+'<p class="muted" role="status">Loading your schedule…</p>';
  const squad=seasonSquad(),squads=scheduleTeams();
  if(!squad)return keepsSquads()?V.squads():V.join();
  const mine=squad.coach===me;
  const id=esc(squad.id),games=wholeSeason(squad),coming=games.filter(game=>!done(game)),over=games.filter(done).reverse();
  // A season is spread out, so it's grouped by month. Each game shows its own day.
  const months=new Map();
  for(const game of coming){const month=(game.when||'').slice(0,7);months.set(month,[...months.get(month)||[],game])}
  const monthName=month=>month?new Date(+month.slice(0,4),+month.slice(5)-1,1).toLocaleDateString([],{month:'long',...month.startsWith(today().slice(0,4))?{}:{year:'numeric'}}):'Date TBD';
  const actions=!mine?'':`<div class="row director-actions"><button class="pri" type="button" data-act="seasonAdd" data-id="${id}">${icon('plus')}Add game</button><button class="btn" type="button" data-act="seasonUpload" data-id="${id}">${icon('download')}Upload schedule</button></div>`;
  return `${mine?seasonBack('tab','squads','My teams'):seasonBack('tab','home','Home')}
    ${account?.real&&cloudProblem?`<div class="warn" role="alert"><b>${esc(cloudProblem)}</b><button class="btn" type="button" data-act="squadsRetry">Try again</button></div>`:''}
    <div class="gd-heading season-heading"><h1 tabindex="-1">Schedule</h1>${games.length?actions:''}</div>
    ${squads.length>1?`<div class="seg season-teams" role="group" aria-label="Team">${squads.map(item=>`<button type="button" data-act="seasonTeam" data-id="${esc(item.id)}" aria-pressed="${item===squad}">${esc(item.name)}</button>`).join('')}</div>`:`<p class="season-team">${crest(squad.id,squad.name)}${esc(squad.name)}</p>`}
    ${games.length?[...months].map(([month,list])=>block(monthName(month),courtAgenda(list,'',{day:true,list:true}))).join('')+(over.length?block('Results',courtAgenda(over,'',{day:true,list:true,grouped:true})):'')
      :!mine?`<section class="card empty"><h2>No games yet</h2><p class="muted">Games show up here when ${esc(coachOf(squad))} adds them.</p></section>`:`<section class="card empty"><h2>Add your season</h2><p class="muted">Type games in, or upload the whole list. Any gym or league works, with or without our cameras.</p>${actions}</section>`}`;
};
async function saveSeason({add=[],change=[],remove=''}){
  if(!account?.real)return store.editCollections(['squadGames'],()=>({squadGames:{...Object.fromEntries([...add,...change].map(({id,...game})=>[id,game])),...remove?{[remove]:null}:{}}}));
  if(add.length)await cloud.addGames(add);
  for(const game of change)await cloud.changeGame(game);
  if(remove)await cloud.deleteGame(remove);
  await loadSquads();
}
function seasonForm(squad,game=null,start={}){
  const value=game||start,isNew=!game,past=!isNew&&seasonGame(squad,game).status==='final';
  let another=false;
  const sheet=form(isNew?'Add a game':'Edit game',[
    {k:'opponent',label:'Opponent',value:value.opponent,req:1,ph:'Harbor Hawks 14U'},
    {k:'side',label:'Home or away',type:'select',value:value.side??'home',options:[['home','Home'],['away','Away'],['','Neither']]},
    {k:'day',label:'Date',type:'date',value:(value.when||'').slice(0,10),req:1},{k:'time',label:'Time',type:'time',value:(value.when||'').slice(11)},
    {k:'place',label:'Gym',value:value.place,ph:'Cedar Community Gym'},{k:'event',label:'Tournament or league',value:value.event,ph:'Optional'},
    ...past?[{type:'heading',label:'Final score'},{k:'us',label:squad.name,type:'number',min:0,value:game.us??''},{k:'them',label:game.opponent,type:'number',min:0,value:game.them??''}]:[],
  ],async({day,time,us='',them='',...details})=>{
    const control=name=>sheet.querySelector(`[name="${name}"]`);
    if((us==='')!==(them===''))return {message:'Enter both scores, or leave both empty.',control:control(us===''?'us':'them')};
    if([us,them].some(score=>score!==''&&!/^\d{1,3}$/.test(score)))return {message:'Enter a score from 0 to 999.',control:control(/^\d{1,3}$/.test(us)?'them':'us')};
    const saved={...details,opponent:details.opponent.slice(0,80),place:details.place.slice(0,120),event:details.event.slice(0,80),when:time?`${day}T${time}`:day,us:us===''?null:+us,them:them===''?null:+them,
      id:game?.id||crypto.randomUUID(),squad:squad.id,coach:me,ref:game?.ref||''};
    if(seasonOf(squad.id).some(other=>other.id!==saved.id&&sameGame(other,saved)))return {message:`You already have a game against ${saved.opponent} at that time.`,control:control('opponent')};
    await saveSeason(isNew?{add:[saved]}:{change:[saved]});
    toast(isNew?'Game added.':'Game saved.');
    // The next game often has the same time and league.
    if(another)setTimeout(()=>seasonForm(squad,null,{when:`${day}${time?`T${time}`:''}`,event:saved.event,place:saved.side==='home'?saved.place:'',side:saved.side}));
  },{sub:isNew?'Add game':'Save',confirmCancel:true,discardTitle:isNew?'Discard this game?':'Discard your changes?',
    left:isNew?'<button type="button" class="btn" data-another>Save and add another</button>':'<button type="button" class="ghost danger" data-remove>Delete game</button>'});
  sheet.querySelector('[data-another]')?.addEventListener('click',()=>{another=true;sheet.querySelector('#f').requestSubmit();another=sheet.querySelector('#f').checkValidity()});
  sheet.querySelector('#f .pri').addEventListener('click',()=>{another=false});
  sheet.querySelector('[data-remove]')?.addEventListener('click',()=>run(async()=>{
    await saveSeason({remove:game.id});
    closeM();
    toast('Game deleted.',()=>run(()=>saveSeason({add:[game]})));
  }));
}
// Bringing in a whole season: read the file, show what it holds, then save it.
const seasonOptions=()=>({name:seasonSquad().name,today:today(),us:seasonFile?.us});
async function readSeasonFile(file){
  try{
    if(file.size>8_000_000)throw new Error('This file is too big. Save just the schedule and try again.');
    const start=await file.slice(0,40).text();
    if(isCalendar(start))seasonFile={calendar:await file.text()};
    else{
      const table=await readTable(file,seasonFields);
      if(!table||table.blank)throw new Error('This file has no games under its headings.');
      seasonFile={table,columns:{...table.columns}};
    }
  }catch(error){seasonFile={error:errMsg(error)}}
  render();
  $('#main h1')?.focus({preventScroll:true});scrollTo(0,0);
}
const readSeasonText=text=>{if(text.trim())readSeasonFile(new Blob([text]));else{seasonFile={error:'Paste your schedule first.'};render()}};
function seasonPlan(){
  const squad=seasonSquad(),found=seasonFile.calendar?seasonFromCalendar(seasonFile.calendar,seasonOptions()):seasonFromTable(seasonFile.table,seasonFile.columns,seasonOptions());
  return {squad,found,...planSeason(found.games,seasonOf(squad.id),enteredGames(squad.id))};
}
async function saveSeasonFile(){
  const button=$('[data-act=seasonSave]');
  if(!button||button.disabled)return;
  button.disabled=true;
  try{
    const {squad,add,change}=seasonPlan();
    await saveSeason({add:add.map(game=>({...game,id:crypto.randomUUID(),squad:squad.id,coach:me})),change});
    A.tab({id:'season'});
    toast([add.length?`${plural(add.length,'game')} added.`:'',change.length?`${plural(change.length,'game')} updated.`:''].filter(Boolean).join(' '));
    seasonFile=null;
  }catch(error){button.disabled=false;toast(errMsg(error))}
}
V.seasonUpload=()=>{
  const squad=seasonSquad();
  if(squad?.coach!==me)return V.season();
  const read=seasonFile&&!seasonFile.error;
  if(!read)return `<div class="import-page">${seasonBack('seasonOpen',squad.id,'Schedule')}<div class="gd-heading"><h1 tabindex="-1">Upload your schedule</h1></div>
    <section class="card import-card"><div class="import-drop"><label class="pri">${icon('plus')}Choose a file<input type="file" class="vh" data-ctl="seasonFile" accept=".xlsx,.csv,.tsv,.txt,.ics"></label><span class="muted">Excel, CSV or a calendar file (.ics)</span></div>
      ${seasonFile?.error?`<span class="field-err" role="alert">${esc(seasonFile.error)}</span>`:''}
      <p class="muted"><b>Needed:</b> date and opponent. <b>Helpful:</b> time, gym, home or away, and league. A schedule for the whole league works too.</p>
      <p class="muted">Use another team app? Save its schedule or calendar as a file and choose it here.</p>
      <details data-keep-open class="import-paste"><summary>Paste it instead</summary><label class="field">Copy the cells in your spreadsheet, headings too, then paste them here<textarea rows="6" id="season-paste" spellcheck="false"></textarea></label>
        <button type="button" class="btn" data-act="seasonPaste">Use this schedule</button></details></section></div>`;
  const {found,add,change,same,covered}=seasonPlan(),missing=seasonFile.table?missingSeasonColumns(seasonFile.columns):[],games=[...add.map(game=>[game,'New']),...change.map(game=>[game,'Updated'])].sort(([a],[b])=>byWhen(a,b)),many=add.length&&change.length;
  const columns=seasonFile.table?`<details class="card import-columns" data-keep-open${missing.length||!found.games.length?' open':''}><summary>${missing.length?'Columns':'Something look wrong?'}</summary>${missing.length?`<p class="field-err" role="alert">Choose the column for ${andList(missing)}.</p>`:''}
    <div class="import-map">${seasonFields.map(field=>`<label class="field">${esc(field.label)}<select data-ctl="seasonColumn" data-id="${field.id}"><option value="">Not in this file</option>${seasonFile.table.headings.map((name,i)=>`<option value="${i}"${seasonFile.columns[field.id]===i?' selected':''}>${esc(name)}</option>`).join('')}</select></label>`).join('')}</div></details>`:'';
  const who=found.teams.length?`<label class="field card season-us">Which team is yours?<select data-ctl="seasonUs"><option value="">Choose your team</option>${found.teams.map(name=>`<option${name===found.us?' selected':''}>${esc(name)}</option>`).join('')}</select></label>`:'';
  const left=[same.length?`${plural(same.length,'game')} already on your schedule.`:'',covered.length?`${plural(covered.length,'game')} already in a QuantaTracker tournament.`:''].filter(Boolean).join(' ');
  return `<div class="import-page">${seasonBack('seasonAgain','','Choose another file')}<div class="gd-heading"><h1 tabindex="-1">Check your schedule</h1></div>
    ${missing.length?columns:who}
    ${found.issues.map(issue=>`<p class="warn">${esc(issue)}</p>`).join('')}
    ${missing.length||found.teams.length&&!found.us?'':games.length?`<section class="card import-card"><h2>${plural(games.length,'game')} for ${esc(squad.name)}</h2>${left?`<p class="muted">${esc(left)}</p>`:''}
      <ul class="rows import-games">${games.map(([game,tag])=>`<li><span><span class="who-name">${game.side==='away'?'at':'vs'} ${esc(game.opponent)}</span><span class="sub-line">${esc([game.place,game.event].filter(Boolean).join(' · ')||'Gym not set')}</span></span><span class="row-end num"><span><b>${esc(dayName(game.when.slice(0,10)))}</b><span class="sub-line">${game.when.length>10?esc(hm(game.when.slice(11))):'Time TBD'}${many?` · ${tag}`:''}</span></span></span></li>`).join('')}</ul>
      <div class="row end"><button class="pri" type="button" data-act="seasonSave">${add.length?`Add ${plural(add.length,'game')}`:`Update ${plural(change.length,'game')}`}</button></div></section>`
      :`<section class="card empty"><h2>${left?'Nothing new to add':'No games found'}</h2><p class="muted">${left?esc(left):seasonFile.table?'Check that each column below is right.':'This calendar has no games with an opponent in the name, such as “vs Harbor Hawks”.'}</p></section>`}
    ${missing.length?'':columns}</div>`;
};
function squadForm(squad){
  const isNew=!squad,before=cleanRoster(squad?.roster);
  squad=squad||{};
  const newId=crypto.randomUUID();
  let read;
  const sheet=form(isNew?'Add your team':`Edit ${squad.name}`,[
    {k:'name',label:'Team name',value:squad.name,req:1,ph:'Lakeside Lightning 14U'},{k:'club',label:'Club, school or city',value:squad.club,ph:'Lakeside, IL'},
    {type:'heading',label:'Head coach',ph:'Filled in when you register.'},
    {k:'coachName',label:'Coach name',value:squad.coachName},{k:'email',label:'Email',type:'email',value:squad.email,ph:'coach@example.com'},{k:'phone',label:'Mobile phone',type:'tel',value:squad.phone,ph:'(555) 123-4567'},
  ],async details=>{
    const after=read(),issue=rosterProblem(sheet,after);
    if(issue)return issue;
    if(mySquads().some(other=>other.id!==squad.id&&other.name.toLowerCase()===details.name.toLowerCase()))return {message:`You already have a team called ${details.name}.`,control:sheet.querySelector('[name="name"]')};
    const id=squad.id||newId;
    let saved;
    await saveWithSquads(['teams','tours','games'],records=>{
      if(!isNew&&!records.squads[id])throw new Error('This team was deleted in another tab.');
      saved=saveSquadRecords(records,{id,details,before,after});
      return {squads:saved.squads,teams:saved.teams};
    });
    const reached=Object.keys(saved.teams).length;
    toast(isNew?`${details.name} saved. It’s ready for any tournament.`:`Saved.${reached?` ${plural(reached,'tournament')} updated.`:''}${blankedNote(saved.blanked)}`);
    if(isNew&&tab!=='squads')A.tab({id:'squads'});
  },{sub:isNew?'Save team':'Save',intro:`<small>${account?.real?'We’re still testing. Please use made-up player names for now.':'Use fictional names for this demo. Teams stay in this browser.'}</small>`,pinnedActions:true,confirmCancel:true,trackExtraFields:true,discardTitle:isNew?'Discard this team?':`Discard changes to ${squad.name}?`});
  sheet.classList.add('team-form');
  crestPreview(sheet,squad.id);
  read=rosterEditor(sheet,[...byNumber(before).map(player=>({id:player.playerId,number:player.num,name:player.name})),...emptyRows(before.length?0:5)],{fresh:true});
}
// The crest and color a name gives, drawn while it is typed.
function crestPreview(sheet,id){
  const nameField=sheet.querySelector('[name="name"]'),badge=document.createElement('div');
  badge.className='team-band crest-preview';
  badge.setAttribute('aria-hidden','true');
  nameField.closest('.two').before(badge);
  const draw=()=>{
    const name=nameField.value.trim();
    badge.style.cssText=nameColors(name);
    badge.innerHTML=`${crest(name&&(id||'new'),name||'Your team')}<span><b>${esc(name||'Your team')}</b><small>${name?'Your crest and color':'Type a name to see your crest'}</small></span>`;
  };
  nameField.addEventListener('input',draw);
  queueMicrotask(draw);
  return draw;
}

function unsubmittedTeamDraft(sheet,key){
  const controls=[...sheet.querySelectorAll('form [name]')];
  try{
    const draft=JSON.parse(sessionStorage.getItem(key)||'null');
    if(draft)for(const control of controls){
      const value=draft[control.name];
      if(typeof value==='string'&&(control.tagName!=='SELECT'||[...control.options].some(option=>option.value===value)))control.value=value;
    }
  }catch{}
  const remember=()=>{
    try{sessionStorage.setItem(key,JSON.stringify(Object.fromEntries(controls.map(control=>[control.name,control.value]))));}catch{}
  };
  sheet.addEventListener('input',remember);
  sheet.addEventListener('change',remember);
}
function clearTeamDraft(key){
  if(key)try{sessionStorage.removeItem(key);}catch{}
}
function teamForm(T,t){
  const preview=guestPreview();
  if(preview&&t)return;
  const divs=tDivs(T.id),A=role()==='admin',isNew=!t;t=t||{};const open=divs.filter(l=>t.league===l.id||spotsLeft(l)>0);
  if(isNew&&tournamentHasSchedule(T.id))return toast('Team registration closed when the schedule was set.');
  if(!open.length)return toast('Every division is full.');
  const draftKey=isNew&&!A&&!preview?`quantatracker-registration-draft:${walletOwner()}:${T.id}`:'';
  let quotedFee=+T.fee||0,updatedFee=null;
  const feeTerms=fee=>fee?`<b>${esc(money(fee))} per team</b> · Pay now or later.`:'Entry is free.';
  let readRoster,pickedRoster=null,conflicts=[];
  const newSquad=crypto.randomUUID();
  // A coach's own registration can start from a saved team, and keeps its roster for the next one.
  const ownsRoster=!A&&!preview&&!hosted&&Boolean(account),squads=ownsRoster&&isNew?mySquads():[];
  const entered=new Set(squads.length?tTeams(T.id).filter(mineT).map(team=>team.squad):[]),firstSquad=squads.find(squad=>!entered.has(squad.id));
  const fields=[
    ...(squads.length?[{k:'squad',label:'Which team?',type:'select',value:firstSquad?.id||'',options:[...squads.map(squad=>[squad.id,`${squad.name} · ${plural(squad.roster.length,'player')}`]),['','A new team']]}]:[]),
    {k:'league',label:'Division',type:'select',value:t.league||open[0].id,options:open.map(l=>[l.id,`${l.name}${l.maxTeams?` · ${spotsLeft(l)} spot${spotsLeft(l)===1?'':'s'} left`:''}`])},
    {k:'name',label:'Team name',value:t.name,req:1,ph:'Lakeside Lightning 14U'},{k:'club',label:'Club, school or city',value:t.club,ph:'Lakeside, IL'},
    {type:'heading',label:'Head coach',ph:'Contact for schedule changes.'},
    {k:'coachName',label:'Coach name',value:t.coachName??(isNew&&!A&&!preview&&me?nm(me)||'':''),req:1},{k:'email',label:'Email',type:'email',value:t.email,req:1,ph:'coach@example.com'},{k:'phone',label:'Mobile phone',type:'tel',value:t.phone,ph:'(555) 123-4567'},
    {k:'notBefore',label:'Earliest start on day one (optional)',type:'time',value:t.notBefore},
  ];
  const labels={...Object.fromEntries(fields.filter(field=>field.k&&field.k!=='squad').map(field=>[field.k,field.label])),roster:'Roster'};
  const normalValue=(team,key)=>key==='roster'
    ?rosterFor(team).map(player=>({playerId:player.id,num:String(player.number??'').trim(),name:player.name.trim()}))
    :String(team[key]??'').trim();
  const snapshot=team=>Object.fromEntries(Object.keys(labels).map(key=>[key,normalValue(team,key)]));
  const baseline=snapshot(t);
  const conflictMessage='This team changed in another tab. Review the fields you both edited.';
  const setRoster=(players,options)=>{
    sheet.querySelector('.team-roster-editor')?.remove();
    readRoster=rosterEditor(sheet,players,options);
  };
  const sheet=form(isNew?(A?'Add team':'Register a team'):`Edit ${t.name}`,fields,async ({squad:picked='',...d})=>{
    if(!/^\S+@\S+\.\S+$/.test(d.email))return 'Enter a valid email so the director can reach you.';
    const ro=readRoster();
    const issue=rosterProblem(sheet,ro);
    if(issue)return issue;
    const values={...d,roster:ro};
    // Saving the roster for next time also updates the coach's other open tournaments.
    const keep=ownsRoster&&sheet.querySelector('[name="keepRoster"]').checked,linked=isNew?picked:t.squad;
    if(keep&&!squadsNow()[linked]&&mySquads().some(squad=>squad.name.toLowerCase()===d.name.toLowerCase()))return {control:sheet.querySelector('[name="keepRoster"]'),
      message:`${d.name} is already in My teams. ${isNew?'Choose it at the top, or turn this off.':'Turn this off to save this tournament only.'}`};
    const squad=squadsNow()[linked]?linked:keep?newSquad:'';
    let carried=null;
    const id=isNew?rid():t.id,manager=walletOwner(),fee=quotedFee;
    const teamChanges=(teams,{tours,leagues,games})=>{
      const event=tours[T.id],current=teams[id];
      if(!isNew&&(!current||current.tour!==T.id||!A&&!mineT(current)))throw new Error('This team registration is no longer available.');
      const merge=isNew?{changes:values,conflicts:[]}:mergeDraftFields(baseline,values,snapshot(current));
      const {changes}=merge;
      conflicts=merge.conflicts;
      if(conflicts.length)throw new Error(conflictMessage);
      const updated=isNew?values:{...current,...changes};
      const moved=!isNew&&current.league!==updated.league;
      const division=leagues[updated.league];
      if(!event||!division||division.tour!==T.id)throw new Error('This division is no longer available.');
      if(isNew&&tournamentHasSchedule(event.id,games))throw new Error('Team registration closed when the schedule was set.');
      const end=(event.days||[]).find(day=>day.date===event.start)?.end||'20:00';
      const lastStart=toMin(end)-(+event.gameLen||50);
      if(updated.notBefore&&(isNew||'notBefore' in changes)&&event.start===event.end&&toMin(updated.notBefore)>lastStart){
        throw new Error(`Choose ${hm(fromMin(lastStart))} or earlier. That’s the latest a game can start.`);
      }
      if(isNew&&!A){
        if(tReg(event,games)!=='open')throw new Error('Registration is closed for this tournament.');
        const currentFee=+event.fee||0;
        if(currentFee!==fee){
          updatedFee=currentFee;
          throw new Error(`The entry fee changed from ${money(fee)} to ${money(currentFee)}. Review the new fee before registering.`);
        }
        if(!+division.maxTeams){
          const divisions=Object.values(leagues).filter(item=>item.tour===event.id);
          const registered=Object.values(teams).filter(team=>team.tour===event.id);
          const currentCapacity=tournamentCapacity(event,divisions,registered);
          const nextCapacity=tournamentCapacity(event,divisions,[...registered,{league:division.id}]);
          if(nextCapacity.over&&nextCapacity.needed>currentCapacity.needed){
            throw new Error('There’s no court time for another team in this division. Ask the tournament director about availability.');
          }
        }
      }
      const others=Object.values(teams).filter(team=>team.league===updated.league&&team.id!==id);
      if((isNew||moved)&&+division.maxTeams>0&&others.length>=+division.maxTeams)throw new Error(`${division.name} is full.`);
      if(others.some(team=>team.name.toLowerCase()===updated.name.toLowerCase()))throw new Error(`${division.name} already has a team called ${updated.name}.`);
      if(isNew)return {[id]:{...updated,tour:T.id,coach:A?null:manager,...(squad?{squad}:{}),entryFee:+event.fee||0,paid:'',pool:'',members:[],invites:[],requests:[],visibility:'private',created:nowS(),...(event.sample?{sample:true}:{})}};
      const scheduled=Object.values(games).filter(game=>game.tour===event.id);
      const assignments=scheduled.filter(game=>game.home===id||game.away===id);
      if(moved&&assignments.length)throw new Error('This team is on the schedule. Rebuild the schedule before changing divisions.');
      if('notBefore' in changes&&updated.notBefore){
        const earliest=assignments.filter(game=>game.when?.startsWith(event.start+'T')).sort(byWhen)[0];
        if(earliest&&earliest.when.slice(11)<updated.notBefore){
          const starts=hm(earliest.when.slice(11));
          throw new Error(`Your first-day game starts at ${starts}. Choose ${starts} or earlier, or ask the director to move it.`);
        }
      }
      if('email' in changes&&coachKey(current)!==coachKey(updated)){
        const placements=new Map(assignments.filter(game=>game.when).map(game=>[game.id,game]));
        const problem=scheduleConflict(event,scheduled,placements,{...teams,[id]:updated});
        if(problem&&problem!==scheduleConflict(event,scheduled,placements,teams))throw new Error(problem);
      }
      return Object.keys(changes).length?{[id]:moved?{...updated,pool:''}:updated}:{};
    };
    // Validate the same proposed change against the current view without starting a write.
    if(preview){
      teamChanges(S.teams,S);
      return previewDone('Registration preview',
        `${d.name} would be registered in ${S.leagues[d.league].name} with ${ro.length} ${ro.length===1?'player':'players'}.`,
        fee?`The coach can pay the ${money(fee)} entry fee now or later.`:'Entry is free.');
    }
    if(hosted&&!A)await store.register({tour:T.id,id,fee,form:values});
    else if(keep)await saveWithSquads(['teams','tours','leagues','games'],records=>{
      const changes=teamChanges(records.teams,records),known=records.squads[squad],{league,notBefore,...contact}=d;
      if(!known||Object.keys(changes).length)carried=saveSquadRecords(records,{id:squad,before:isNew?pickedRoster:known?baseline.roster:null,after:ro,skip:id,
        details:Object.fromEntries(Object.entries(contact).filter(([key,value])=>!known||value&&!known[key]))});
      if(!isNew&&t.squad!==squad)changes[id]={...records.teams[id],...changes[id],squad};
      return {teams:{...changes,...carried?.teams},squads:carried?.squads||{}};
    });
    else await store.editMany('teams',teamChanges,['tours','leagues','games']);
    const reached=Object.keys(carried?.teams||{}).length;
    if(!isNew)toast(`Team saved.${reached?` ${plural(reached,'other tournament')} updated.`:''}${blankedNote(carried?.blanked||[])}`);
    else if(A)toast(`${d.name} added.`);
    else{
      clearTeamDraft(draftKey);
      saveCurrentView();
      Object.assign(ctx,{tp:T.id,tt:'teams',tdiv:''});tab='tours';render();
      gameRoute('',{push:true,view:currentView()});scrollTo(0,0);
      setTimeout(()=>{
        $('#main h1')?.focus({preventScroll:true});
        if(fee)payModal(id,true);else toast('You’re registered.');
      },0);
    }
  },{
    sub:preview?'Preview registration':isNew?(A?'Add team':'Register team'):'Save',
    intro:isNew&&!A?`<span class="registration-event">${esc(T.name)}</span><span id="registration-fee-quote">${feeTerms(quotedFee)}</span>${preview?'<small>Preview only. No team will be saved.</small>':hosted?'':'<small>Use fictional details for this demo.</small>'}`:'',
    left:isNew?'':'<button type="button" class="btn" id="review-team-edits" hidden>Review changes</button>',
    pinnedActions:true,confirmCancel:true,trackExtraFields:!draftKey,discardTitle:isNew?'Discard this registration?':`Discard changes to ${t.name}?`,onCancel:()=>clearTeamDraft(draftKey),
    onError(error){
      if(error.message===conflictMessage)showFormConflict(sheet,sheet.querySelector('#review-team-edits'));
      if(updatedFee!==null){
        quotedFee=updatedFee;
        updatedFee=null;
        sheet.querySelector('#registration-fee-quote').innerHTML=feeTerms(quotedFee);
        const save=sheet.querySelector('.pri');
        save.textContent=preview?'Preview registration':quotedFee?`Register at ${money(quotedFee)}`:'Register for free';
        save.setAttribute('aria-describedby','registration-fee-quote');
        save.focus({preventScroll:true});
      }
    },
  });
  sheet.classList.add('team-form');
  sheet.classList.toggle('go',isNew&&!A);
  const drawBadge=crestPreview(sheet,t.id);
  if(ownsRoster){
    const box=document.createElement('label');
    box.className='chk keep-roster';
    box.innerHTML=`<input type="checkbox" name="keepRoster" checked> <span>${squadsNow()[t.squad]?'Change my roster everywhere':'Keep this roster in My teams'}<small>${!squadsNow()[t.squad]?'It’s ready to use in your next tournament.':'Other tournaments that aren’t over get the same changes. Turn it off for a guest player.'}</small></span>`;
    sheet.querySelector('#f .two').after(box);
  }
  if(isNew&&!draftKey){
    setRoster(emptyRows(5),{fresh:true});
    return;
  }
  if(isNew){
    /* New registrations edit the roster in rows; a hidden field mirrors them so the unsubmitted draft keeps the roster too. */
    const mirror=Object.assign(document.createElement('input'),{type:'hidden',name:'rosterDraft'});
    sheet.querySelector('#f').append(mirror);
    let started=false;
    try{started=Boolean(sessionStorage.getItem(draftKey));}catch{}
    unsubmittedTeamDraft(sheet,draftKey);
    let saved=[];
    try{saved=JSON.parse(mirror.value||'[]').filter(player=>player&&(player.num||player.name));}catch{}
    const sync=()=>{mirror.value=JSON.stringify(readRoster());mirror.dispatchEvent(new Event('input',{bubbles:true}));};
    const show=(players,folded=false)=>setRoster(players.length?players.map(player=>({id:player.playerId,number:player.num,name:player.name})):emptyRows(5),{fresh:true,folded:folded&&players.length>0,onChange:sync});
    const pick=sheet.querySelector('[name="squad"]'),use=()=>{
      const squad=squadsNow()[pick.value];
      for(const key of ['name','club','coachName','email','phone'])sheet.querySelector(`[name="${key}"]`).value=squad?.[key]||(key==='coachName'&&squad?nm(me)||'':'');
      pickedRoster=squad?cleanRoster(squad.roster):null;
      show(byNumber(pickedRoster||[]),true);
      drawBadge();sync();
    };
    show(saved);
    if(pick)pick.onchange=use;
    if(pick?.value&&!started)use();
    return;
  }
  setRoster(rosterFor(t));
  const review=sheet.querySelector('#review-team-edits');
  review.onclick=()=>{
    const describe=(key,value)=>{
      if(key==='roster')return value.map(player=>[player.num&&`#${player.num}`,player.name].filter(Boolean).join(' ')).join('\n')||'No players';
      if(key==='league')return S.leagues[value]?.name||'Division unavailable';
      return value?(key==='notBefore'?hm(value):value):'None';
    };
    const choices=conflicts.map(({key,saved})=>({
      key,label:labels[key],saved,draft:key==='roster'?readRoster():sheet.querySelector(`[name="${key}"]`).value.trim(),
    }));
    reviewFormFields(sheet,review,'Review team changes',choices,describe,(key,value,saved)=>{
      baseline[key]=saved;
      if(key==='roster'){
        setRoster(value.map(player=>({id:player.playerId,number:player.num,name:player.name})));
        return;
      }
      const control=sheet.querySelector(`[name="${key}"]`);
      if(key==='league'&&![...control.options].some(option=>option.value===value))control.add(new Option(describe(key,value),value));
      control.value=value;
    });
  };
}
const ordinalPlace=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
function teamDialog(id){
  const t=S.teams[id],T=S.tours[t?.tour];if(!t||!T)return;
  const L=S.leagues[t.league],admin=role()==='admin',mine=mineT(t),fee=teamEntryFee(T,t);
  const rows=rankTeams(lgTeams(t.league),lgGames(t.league)),record=rows.find(row=>row.t.id===id);
  const poolRows=poolOrder(T,rows.filter(row=>row.t.pool===t.pool),tGames(T.id)),place=poolRows.findIndex(row=>row.t.id===id)+1;
  const games=lgGames(t.league).filter(g=>g.home===id||g.away===id).sort(byWhen);
  const number=player=>player.number===''||player.number==null?999:+player.number;
  const roster=rosterFor(t).sort((a,b)=>number(a)-number(b));
  const gameRow=g=>{
    const home=g.home===id,opponent=home?'away':'home',outcome=result(g),ours=home?g.hs:g.as,theirs=home?g.as:g.hs;
    const status=g.status==='final'&&outcome?`<b class="${outcome.winner===id?'team-win':'team-loss'}">${outcome.winner===id?'W':'L'} ${esc(ours)}–${esc(theirs)}</b>`:
      g.status==='live'?`<span class="pill hot">Live ${esc(ours??0)}–${esc(theirs??0)}</span>`:
      g.status==='forfeit'?`<b class="${g.forfeit===id?'team-loss':'team-win'}">${g.forfeit===id?'Forfeit loss':'Forfeit win'}</b>`:`<span class="muted">${esc((g.location||'Court TBD').split(' · ').at(-1))}</span>`;
    return `<li>${crest(g[opponent],teamLabel(g,opponent))}<span>${g[opponent]?`<button class="team-link" type="button" data-act="tTeam" data-id="${esc(g[opponent])}">${esc(tName(g[opponent]))}</button>`:esc(teamLabel(g,opponent))}<small>${g.stage==='playoff'?`${esc(gTag(g))} · `:''}${esc(fmtWhen(g.when)||'Time TBD')}</small></span><span class="team-game-result">${status}</span></li>`;
  };
  const fan=canFollow()&&!mine,follow=fan&&following().find(item=>item.team===id);
  // A player opens their season.
  const stats=canPickPlayer(T);
  const rosterRow=player=>stats?`<li><button type="button" class="follow-pick" data-act="playerOpen" data-id="${esc(player.id)}" data-b="${esc(id)}"><b>${esc(player.number||'–')}</b><span>${esc(player.name)}</span>${icon('right')}</button></li>`:`<li><b>${esc(player.number||'–')}</b><span>${esc(player.name)}</span></li>`;
  const paid=entryPaid(T,t),due=entryDue(T,t);
  const entry=fee||paid?`<div class="team-entry"><div class="row sp"><b>Entry fee · ${money(fee)}</b>${entryPill(T,t)}</div><span class="muted">${entryState(T,t)==='paid'?'Paid in full':paid?`${money(paid)} paid · ${money(due)} still due`:`${money(due)} due`}</span></div>`:'';
  const sh=modal(`<header class="team-band" style="${matchColors(id)}">${arenaMark(id)}<div class="team-dialog-head">${crest(id)}<div><h3>${esc(t.name)}</h3><p>${esc(L?.name||'')}${t.pool?'&nbsp;· Pool '+esc(t.pool):''}${t.club?'&nbsp;· '+esc(t.club):''}</p></div><button class="ghost close-x" type="button" data-act="close" aria-label="Close">${icon('close')}</button></div>
    <dl class="team-stats"><div><dt>Record</dt><dd>${record?.gp?`${record.w}-${record.l}`:'0-0'}</dd></div><div><dt>Point differential</dt><dd>${record?.gp?(record.diff>0?'+':'')+record.diff:'–'}</dd></div><div><dt>${t.pool?'Pool '+esc(t.pool):'Division'}</dt><dd>${place&&record?.gp?ordinalPlace(place):'–'}</dd></div><div><dt>Players</dt><dd>${roster.length}</dd></div></dl></header>
    ${admin?`<div class="team-contact"><p><b>Coach</b> ${esc(t.coachName||'Not given')}</p><p class="muted">${t.email?esc(t.email):'No email'}${t.phone?' · '+esc(t.phone):''}</p>${entry}</div>`:''}
    <div class="team-dialog-cols"><section><h4>Roster</h4>${roster.length&&roster.every(player=>isNumberOnly(player.name)||player.name==='Player')?`<p class="roster-numbers">${roster.map(player=>stats?`<button type="button" data-act="playerOpen" data-id="${esc(player.id)}" data-b="${esc(id)}">${esc(player.name)}</button>`:`<b>${esc(player.name)}</b>`).join('')}</p>`:roster.length?`<ol class="team-roster">${roster.map(rosterRow).join('')}</ol>`:'<p class="muted">No players added yet.</p>'}</section>
    <section><h4>Games</h4>${games.length?`<ul class="tg-page">${games.map(gameRow).join('')}</ul>`:'<p class="muted">Not on the schedule yet.</p>'}</section></div>
    ${admin||mine||fan||tGames(T.id).length?`<div class="row end team-dialog-actions">${admin?moreMenu([{act:'tDelTeam',id,icon:'close',label:'Remove team',danger:true}],{name:`More actions for ${t.name}`}):''}${tGames(T.id).length&&/^basketball$/i.test(S.sports[T.sport]?.name?.trim())?`<button class="btn" type="button" data-act="tStatTeam" data-id="${esc(id)}">View stats</button>`:''}${fan?`<button class="${follow?'btn':'pri'}" type="button" data-act="followToggle" data-id="${esc(id)}">${follow?'Stop following':'Follow team'}</button>`:''}${admin&&fee&&(due>0||entryPayments(T,t).length)?`<button class="${due>0?'pri':'btn'}" type="button" data-act="tPaid" data-id="${esc(id)}">${due>0?'Record payment':'Payments'}</button>`:''}${guestPreview()||!(admin||mine)?'':`<button class="${admin&&due>0?'btn':'pri'}" type="button" data-act="tEditTeam" data-id="${esc(id)}">${admin?'Edit team':'Edit team & roster'}</button>`}</div>`:''}`);
  sh.classList.add('team-dialog');
}
async function saveEntryPayments(id,expected,next){
  await store.editMany('teams',(teams,{tours})=>{
    const current=teams[id],event=tours[current?.tour];
    if(!current||!event)throw new Error('This team registration is no longer available.');
    if(JSON.stringify(entryPayments(event,current))!==JSON.stringify(expected))throw new Error('The payments changed. Open the team again to review them.');
    return {[id]:entryLedger(event,current,next)};
  },['tours']);
}
function paymentsDialog(team,tournament){
  const fee=teamEntryFee(tournament,team),paid=entryPaid(tournament,team),due=entryDue(tournament,team),payments=entryPayments(tournament,team),name=esc(team.name);
  const list=payments.length?`<ul class="entry-payments">${payments.map((payment,i)=>`<li><span>${esc(fmtWhen(payment.at)||'Earlier')}</span><span>${esc(PAY_METHODS[payment.method]||payment.method||'Payment')}${payment.note?` · <span class="muted">${esc(payment.note)}</span>`:''}</span><b>${money(payment.amount)}</b><button class="ghost sm dan" type="button" data-act="tPayRemove" data-id="${esc(team.id)}" data-b="${i}" aria-label="Remove ${esc(money(payment.amount))} payment">Remove</button></li>`).join('')}</ul>`:'';
  const sh=modal(`<h3>Entry fee · ${name}</h3><p class="muted" style="margin-top:0">${money(fee)} entry fee${paid?` · ${money(paid)} paid`:''} · <b>${due>0?`${money(due)} due`:'Paid in full'}</b></p>${list}
    ${due>0?`<form id="entry-payment-form"><label>Amount received ($)<input id="entry-payment-amount" type="number" inputmode="decimal" min="0.01" step="0.01" value="${due}" required></label>
    <p class="muted entry-payment-hint" id="entry-payment-hint"></p>
    <fieldset class="entry-payment-methods"><legend>How did they pay?</legend>${[['cash','Cash'],['check','Check'],['cardip','Card in person'],['other','Other']].map(([value,label],i)=>`<label class="opt"><input type="radio" name="entry-payment-method" value="${value}"${i?'':' checked'}><span>${label}</span></label>`).join('')}</fieldset>
    <label>Note (optional)<input id="entry-payment-note" maxlength="120" placeholder="Check #1042, rest due at check-in"></label>
    <p class="err" role="alert" id="entry-payment-error"></p>
    <div class="row end"><button class="ghost" type="button" data-act="close">Cancel</button><button class="pri">Record payment</button></div></form>`:'<div class="row end"><button class="pri" type="button" data-act="close">Done</button></div>'}`);
  const formEl=sh.querySelector('#entry-payment-form');if(!formEl)return;
  const amountInput=sh.querySelector('#entry-payment-amount'),hint=sh.querySelector('#entry-payment-hint'),error=sh.querySelector('#entry-payment-error');
  const describe=()=>{const amount=cents(amountInput.value),left=cents(due-amount);hint.textContent=amount<=0?'':left>0?`Partial payment. ${money(left)} will still be due.`:left<0?`That’s ${money(-left)} more than what’s due.`:'Pays the balance in full.'};
  amountInput.oninput=describe;describe();
  formEl.onsubmit=async event=>{
    event.preventDefault();error.textContent='';
    const amount=cents(amountInput.value),method=sh.querySelector('[name="entry-payment-method"]:checked')?.value,note=sh.querySelector('#entry-payment-note').value.trim();
    if(!(amount>0)){error.textContent='Enter the amount received.';amountInput.focus();return;}
    if(method==='other'&&!note){error.textContent='Add a note saying how they paid.';sh.querySelector('#entry-payment-note').focus();return;}
    const submit=formEl.querySelector('button.pri');submit.disabled=true;
    try{
      await saveEntryPayments(team.id,payments,[...payments,{amount,method,note,at:nowS()}]);
      closeM();
      const left=cents(due-amount);
      toast(left>0?`Recorded ${money(amount)} from ${team.name}. ${money(left)} still due.`:`${team.name} is paid in full.`,
        ()=>run(()=>saveEntryPayments(team.id,entryPayments(S.tours[team.tour],S.teams[team.id]),payments).then(()=>toast('Payment removed.'))));
    }catch(problem){error.textContent=errMsg(problem);submit.disabled=false;}
  };
}
const entryPaidMessage=method=>method==='cash'?'Entry fee already recorded as paid by cash or check.':'Entry fee already paid online.';
// Hosted cards are only charged on Stripe's own page, so an error before that page never took money. Say so.
const notCharged=(message,...more)=>hosted?[message,'You weren’t charged.',...more].join(' '):message;
function payModal(id,fresh,n=0){if(!canPurchase())return;const t=S.teams[id];if(!t){if(n<20)setTimeout(()=>payModal(id,fresh,n+1),150);return}const T=S.tours[t.tour];
  if(!T||!mineT(t))return;
  if(!teamEntryFee(T,t))return toast('This tournament has no entry fee.');
  if(entryDue(T,t)<=0)return toast(entryPaidMessage(t.paid));
  const fee=entryDue(T,t),already=entryPaid(T,t);
  const sh=modal(`<h3>${fresh?'You’re registered. ':''}Pay the entry fee</h3><p class="muted" style="margin-top:0">${esc(t.name)} · ${esc(S.leagues[t.league]?.name||'')} · ${esc(T.name)}</p>
    <div class="pay"><div class="row sp"><span>Entry fee</span><span>${money(teamEntryFee(T,t))}</span></div>${already>0?`<div class="row sp"><span>Already paid</span><span>−${money(already)}</span></div><div class="row sp"><b>Balance due</b><b>${money(fee)}</b></div>`:''}</div>
    ${hosted?'<p class="muted">Continue to Stripe to pay securely.</p>':'<p class="muted">Simulated checkout. No card is charged.</p>'}<p class="err" role="alert" id="entry-payment-error"></p>
    <div class="row end"><button class="ghost" data-act="close">${fresh?'Pay later':'Cancel'}</button><button class="pri" id="pp">Pay ${money(fee)}</button></div>`);
  if(fresh)closeMsg='Registered. Pay the entry fee from My teams.';
  const pay=sh.querySelector('#pp'),error=sh.querySelector('#entry-payment-error');
  pay.onclick=async()=>{
    pay.disabled=true;error.textContent='';
    let settled='';
    try{
      if(hosted)return await store.checkout({tour:T.id,team:id,price:fee});
      await store.editMany('teams',(teams,{tours})=>{
        const current=teams[id],event=tours[T.id];
        if(!event||!current||current.tour!==T.id||!mineT(current))throw new Error('This team registration is no longer available.');
        if(entryDue(event,current)<=0){settled=current.paid||'card';return {};}
        if(entryDue(event,current)!==fee)throw new Error('The balance changed. Open the team again to review what’s due.');
        return {[id]:entryLedger(event,current,[...entryPayments(event,current),{amount:fee,method:'card',note:'',at:nowS()}])};
      },['tours']);
      if(sh.isConnected){closeMsg='';closeM();}
      keepFocus(`#${CSS.escape(`entry-team-${id}`)}`);
      toast(settled?entryPaidMessage(settled):`Demo payment of ${money(fee)} recorded. Your spot is confirmed.`);
    }catch(problem){
      if(sh.isConnected){error.textContent=notCharged(errMsg(problem),'Your spot is held.');pay.disabled=false;}
      else toast(errMsg(problem));
    }
  };
}
function planDelay(T,games,{day,court,from,minutes},teams){
  const gameLength=+T.gameLen||50;
  const selected=games.filter(game=>!done(game)&&game.status!=='live'&&(game.when||'').startsWith(day)&&game.when.slice(11)>=from&&(
    court==='*'||(court.startsWith('v:')&&(game.location||'').startsWith(court.slice(2)+' · '))||(court.startsWith('c:')&&game.location===court.slice(2))));
  const shifts=selected.map(game=>({game,start:toMin(game.when.slice(11))+minutes}));
  const updates=new Map();
  const latest=Math.max(0,...shifts.map(({start})=>start+gameLength));
  const hours=tournamentHours(T,day);
  if(latest>toMin(hours.end))return {updates,error:`This delay would run past the ${hm(hours.end)} court closing time. Choose a smaller delay or extend court hours.`};
  if(shifts.some(({start})=>start<toMin(hours.start)))return {updates,error:`This delay leaves a game before courts open at ${hm(hours.start)}.`};
  for(const {game,start} of shifts)updates.set(game.id,`${day}T${fromMin(start)}`);
  const proposed=new Map(shifts.map(({game})=>[game.id,{...game,when:updates.get(game.id)}]));
  return {updates,error:scheduleConflict(T,games,proposed,teams)};
}

// Schedule rules come in two kinds.
// hard: physically impossible (a court or a team in two games at once, a bracket game before the game that feeds it ends). Always blocked.
// soft: a tournament rule the director may break on purpose (rest, daily limit, late start, court turnover, coach overlap). Shown as a warning (⚠).
function scheduleIssues(T,games,proposed,teams,brackets){
  // brackets: unsaved bracket shapes (schedule builder) so bracket games get proper names.
  const bfor=game=>brackets?.[game.league]?.find(b=>b.id===bkey(game))||bdef(game);
  const hard=[],soft=new Map(),warn=(game,text)=>{const id=game.id;if(!soft.has(id))soft.set(id,[]);if(!soft.get(id).includes(text))soft.get(id).push(text)};
  const gameLength=+T.gameLen||50,rest=+T.minRest||0,turnover=+T.buffer||0,maxPerDay=+T.maxPerDay||3;
  const matchup=game=>['home','away'].map(side=>teams[game[side]]?.name||teamLabel(game,side)).join(' vs ');
  const scheduled=games.map(game=>proposed.get(game.id)||game).filter(game=>game.when)
    .map(game=>({game,day:game.when.slice(0,10),at:Date.parse(game.when+'Z')/60000,
      coaches:[teams[game.home],teams[game.away]].filter(Boolean).map(team=>[coachKey(team),team])}));
  {
    const paths=new Map();
    for(const {game,day} of scheduled.filter(({game})=>straightBracket(T,game.league)).sort((a,b)=>a.game.round-b.game.round)){
      const prefix=game.league+'|'+bkey(game)+'|'+day+'|';
      const gamesToday=1+Math.max(...[0,1].map(i=>paths.get(prefix+(game.round-1)+'|'+(2*game.slot+i))||0));
      if(gamesToday>maxPerDay&&proposed.has(game.id))warn(game,`A finalist could play more than ${pl1(maxPerDay,'game')} on ${dayName(day)}.`);
      paths.set(prefix+game.round+'|'+game.slot,gamesToday);
    }
  }
  const poolCount=new Map();
  const teamDay=(id,day)=>JSON.stringify([id,day]);
  for(const {game,day} of scheduled){
    if(game.stage!=='pool')continue;
    for(const id of [game.home,game.away].filter(Boolean)){
      const key=teamDay(id,day);
      poolCount.set(key,(poolCount.get(key)||0)+1);
    }
  }
  const precedes=(first,second)=>first.league===second.league&&second.stage==='playoff'&&(
    first.stage==='pool'||(first.stage==='playoff'&&bkey(first)===bkey(second)&&
      +second.round===+first.round+1&&+second.slot===Math.floor(+first.slot/2))
  );
  const fixtureName=game=>game.stage==='playoff'
    ?`${roundName(+game.round,shape(bfor(game)).R).replace('finals','final')} (game ${shape(bfor(game)).num[game.round+'_'+game.slot]})`
    :`${teamLabel(game,'home')} vs ${teamLabel(game,'away')}`;
  for(const {game,day,at,coaches} of scheduled){
    if(!proposed.has(game.id))continue;
    for(const id of [game.home,game.away].filter(Boolean)){
      const team=teams[id];
      if(day===T.start&&team?.notBefore&&game.when.slice(11)<team.notBefore){
        warn(game,`${team.name} is available from ${hm(team.notBefore)} on the first day.`);
      }
      if(game.stage==='pool'&&poolCount.get(teamDay(id,day))>maxPerDay){
        warn(game,`${team?.name||tName(id)} has more than ${maxPerDay} pool ${maxPerDay===1?'game':'games'} on ${dayName(day)}.`);
      }
    }
    for(const other of scheduled){
      if(other.game.id===game.id)continue;
      const order=precedes(game,other.game)?[{game,at},other]:precedes(other.game,game)?[other,{game,at}]:null;
      if(order&&order[1].at-order[0].at<gameLength+rest){
        const [first,next]=order;
        if(order[1].at-order[0].at<gameLength){
          const earliest=new Date((first.at+gameLength)*60000).toISOString().slice(0,16);
          hard.push(`${fixtureName(next.game)} can’t start until ${fixtureName(first.game)} is over (${fmtWhen(earliest)} or later).`);
        }else warn(game,`${fixtureName(next.game)} starts with less than ${rest} minutes of rest after ${fixtureName(first.game)}.`);
      }
      const gap=Math.abs(other.at-at);
      if(gap<gameLength+turnover&&game.location&&courtName(game.location)===courtName(other.game.location)){
        const booking=`${game.location} already has ${teamLabel(other.game,'home')} vs ${teamLabel(other.game,'away')} at ${hm(other.game.when.slice(11))}.`;
        if(gap<gameLength)hard.push(booking);else warn(game,`${booking} There’s less than ${turnover} minutes of turnover.`);
      }
      const sharedTeam=[game.home,game.away].find(team=>team&&(team===other.game.home||team===other.game.away));
      if(sharedTeam&&gap<gameLength+rest){
        if(gap<gameLength)hard.push(`${tName(sharedTeam)} would be in two games at the same time.`);
        else warn(game,`${tName(sharedTeam)} plays with less than ${rest} minutes of rest${gap<=gameLength?' (back-to-back)':''}.`);
      }
      if(gap<gameLength){
        const sharedCoach=coaches.find(([key])=>other.coaches.some(([otherKey])=>otherKey===key));
        if(sharedCoach){
          const [,team]=sharedCoach;
          const name=team.coachName||S.people[team.coach]?.name||`The coach for ${team.name}`;
          warn(game,`${name} coaches two games at once: ${matchup(game)} at ${hm(game.when.slice(11))} and ${matchup(other.game)} at ${hm(other.game.when.slice(11))}.`);
        }
      }
    }
  }
  // Three games with no break between them, even where the rest rule allows back-to-back games.
  const timeline=new Map();
  for(const entry of scheduled)for(const id of [entry.game.home,entry.game.away].filter(Boolean))timeline.set(id,[...timeline.get(id)||[],entry]);
  for(const [id,list] of timeline){
    list.sort((a,b)=>a.at-b.at);
    for(let i=0,start=0;i<list.length;i++){
      const last=i===list.length-1||list[i+1].at-list[i].at>gameLength+turnover;
      if(!last)continue;
      const run=list.slice(start,i+1);start=i+1;
      if(run.length>2)for(const {game} of run)if(proposed.has(game.id))warn(game,`${teams[id]?.name||tName(id)} would play ${run.length} games in a row.`);
    }
  }
  return {hard:hard[0]||'',soft};
}
// Only impossible placements block a change; broken rules become warnings.
function scheduleConflict(T,games,proposed,teams){return scheduleIssues(T,games,proposed,teams).hard}
// Warnings for every game in a tournament: Map of game id → messages.
function scheduleWarnings(T,games,teams=S.teams){return scheduleIssues(T,games,new Map(games.filter(g=>g.when).map(g=>[g.id,g])),teams).soft}

function scheduledMatchProblem(event,game,fixtures,teams){
  if(!game.when||!game.home||!game.away)return '';
  return scheduleConflict(event,fixtures.filter(fixture=>fixture.tour===event.id),new Map([[game.id,game]]),teams);
}
function validatePlayoffPlacement(games,changes,leagues,teams,tours){
  const fixtures=Object.values(games);
  const changed=Object.values(changes).filter(game=>game.when&&(games[game.id]?.home!==game.home||games[game.id]?.away!==game.away));
  const check=(matches,validate)=>{
    if(!matches.length)return;
    const proposed=new Map(matches.map(game=>[game.id,game]));
    const before=new Map(matches.map(game=>[game.id,games[game.id]]));
    const problem=validate(proposed);
    if(problem&&problem!==validate(before))throw new Error(`${problem} Close this review and choose Edit game times.`);
  };
  for(const eventId of new Set(changed.map(game=>game.tour).filter(Boolean))){
    if(tours[eventId])check(changed.filter(game=>game.tour===eventId),
      proposed=>scheduleConflict(tours[eventId],fixtures.filter(game=>game.tour===eventId),proposed,teams));
  }
  check(changed.filter(game=>!game.tour),proposed=>leaguePlacementError(fixtures.filter(game=>!game.tour),proposed,leagues));
}

function lateModal(T){const dates=tDates(T.start,T.end),nx=tGames(T.id).find(g=>g.when&&!done(g)&&g.status!=='live'&&g.when>=nowS())||tGames(T.id).find(g=>g.when&&!done(g)),dflt=nx?nx.when.slice(0,10):dates[0],nm2=nx?nx.when.slice(11):'08:00';
  const sh=modal(`<header class="schedule-builder-heading"><h3>Running late</h3></header><div class="form-scroll"><p class="muted" style="margin:0">Move upcoming games. Games underway keep their start times.</p>
    <div class="two"><label>Day<select id="ld">${dates.map(d=>`<option value="${d}"${d===dflt?' selected':''}>${esc(dayName(d))}</option>`).join('')}</select></label>
    <label>Which courts<select id="lw"><option value="*">Every court</option>${(T.venues||[]).map(v=>`<option value="v:${esc(v.name)}">All of ${esc(v.name)}</option>${v.courts.map(c=>`<option value="c:${esc(v.name+' · '+c)}">${esc(v.name)} · ${esc(c)}</option>`).join('')}`).join('')}</select></label>
    <label>Games starting at or after<input id="lf" type="time" value="${nm2}"></label><label>Push back by<select id="lm">${[5,10,15,20,30,45,60,90].map(n=>`<option value="${n}"${n===15?' selected':''}>${n} minutes</option>`).join('')}</select></label></div>
    <section class="delay-preview" aria-labelledby="lp"><h4 id="lp" aria-live="polite"></h4><ul class="delay-games"></ul></section></div>
    <footer class="schedule-builder-actions"><p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" data-act="close">Cancel</button><button class="pri" id="lok" aria-describedby="lp">Push back</button></div></footer>`);
  sh.classList.add('pinned-form');
  const apply=sh.querySelector('#lok'),error=sh.querySelector('#ferr');
  const summary=sh.querySelector('#lp'),list=sh.querySelector('.delay-games'),previewSection=list.parentElement;
  let selection,preview,reviewedGames,applying=false;
  const redraw=()=>{
    selection={day:sh.querySelector('#ld').value,court:sh.querySelector('#lw').value,from:sh.querySelector('#lf').value||'00:00',minutes:+sh.querySelector('#lm').value};
    const current=S.tours[T.id],games=tGames(T.id);
    preview=current?planDelay(current,games,selection,S.teams):{updates:new Map(),error:'This tournament is no longer available.'};
    reviewedGames=games.filter(game=>preview.updates.has(game.id));
    const count=preview.updates.size;
    previewSection.hidden=Boolean(preview.error);
    summary.textContent=preview.error?'':count?`Moves ${count} ${count===1?'game':'games'}.`:'No unfinished games match.';
    list.innerHTML=preview.error?'':reviewedGames.map(game=>{
      const before=hm(game.when.slice(11)),after=hm(preview.updates.get(game.id).slice(11));
      return `<li><span><b>${esc(teamLabel(game,'home'))} vs ${esc(teamLabel(game,'away'))}</b><small>${esc(game.location||'Court TBD')}</small></span>
        <span class="delay-times"><span class="vh">${esc(`From ${before} to ${after}`)}</span><span aria-hidden="true">${esc(before)} → <strong>${esc(after)}</strong></span></span></li>`;
    }).join('');
    error.textContent=preview.error;
    apply.disabled=applying||!count||Boolean(preview.error);
  };
  sh.oninput=redraw;
  sh.onchange=redraw;
  redraw();
  apply.onclick=async()=>{
    if(applying)return;
    const expected=preview.updates,selected=selection,reviewed=reviewedGames;
    let before,after;
    applying=true;
    apply.disabled=true;
    apply.textContent='Saving…';
    try{
      await store.editMany('games',(records,{tours,teams})=>{
        const event=tours[T.id];
        if(!event)throw new Error('This tournament is no longer available.');
        const games=Object.values(records).filter(game=>game.tour===T.id);
        const current=planDelay(event,games,selected,teams);
        if(current.error)throw new Error(current.error);
        if(current.updates.size!==expected.size||[...expected].some(([id,when])=>current.updates.get(id)!==when)||
          !sameScheduleRecords(reviewed,games.filter(game=>current.updates.has(game.id)),['when','location','home','away','stage','bracket','round','slot','pool'])){
          throw new Error('The schedule changed. Review the updated preview before applying the delay.');
        }
        after=new Map([...current.updates].map(([id,when])=>[id,rescheduleTournamentGame(records[id],{when})]));
        before=schedulePlaces([...after.keys()].map(id=>records[id]));
        return Object.fromEntries(after);
      },['tours','teams']);
      if(sh.isConnected)closeM();
      toast(`Pushed back ${expected.size} ${expected.size===1?'game':'games'} by ${selected.minutes} minutes.`,undoSchedule(T.id,before,after));
    }catch(problem){
      await store.refreshMany(['games','teams','tours']).catch(()=>{});
      applying=false;
      if(sh.isConnected){redraw();apply.textContent='Push back';error.textContent=errMsg(problem);}
      else toast(errMsg(problem));
    }
  };
}
function sameScheduleRecords(previous,current,fields){
  const signature=record=>JSON.stringify(fields.map(field=>record[field]));
  const byId=new Map(previous.map(record=>[record.id,signature(record)]));
  return current.length===previous.length&&current.every(record=>byId.get(record.id)===signature(record));
}

const scheduleMessages={
  locked:'This schedule has check-ins, incidents, or results. Use Running late or move an individual game.',
  collections:['games','teams','leagues','tours','incidents'],
  stale:'The schedule changed. Review the current games and teams before saving.',
  missing:'This tournament is no longer available.',
  newlyElapsed:'More start times have passed. Review the marked games before publishing.',
};
function schedulePatch({games,teams,leagues,tours,incidents},{T,divs,ts,old,P},approvedElapsed=0){
  const {stale,locked,missing,newlyElapsed}=scheduleMessages;
  const event=tours[T.id];
  if(!event)throw new Error(missing);
  const inTournament=records=>Object.values(records).filter(record=>record.tour===T.id);
  const currentGames=inTournament(games);
  if(currentGames.some(withGameRecords(incidents)))throw new Error(locked);
  if(!sameScheduleRecords([T],[event],['status','start','end','venues','days','gameLen','buffer','minRest','maxPerDay','guarantee','basis','bracket','bracketStart','allowReg'])||
    !sameScheduleRecords(old,currentGames,['when','location','home','away','status','stage','bracket','round','slot','officials','checkins','hs','as','notes','scoring'])||
    !sameScheduleRecords(ts,inTournament(teams),['name','league','pool','notBefore','email','coach'])||
    !sameScheduleRecords(divs,inTournament(leagues),['name','order','poolSize','bracket','basis','guarantee','advance','wild','brackets','status']))throw new Error(stale);
  if(P.games.filter(g=>g.when&&g.when<nowS()).length>approvedElapsed)throw new Error(newlyElapsed);
  return {
    games:Object.fromEntries([...currentGames.map(game=>[game.id,null]),...P.games.map(({draft,...game})=>[rid(),event.sample?{...game,sample:true}:game])]),
    teams:Object.fromEntries(ts.filter(team=>team.pool!==P.pools[team.id]).map(team=>[team.id,{...teams[team.id],pool:P.pools[team.id]||''}])),
    leagues:Object.fromEntries(divs.map(division=>[division.id,{...leagues[division.id],brackets:P.brk[division.id]||[],noPlayoffs:!P.brk[division.id]?.length,...(rulesFor(event,division).bracket==='only'?{noSeason:true,status:'playoffs'}:{noSeason:false,status:'season'})}])),
    tours:{[T.id]:(({scheduleDraft,...rest})=>({...rest,allowReg:false}))(event)},
  };
}

function sharedPlan(selected){
  const groups=new Map(),plans=[];
  for(const T of selected){
    const key=JSON.stringify([T.start,T.end,T.days,courtsOf(T),T.gameLen,T.buffer,T.minRest,T.maxPerDay,T.guarantee,T.basis,T.bracket,T.bracketStart]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({T,divs:tDivs(T.id),ts:tTeams(T.id),old:[]});
  }
  const booked=Object.values(S.games);
  // Identical formats compete for the same slots round by round. Reserve
  // constrained schedules first when hours or game lengths differ.
  for(const group of [...groups.values()].sort((a,b)=>slotCount(a[0].T)-slotCount(b[0].T))){
    const reserved=reservations(S.tours,booked,S.teams);
    const result=planTour(group[0].T,group.flatMap(g=>g.divs),group.flatMap(g=>g.ts),{reserved});
    for(const entry of group){
      const games=result.games.filter(g=>entry.divs.some(d=>d.id===g.league)).map(g=>({...g,tour:entry.T.id}));
      booked.push(...games);
      plans.push({...entry,P:{...result,games}});
    }
  }
  return plans;
}
function sharedCourts(chosen){
  if(role()!=='admin')return;
  const events=arr('tours').filter(t=>!t.sample&&!eventEnded(t)&&t.status!=='complete').sort((a,b)=>a.start.localeCompare(b.start));
  const options=events.map(t=>{
    const teams=tTeams(t.id),scheduled=tournamentHasSchedule(t.id);
    const eligible=!scheduled&&tDivs(t.id).some(d=>teams.filter(team=>team.league===d.id).length>=2);
    const caption=scheduled?'Scheduled · courts reserved':eligible?`${teams.length} teams`:'Needs two teams in one division';
    return `<label class="opt"><input type="checkbox" value="${esc(t.id)}"${!eligible?' disabled':chosen?.includes(t.id)||!chosen&&t.series?' checked':''}>
      <span><b>${esc(t.name)}</b><small>${esc(tRange(t))} · ${esc(t.venues.map(v=>v.name).join(', '))}</small><small>${caption}</small></span></label>`;
  });
  const sh=modal(`<header class="row sp schedule-builder-heading"><h3>Shared courts</h3><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></header>
    <div class="schedule-builder-body"><p>Select tournaments to schedule together. Matching venue and court names share a calendar.</p>
      ${options.join('')||'<p>No upcoming tournaments.</p>'}</div>
    <footer class="schedule-builder-actions row sp"><span id="shared-count" aria-live="polite"></span><button class="pri" id="shared-preview">Preview schedule</button></footer>`);
  sh.classList.add('wide','schedule-builder','shared-builder','schedule-list');
  const button=sh.querySelector('#shared-preview');
  const selection=()=>Array.from(sh.querySelectorAll('input:checked'),el=>S.tours[el.value]).filter(Boolean);
  sh.onchange=()=>{
    const n=selection().length;
    button.disabled=n<2;
    sh.querySelector('#shared-count').textContent=n<2?'Choose at least two':`${n} tournaments`;
  };
  sh.onchange();
  button.onclick=()=>sharedPreview(sharedPlan(selection()));
}
function sharedPreview(plans){
  const games=plans.flatMap(p=>p.P.games).sort(byWhen),ids=plans.map(p=>p.T.id);
  const brackets=Object.assign({},...plans.map(p=>p.P.brk));
  const problems=[...new Set(plans.flatMap(p=>p.P.warn))];
  const days=new Map();
  for(const g of games){
    const date=g.when?.slice(0,10)||'';
    if(!days.has(date))days.set(date,[]);
    days.get(date).push(g);
  }
  const now=nowS(),past=games.filter(g=>g.when&&g.when<now).length;
  const due=cents(plans.reduce((n,{T,ts})=>n+ts.reduce((a,t)=>a+entryDue(T,t),0),0));
  const canSave=plans.every(p=>p.P.games.length)&&games.every(g=>g.when&&g.location);
  const sh=modal(`<header class="row sp schedule-builder-heading"><h3>Shared schedule</h3><button type="button" data-act="close" class="ghost close-x" aria-label="Close">${icon('close')}</button></header>
    <div class="schedule-builder-body"><p class="schedule-builder-summary">${plans.length} tournaments · ${games.length} games · ${pl1(days.size-(days.has('')?1:0),'day')}</p>
    ${problems.map(p=>`<p class="alert">${esc(p)}</p>`).join('')}
    ${past?`<p class="alert">${past} start times have passed.</p>`:''}
    ${[...days].map(([date,list])=>`<section><h4>${date?esc(dayName(date)):'Unscheduled'}</h4>
      ${courtAgenda(list,'',{previewBrackets:brackets,previewTime:now,shared:true})}</section>`).join('')}</div>
    <footer class="schedule-builder-actions"><p class="err" role="alert"></p><div class="row sp"><button class="btn" id="shared-back">Back</button>
      <div class="schedule-builder-publish"><small>${canSave?`Saving closes registration.${due?' '+money(due)+' in fees outstanding.':''}`:'Every game needs a court and time.'}</small>
      <button class="pri" id="shared-save"${canSave?'':' disabled'}>Save ${plans.length} schedules</button></div></div></footer>`);
  sh.classList.add('wide','schedule-builder','shared-builder','schedule-list');
  sh.querySelector('#shared-back').onclick=()=>sharedCourts(ids);
  const save=sh.querySelector('#shared-save');
  save.onclick=async()=>{
    const ready=waitForDialogSave(sh,save);
    try{
      await store.editCollections(scheduleMessages.collections,records=>{
        const all={};
        for(const plan of plans){
          const patch=schedulePatch(records,plan,plan.P.games.filter(g=>g.when<now).length);
          for(const [type,rows] of Object.entries(patch))Object.assign(all[type]??={},rows);
        }
        return all;
      });
      ready();closeM();render();toast(`${plans.length} schedules saved. Registration closed.`);
    }catch(e){ready();sh.querySelector('.err').textContent=errMsg(e)}
  };
}

// ───────── Schedule draft ─────────
// Directors build a schedule on the Schedule tab itself. Until it's published it lives on the tournament record
// (T.scheduleDraft = {games, pools, brk, basis}), never in the games list, so Game day, standings, registration
// and fans don't see it. Publishing turns the draft into real games and closes team registration.
const draftBasis=T=>JSON.stringify([T.bracket,T.basis,T.guarantee,
  tDivs(T.id).map(d=>[d.id,d.poolSize,...(d.bracket||d.basis||d.guarantee?[d.bracket,d.basis,d.guarantee,...(d.advance?[d.advance,+d.wild||0]:[])]:[])]),tTeams(T.id).map(t=>[t.id,t.league,t.pool||'']).sort()]);
const draftGames=T=>(T?.scheduleDraft?.games||[]).map(g=>({...g,tour:T.id,draft:true}));
const draftOf=id=>{for(const T of Object.values(S.tours)){const game=draftGames(T).find(g=>g.id===id);if(game)return {T,game}}return null};
const draftNeedsTime=(T,g)=>!g.when||!g.location||Boolean(tournamentPlacementError(T,g));
const draftIssues=(T,placed)=>scheduleIssues(T,draftGames(T),placed,S.teams,T.scheduleDraft?.brk);
const draftWarnings=T=>{const placed=draftGames(T).filter(g=>g.when);return draftIssues(T,new Map(placed.map(g=>[g.id,g]))).soft};
const draftTitle=g=>`${teamLabel(g,'home')} vs ${teamLabel(g,'away')}`;

// Undo and Redo for schedule changes, in a draft or after publishing. Kept until the page closes. Each step checks that
// nothing else changed the schedule in the meantime, so it never overwrites someone else's work.
const scheduleSteps={id:'',past:[],future:[]};
const clearSteps=(id='')=>Object.assign(scheduleSteps,{id,past:[],future:[]});
function rememberStep(id,undo,redo){
  if(scheduleSteps.id!==id)clearSteps(id);
  const step={undo,redo};
  scheduleSteps.past=[...scheduleSteps.past.slice(-49),step];scheduleSteps.future=[];
  queue();
  return ()=>scheduleSteps.past.at(-1)===step?stepSchedule('undo'):run(undo);
}
const stepSchedule=kind=>run(async()=>{
  const from=kind==='undo'?scheduleSteps.past:scheduleSteps.future,to=kind==='undo'?scheduleSteps.future:scheduleSteps.past,step=from.pop();
  if(!step)return;
  try{await step[kind]()}catch(error){clearSteps(scheduleSteps.id);queue();throw error}
  to.push(step);queue();
  announce(kind==='undo'?'Change undone.':'Change redone.');
});
function stepButtons(T){
  const mine=scheduleSteps.id===T.id,{past,future}=mine?scheduleSteps:{past:[],future:[]};
  if(role()!=='admin'||T.source||!draftOpen(T)&&!past.length&&!future.length)return '';
  return `<div class="schedule-steps" role="group" aria-label="Undo and redo">${[['undo','Undo',past],['redo','Redo',future]].map(([kind,name,list])=>`<button type="button" class="btn" data-act="tStep" data-id="${kind}" aria-label="${name}" title="${name}"${list.length?'':' disabled'}>${icon(kind)}</button>`).join('')}</div>`;
}
addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(!(e.ctrlKey||e.metaKey)||!['z','y'].includes(key)||$('#modal')?.hidden===false||e.target.closest?.('input,select,textarea'))return;
  const kind=key==='y'||e.shiftKey?'redo':'undo',button=$(`[data-act=tStep][data-id=${kind}]`);
  if(button&&!button.disabled){e.preventDefault();button.click()}
});

// The same text for the same data, whatever order its fields come back in.
const inOrder=value=>JSON.stringify(value,(key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a<b?-1:1)):item);
async function saveScheduleDraft(T,change,message){
  let before=null,after=null;
  const write=draft=>store.editMany('tours',tours=>{
    const event=tours[T.id];if(!event)throw new Error(scheduleMessages.missing);
    if(tournamentHasSchedule(T.id))throw new Error('This tournament already has a published schedule.');
    const {scheduleDraft,...rest}=event,next=draft(scheduleDraft||null);
    return {[T.id]:next?{...rest,scheduleDraft:next}:rest};
  });
  await write(current=>{before=current;after=change(current);return after});
  const go=(from,to)=>()=>write(current=>{
    if(inOrder(current)!==inOrder(from))throw new Error('The schedule changed somewhere else, so this can’t be undone.');
    return to;
  });
  const undo=go(after,before);
  // Building a draft or starting over begins a new list of changes.
  if(!before||!after){clearSteps(T.id);if(message)toast(message,()=>run(undo));return}
  const undoStep=rememberStep(T.id,undo,go(before,after));
  if(message)toast(message,undoStep);
}
const editDraftGames=(T,changes,message)=>saveScheduleDraft(T,draft=>{
  if(!draft)throw new Error('This draft was removed. Build the schedule again.');
  return {...draft,games:draft.games.map(g=>changes[g.id]?{...g,...changes[g.id]}:g)};
},message);

// random is Auto scheduling: every game gets a court and time where the rules allow. manual: same matchups, nothing placed.
const buildDraft=(T,kind)=>run(async()=>{
  const plan=planTour(T,tDivs(T.id),tTeams(T.id));
  if(!plan.games.length)throw new Error('Each division needs at least two teams before you can build a schedule.');
  const games=plan.games.map(({tour,...g})=>({...g,id:rid(),...(kind==='manual'?{when:'',location:''}:{})}));
  const draft={games,pools:plan.pools,brk:plan.brk,basis:draftBasis(T)};
  ctx.tt='board';ctx.tCourt='';ctx.tdiv='';ctx.tScheduleQuery='';ctx.tday=games.map(g=>g.when.slice(0,10)).filter(Boolean).sort()[0]||T.start;
  await saveScheduleDraft(T,()=>draft);
  toast(kind==='manual'?'Matchups are ready. Place each game below.':'Draft built. Drag any game to move it.');
});

// First court and time that breaks no rule for this game, or null.
function firstOpenSlot(T,game){
  const others=draftGames(T).filter(g=>g.id!==game.id&&g.when),length=+T.gameLen||50,step=length+(+T.buffer||0);
  const booked=reservations(S.tours,Object.values(S.games),S.teams);
  const days=tDates(T.start,T.end),lastDayOnly=game.stage==='playoff'&&!straightBracket(T,game.league)&&T.bracketStart==='last';
  for(const day of lastDayOnly?days.slice(-1):days){
    const hours=tournamentHours(T,day);
    for(let m=toMin(hours.start);m+length<=toMin(hours.end);m+=step)for(const court of courtsOf(T)){
      const when=`${day}T${fromMin(m)}`;
      if(others.some(g=>g.location===court.key&&g.when.slice(0,10)===day&&Math.abs(toMin(g.when.slice(11))-m)<length))continue;
      if(booked(T,when,court.key,...[game.home,game.away].filter(Boolean)))continue;
      const next={...game,when,location:court.key},issues=draftIssues(T,new Map([[game.id,next]]));
      if(!issues.hard&&!issues.soft.size)return {when,location:court.key};
    }
  }
  return null;
}
const draftOrder=(a,b)=>(a.stage==='playoff')-(b.stage==='playoff')||(+a.round||0)-(+b.round||0);

// Applies placements after checking them: impossible ones are blocked, broken rules ask first.
async function placeDraft(T,placements,message,verb){
  const proposed=new Map(Object.entries(placements).map(([id,place])=>[id,{...draftOf(id)?.game,...place}]));
  for(const game of proposed.values()){const problem=tournamentPlacementError(T,game);if(problem)throw new Error(problem)}
  const issues=draftIssues(T,proposed);
  if(issues.hard)throw new Error(issues.hard);
  const commit=()=>editDraftGames(T,placements,message);
  const warns=[...new Set([...proposed.keys()].flatMap(id=>issues.soft.get(id)||[]))];
  if(warns.length)return void askAnyway(warns,verb,commit);
  await commit();
}
// Everything about one game in a draft: when, where and who plays. Dragging is faster, and this also works from a keyboard.
function draftGameForm(id){
  const found=draftOf(id);if(!found)return;
  const {T,game}=found,dates=tDates(T.start,T.end),courts=courtsOf(T),placed=Boolean(game.when),pool=game.stage==='pool';
  const open=draftNeedsTime(T,game)?firstOpenSlot(T,game):null,warns=draftWarnings(T).get(id)||[];
  const at=open?.when||game.when||`${dates.at(-1)}T${tournamentHours(T,dates.at(-1)).start}`,day=dates.includes(at.slice(0,10))?at.slice(0,10):dates[0];
  const teams=pool?lgTeams(game.league).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>[t.id,t.name]):[];
  const sh=form(placed?'Edit game':'Place game',[
    ...pool?[{k:'home',label:'Home',type:'select',value:game.home,options:teams},{k:'away',label:'Away',type:'select',value:game.away,options:teams}]:[],
    {k:'day',label:'Day',type:'select',value:day,options:dates.map(d=>[d,dayName(d)])},
    {k:'time',label:'Start time',type:'time',value:at.slice(11),req:1},
    {k:'loc',label:'Court',type:'select',value:open?.location||game.location||courts[0]?.key,options:courts.map(c=>[c.key,courts.some(other=>other.v!==c.v)||!c.c?c.key:c.c])},
  ],({day,time,loc,home=game.home,away=game.away})=>{
    if(pool&&home===away)throw new Error('Choose two different teams.');
    const pools=T.scheduleDraft.pools,cross=pools[home]!==pools[away],change={when:`${day}T${time}`,location:loc};
    if(home!==game.home||away!==game.away)Object.assign(change,{home,away,cross,pool:cross?'X':pools[home]});
    if(Object.entries(change).every(([key,value])=>game[key]===value))return;
    return placeDraft(T,{[id]:change},placed?'Game updated.':'Game placed.',placed?'Save':'Place');
  },{sub:placed?'Save':'Place game',
    left:placed?'<button type="button" class="ghost" data-remove>Remove</button>':'',
    intro:esc([pool?'':draftTitle(game),S.leagues[game.league]?.name,gTag(game)].filter(Boolean).join(' · '))+(warns.length?`<br><span class="fixture-warn">⚠ ${esc(warns.join(' '))}</span>`:open?'<br>Filled in with the first open spot that fits the rules.':'')});
  const remove=sh.querySelector('[data-remove]');
  if(remove)remove.onclick=()=>run(async()=>{closeM();await editDraftGames(T,{[id]:{when:'',location:''}},'Game removed. It’s back in the list above the schedule.')});
}
const fillDraft=T=>run(async()=>{
  // Works on a scratch copy so each placement sees the ones before it, then saves them all at once.
  const before=T.scheduleDraft,changes={},scratch={...T,scheduleDraft:before};let missed=0;
  try{
    S.tours[T.id]=scratch;
    for(const game of draftGames(T).filter(g=>draftNeedsTime(T,g)).sort(draftOrder)){
      const place=firstOpenSlot(scratch,game);
      if(!place){missed++;continue}
      changes[game.id]=place;
      scratch.scheduleDraft={...scratch.scheduleDraft,games:scratch.scheduleDraft.games.map(g=>g.id===game.id?{...g,...place}:g)};
    }
  }finally{S.tours[T.id]=T}
  const placed=Object.keys(changes).length;
  if(!placed)throw new Error('No open spot fits the rules for these games. Place them yourself, or add court hours.');
  await editDraftGames(T,changes,`${pl1(placed,'game')} placed.${missed?` ${pl1(missed,'game')} still ${missed===1?'needs':'need'} a spot.`:''}`);
});
function publishDraft(T){
  const games=draftGames(T),left=games.filter(g=>draftNeedsTime(T,g)).length;
  if(left||T.scheduleDraft.basis!==draftBasis(T))return;
  const hard=draftIssues(T,new Map(games.map(g=>[g.id,g]))).hard;
  if(hard)return toast(hard);
  const divs=tDivs(T.id),ts=tTeams(T.id),old=tGames(T.id),elapsed=games.filter(g=>g.when<nowS()).length,warned=draftWarnings(T).size;
  const P={games:T.scheduleDraft.games.map(({id,...g})=>({...g,tour:T.id})),pools:T.scheduleDraft.pools,brk:T.scheduleDraft.brk};
  const notes=['Coaches and fans will see it right away.',T.allowReg&&'Team registration closes.',warned&&`${pl1(warned,'game')} ${warned===1?'breaks':'break'} a tournament rule (⚠).`,elapsed&&`${pl1(elapsed,'game')} ${elapsed===1?'starts':'start'} before the current time.`,'You can still move and swap games afterwards.'];
  confirmM(`Publish ${pl1(games.length,'game')}?`,async()=>{
    await store.editCollections(scheduleMessages.collections,records=>schedulePatch(records,{T,divs,ts,old,P},elapsed));
    clearSteps();publishedSchedule=T.id;render();announce('Schedule published.');
  },{summary:notes.filter(Boolean).join(' '),submitLabel:'Publish schedule'});
}
const buildChoices=T=>`<section class="card schedule-start" data-tour-schedule="${esc(T.id)}"><h2>Build the schedule</h2>
  <p class="muted">Start either way, then change anything you like. Only you see it until you publish.</p>
  <div class="schedule-start-options">
    <button class="preset" type="button" data-act="tBuild" data-id="${esc(T.id)}" data-b="random"><b>${icon('games')}Auto scheduling</b><span>QuantaTracker ${allFormat(T,'only')?'sets the bracket':'draws the pools'} and gives every game a court and time.${allFormat(T,'only')?'':' Pools you set yourself are kept.'}</span></button>
    <button class="preset" type="button" data-act="tBuild" data-id="${esc(T.id)}" data-b="manual"><b>${icon('list')}Manual scheduling</b><span>Get the list of games that need to be played, and place each one yourself.</span></button>
  </div></section>`;
function draftBar(T){
  const draft=T.scheduleDraft,games=draftGames(T),needs=games.filter(g=>draftNeedsTime(T,g)).sort((a,b)=>draftOrder(a,b)||byWhen(a,b));
  const stale=draft.basis!==draftBasis(T),warned=draftWarnings(T).size,placed=games.length-needs.length;
  const short=tDivs(T.id).filter(d=>!straightBracket(T,d.id)).flatMap(d=>{const teams=lgTeams(d.id),goal=Math.min(poolTarget(rulesFor(T,d)),teams.length-1);
    return teams.map(t=>({t,goal,n:games.filter(g=>g.stage==='pool'&&(g.home===t.id||g.away===t.id)).length})).filter(x=>x.n<x.goal)});
  return `<section class="card schedule-draft"><div class="row sp">
      <div><h2>Schedule draft <span class="pill">Only you can see this</span></h2>
      <p class="schedule-draft-count">${needs.length?`<b>${placed}</b> of ${pl1(games.length,'game')} placed`:`All <b>${games.length}</b> games have a court and time`}${warned?` · <span class="fixture-warn">⚠ ${pl1(warned,'game')} ${warned===1?'breaks':'break'} a rule</span>`:''} ${infoTip('Drag a game to a new spot, or onto another game to swap. On a phone, press and hold a game first. The pencil on a game changes its time, court or teams, or removes it. Breaking a rule such as rest time asks first. A court or team can never have two games at once.','How to edit')}</p></div>
      <div class="row"><button class="ghost" type="button" data-act="tDraftReset" data-id="${esc(T.id)}">Start over</button><button class="pri" type="button" data-act="tDraftPublish" data-id="${esc(T.id)}"${needs.length||stale?' disabled':''}>Publish schedule</button></div></div>
    ${stale?`<p class="alert">Teams, pools, divisions or the format changed after this draft was built. Choose <b>Start over</b> to rebuild it.</p>`:''}
    ${short.length?`<p class="alert">${short.map(x=>`${esc(x.t.name)} has ${pl1(x.n,'pool game')} (${x.goal} guaranteed).`).join(' ')}</p>`:''}
    ${unplacedGames(T,needs)}
  </section>`;
}
const unplacedGames=(T,needs)=>needs.length?`<div class="unplaced-games"><div class="row sp"><h4>${pl1(needs.length,'game')} ${needs.length===1?'needs':'need'} a time</h4><button class="btn sm" type="button" data-act="tDraftFill" data-id="${esc(T.id)}">Fill in the rest for me</button></div>
      <ol>${needs.map(g=>`<li class="coded" data-id="${esc(g.id)}" style="--dc:${gameColor(g)}"><span>${gameTag(g,gTag(g))} ${esc(draftTitle(g))}<small class="muted">${esc(S.leagues[g.league]?.name||'')}${g.when?` · ${esc(fmtWhen(g.when))} no longer works`:''}</small></span><button class="btn sm" type="button" data-act="tDraftPlace" data-id="${esc(g.id)}">Place</button></li>`).join('')}</ol></div>`:'';

function tGameModal(id){const g=S.games[id],L=S.leagues[g.league],T=S.tours[g.tour];if(!T)return gameForm(g.league,g);
  const closed=T.status==='complete',admin=role()==='admin',both=g.home&&g.away,over=done(g),live=g.status==='live';
  const conflict=!closed&&!gameStarted(g)&&g.stage==='playoff'?scheduledMatchProblem(T,g,tGames(T.id),S.teams):'';
  const outcome=g.status==='forfeit'?forfeitSummary(g):g.status==='final'?`Final ${g.hs??'–'}–${g.as??'–'}`:live?`${liveScheduleLabel()} ${g.hs??0}–${g.as??0}`:'';
  const blocked=closed?'Results are locked.':over?'This game is finished.':live?'This game is underway.':'';
  const row=(key,title,detail,disabled=false)=>`<button type="button" id="${key}"${disabled?' disabled':''}><span><b>${title}</b>${detail?`<small>${detail}</small>`:''}</span>${icon('right')}</button>`;
  const scorer=gameDay.canOpen(g)?row('gk',closed||over?'View scorebook':live?'Open scorekeeper':'Score this game live',closed||over?'':'Track shots, fouls and player stats.'):'';
  const sheet=!both?row('gs','Enter result','Both teams have to be set first.',true):closed?row('gs','View result',''):
    g.scoring&&!over?row('gs','Game sheet','Incidents and notes. The score comes from the scorekeeper.'):row('gs',over?'Edit result':'Enter result',over?'':'Final score, forfeit or incidents.');
  const sh=modal(`<h3>${esc(teamLabel(g,'home'))} vs ${esc(teamLabel(g,'away'))}</h3><p class="muted game-actions-meta">${[esc(gTag(g)),esc(L?.name||''),esc(fmtWhen(g.when)),esc(courtText(g))].filter(Boolean).join(' · ')}${outcome?`<br><b>${esc(outcome)}</b>`:''}</p>
    ${conflict?`<p class="err">${esc(conflict)} Move this game to fix it.</p>`:''}
    ${admin&&agendaWarnings.get(id)?.length?`<p class="fixture-warn">${esc(agendaWarnings.get(id).join(' '))}</p>`:''}
    <div class="game-actions">${live?scorer+sheet:sheet+scorer}${T.source?'':row('gm',admin?'Change time or court':'Move game',blocked||'Change the day, time or court.',Boolean(blocked))}${admin&&!T.source?row('gw','Swap with another game',blocked||(g.when?'Trade times and courts.':'Give this game a time first.'),Boolean(blocked)||!g.when):''}</div>
    <div class="row end"><button class="ghost" data-act="close">Close</button></div>`);
  const on=(key,action)=>{const button=sh.querySelector('#'+key);if(button)button.onclick=action};
  on('gk',()=>A.gdOpen({id}));
  on('gs',()=>closed||g.scoring&&!over?gameSheet(id):A.tResult({id}));
  on('gm',()=>moveGame(id));
  on('gw',()=>swapGame(id));
}
const tournamentHours=(event,day)=>(event.days||[]).find(item=>item.date===day)||{start:'08:00',end:'20:00'};
const hoursText=({start,end})=>`Court hours ${hm(start)}–${hm(end)}`;
function tournamentPlacementError(event,{when,location}){
  if((when||location)&&!courtsOf(event).some(court=>court.key===location))return 'Choose an available court.';
  if(!when)return '';
  const [day,time]=when.split('T'),start=toMin(time),minutes=+event.gameLen||50;
  if(!tDates(event.start,event.end).includes(day))return 'Choose a day within the tournament.';
  const hours=tournamentHours(event,day);
  if(start<toMin(hours.start)||start+minutes>toMin(hours.end)){
    return `${hoursText(hours)}. Choose a time that leaves ${minutes} minutes before closing.`;
  }
  return '';
}
// Undo a move, swap or delay, but only while every game is still where that change put it.
const schedulePlaces=games=>games.map(({id,when,location,previousSchedule})=>({id,when,location,previousSchedule}));
function undoSchedule(tournament,before,after){
  const places=schedulePlaces([...after.values()]),go=(to,from)=>async()=>{
    await store.editMany('games',(records,{tours,teams})=>{
      const restored=restorePlaces(records,to,from);
      const games=Object.values(records).filter(game=>game.tour===tournament);
      const conflict=scheduleConflict(tours[tournament],games,new Map(Object.entries(restored)),teams);
      if(conflict)throw new Error(conflict);
      return restored;
    },['tours','teams']);
    toast('Schedule restored.');
  };
  return rememberStep(tournament,go(before,after),go(places,new Map(before.map(place=>[place.id,place]))));
}
// Trades the times and courts of two published games. Broken rules ask first, impossible ones are refused.
async function swapPlaces(id,other){
  const game=S.games[id],T=S.tours[game?.tour];if(!T)throw new Error('This game is no longer available.');
  const b=S.games[other];if(!b)throw new Error('That game is no longer available.');
  const placeA={when:b.when,location:b.location},placeB={when:game.when,location:game.location};
  const nextA=rescheduleTournamentGame(game,placeA),nextB=rescheduleTournamentGame(b,placeB);
  const issues=scheduleIssues(T,tGames(T.id),new Map([[id,nextA],[other,nextB]]),S.teams);
  if(issues.hard)throw new Error(issues.hard);
  const commit=async()=>{
    let before,after;
    await store.editMany('games',(records,{tours,teams})=>{
      const a=records[id],c=records[other],event=tours[T.id];
      if(!a||!c||!event)throw new Error('One of these games is no longer available.');
      if([a,c].some(g=>done(g)||g.status==='live'))throw new Error('A game has started, so it can’t be swapped.');
      if(a.when!==game.when||a.location!==game.location||c.when!==b.when||c.location!==b.location)throw new Error('One of these games was moved. Reopen it to see the current schedule.');
      const proposed=new Map([[id,rescheduleTournamentGame(a,placeA)],[other,rescheduleTournamentGame(c,placeB)]]);
      const conflict=scheduleConflict(event,Object.values(records).filter(g=>g.tour===T.id),proposed,teams);
      if(conflict)throw new Error(conflict);
      before=schedulePlaces([a,c]);after=proposed;
      return Object.fromEntries(proposed);
    },['tours','teams']);
    toast('Games swapped.',undoSchedule(T.id,before,after));
  };
  const warns=[...new Set([...(issues.soft.get(id)||[]),...(issues.soft.get(other)||[])])];
  if(warns.length)return void askAnyway(warns,'Swap',commit);
  await commit();
}
function swapGame(id){
  const game=S.games[id],T=S.tours[game.tour];
  const others=tGames(T.id).filter(g=>g.id!==id&&g.when&&!done(g)&&g.status!=='live').sort(byWhen);
  if(!others.length)return toast('There’s no other game to swap with.');
  const label=g=>`${hm(g.when.slice(11))} ${dayName(g.when.slice(0,10))} · ${g.location} · ${teamLabel(g,'home')} vs ${teamLabel(g,'away')}`;
  form('Swap with another game',[
    {k:'other',label:'Trade time and court with',type:'select',value:others[0].id,options:others.map(g=>[g.id,label(g)])},
  ],({other})=>swapPlaces(id,other),{sub:'Swap games',intro:'The two games trade start times and courts.'});
}
// Moves one published game, from the form or from the schedule grid.
async function movePlace(id,place){
  const game=S.games[id],T=S.tours[game?.tour];if(!T)throw new Error('This game is no longer available.');
  const commit=async()=>{
    let before,after;
    await store.editMany('games',(records,{tours,teams})=>{
      const current=records[id],event=tours[T.id];
      if(!current||!event)throw new Error('This game is no longer available.');
      if(done(current)||current.status==='live')throw new Error('The game has started. Its scheduled start can’t be moved.');
      if(current.when!==game.when||current.location!==game.location)throw new Error('This game was moved. Reopen it to see its current time and court.');
      const next=rescheduleTournamentGame(current,place);
      const problem=tournamentPlacementError(event,next);
      if(problem)throw new Error(problem);
      const games=Object.values(records).filter(item=>item.tour===T.id);
      const conflict=scheduleConflict(event,games,new Map([[id,next]]),teams);
      if(conflict)throw new Error(conflict);
      before=schedulePlaces([current]);after=new Map([[id,next]]);
      return {[id]:next};
    },['tours','teams']);
    toast(`Moved to ${fmtWhen(after.get(id).when)}, ${courtText(after.get(id))}.`,undoSchedule(T.id,before,after));
  };
  // Check first so the director can knowingly break a tournament rule (rest, daily limit…).
  const next=rescheduleTournamentGame(game,place);
  const problem=tournamentPlacementError(T,next);if(problem)throw new Error(problem);
  const issues=scheduleIssues(T,tGames(T.id),new Map([[id,next]]),S.teams);
  if(issues.hard)throw new Error(issues.hard);
  const warns=issues.soft.get(id)||[];
  if(warns.length)return void askAnyway(warns,'Move',commit);
  await commit();
}
function moveGame(id){
  const game=S.games[id],T=S.tours[game.tour],courts=courtsOf(T),dates=tDates(T.start,T.end);
  const [date,time]=(game.when||'T').split('T');
  const firstDay=dates.includes(date)?date:dates[0];
  const sheet=form('Move game',[
    {k:'day',label:'Day',type:'select',value:firstDay,options:dates.map(day=>[day,dayName(day)])},
    {k:'time',label:'Start time',type:'time',value:time||tournamentHours(T,firstDay).start,req:1},
    {k:'loc',label:'Court',type:'select',value:game.location||courts[0]?.key,options:courts.map(court=>[court.key,court.key])},
  ],({day,time,loc})=>movePlace(id,{when:`${day}T${time}`,location:loc}),{sub:'Move game',intro:`<span id="move-hours" role="status">${esc(hoursText(tournamentHours(T,firstDay)))}</span>`});
  const day=sheet.querySelector('[name="day"]');
  const start=sheet.querySelector('[name="time"]');
  start.setAttribute('aria-describedby','move-hours');
  day.onchange=()=>{sheet.querySelector('#move-hours').textContent=hoursText(tournamentHours(T,day.value));};
}


/* ---------- Moving games on the schedule itself (src/schedule-grid.js) ---------- */
const gameOnGrid=id=>{const game=S.games[id];if(game)return S.tours[game.tour]?{event:S.tours[game.tour],game}:null;const draft=draftOf(id);return draft&&{event:draft.T,game:draft.game}};
const gridMovable=(T,game)=>role()==='admin'&&!T.source&&T.status!=='complete'&&!eventEnded(T)&&!gameStarted(game);
// A rule in a few words and who it's about, for the schedule grid and its questions. The full sentence stays on the game's ⚠.
const ruleWords=[[/^(.+) has more than \d+ pool games? on/,'too many games that day'],[/finalist could/,'Too many games that day'],[/^(.+) would play (\d+) games in a row/,'$2 games in a row'],[/turnover/,'Too close to another game'],
  [/^(.+?) (?:plays|starts) with less than/,'short rest'],[/^(.+) is available from/,'can’t play that early'],[/can’t start until/,'Out of bracket order'],[/^(.+) coaches two games at once/,'two games at once'],[/^A coach/,'Coach is busy'],
  [/^(.+) (?:would be in two games|plays at|is playing)/,'already playing'],[/already (?:has|booked)|is already booked/,'Court is taken'],[/closing|open/,'Court is closed']];
// Each team once: "Bayview Comets: short rest, 3 games in a row". Teams with the same problems share a line.
function shortRules(texts,fallback='Breaks a rule'){
  const byWho=new Map(),byRules=new Map();
  for(const text of texts){
    const [test,words]=ruleWords.find(([test])=>test.test(text))||[/$/,fallback],found=text.match(test),who=found[1]||'';
    byWho.set(who,new Set([...byWho.get(who)||[],words.replace('$2',found[2]||'')]));
  }
  for(const [who,rules] of byWho){const line=[...rules].join(', ');byRules.set(line,[...byRules.get(line)||[],who].filter(Boolean))}
  return [...byRules].map(([line,who])=>who.length?`${who.join(', ')}: ${line}`:line);
}
const askAnyway=(warnings,verb,commit)=>confirmM(`${verb} anyway?`,commit,{summary:shortRules(warnings).join(' · '),submitLabel:`${verb} anyway`});
// Why a game can't go here, or what it would break, in a few words. `other` is the game it would trade places with.
function placeCheck(T,game,place,other){
  const shut=text=>({state:'shut',why:shortRules([text],'Can’t go here')[0]});
  const games=game.draft?draftGames(T):tGames(T.id),next={...game,...place},proposed=new Map([[game.id,next]]);
  if(other)proposed.set(other.id,{...other,when:game.when,location:game.location});
  for(const item of proposed.values()){
    const problem=tournamentPlacementError(T,item)||reservations(S.tours,Object.values(S.games),S.teams)(T,item.when,item.location,...[item.home,item.away].filter(Boolean));
    if(problem)return shut(problem);
  }
  const at=scheduleMinute(next.when),length=+T.gameLen||50;
  if(!other)for(const id of [game.home,game.away].filter(Boolean)){
    const clash=games.find(item=>item.id!==game.id&&item.when&&(item.home===id||item.away===id)&&Math.abs(scheduleMinute(item.when)-at)<length);
    if(clash)return shut(`${tName(id)} is playing`);
  }
  const {hard,soft}=scheduleIssues(T,games,proposed,S.teams,game.draft?T.scheduleDraft?.brk:undefined);
  if(hard)return shut(hard);
  const warnings=[...new Set([...proposed.keys()].flatMap(id=>soft.get(id)||[]))];
  if(!warnings.length)return {state:'fits',why:''};
  return {state:'tight',why:shortRules(warnings).join(' · ')};
}
const grid=scheduleGrid({esc,icon,hm,toMin,fromMin,current:gameOnGrid,movable:gridMovable,check:placeCheck,toast,announce,calm,
  wholeDay:(T,day)=>tournamentHours(T,day),title:draftTitle,
  move:(id,place)=>run(async()=>{
    const draft=draftOf(id);
    if(draft)await placeDraft(draft.T,{[id]:place},draft.game.when?'Game moved.':'Game placed.',draft.game.when?'Move':'Place');
    else await movePlace(id,place);
  }),
  swap:(id,other)=>run(async()=>{
    const a=draftOf(id),b=draftOf(other);
    if(a&&b)await placeDraft(a.T,{[id]:{when:b.game.when,location:b.game.location},[other]:{when:a.game.when,location:a.game.location}},'Games swapped.','Swap');
    else await swapPlaces(id,other);
  })});
Object.assign(A,{
  tShare:d=>{
    const event=S.tours[d.id];
    if(!tournamentVisible(event)||!store.hasPublishedTournament(d.id))return;
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('event',d.id);
    gameDay.shareLink('Share event',event.name,'Event link',url,hosted?'Anyone with this link can open the tournament.':'Anyone with the link can open the published event. Edits made in this browser stay here.');
  },
  tGame:d=>S.games[d.id]?tGameModal(d.id):draftGameForm(d.id),
  // Straight to the score boxes. Typing a score marks the game Final, because that is what entering a result
  // nearly always means; until then nothing has changed, so closing the sheet never asks about lost edits.
  tResult:({id})=>{
    if(!S.games[id])return;
    gameSheet(id,'result');
    const status=$('#modal #st'),home=$('#modal #hs'),away=$('#modal #as');
    if(!status||status.disabled)return;
    for(const field of [home,away])field?.addEventListener('input',()=>{
      if(status.value!=='scheduled'||!field.value)return;
      status.value='final';
      status.dispatchEvent(new Event('change',{bubbles:true}));
    });
    if(home&&!home.disabled&&home.getClientRects().length){home.focus({preventScroll:true});home.select();}
  },
  tOpen:d=>{
    const previous=ctx.tp;
    const navigating=tab!=='tours'||(ctx.tp||'')!==d.id;
    const game=S.games[d.game];
    const fromScoreboard=tab==='gameDay'&&game&&game.tour===d.id;
    if(navigating)saveCurrentView(fromScoreboard?{focusEventSchedule:true}:undefined);
    ctx.tp=d.id;ctx.tt=fromScoreboard?'board':'';ctx.tdiv='';ctx.tday=fromScoreboard?game.when?.slice(0,10)||'':'';
    ctx.tCourt='';ctx.tTeamQuery='';ctx.tScheduleQuery='';publishedSchedule='';tab='tours';
    render();gameRoute('',{push:navigating,view:currentView()});scrollTo(0,0);
    if(navigating){
      const opener=!d.id&&previous&&$(`#main [data-act="tOpen"][data-id="${CSS.escape(previous)}"]`);
      const target=opener||$('#main h1');
      if(target){if(!opener)target.tabIndex=-1;target.focus({preventScroll:true});}
    }
  },
  ttab:d=>{
    const navigating=tab!=='tours'||ctx.tt!==d.tab||Boolean(d.id&&S.tours[d.id]&&d.id!==ctx.tp);
    if(navigating)saveCurrentView();
    if(d.id&&S.tours[d.id]&&d.id!==ctx.tp){ctx.tp=d.id;ctx.tCourt='';ctx.tTeamQuery='';ctx.tScheduleQuery='';}
    ctx.tt=d.tab;ctx.statTeam='';ctx.tf=d.f||'';if(d.f)ctx.tdiv='';tab='tours';render();
    gameRoute('',{push:navigating,view:currentView()});
    const selected=document.getElementById('tour-tab-'+d.tab);
    if(d.focus!==false){
      selected?.focus({preventScroll:true});
      selected?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  },
  tday:d=>{ctx.tday=d.id;render();revealFirstCourtGame()},
  tLayout:d=>{
    ctx.tLayout=d.id;render();
    const board=d.id==='courts'&&matchMedia('(max-width: 680px)').matches?$('#court-board'):null;
    if(!board)return;
    revealFirstCourtGame(board);
    board.focus({preventScroll:true});
    const top=board.closest('[data-tour-schedule]').getBoundingClientRect().top;
    scrollBy(0,top-$('.top').getBoundingClientRect().height-8);
  },
  tdiv:d=>{ctx.tdiv=d.id;render();revealFirstCourtGame()},
  tClearScheduleFilters:()=>{
    ctx.tdiv='';ctx.tCourt='';ctx.tScheduleQuery='';
    render();
    revealFirstCourtGame();
    const search=$('#schedule-team-query'),summary=$('.tour-schedule-disclosure summary');
    if(search)search.value='';
    (summary||search||$('#tour-court')||$('#tour-division')||$('.schedule-options button'))?.focus({preventScroll:true});
    const count=$('#schedule-game-count');
    if(count)announce(count.textContent);
  },
  tFilterEvents:({id})=>{
    ctx.eventFilter=id;
    render();
    const count=document.querySelectorAll('.tour-index .tcard').length;
    announce(`${pl1(count,'tournament')} shown.`);
  },
  tNew:()=>tourWizard(),
  tSendScores:({id})=>run(async()=>{
    const on=S.tours[id]?.source?.sendScores===false;
    await store.edit('tours',id,T=>({...T,source:{...T.source,sendScores:on}}));
    toast(on?'Final scores will be sent to Exposure Events.':'Scores will no longer be sent.');
    if(on)sendScores({now:true}).catch(()=>{});
  }),
  tScore:({id,keep})=>run(async()=>{
    await store.edit('games',id,game=>chooseScore(game,Boolean(keep)));
    if(keep)await sendScores({now:true});
    toast(keep?links[S.games[id]?.tour]?.unsent||'Score sent to Exposure Events.':'Score changed to match Exposure Events.');
  }),
  tCheck:({id})=>run(async()=>{await sendScores({now:true});await checkExposure({id,now:true});const problem=links[id]?.problem||links[id]?.unsent;toast(problem||'Up to date with Exposure Events.')}),
  tImport:({id=''})=>{importer.begin(id);goCampus(()=>{tab='import';$('#main').replaceChildren()})},
  tShared:()=>sharedCourts(),
  tEdit:d=>tourWizard(S.tours[d.id],d.b),
  tRegister:d=>{const T=S.tours[d.id];if(!canStartPurchase(d.id)||!T)return;const registration=tournamentRegistration(T);if(registration!=='open')return toast(registration==='full'?'All divisions are full.':'Registration is closed.');teamForm(T)},
  tAddTeam:d=>teamForm(S.tours[d.id]),
  tPoolDraw:d=>{const L=S.leagues[d.id];if(!L)return;
    const ts=lgTeams(L.id),before=Object.fromEntries(ts.map(t=>[t.id,t.pool||''])),pick={};
    if(d.b!=='clear'){
      const letters=poolLetters(L,ts.length),order=[...ts].sort(()=>Math.random()-.5),np=letters.length;
      order.forEach((t,i)=>{const r=Math.floor(i/np),k=i%np;pick[t.id]=letters[r%2?np-1-k:k]});
    }
    run(async()=>{
      await saveTeamPools(L.id,t=>pick[t.id]||'');
      keepFocus(`[data-pool-division="${CSS.escape(L.id)}"]`);
      toast(d.b==='clear'?'Pools cleared.':'Pools drawn.',()=>run(async()=>{await saveTeamPools(L.id,t=>before[t.id]??(t.pool||''));toast('Pools restored.')}));
    });},
  tTestStats:d=>run(async()=>{
    await store.editMany('games',(games,{teams})=>Object.fromEntries(testStatGames(S.tours[d.id],teams,Object.values(games)).map(g=>[g.id,{...g,scoring:testPlays(g,teams)}])),['teams']);
    toast('Test player stats added.');
  }),
  tTestScores:d=>run(async()=>{
    await store.editMany('games',(games,{teams})=>Object.fromEntries(testScoreGames(S.tours[d.id],Object.values(games)).map(g=>{
      const hs=35+Math.floor(Math.random()*30),gap=1+Math.floor(Math.random()*15);
      const result={...g,status:'final',hs,as:Math.random()<.5?hs-gap:hs+gap};
      return [g.id,rosterFor(teams[g.home]).length&&rosterFor(teams[g.away]).length?{...result,scoring:testPlays(result,teams)}:result]})),['teams']);
    await seedReadyBrackets(S.tours[d.id]);
    toast('Test scores added. The brackets filled in from the standings.');
  }),
  tTestTeams:d=>run(async()=>{let added=0;
    await store.editMany('teams',teams=>{
      const out={},taken=new Set(Object.values(teams).map(t=>t.name.toLowerCase()));
      const divisions=tDivs(d.id).map(l=>({l,left:+l.maxTeams?Math.max(0,+l.maxTeams-Object.values(teams).filter(t=>t.league===l.id).length):99}));
      const want=d.n==='all'?divisions.reduce((n,x)=>n+(+x.l.maxTeams?x.left:0),0):1;
      while(added<want){
        const slot=divisions.filter(x=>x.left>0).sort((a,b)=>b.left-a.left)[0];if(!slot)break;
        let name='';for(let i=0;i<40&&(!name||taken.has(name.toLowerCase()));i++)name=`${pick(TEST_PLACES)} ${pick(TEST_MASCOTS)}`;
        if(taken.has(name.toLowerCase()))name+=` ${added+2}`;taken.add(name.toLowerCase());
        const numbers=new Set();while(numbers.size<5+Math.floor(Math.random()*4))numbers.add(Math.floor(Math.random()*35)+1);
        const coach=`${pick(TEST_FIRST)} ${pick(TEST_LAST)}`,id=rid();
        out[id]={name,club:'',league:slot.l.id,coachName:coach,email:coach.toLowerCase().replace(/ /g,'.')+'@test.example',phone:'',notBefore:'',
          roster:[...numbers].map(number=>({playerId:rid(),num:String(number),name:`${pick(TEST_FIRST)} ${pick(TEST_LAST)}`})),
          tour:d.id,coach:null,entryFee:+S.tours[d.id].fee||0,paid:'',pool:'',members:[],invites:[],requests:[],visibility:'private',created:nowS(),testTeam:true};
        slot.left--;added++;
      }
      if(!added)throw new Error('Every division is full. Raise a team limit to add more.');
      return out;
    });
    toast(`Added ${added} test ${added===1?'team':'teams'}.`);keepFocus('[data-tour-roster] h2');
  }),
  tEditTeam:d=>{const t=S.teams[d.id];teamForm(S.tours[t.tour],t)},
  squadNew:()=>squadForm(),
  squadsRetry:()=>run(loadSquads),
  realSignIn:({id=''})=>location.assign(cloud.signInUrl('/?account=1'+(id?`&event=${encodeURIComponent(id)}`:''))),
  realAccount:()=>{closeM();writeDemoSession(null);run(adoptAccount)},
  accountDetails:()=>accountForm(),
  squadEdit:({id})=>{if(squadsNow()[id]?.coach===me)squadForm(squadsNow()[id])},
  seasonOpen:({id})=>{openSeason(id);A.tab({id:'season'})},
  inviteParents:({id})=>run(()=>inviteDialog(id)),
  memberApprove:({id})=>approveForm(id),
  memberRemove:({id})=>{const member=allMembers().find(item=>item.id===id);if(member)confirmM(`Remove ${member.parentName}?`,()=>saveMember(id,null),{summary:`They will no longer see the schedule.`,submitLabel:'Remove'})},
  playerLeave:({id})=>{const item=myPlayers().find(item=>item.id===id);if(item)confirmM(item.status==='in'?`Leave ${item.team.name}?`:'Take back your request?',()=>saveMember(id,null),{summary:item.status==='in'?`You’ll stop seeing ${item.player}’s games.`:'',submitLabel:item.status==='in'?'Leave team':'Take it back'})},
  joinRetry:()=>{invitedTo=undefined;render()},
  joinOpen:()=>{openJoin('');render();gameRoute('',{push:true,view:currentView()});scrollTo(0,0)},
  joinSignIn:()=>location.assign(cloud.signInUrl(`/?account=1&join=${encodeURIComponent(joinCode)}`)),
  joinDemo:()=>{const code=joinCode;changeAccount(demoAccounts.find(demo=>demo.id==='demo-parent'));openJoin(code);render();gameRoute('',{view:currentView()})},
  seasonTeam:({id})=>{openSeason(id);render()},
  seasonAdd:({id})=>{if(squadsNow()[id]?.coach===me)seasonForm(squadsNow()[id])},
  seasonGame:({id})=>{const game=seasonGamesNow()[id],squad=squadsNow()[game?.squad];if(squad?.coach===me)seasonForm(squad,{...game,id})},
  seasonUpload:({id})=>{openSeason(id);seasonFile=null;A.tab({id:'seasonUpload'})},
  seasonPaste:()=>readSeasonText($('#season-paste')?.value||''),
  seasonAgain:()=>{seasonFile=null;render()},
  seasonSave:()=>saveSeasonFile(),
  squadEntry:({id})=>{A.tOpen({id});ctx.tt='teams';render();saveCurrentView()},
  squadSchedule:({id})=>{A.tOpen({id});ctx.tt='board';render();saveCurrentView()},
  openChild:({id})=>{gameDay.actions.gdChild({id});A.tab({id:'playerHistory'})},
  squadDelete:({id,sure=false})=>run(async()=>{
    const {id:_,...squad}=squadsNow()[id]||{};
    if(squad.coach!==me)return;
    const parents=parentsOf(id);
    // Parents would have to be invited again, so this one asks first and can’t be undone.
    if(parents.length&&!sure)return confirmM(`Delete ${squad.name}?`,()=>A.squadDelete({id,sure:true}),{summary:`${plural(new Set(parents.map(item=>item.parentName)).size,'parent')} will lose its schedule. This can’t be undone.`,submitLabel:'Delete team'});
    const real=account.real,games=seasonOf(id),changes=value=>({squads:{[id]:value?squad:null},squadGames:Object.fromEntries(games.map(game=>[game.id,value?game:null]))});
    if(real){await cloud.deleteTeam(id);await loadSquads()}else await store.editCollections(['squads','squadGames','squadMembers','squadInvites'],()=>({...changes(false),squadMembers:Object.fromEntries(parents.map(item=>[item.id,null])),squadInvites:{[id]:null}}));
    if(tab==='season')A.tab({id:'squads'});
    toast(`${squad.name} deleted. Tournaments keep their rosters.`,parents.length?null:()=>run(async()=>{
      if(!real)return store.editCollections(['squads','squadGames'],()=>changes(true));
      await cloud.saveTeam({...squad,id,revision:0});
      if(games.length)await cloud.addGames(games);
      await loadSquads();
    }));
  }),
  tDelTeam:d=>{const team=S.teams[d.id];if(!team)return;if(arr('games').some(g=>g.home===d.id||g.away===d.id))return toast(teamOnScheduleMessage(team));confirmM(`Remove ${team.name}?`,()=>removeUnscheduledTeam(team),{summary:entryPaid(S.tours[team.tour]||{},team)>0?`This team has paid ${money(entryPaid(S.tours[team.tour]||{},team))}. Arrange any refund separately.`:'',submitLabel:'Remove team'})},
  tPay:d=>payModal(d.id),
  tTeam:d=>teamDialog(d.id),
  tStatTeam:d=>{
    const same=ctx.tt==='stats'&&ctx.statTeam===d.id;
    if(!same)saveCurrentView();
    if($('#modal .sheet'))closeM();
    ctx.tt='stats';ctx.statTeam=d.id;tab='tours';render();
    gameRoute('',{push:!same,view:currentView()});
    const title=$('[data-stat-title]')||document.getElementById('tour-tab-stats');
    title?.focus({preventScroll:true});
    document.querySelector('.tour-panel')?.scrollIntoView({block:'nearest'});
  },
  tTeamFilter:d=>{ctx.tf=d.id;render();document.querySelector('[data-tour-roster] h2')?.scrollIntoView({block:'nearest'})},
  tCopyCoachEmails:d=>{
    const event=S.tours[d.id];if(!event)return;
    const emails=[...new Set(tTeams(event.id).filter(team=>teamFilterMatch(event,team)).map(team=>team.email).filter(Boolean))];
    if(!emails.length)return toast('These teams have no coach emails on file.');
    const text=emails.join(', ');
    navigator.clipboard.writeText(text).then(()=>toast(`Copied ${emails.length} coach email${emails.length>1?'s':''}.`),()=>{
      const sh=modal(`<h3>Coach emails</h3><label>Select and copy<textarea readonly rows="3">${esc(text)}</textarea></label><div class="row end"><button class="pri" type="button" data-act="close">Done</button></div>`);
      sh.querySelector('textarea').select();
    });
  },
  tPaid:d=>{
    const team=S.teams[d.id],tournament=S.tours[team?.tour];
    if(!team||!tournament||role()!=='admin')return;
    paymentsDialog(team,tournament);
  },
  tPayRemove:d=>{
    const team=S.teams[d.id],tournament=S.tours[team?.tour],index=+d.b,payment=tournament&&entryPayments(tournament,team)[index];
    if(!payment||role()!=='admin')return;
    confirmM(`Remove the ${money(payment.amount)} ${(PAY_METHODS[payment.method]||'').toLowerCase()} payment?`,async()=>{
      const before=entryPayments(tournament,team);
      await saveEntryPayments(team.id,before,before.filter((_,i)=>i!==index));
      toast('Payment removed.',()=>run(()=>saveEntryPayments(team.id,entryPayments(S.tours[team.tour],S.teams[team.id]),before).then(()=>toast('Payment restored.'))));
    },{summary:`${team.name} will owe ${money(cents(entryDue(tournament,team)+(+payment.amount||0)))}.`,submitLabel:'Remove payment'});
  },
  tRegToggle:d=>{
    const event=S.tours[d.id],open=d.state==='open';
    if(!event||role()!=='admin')return;
    // Directors may open registration without enough court time, but only after a clear warning.
    if(open&&!d.override){const f=scheduleFit(event,tDivs(event.id),tTeams(event.id));
      if(f.over)return confirmM(`Not enough court time: ${pl1(f.short,'game')} won’t fit. ${fitLine(f)} If you open registration now, teams can sign up for games you can’t host. ${fitFix}`,()=>A.tRegToggle({...d,override:true}),{submitLabel:'Open registration anyway'});}
    if(open&&deadlinePassed(event)){
      form('Reopen team registration',[{k:'deadline',label:'New deadline (optional)',type:'date',min:today()}],
        ({deadline})=>setTournamentRegistration(event,true,deadline),{sub:'Reopen registration',
          intro:'Leave the deadline blank to keep registration open until you publish the schedule.'});
      return;
    }
    run(()=>setTournamentRegistration(event,open));
  },
  tGen:d=>A.ttab({id:d.id,tab:'board'}),
  tBuild:d=>buildDraft(S.tours[d.id],d.b),
  tDraftPlace:d=>draftGameForm(d.id),
  tStep:d=>stepSchedule(d.id),
  tDraftFill:d=>fillDraft(S.tours[d.id]),
  tDraftPublish:d=>publishDraft(S.tours[d.id]),
  tDraftReset:d=>run(()=>saveScheduleDraft(S.tours[d.id],()=>null,'Draft cleared.')),
  tLate:d=>lateModal(S.tours[d.id]),
  tSeed:d=>seedModal(S.tours[d.id],d.b),
  tDone:d=>{
    const tournament=S.tours[d.id];
    if(role()!=='admin'||!tournament)return;
    confirmM(`Close out ${tournament.name}?`,async()=>{
      await store.editMany('tours',(tours,{games})=>{
        const event=tours[d.id],fixtures=Object.values(games).filter(game=>game.tour===d.id);
        if(!event||!fixtures.length||fixtures.some(game=>!done(game)))throw new Error('Finish every game before closing out the tournament.');
        return {[event.id]:{...event,status:'complete',allowReg:false}};
      },['games']);
      toast('Tournament complete. Results are locked.');
    },{summary:`This locks results${ticketing?' and ends ticket sales':''}. Organizers can reopen the tournament from the menu at the top.`,submitLabel:'Mark tournament complete'});
  },
  tReopen:d=>{
    if(role()!=='admin')return;
    confirmM('Reopen this tournament?',()=>upd('tours',d.id,{status:''}),{summary:'Scorekeepers will be able to edit results again.'});
  },
  tDel:d=>confirmM('Delete this tournament with its divisions, teams, schedule and results? This can’t be undone.',async()=>{if(S.tours[d.id]?.owner)await tourSync.remove(d.id);const ls=tDivs(d.id).map(l=>l.id);
    await batch([...arr('tix').filter(x=>x.tour===d.id).map(x=>()=>del('tix',x.id)),...arr('games').filter(g=>g.tour===d.id||ls.includes(g.league)).map(g=>()=>del('games',g.id)),...arr('teams').filter(t=>t.tour===d.id).map(t=>()=>del('teams',t.id))]);
    await batch(ls.map(id=>()=>del('leagues',id)));await del('tours',d.id);ctx.tp=''}),
  demoTour:()=>run(async()=>{
    if(!isSample('tours').length)await store.restoreSamples();
    const event=isSample('tours')[0];
    ctx.showSample=true;
    A.tOpen({id:event?.id||''});
  })
});

/* ---------- tickets ----------
   One ticket type per tournament: T.tix = {on, price, cap}. Each ticket admits its holder once, on any event day.
   Each ticket is its own doc in "tix" so the door can mark it used: {tour, order, code, holder, buyer, price, fee, status:'valid'|'used', usedAt, usedBy, created}.
   The fan pays face value plus a QuantaTracker service fee; the director keeps face value. Payments are simulated until a processor is connected. */
const ticketQuote=T=>`${money(+T.tix.price+serviceFee(+T.tix.price))} per ticket including fees`;
const tTix=tid=>arr('tix').filter(x=>x.tour===tid);
const myTix=tid=>!ticketing?[]:tTix(tid).filter(x=>x.buyer===walletOwner()).sort((a,b)=>(a.created||'').localeCompare(b.created||'')||a.code.localeCompare(b.code));
const ticketSalesAvailable=T=>T.status!=='complete'&&!eventEnded(T);
const tixOn=T=>ticketing&&!!T.tix?.on&&ticketSalesAvailable(T);
const tixLeft=(T,sold=T.sold??tTix(T.id).length)=>T.tix?.cap?Math.max(0,+T.tix.cap-sold):Infinity;
const admissionSoldOut='<span class="pill ticket-sold-out">Admission sold out</span>';
const newCode=(used=new Set(Object.values(S.tix).map(ticket=>ticket.code)))=>{let c;do{c=Array.from({length:8},()=>ticketAlphabet[Math.floor(Math.random()*ticketAlphabet.length)]).join('');c=c.slice(0,4)+'-'+c.slice(4)}while(used.has(c));return c};
const qrSVG=code=>{try{const q=window.qrcode(0,'M'),cellSize=5;q.addData('QT-'+code);q.make();return q.createSvgTag({cellSize,margin:4*cellSize,scalable:true})}catch(e){return ''}};
function focusTicket(ticket,align=false){
  ticket.focus({preventScroll:true});
  const headerBottom=$('.top').getBoundingClientRect().bottom,frame=ticket.getBoundingClientRect();
  if(align||frame.top<headerBottom||frame.bottom>innerHeight){
    scrollBy({top:frame.top-headerBottom-8,behavior:'instant'});
  }
}

function buyModal(T){if(!T||!canStartPurchase(T.id))return;if(!tixOn(T))return toast('Ticket sales are closed for this tournament.');const left=tixLeft(T);if(left<1)return toast('This tournament is sold out.');
  const preview=guestPreview();
  let price=+T.tix.price||0,max=Math.min(10,left),q=1;
  const sh=modal(`<header class="checkout-heading event-band"><h3>${esc(T.name)}</h3>
    <p>Tickets · ${esc(tRange(T))}${T.venues?.length===1?' · '+esc(T.venues[0].name):T.city?' · '+esc(T.city):''}</p></header>
    <form id="ticket-checkout" novalidate><div class="form-scroll">
    <div class="row sp checkout-quantity"><span><b>Admission</b><br><span class="muted" id="checkout-unit-price"></span></span><span class="qty" role="group" aria-label="Number of tickets"><button type="button" class="mini" id="qm" aria-label="One fewer">${icon('minus')}</button><b id="qn" aria-live="polite">1</b><button type="button" class="mini" id="qp" aria-label="One more">${icon('plus')}</button></span></div>
    <div class="checkout-who"><label>Name on the tickets<input id="bn" autocomplete="name" value="${me&&!preview?esc(nm(me)):''}"></label><label>${hosted?'Email':'Demo email'}<input id="be" type="email" autocomplete="email" placeholder="you@example.com"></label></div>
    <p class="muted checkout-terms">Each ticket admits one person on one tournament day. ${preview?'Preview only. No tickets will be issued.':hosted?'Keep your ticket code for check-in.':'Tickets stay in this browser.'}</p></div>
    <footer class="schedule-builder-actions checkout-actions"><div class="checkout-summary" id="sum"><div id="checkout-lines"></div><div class="row sp tot"><span>${hosted?'Order total':'Demo checkout'}</span><strong id="checkout-total" role="status"></strong></div></div>
    <p class="err" id="ferr" role="alert"></p><div class="row end"><button class="ghost" type="button" data-checkout-close>Cancel</button><button class="pri" id="pay" type="submit"></button></div></footer></form>`);
  sh.classList.add('pinned-form','checkout');
  const pay=sh.querySelector('#pay'),err=sh.querySelector('#ferr'),less=sh.querySelector('#qm'),more=sh.querySelector('#qp');
  const lines=sh.querySelector('#checkout-lines'),total=sh.querySelector('#checkout-total'),unitPrice=sh.querySelector('#checkout-unit-price');
  let processing=false,blocked='';
  const nameInput=sh.querySelector('#bn'),emailInput=sh.querySelector('#be'),initialName=nameInput.value;
  for(const field of [nameInput,emailInput])field.addEventListener('input',()=>{
    if(!field.hasAttribute('aria-invalid'))return;
    field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');
    err.textContent='';
  });
  const requestClose=control=>{
    if(processing)return;
    if(blocked||q===1&&nameInput.value===initialName&&!emailInput.value){closeM();return;}
    confirmM('Discard this checkout?',closeM,{submitLabel:'Discard checkout',onCancel:()=>resumeModal(sh,control)});
  };
  sh.querySelectorAll('[data-checkout-close]').forEach(button=>{button.onclick=()=>requestClose(button);});
  onDraftEscape(sh,requestClose);
  const draw=()=>{const f=serviceFee(price);sh.querySelector('#qn').textContent=q;less.disabled=processing||Boolean(blocked)||q<=1;more.disabled=processing||Boolean(blocked)||q>=max;
    const amount=money(q*(price+f)),summary=`Total ${amount}`;
    unitPrice.textContent=`${money(price)} each`;
    lines.innerHTML=`<div class="row sp"><span>${q} × Admission</span><span>${money(q*price)}</span></div><div class="row sp"><span>Service fee <small>(${feeLabel} each)</small></span><span>${money(q*f)}</span></div>`;
    if(total.textContent!==summary)total.textContent=summary;
    pay.disabled=processing||Boolean(blocked);pay.textContent=processing?'Processing…':blocked||(preview?'Preview checkout':hosted&&!price?'Get tickets':`Pay ${amount}`);};
  less.onclick=()=>{q--;err.textContent='';draw()};
  more.onclick=()=>{q++;err.textContent='';draw()};
  draw();
  sh.querySelector('#ticket-checkout').onsubmit=async event=>{
    event.preventDefault();
    if(processing||blocked)return;
    const name=sh.querySelector('#bn').value.trim(),em=sh.querySelector('#be').value.trim();
    if(!name)return presentFormIssue(sh,{message:'Add the name for the tickets.',field:'#bn'});
    if(!/^\S+@\S+\.\S+$/.test(em))return presentFormIssue(sh,{message:hosted?'Enter your email.':'Enter a demo email.',field:'#be'});
    const quantity=q,quotedPrice=price,buyer=walletOwner(),order=rid(),fee=serviceFee(quotedPrice),created=nowS();
    processing=true;err.textContent='';
    const ready=waitForDialogSave(sh,pay,'Processing…');
    try{
      const checkOrder=(tickets,{tours})=>{
        const event=tours[T.id];
        if(!event||!tixOn(event)){blocked='Sales closed';throw new Error('Ticket sales are closed.');}
        const available=tixLeft(event,Object.values(tickets).filter(ticket=>ticket.tour===T.id).length);
        if(!available){blocked='Sold out';throw new Error('The last ticket was just sold.');}
        const currentPrice=+event.tix.price;
        if(currentPrice!==quotedPrice||available<quantity){
          const changes=[];
          if(currentPrice!==quotedPrice)changes.push(`The ticket price changed from ${money(quotedPrice)} to ${money(currentPrice)}.`);
          if(available<quantity)changes.push(`Only ${available} ticket${available===1?' is':'s are'} left.`);
          price=currentPrice;max=Math.min(10,available);q=Math.min(quantity,max);
          throw new Error(`${changes.join(' ')} Review the new total before paying.`);
        }
        return event;
      };
      if(preview){
        checkOrder(S.tix,S);
        const total=quantity*(quotedPrice+fee);
        return previewDone('Ticket preview',
          `${name} would receive ${quantity} ${quantity===1?'ticket':'tickets'} with a QR code for each admission.`,
          total?`Total including fees: ${money(total)}.`:'Admission is free.');
      }
      if(hosted){
        if(await store.checkout({tour:T.id,quantity,name,email:em,price:quotedPrice}))return;
      }else await store.editMany('tix',(tickets,records)=>{
        const event=checkOrder(tickets,records);
        const used=new Set(Object.values(tickets).map(ticket=>ticket.code));
        return Object.fromEntries(Array.from({length:quantity},()=>{
          const code=newCode(used);
          used.add(code);
          return [rid(),{tour:T.id,order,code,holder:name,buyer,price:quotedPrice,fee,status:'valid',created,...(event.sample?{sample:true}:{})}];
        }));
      },['tours']);
      if(sh.isConnected){
        const navigating=tab!=='tours'||ctx.tp!==T.id||ctx.tt!=='mytix';
        if(navigating)saveCurrentView();
        closeM();ctx.tp=T.id;ctx.tt='mytix';tab='tours';render();
        gameRoute('',{push:navigating,view:currentView()});scrollTo(0,0);
        const ticket=$(`.tix[data-order="${CSS.escape(order)}"]`);
        const heading=$('#tour-panel h2');
        const narrow=matchMedia('(max-width: 680px)').matches;
        if(narrow&&ticket)focusTicket(ticket,true);
        else if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
        announce(`${quantity} ticket${quantity===1?'':'s'} saved to your wallet.`);
      }else toast(`${quantity} ticket${quantity===1?'':'s'} saved to your wallet.`);
    }catch(problem){
      if(sh.isConnected)err.textContent=notCharged(errMsg(problem));
      else toast(errMsg(problem));
    }finally{
      ready();
      processing=false;
      if(sh.isConnected){
        draw();
        const next=blocked?sh.querySelector('.row.end [data-checkout-close]'):pay;
        next.focus({preventScroll:true});
      }
    }
  };
}

function tMyTix(T){const ts=myTix(T.id);
  const action=canPurchase()&&tixOn(T)
    ?tixLeft(T)>0?`<button class="btn sm" data-act="tBuy" data-id="${T.id}">${ts.length?'Buy more':'Buy tickets'}</button>`:admissionSoldOut:'';
  if(!ts.length)return `<div class="card empty"><h3>No tickets yet</h3>${action}</div>`;
  const used=ts.filter(x=>x.status==='used').length;
  const closed=doorClosedMessage(T),ended=eventEnded(T);
  const guidance=closed||(hosted?'Show a QR code at the door.':'Show a QR code at the door. Demo tickets work in this browser only.');
  return `<div class="card" data-ticket-wallet="${esc(T.id)}"><div class="row sp"><div><h2 tabindex="-1">Your tickets</h2><p class="muted" style="margin:4px 0 0">${esc(guidance)} ${used?`${used} of ${ts.length} already used.`:''}</p></div>${action}</div>
  <div class="tixgrid">${ts.map((x,i)=>{
    const admitted=x.status==='used';
    const next=!closed&&admitted&&(ts.slice(i+1).find(ticket=>ticket.status!=='used')||ts.find(ticket=>ticket.status!=='used'));
    const status=admitted?`Used ${fmtWhen(x.usedAt)}`:ended?'Unused · Event ended':closed?'Unused · Check-in closed':'';
    return `<div class="tix${admitted?' used':closed?' unavailable':''}" role="group" tabindex="-1" aria-label="${admitted?'Used ticket':'Ticket'} ${esc(x.code)}" data-id="${esc(x.id)}" data-order="${esc(x.order)}"><div class="tix-top event-band"><b>${esc(T.name)}</b><span>${esc(tRange(T))}${hosted?'':' · Demo ticket'}</span></div><div><div class="tix-code-label">${admitted?'Used ticket code':'Ticket code'}</div><div class="tix-code">${esc(x.code)}</div></div><div class="tix-meta"><span>Admission · ${i+1} of ${ts.length}</span><span>${esc(x.holder)}</span></div>
    ${next?`<div class="tix-actions"><span class="tix-st" title="${esc(fmtWhen(x.usedAt))}">Used</span><button class="btn" type="button" data-act="tNextTicket" data-id="${esc(next.id)}">Next ticket</button></div>`:
      status?`<div class="tix-st">${esc(status)}</div>`:''}${ended||admitted?'':`<div class="tix-qr" role="img" aria-label="QR code for ticket ${esc(x.code)}">${qrSVG(x.code)}</div>`}</div>`;
  }).join('')}</div></div>`}

function tTixAdmin(T){const t=T.tix||{},ts=tTix(T.id),used=ts.filter(x=>x.status==='used').length,face=ts.reduce((n,x)=>n+(+x.price||0),0),fees=ts.reduce((n,x)=>n+(+x.fee||0),0);
  const canSell=ticketSalesAvailable(T);
  if(!T.tix&&!t.price&&!t.on)return canSell?`<div class="card"><h2>Sell tickets online</h2><p class="muted">Set a ticket price and capacity. Buyers pay ${feeLabel} per paid ticket. You keep the admission price. Team registration has no surcharge.</p><button class="pri" data-act="tTixSet" data-id="${T.id}">Set up tickets</button></div>`:'<div class="card"><h2>Tickets</h2><p class="muted">No tickets were sold.</p></div>';
  const orders={};ts.forEach(x=>(orders[x.order]=orders[x.order]||[]).push(x));const ol=Object.values(orders).sort((a,b)=>(b[0].created||'').localeCompare(a[0].created||''));
  const left=tixLeft(T,ts.length),onSale=tixOn(T)&&left>0;
  const sale=!canSell?'Sales closed':onSale?'On sale':left===0?'Sold out':'Not on sale';
  const actions=canSell?`<span class="row">${t.on?'':`<button class="pri" data-act="tTixToggle" data-id="${T.id}" data-state="on">Start selling</button>`}${moreMenu([
    {act:'tTixSet',id:T.id,icon:'gear',label:'Ticket settings'},
    t.on&&{act:'tTixToggle',id:T.id,icon:'pause',label:'Pause sales',attrs:{'data-state':'paused'}},
  ],{name:'More ticket actions'})}</span>`:'';
  return `<div class="card ticket-sales"><div class="row sp"><div><h2 style="margin:0">Tickets</h2><p class="muted" style="margin:4px 0 0">${hosted?'':'Demo payments · '}${money(t.price)} admission${canSell&&t.cap&&left>0?` · ${left} remaining`:''} · <b class="ticket-sale" style="color:var(${onSale?'--ok':'--bad'})">${sale}</b></p></div>${actions}</div>
  <div class="tstats"><div><b>${ts.length}${t.cap?`<small class="muted"> of ${esc(t.cap)}</small>`:''}</b><span>Tickets sold</span></div><div><b>${money(face)}</b><span>Tournament revenue</span></div><div><b>${used}</b><span>Checked in${ts.length?` · ${Math.round(used/ts.length*100)}%`:''}</span></div><div><b>${money(fees)}</b><span>Service fees</span></div></div>
  </div>
  <section class="card"><h3>Orders <span class="muted">${ol.length}</span></h3>${ol.length?`<ul class="order-rows">${ol.slice(0,200).map(o=>{
    const admitted=o.filter(x=>x.status==='used').length;
    return `<li><span><b>${esc(o[0].holder)}</b><small>${pl1(o.length,'ticket')} · ${esc(fmtWhen(o[0].created))}</small></span><span><b>${money(o.reduce((n,x)=>n+(+x.price||0)+(+x.fee||0),0))}</b><small>${admitted===o.length?'Checked in':admitted?`${admitted} of ${o.length} in`:'Not in yet'}</small></span></li>`;
  }).join('')}</ul>${ol.length>200?`<p class="muted">Showing the latest 200 of ${ol.length} orders.</p>`:''}`:`<p class="muted">No tickets sold yet.${t.on?'':' Start selling to show a Buy tickets button on this event.'}</p>`}</section>`}

function editTicketSettings(event){
  if(!event)return;
  const settings=tickets=>({price:+tickets?.price||0,cap:+tickets?.cap||'',on:Boolean(tickets?.on)});
  const baseline=settings(event.tix);
  const fields=[
    {k:'price',label:'Admission price ($)',type:'number',min:0,step:0.01,value:event.tix?baseline.price:10,req:1},
    {k:'cap',label:'Tickets available (blank = no limit)',type:'number',min:1,value:baseline.cap},
    {k:'on',label:'On sale now',type:'check',value:baseline.price?baseline.on:true},
  ];
  const conflictMessage='Ticket settings changed in another tab. Review the fields you both edited.';
  let conflicts=[];
  const sheet=form('Ticket settings',fields,async draft=>{
    const desired=settings({...draft,price:Math.round(+draft.price*100)/100});
    if(desired.price<0||(!hosted&&!desired.price))return 'Set a price above $0.';
    if(desired.cap!==''&&(!Number.isSafeInteger(desired.cap)||desired.cap<1))return 'Enter a whole number of tickets.';
    await store.editMany('tours',(tours,{tix})=>{
      const current=tours[event.id];
      if(!current)throw new Error('This tournament is no longer available.');
      if(!ticketSalesAvailable(current))throw new Error('Ticket sales are closed for this tournament.');
      const saved=settings(current.tix),merge=mergeDraftFields(baseline,desired,saved);
      conflicts=merge.conflicts;
      if(conflicts.length)throw new Error(conflictMessage);
      if(!Object.keys(merge.changes).length)return {};
      const next={...saved,...merge.changes};
      const sold=Object.values(tix).filter(ticket=>ticket.tour===event.id).length;
      if(next.cap!==''&&next.cap<sold)throw new Error(`You’ve already sold ${sold}. Set the limit to at least that.`);
      if(merge.changes.on&&next.cap===sold)throw new Error('Increase ticket capacity before restarting sales.');
      return {[event.id]:{...current,tix:next}};
    },['tix']);
    const current=S.tours[event.id];
    announce(tixOn(current)&&tixLeft(current)>0?'Tickets are on sale.':'Ticket settings saved.');
  },{
    intro:`Buyers pay ${feeLabel} per paid ticket. You keep the admission price. Team registration has no surcharge.`,
    left:'<button type="button" class="btn" id="review-ticket-settings" hidden>Review changes</button>',
    pinnedActions:true,confirmCancel:true,
    onError(error){
      if(error.message===conflictMessage)showFormConflict(sheet,sheet.querySelector('#review-ticket-settings'));
    },
  });
  const review=sheet.querySelector('#review-ticket-settings');
  review.onclick=()=>{
    const controls=Object.fromEntries(fields.map(field=>[field.k,sheet.querySelector(`[name="${field.k}"]`)]));
    const draft=settings({price:controls.price.value,cap:controls.cap.value,on:controls.on.checked});
    const labels={price:'Admission price',cap:'Ticket limit',on:'Sales'};
    const display=(key,value)=>key==='price'?money(value):key==='cap'?value||'No limit':value?'On sale':'Paused';
    const choices=conflicts.map(({key,saved})=>({key,label:labels[key],saved,draft:draft[key]}));
    reviewFormFields(sheet,review,'Review ticket settings',choices,display,(key,value,saved)=>{
      baseline[key]=saved;
      if(key==='on')controls.on.checked=value;
      else controls[key].value=value;
    });
  };
}

let doorRes=null,doorDraft=null,doorFromName=false,doorMatchLimit=12,pendingDoorCode=null;
const pendingAdmissions=new Set();
function doorClosedMessage(event){
  if(!event?.start)return 'Set the tournament dates to open check-in.';
  const date=today();
  if(date<event.start)return `Check-in opens ${dayName(event.start)}.`;
  if(eventEnded(event))return 'Check-in ended with the tournament.';
  return '';
}
const ticketActivity=ticket=>ticket.admissions||(ticket.status==='used'?[{action:'admit',at:ticket.usedAt,by:ticket.usedBy}]:[]);
const admissionVersion=ticket=>ticket?.status==='used'?(ticket.admissionId||`${ticket.usedAt||''}|${ticket.usedBy||''}`):'';
function tDoor(T){const ts=tTix(T.id),used=ts.filter(x=>x.status==='used'),q=searchText(ctx.dq||''),codeQuery=normCode(ctx.dq);
  const matches=q.length>1?ts.filter(x=>searchText(x.holder||'').includes(q)||(codeQuery&&normCode(x.code).includes(codeQuery)))
    .sort((a,b)=>Number(a.status==='used')-Number(b.status==='used')||a.holder.localeCompare(b.holder)||a.code.localeCompare(b.code)):[];
  const hits=matches.slice(0,doorMatchLimit);
  const r=doorRes?.tour===T.id&&(!doorRes.ticketId||admissionVersion(S.tix[doorRes.ticketId])===doorRes.version)?doorRes:null;
  const recent=ts.flatMap(ticket=>{
    const history=ticketActivity(ticket);
    return history.map((entry,index)=>({ticket,entry,latest:index===history.length-1}));
  }).sort((a,b)=>(Date.parse(b.entry.at)||0)-(Date.parse(a.entry.at)||0)).slice(0,8);
  const code=doorDraft?.tour===T.id?doorDraft.code:'';
  const checking=pendingDoorCode===T.id;
  const closed=doorClosedMessage(T);
  const fallback=r&&!r.ok&&(r.invalid||r.lookup)&&!doorFromName&&!closed?'<button type="button" class="btn sm" data-act="tFindTicket">Find by name</button>':'';
  const outcome=r?`<div class="dres ${r.ok?'ok':'bad'}"><div class="door-result-heading"><b>${esc(r.t)}</b>${fallback}</div><span>${esc(r.s)}</span></div>`:'';
  return `<div class="card door"><div class="row sp"><h2>Door check-in</h2><span class="door-count"><b>${used.length}</b> of ${ts.length} in</span></div>
  ${closed?`<p class="muted" style="margin-bottom:0">${esc(closed)}</p>`:`<div class="scan-entry"><p id="door-demo" class="${hosted?'vh':'muted door-hint'}">${hosted?'Enter the 8-character code shown on the ticket.':'Works with demo tickets bought in this browser.'}</p><button type="button" class="pri door-scan" data-act="scanTicket">${icon('scan')} Scan QR code</button></div><form id="dform" class="dform" data-tournament="${esc(T.id)}"${checking?' aria-busy="true"':''} novalidate><label for="dcode">Ticket code</label><div class="row door-code"><input id="dcode" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345" inputmode="text" aria-describedby="door-demo${!r||doorFromName||r.invalid?' door-result':''}"${r?.invalid?' aria-invalid="true"':''}${checking?' readonly':''} required><button class="btn" type="submit"${checking?' aria-disabled="true"':''}>${checking?'Checking…':'Check in'}</button></div></form>
  <div id="door-result">${r&&!doorFromName?outcome:''}</div>`}</div>
  <div class="door-more"><div class="card"><h3>Find a ticket by name</h3><label class="vh" for="dq">Name or ticket code</label>
  <input id="dq" type="search" data-ctl="dq" value="${esc(ctx.dq||'')}" placeholder="Name or part of a code" class="door-search">
  ${doorFromName?outcome:''}
  <div class="list" style="margin-top:8px">${q.length>1?hits.map(x=>`<div class="row sp"><span><b>${esc(x.holder)}</b> <span class="muted">${esc(x.code)}</span></span>${x.status==='used'?`<span class="pill">Used${x.usedAt?' '+esc(hm(x.usedAt.slice(11))):''}</span>`:closed?'<span class="pill">Unused</span>':`<button class="pri sm" data-act="tAdmit" data-id="${esc(x.id)}" data-order="${esc(x.order)}" aria-label="Admit ${esc(x.holder)}, ticket ${esc(x.code)}">Admit</button>`}</div>`).join('')||'<p class="muted">No tickets match.</p>':''}</div>
  ${matches.length?`<p class="muted door-hint">${matches.length>hits.length?`Showing ${hits.length} of ${matches.length}`:matches.length} ${matches.length===1?'ticket':'tickets'}</p>`:''}
  ${matches.length>hits.length?'<button type="button" class="btn sm" data-act="tDoorMore">Show more tickets</button>':''}</div>
  <div class="card"><h3>Recent check-ins</h3>${recent.length?`<ul class="list door-activity">${recent.map(({ticket,entry,latest})=>{
    const instant=Date.parse(entry.at);
    const when=Number.isFinite(instant)?hm(localISO(new Date(instant)).slice(11)):'Time unknown';
    const canUndo=latest&&entry.action==='admit'&&ticket.status==='used'&&!closed;
    return `<li><span><b>${esc(ticket.holder)}</b> <span class="muted">${esc(ticket.code)}</span><small class="muted">${entry.action==='undo'?'Check-in undone · ':''}${esc(when)}</small></span>${canUndo?`<button type="button" class="btn sm" data-act="tUndoAdmission" data-id="${esc(ticket.id)}" aria-label="Undo check-in for ${esc(ticket.holder)}, ticket ${esc(ticket.code)}">Undo</button>`:''}</li>`;
  }).join('')}</ul>`:'<p class="muted" style="margin:0">No one checked in yet.</p>'}</div></div>`}
async function admit(T,x){
  if(!x){doorRes={tour:T.id,ok:false,lookup:true,t:'Ticket not found',s:'Check the code against the ticket.'};return true;}
  if(x.tour!==T.id){doorRes={tour:T.id,ok:false,t:'Wrong event',s:`This ticket is for ${S.tours[x.tour]?.name||'another tournament'}.`};return true;}
  if(pendingAdmissions.has(x.id))return false;
  pendingAdmissions.add(x.id);
  let alreadyUsed,closed,admissionId;
  try{
    await store.editMany('tix',(tickets,{tours})=>{
      const current=tickets[x.id],event=tours[T.id];
      if(!current||!event||current.tour!==event.id)throw new Error('This ticket is no longer available.');
      closed=doorClosedMessage(event);
      if(closed)throw new Error(closed);
      if(current.status==='used'){
        alreadyUsed=current;
        throw new Error('Ticket already checked in.');
      }
      admissionId=crypto.randomUUID();
      const admissions=[...ticketActivity(current),{action:'admit',id:admissionId,at:new Date().toISOString(),by:me}];
      return {[x.id]:{...current,status:'used',usedAt:nowS(),usedBy:me,admissionId,admissions}};
    },['tours']);
  }catch(error){
    if(closed){doorRes={tour:T.id,ok:false,t:'Check-in closed',s:closed};return true;}
    if(!alreadyUsed)throw error;
    doorRes={tour:T.id,ticketId:x.id,version:admissionVersion(alreadyUsed),ok:false,t:'Already used',s:`${alreadyUsed.holder}’s ticket ${alreadyUsed.code} was checked in ${fmtWhen(alreadyUsed.usedAt)}.`};return true;
  }finally{
    pendingAdmissions.delete(x.id);
  }
  const o=tTix(T.id).filter(y=>y.order===x.order),inN=o.filter(y=>y.status==='used').length;
  doorRes={tour:T.id,ticketId:x.id,version:admissionId,ok:true,t:'Checked in',s:`${x.holder} · ${x.code}${o.length>1?` · ticket ${inN} of ${o.length} in this order`:''}`};
  return true;
}

Object.assign(A,{
  scanTicket:()=>{
    const id=ctx.tp;
    if(!offish()||ctx.tt!=='door'||!$('#dform')||pendingDoorCode)return;
    startScanner(modal,code=>{
      closeM();
      const form=$('#dform');
      if(!form||form.dataset.tournament!==id||!offish())return;
      const field=form.querySelector('#dcode');
      field.value=code;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      form.requestSubmit();
    });
  },
  tBuy:d=>buyModal(S.tours[d.id]),
  tUndoAdmission:({id})=>{
    const ticket=S.tix[id],event=S.tours[ctx.tp];
    if(!ticket||!event||ctx.tt!=='door'||!offish()||ticket.tour!==event.id||ticket.status!=='used')return;
    const review=confirmM('Undo this check-in?',async()=>{
      await store.editMany('tix',(tickets,{tours})=>{
        const current=tickets[id],latestEvent=tours[event.id];
        if(!current||!latestEvent||current.tour!==event.id)throw new Error('This ticket is no longer available.');
        const closed=doorClosedMessage(latestEvent);
        if(closed)throw new Error(closed);
        if(admissionVersion(current)!==admissionVersion(ticket)){
          throw new Error('This ticket changed. Close this review to see its current check-in.');
        }
        const admissions=[...ticketActivity(current),{action:'undo',id:current.admissionId||'',at:new Date().toISOString(),by:me}];
        return {[id]:{...current,status:'valid',usedAt:null,usedBy:null,admissionId:null,admissions}};
      },['tours']);
      if(review.isConnected)closeM();
      if(ctx.tp!==event.id||ctx.tt!=='door')return;
      const summary=`${ticket.holder} · ${ticket.code} is ready for check-in again.`;
      doorRes={tour:event.id,ticketId:id,version:'',ok:true,t:'Check-in undone',s:summary};doorFromName=false;
      render();$('#dcode')?.focus({preventScroll:true});
      announce(`Check-in undone. ${summary}`);
    },{summary:`${ticket.holder} · ${ticket.code}. This ticket can be checked in again.`,submitLabel:'Undo check-in'});
  },
  tFindTicket:()=>{
    const search=$('#dq');
    if(search){search.focus({preventScroll:true});search.scrollIntoView({block:'center'});}
  },
  tNextTicket:d=>{
    const ticket=$(`.tix:not(.used,.unavailable)[data-id="${CSS.escape(d.id)}"]`);
    if(ticket){focusTicket(ticket,true);announce('Next ticket ready for the door.');}
  },
  tTixSet:d=>editTicketSettings(S.tours[d.id]),
  tTixToggle:d=>run(async()=>{
    const on=d.state==='on';
    await store.editMany('tours',(tours,{tix})=>{
      const event=tours[d.id];
      if(!event||!ticketSalesAvailable(event))throw new Error('Ticket sales are closed for this tournament.');
      const sold=Object.values(tix).filter(ticket=>ticket.tour===d.id).length;
      if(on&&tixLeft(event,sold)===0)throw new Error('Increase ticket capacity before restarting sales.');
      return {[d.id]:{...event,tix:{...event.tix,on}}};
    },['tix']);
    announce(on?'Tickets are on sale.':'Ticket sales paused.');
  }),
  tAdmit:d=>{const x=S.tix[d.id],event=S.tours[ctx.tp];if(!event||pendingDoorCode)return;run(async()=>{
    if(!await admit(event,x)||ctx.tp!==event.id||ctx.tt!=='door')return;
    doorFromName=true;
    render();
    const next=x&&$(`[data-act="tAdmit"][data-order="${CSS.escape(x.order)}"]`);
    const search=$('#dq');
    if(next)next.focus();
    else if(search){search.focus();search.select();}
    announce(`${doorRes.t}. ${doorRes.s}`,!doorRes.ok);
  })},
  tDoorMore:()=>{doorMatchLimit+=12;render();if(!$('[data-act="tDoorMore"]'))$('#dq')?.focus({preventScroll:true});},
});
document.addEventListener('submit',e=>{if(e.target.id!=='dform')return;e.preventDefault();const T=S.tours[ctx.tp],c=normCode(e.target.querySelector('#dcode').value);if(!T||pendingDoorCode||pendingAdmissions.size)return;
  run(async()=>{
    if(c.length!==8||[...c].some(character=>!ticketAlphabet.includes(character))){
      doorRes={tour:T.id,ok:false,invalid:true,t:'Check the ticket code',s:'Enter the 8 letters and numbers shown on the ticket.'};
    }else{
      const ticket=Object.values(S.tix).find(item=>normCode(item.code)===c);
      if(ticket?.tour===T.id){
        pendingDoorCode=T.id;
        doorRes=null;
        doorFromName=false;
        render();
      }
      try{
        if(!await admit(T,ticket))return;
      }catch(problem){
        doorRes={tour:T.id,ok:false,t:'Check-in couldn’t save',s:errMsg(problem)};
      }finally{
        pendingDoorCode=null;
      }
    }
    if(doorDraft?.tour===T.id&&normCode(doorDraft.code)===c&&(doorRes.ok||doorRes.t==='Already used'))doorDraft=null;
    if(ctx.tp!==T.id||ctx.tt!=='door')return;
    doorFromName=false;
    render();
    const input=$('#dcode');
    if(input){
      const retained=doorDraft?.tour===T.id?doorDraft.code:'';
      if(input.value!==retained)input.value=retained;
      input.focus();
    }
    const feedback=$('#door-result .dres');
    const viewport=window.visualViewport;
    if(feedback&&viewport&&feedback.getBoundingClientRect().bottom>viewport.offsetTop+viewport.height){
      feedback.scrollIntoView({block:'nearest'});
    }
    announce(`${doorRes.t}. ${doorRes.s}`,!doorRes.ok);
  })});
document.addEventListener('input',e=>{
  if(e.target.id==='dcode'){
    doorDraft={tour:ctx.tp,code:e.target.value};
    if(doorRes?.tour===ctx.tp&&!doorFromName){doorRes=null;queue();}
  }
  if(e.target.dataset?.ctl==='dq'){
    if(doorFromName){doorRes=null;doorFromName=false;}
    ctx.dq=e.target.value;doorMatchLimit=12;queue();
  }
});

const MODES={
  tour:['Tournaments',`Manage divisions, courts${ticketing?', brackets, and tickets':' and brackets'}.`],
  im:['Leagues','Run seasons with registration, weekly schedules, and playoffs.'],
};
const modeCard=(key,current)=>{
  const [title,description]=MODES[key];
  return `<button class="mode-option" data-act="setMode" data-id="${key}" type="button" aria-pressed="${key===current}">
    <span><b>${title}</b><small>${description}</small></span>${key===current?'<span class="mode-current">Current</span>':''}
  </button>`;
};
V.wset=()=>{
  const M=md(),loaded=(M==='tour'?isSample('tours'):sampleL()).length,hidden=ctx.showSample===false;
  const sample=loaded?`<div class="row"><button class="btn" data-act="toggleSamples">${hidden?'Show sample data':'Hide sample data'}</button><button class="btn" data-act="reloadSample">Reset sample data</button><button class="ghost dan" data-act="clearSample">Delete sample data</button></div>`:
    `<button class="btn" data-act="${M==='tour'?'demoTour':'demo'}">Load sample data</button>`;
  return workspaceHeading('Settings')+`<section class="card folds">
    ${foldRow('workspace','Workspace',MODES[M][0],`<div class="mode-options">${modeCard('tour',M)}${modeCard('im',M)}</div>`)}
    ${M==='im'?foldRow('sports','Sports and rules',arr('sports').map(s=>esc(s.name)).sort().join(', ')||'No sports yet','<p class="muted">Roster sizes, forfeits and the rules document. Every league of a sport shares them.</p><button class="btn" data-act="goSports">Open sports and rules</button>'):''}
    ${foldRow('sample','Sample data',!loaded?'Not loaded':hidden?'Hidden':'Showing',sample)}</section>`;
};
A.setMode=({id})=>{
  // Switching is instant because it only changes what this browser shows. Nothing is lost.
  if(account?.role!=='organizer'||!MODES[id])return;
  if(md()===id)return closeM();
  run(async()=>{
    await put('settings','org',{mode:id});
    viewAs='';tab=id==='im'?'overview':'tours';
    Object.assign(ctx,{tp:'',tt:'',tCourt:'',tTeamQuery:'',tScheduleQuery:'',lp:'',lv:''});
    closeM();
    gameRoute('',{view:currentView()});
    renderWorkspacePage();
    toast(id==='im'?'Now managing leagues.':'Now managing tournaments.');
  });
};
const sampleL=()=>isSample('leagues').filter(l=>!l.tour);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;
  if(b.matches('a.gd-board-event')&&(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey))return;
  const f=A[b.dataset.act];if(f){e.preventDefault();f(b.dataset)}
});
document.addEventListener('focusin',event=>{
  const control=event.target;
  if(!$('#main').contains(control)||!control.matches(':focus-visible'))return;
  requestAnimationFrame(()=>{
    if(document.activeElement!==control)return;
    const edge=$('.top').getBoundingClientRect().bottom+6;
    const top=control.getBoundingClientRect().top;
    if(top<edge)scrollBy({top:top-edge,behavior:'instant'});
  });
});
/* Dialogs that manage drafts handle Escape before the document-level shortcut. */
document.addEventListener('keydown',e=>{
  if(e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.closest?.('[data-act="gdRecord"]')){
    e.preventDefault();
    return;
  }
  const sheet=$('#modal .sheet');
  if(sheet&&e.key==='Tab'){
    if(sheet.hasAttribute('data-saving')){e.preventDefault();return;}
    const closedSections=[...sheet.querySelectorAll('details:not([open])')];
    const controls=[...sheet.querySelectorAll('button, input, select, textarea, summary, a[href], [tabindex]')]
      .filter(element=>!element.matches(':disabled')&&element.getClientRects().length&&element.tabIndex>=0&&
        !closedSections.some(section=>section.contains(element)&&!section.querySelector(':scope > summary')?.contains(element)));
    const first=controls[0],last=controls.at(-1);
    if(e.shiftKey&&(e.target===first||e.target===sheet)&&last){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&e.target===last&&first){e.preventDefault();first.focus()}
    return;
  }
  const activeTab=e.target.closest?.('[role="tablist"] [role="tab"]');
  if(activeTab&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    const options=[...activeTab.parentElement.children], index=options.indexOf(activeTab);
    const next=e.key==='Home'?0:e.key==='End'?options.length-1:(index+(e.key==='ArrowRight'?1:options.length-1))%options.length;
    const id=options[next].id;
    e.preventDefault();
    options[next].click();
    document.getElementById(id)?.focus();
    return;
  }
  if(e.key!=='Escape'||$('#modal').hidden)return;
  if(sheet?.hasAttribute('data-saving')){e.preventDefault();return;}
  const confirmCancel=sheet?.querySelector('[data-confirm-cancel]');
  if(confirmCancel){e.preventDefault();confirmCancel.click();return;}
  if($('#gd-sign-form')||e.target.matches?.('[data-fixture-search]')||(!e.target.closest?.('input,select,textarea,form')&&!$('#modal form')))closeM();
});
document.addEventListener('click',e=>{
  const btn=e.target.closest?.('.info-tip-btn');
  document.querySelectorAll('.info-tip.open').forEach(t=>{if(!btn||t!==btn.parentElement){t.classList.remove('open');t.querySelector('.info-tip-btn').setAttribute('aria-expanded','false')}});
  if(btn){e.preventDefault();e.stopPropagation();const t=btn.parentElement,on=!t.classList.contains('open');t.classList.toggle('open',on);btn.setAttribute('aria-expanded',String(on))}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.info-tip.open').forEach(t=>t.classList.remove('open'))});
document.addEventListener('submit',e=>{
  if(e.target.id==='join-form'){e.preventDefault();askToJoin(e.target)}
  if(e.target.id==='join-link'){e.preventDefault();useJoinLink(e.target)}
});
document.addEventListener('change',e=>{const c=e.target.dataset?.ctl;if(!c)return;
  if(c==='seasonFile'){const [file]=e.target.files;if(file)readSeasonFile(file);return}
  if(c==='seasonColumn'||c==='seasonUs'){
    if(c==='seasonUs')seasonFile.us=e.target.value;
    else if(e.target.value==='')delete seasonFile.columns[e.target.dataset.id];
    else seasonFile.columns[e.target.dataset.id]=+e.target.value;
    render();return}
  if(c==='teamPool'){const t=S.teams[e.target.dataset.id];if(t){const pool=e.target.value;run(()=>saveTeamPools(t.league,x=>x.id===t.id?pool:(x.pool||'')))}return}
  if(c==='tourCourt'||c==='tourDivision'||c==='tourDay'){
    if(c==='tourCourt')ctx.tCourt=e.target.value;
    else if(c==='tourDay')ctx.tday=e.target.value;
    else ctx.tdiv=e.target.value;
    render();
    revealFirstCourtGame();
    const result=$('#schedule-game-count')||$('.tour-team-count');
    if(result)announce(result.textContent);
    return;
  }
  if(c.startsWith('gd')){gameDay.change(c,e.target.value);return}
  if(c==='league'){ctx.league=e.target.value;render()}
  if(c==='mine'){ctx.mine=e.target.checked;render()}
  if(c==='teamSlot')changeLeagueSlot(e.target);

});
// The tournament tabs scroll sideways on phones. Bring the current one into view whenever a new page is drawn.
new MutationObserver(()=>{
  const strip=$('.tour-tabs'),active=strip?.querySelector('[aria-selected="true"]');
  if(!active||strip.scrollWidth<=strip.clientWidth)return;
  const tab=active.getBoundingClientRect(),bounds=strip.getBoundingClientRect();
  // Keep a little of the next tab showing, so it's clear the strip scrolls.
  if(tab.left<bounds.left+36||tab.right>bounds.right-36)strip.scrollLeft+=tab.left-bounds.left-(bounds.width-tab.width)/2;
}).observe($('#main'),{childList:true});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(queue,250)});
let displayedDay=today();
function refreshCalendarDay(){
  const current=today();
  if(current===displayedDay)return;
  displayedDay=current;
  queue();
}
setInterval(refreshCalendarDay,60_000);
document.addEventListener('visibilitychange',refreshCalendarDay);
addEventListener('popstate',event=>{
  const view=event.state?.quantaTrackerView ?? event.state?.fieldhouseView;
  if(!store||!view)return;
  closeM();
  if(view.account===undefined||view.account===me){
    tab=view.tab;
    if(view.tournament)Object.assign(ctx,view.tournament);
    if(view.campus)Object.assign(ctx,view.campus);
    if(view.person)person=view.person;
    if(tab==='play')playTarget=view.play||null;
    const game=S.games[view.game];
    if(tab==='gameDay'&&game&&gameDay.canOpen(game))gameDay.open(view.game);
  }else tab=places()[0][0];
  render();
  scrollTo(0,0);
  // Back from a player returns to that player's row.
  const row=view.account===me&&view.fromPlayer?[...document.querySelectorAll('#main [data-act=playerOpen]')].find(button=>button.dataset.id===view.fromPlayer):null;
  if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'center'});return;}
  const fixture=view.account===me&&tab==='tours'&&view.fixture?
    $(`#main [data-act="gdOpen"][data-id="${CSS.escape(view.fixture)}"]:is(.cb-g,.tile-main,.matchup-preview)`):null;
  if(fixture){
    fixture.focus({preventScroll:true});
    fixture.scrollIntoView({block:'center',inline:'nearest'});
    return;
  }
  const eventSchedule=view.account===me&&tab==='gameDay'&&view.focusEventSchedule?$('#main .gd-board-event'):null;
  if(eventSchedule){eventSchedule.focus({preventScroll:true});return;}
  const heading=$('#main h1,#main h2');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
});
document.addEventListener('change',({target})=>{
  if(target.dataset?.ctl==='playerSeason'){person={...person,season:target.value,game:''};render();saveCurrentView()}
});
document.addEventListener('input',e=>{if(e.target.dataset?.ctl==='q'){ctx.q=e.target.value;queue()}});
document.addEventListener('input',e=>{if(e.target.dataset?.ctl==='gamesQuery'){ctx.gq=e.target.value;queue()}});
document.addEventListener('input',e=>{if(e.target.dataset?.ctl==='tourTeamQuery')filterTournamentTeams(e.target)});
let scheduleSearchAnnouncement;
document.addEventListener('input',event=>{
  const input=event.target;
  if(input.dataset?.ctl!=='scheduleTeamQuery')return;
  ctx.tScheduleQuery=input.value;
  clearTimeout(scheduleSearchAnnouncement);
  scheduleSearchAnnouncement=setTimeout(()=>{
    if(!input.isConnected)return;
    render();
    revealFirstCourtGame();
    const result=$('#schedule-game-count');
    if(result)announce(result.textContent);
  },200);
});

let retryingSchedule=false;
async function retrySchedule({quiet=false}={}){
  if(retryingSchedule)return;
  retryingSchedule=true;
  const view=tab,active=document.activeElement;
  const trigger=active?.matches('[data-act="retryLoad"]')?active:null;
  const requests=[...$('#main').querySelectorAll('button[data-act="retryLoad"]')].map(button=>{
    const label=button.querySelector('[data-retry-label]'),text=label.textContent,name=button.getAttribute('aria-label');
    button.setAttribute('aria-busy','true');
    button.setAttribute('aria-disabled','true');
    if(name)button.setAttribute('aria-label','Checking for schedule updates');
    label.textContent='Checking…';
    return {button,label,text,name};
  });
  if(!quiet)announce('Checking for schedule updates.');
  try{
    if(store){
      await store.retrySeed();
      awaitingConnection=navigator.onLine===false;
      render();
    }else await start();
    if((!quiet||trigger)&&tab===view&&(document.activeElement===active||document.activeElement===document.body)){
      const retry=[...document.querySelectorAll('#main [data-act="retryLoad"]')].find(control=>control.getClientRects().length);
      const heading=[...document.querySelectorAll('#main h1,#main h2')].find(control=>control.getClientRects().length);
      if(heading)heading.tabIndex=-1;
      (retry||heading)?.focus({preventScroll:true});
    }
    if(store)announce(showingSavedSchedule()?'Still using the saved schedule.':'Schedule updated.');
  }catch(error){
    toast(errMsg(error));
  }finally{
    for(const {button,label,text,name} of requests){
      button.removeAttribute('aria-busy');
      button.removeAttribute('aria-disabled');
      if(name)button.setAttribute('aria-label',name);
      if(label.textContent==='Checking…')label.textContent=text;
    }
    retryingSchedule=false;
  }
}

// A roster changed on another device shows up when this page is looked at again.
document.addEventListener('visibilitychange',()=>{if(document.hidden||!account?.real)return;touched=Date.now();if(tourSync){tourSync.sync().catch(()=>{});checkExposure().catch(()=>{});sendScores().catch(()=>{})}else loadSquads().catch(()=>{})});
addEventListener('offline',()=>{
  awaitingConnection=true;
  queue();
});
addEventListener('online',()=>{
  if(showingSavedSchedule()||(!store&&$('#main .gd-load-error')))retrySchedule({quiet:true});
});

async function start(){
  try{
    const open=hosted?(await import('./hosted-store.js')).openHostedStore:openPrototypeStore;
    store=await open((collection,records)=>{
      S[collection]=records;
      if(Object.hasOwn(everyone,collection)){everyone[collection]=records;showTours();tourSync?.touch();if(collection==='games')sendScoresSoon()}
      queue();
    },error=>{toast(errMsg(error));queue()});
    if(hosted){
      account=store.account;
      me=account?.id||'';
      viewAs='';
      tab='home';
    }
    awaitingConnection=navigator.onLine===false;
    const params=new URL(location.href).searchParams;
    const linkedGame=params.get('game'),linkedEvent=params.get('event');
    const screen=params.get('screen');
    const demo=!hosted&&demoAccounts.find(candidate=>candidate.username===params.get('signin'));
    const returning=cloud.available&&!hosted&&!demo&&params.get('account')==='1';
    if(returning){
      // Back from the sign-in page. A demo account chosen earlier gives way to the real one.
      writeDemoSession(null);account=null;me='';
      const url=new URL(location.href);
      url.searchParams.delete('account');
      history.replaceState(history.state,'',url);
    }
    // Known before the account loads, because someone new from a coach's link is most likely a parent.
    if(params.has('join')&&!hosted)openJoin(params.get('join'));
    const waiting=returning||['teams','schedule'].includes(screen)||params.has('join')||Boolean(lastSignedIn());
    const adopting=cloud.available&&!hosted&&!demo&&!account?adoptAccount({welcome:returning}):null;
    // Someone who was signed in last time waits a moment for their account, so the page doesn't change under them.
    if(waiting&&adopting)await Promise.race([lastSignedIn()&&!returning?cloud.ready:adopting,new Promise(done=>setTimeout(done,5000))]);
    if(demo){
      account=demo;me=demo.id;viewAs='';ctx.showSample=true;
      writeDemoSession(demo);
      tab=places()[0][0];
    }
    if(params.has('join')&&!hosted){
      openJoin(params.get('join'));
    }else if(linkedGame!==null){
      tab='gameDay';
      gameDay.followLink(linkedGame);
    }else if(linkedEvent){
      if(tab!=='tours'||ctx.tp!==linkedEvent||demo){
        Object.assign(ctx,{tp:linkedEvent,tt:'',tday:'',tdiv:'',tCourt:'',tf:'',tScheduleQuery:'',tTeamQuery:''});
      }
      // tourPage validates the requested tab against this account's available views.
      if(params.has('tab'))ctx.tt=params.get('tab');
      tab='tours';
    }else if(params.has('player')&&S.teams[params.get('team')]){
      // A reload keeps the stat, season and game that were chosen.
      if(person.id!==params.get('player')||person.team!==params.get('team'))person={team:params.get('team'),id:params.get('player')};
      tab='player';
    }else if(params.has('play')){
      tab='play';playTarget=params.get('play').length>8?params.get('play'):null;
    }else if(screen==='tournaments'||screen==='setup'){
      tab='tours';ctx.tp='';ctx.tt='';
    }else if(screen==='teams'&&keepsSquads()){
      tab='squads';
    }else if(screen==='schedule'&&scheduleTeams().length){
      tab='season';
    }else if(screen==='import'){
      tab='import';importer.begin();
    }else if(screen==='history'&&account?.children?.length)tab='playerHistory';
    render();
    saveCurrentView();
    if(hosted&&params.has('cancelled'))toast('Checkout cancelled. Unpaid holds expire in about 30 minutes.');
    if(hosted&&params.has('order')&&linkedEvent){
      const order=params.get('order'),team=params.get('tab')==='teams';
      let attempts=0;
      const confirmOrder=()=>{
        if(ctx.tp!==linkedEvent)return;
        const paid=team?tTeams(linkedEvent).some(t=>t.payments?.some(p=>p.note===order)):myTix(linkedEvent).some(t=>t.order===order);
        if(paid){ctx.tt=team?'teams':'mytix';render();saveCurrentView();toast(team?'Entry fee paid.':'Tickets ready.')}
        else if(++attempts<30)setTimeout(confirmOrder,1500);
        else toast('Confirmation pending. Check this event again before paying.');
      };
      confirmOrder();
    }
    if(hosted&&!account&&params.has('signin'))staffSignIn();
    if(hosted&&store.sessionEnded)staffSignIn({note:'Your session ended. Sign in to pick up where you left off.'});
    if(screen==='setup' && role()==='admin' && !linkedGame && !linkedEvent)tourWizard();
    if(guestInvitation(linkedEvent,params)){
      $('#main [data-guest-only="true"]')?.focus({preventScroll:true});
      signIn({id:linkedEvent,guestOnly:true});
    }
  }catch(error){
    console.warn('QuantaTracker data could not load',error);
    const message=navigator.onLine===false?'Reconnect to load the games.':'Game data is temporarily unavailable.';
    $('#main').innerHTML=`<div class="gd-page"><div class="gd-heading"><h1>Home</h1></div><div class="gd-layout"><section class="gd-panel gd-load-error"><h2>Games didn’t load</h2><p class="muted">${esc(message)}</p><button class="pri" data-act="retryLoad"><span data-retry-label>Try again</span></button></section></div></div>`;
  }
}

start().then(()=>{
  // The shell can reopen offline. IndexedDB still owns the saved schedule and demo changes.
  if(!hosted)navigator.serviceWorker?.register('./sw.js').catch(()=>{});
});

// The chart is replaced on game changes, so keep its interactions delegated.
function inspectScore(plot, index) {
  const selected = Math.max(0, Math.min(index, Number(plot.getAttribute('aria-valuemax'))));
  if (selected === Number(plot.getAttribute('aria-valuenow'))) return;
  const steps = JSON.parse(plot.dataset.steps);
  const { phase, score, detail, label } = steps[selected];
  plot.setAttribute('aria-valuenow', selected);
  plot.setAttribute('aria-valuetext', label);
  const reader = plot.parentElement.querySelector('.play-reader');
  reader.querySelector('[data-phase]').textContent = phase;
  reader.querySelector('[data-result]').textContent = score;
  reader.querySelector('[data-detail]').textContent = detail;
  reader.querySelector('[data-step="-1"]').setAttribute('aria-disabled', selected === 0);
  reader.querySelector('[data-step="1"]').setAttribute('aria-disabled', selected === steps.length-1);
  const line = plot.querySelector('.crosshair');
  line.style.left = 100 * selected / (steps.length-1) + '%';
  for (const marker of line.querySelectorAll('.endpoint')) {
    const side = marker.classList.contains('home') ? 'home' : 'away';
    const y = plot.querySelector('polyline.' + side).points.getItem(selected).y;
    marker.style.top = y + '%';
  }
}
document.addEventListener('click', event => {
  const button = event.target.closest('.play-reader [data-step]');
  if (!button) return;
  const plot = button.closest('.game-flow').querySelector('.plot');
  inspectScore(plot, Number(plot.getAttribute('aria-valuenow')) + Number(button.dataset.step));
});
function pointAtScore(event) {
  const plot = event.target.closest('.plot');
  if (!plot) return;
  const rect = plot.getBoundingClientRect();
  inspectScore(plot, Math.round((event.clientX - rect.left) / rect.width * plot.getAttribute('aria-valuemax')));
}
document.addEventListener('pointermove', pointAtScore);
document.addEventListener('pointerdown', pointAtScore);
document.addEventListener('keydown', event => {
  const plot = event.target.closest('.plot');
  if (!plot) return;
  const i = Number(plot.getAttribute('aria-valuenow'));
  const next = { ArrowLeft:i-1, ArrowDown:i-1, ArrowRight:i+1, ArrowUp:i+1, Home:0, End:Number(plot.getAttribute('aria-valuemax')) };
  if (!Object.hasOwn(next,event.key)) return;
  event.preventDefault();
  inspectScore(plot,next[event.key]);
});

// Camera feed test panel (game page → Camera feed): paste plays as JSON or send simulated ones.
A.cameraTest=({id})=>{
  const sample=JSON.stringify({team:'home',jersey:rosterFor(S.teams[S.games[id]?.home])[0]?.number||'12',event:'shot',points:3,made:true,x:70.5,y:12});
  const sh=modal(`<h3>Camera feed (test)</h3>
    <p class="muted">Send plays the way the court cameras will. One play per line, as JSON. They go into the real scorebook, so the score, box score and Gamecast update. ${infoTip('Fields: team ("home" or "away"), jersey, event ("shot", "rebound" or "assist"), points (1, 2 or 3) and made (true or false) for shots, x (0–94) and y (0–50) in feet, and an optional period. The full guide is docs/camera-feed.md in GitHub, and the same thing works from the browser console with QuantaTracker.camera.send().')}</p>
    <label class="fl" for="cam-plays">Plays</label><textarea id="cam-plays" rows="5" spellcheck="false" style="width:100%;font:13px/1.5 ui-monospace,monospace">${esc(sample)}</textarea>
    <p class="err" id="cam-err" role="alert"></p><ol id="cam-log" class="muted" style="font-size:13px;margin:0;padding-left:18px"></ol>
    <div class="row sp" style="margin-top:12px"><button class="btn" type="button" id="cam-sim">Simulate 5 plays</button><div class="row"><button class="ghost" data-act="close">Close</button><button class="pri" type="button" id="cam-send">Send plays</button></div></div>`);
  const log=text=>{const li=document.createElement('li');li.textContent=text;sh.querySelector('#cam-log').prepend(li)};
  const err=sh.querySelector('#cam-err');
  const busy=async(button,job)=>{button.disabled=true;err.textContent='';try{await job()}catch(e){err.textContent=errMsg(e)}finally{button.disabled=false}};
  sh.querySelector('#cam-send').onclick=e=>busy(e.currentTarget,async()=>{
    const lines=sh.querySelector('#cam-plays').value.split('\n').map(l=>l.trim()).filter(Boolean);
    if(!lines.length)throw new Error('Add at least one play.');
    for(const [n,line] of lines.entries()){let play;try{play=JSON.parse(line)}catch{throw new Error(`Line ${n+1} isn’t valid JSON.`)}
      const r=await cameraFeed.send(id,play);log(`Play ${r.play} saved · score ${r.score}`)}
  });
  sh.querySelector('#cam-sim').onclick=e=>busy(e.currentTarget,async()=>{for(const r of await cameraFeed.simulate(id,{count:5,every:700}))log(`Simulated play ${r.play} · score ${r.score}`)});
};

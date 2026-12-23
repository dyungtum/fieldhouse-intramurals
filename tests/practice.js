import {tracker} from '/src/live-tracker.js';
const $=id=>document.getElementById(id);
let busy=false;
const outcomes={posted:'Posted',accepted:'Confirmed',dismissed:'Dismissed',shadow:'Compared only',review:'Needs review'};
async function post(path,body={}){
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error((await response.json()).error);
  return response;
}
const update=tracker($('score'),async game=>(await post('/api/camera/telemetry',{game})).json());
async function draw(){
  const {games,history,config,version}=await (await post('/api/camera/dashboard',{game:'demo-pool-second'})).json();
  const g=games[0];
  update(g,config,version);
  $('mode').textContent=({auto:'Posting verified shots',shadow:'Compare only',review:'Reviewing every shot',pause:'Paused',stop:'Stopped'})[config.mode];
  $('history').replaceChildren(...history.map(e=>{
    const row=document.createElement('p'),text=document.createElement('span'),name=document.createElement('b'),more=document.createElement('small'),end=document.createElement('span');
    name.textContent=`${e.jersey?'#'+e.jersey:'Unknown shooter'} · ${e.made==null?'Unclear':e.made?'Made':'Missed'} ${e.points===1?'free throw':e.points?e.points+'-pointer':'shot'}`;
    more.textContent=[g[e.team]||'Team unclear',e.spot&&`${e.spot.x}, ${e.spot.y} ft`,e.reason].filter(Boolean).join(' · ');
    end.textContent=outcomes[e.decision];
    text.append(name,more);row.append(text,end);
    return row;
  }));
  if(!history.length)$('history').textContent='No detections yet. Run a play.';
  $('retry').disabled=busy||!history.length;
  return history;
}
const wait=ms=>new Promise(done=>setTimeout(done,ms));
async function run(name){
  if(busy)return;
  busy=true;$('run').disabled=$('retry').disabled=true;
  $('result').textContent='Tracking both views…';
  try{
    const {events,stereo,frames}=await (await post('/drill/'+name)).json();
    await wait(450);
    const history=await draw();
    const entry=history.find(x=>x.id===events[0]?.id);
    $('result').textContent=name==='retry'?'Sent the same shot again. The score should not change.':
      (entry?entry.decision==='review'?'Needs review. Open Game & review.':outcomes[entry.decision]+'.':'No shot detected.')+` Both cameras saw the ball in ${stereo} of ${frames} frames.`;
  }catch(e){$('result').textContent=e.message}
  finally{busy=false;$('run').disabled=false;await draw()}
}
$('run').onclick=()=>run($('case').value);
$('retry').onclick=()=>run('retry');
async function poll(){
  while(true){
    if(!document.hidden)try{
      if(!busy)await draw();
    }catch(e){$('result').textContent=e.message}
    await wait(busy?300:1250);
  }
}
// The practice server can be left running across a checkout update.
post('/api/camera/status').then(r=>r.json()).then(unit=>{
  if(unit.cases?.includes('back'))document.querySelector('[value=front]').after(new Option('Back rim','back'));
}).catch(e=>{$('result').textContent=e.message});
poll();

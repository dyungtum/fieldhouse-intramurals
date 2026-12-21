import {tracker} from '/src/live-tracker.js';
const $=id=>document.getElementById(id);
let busy=false;
async function post(path,body={}){
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error((await response.json()).error);
  return response;
}
const update=tracker($('score'),async game=>(await post('/api/camera/telemetry',{game})).json());
async function draw(){
  const {games,history,config,version}=await (await post('/api/camera/dashboard',{game:'demo-pool-second'})).json();
  const g=games[0];
  const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
  update(g,config,version);
  $('mode').textContent=({auto:'Automatic',shadow:'Compare only',review:'Review only',pause:'Paused',stop:'Stopped'})[config.mode];
  $('history').replaceChildren(...history.map(e=>node('p',[
    e.team,e.jersey?'#'+e.jersey:'Unassigned',e.points?e.points+' pt':'Check value',e.made===null?'Check result':e.made?'Make':'Miss',
    e.decision,e.spot?'('+e.spot.x+', '+e.spot.y+') ft':'',e.reason].filter(Boolean).join(' · '))));
  if(!history.length)$('history').textContent='No detections yet.';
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
    $('result').textContent=name==='retry'?'Retried the original event ID. Check the score and history.':
      stereo+' of '+frames+' frames paired · '+(entry?entry.decision==='review'?'Needs review. Open Game & review.':entry.decision:'No scoring event');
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
  if(unit.cases?.includes('back'))$('case').add(new Option('Back rim','back'),3);
}).catch(e=>{$('result').textContent=e.message});
poll();

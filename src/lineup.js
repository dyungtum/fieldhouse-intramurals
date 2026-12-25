// The camera's own view while the unit lines itself up, with everything it found drawn on top.
// The setup guide and the court camera page both use it.
import {escape} from './dialog.js';
import {icon} from './identity.js';

export async function camera(action,input={}){
  let response;
  try{response=await fetch('/api/camera/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(action==='calibrate'?35000:9000)})}
  catch{throw Error('Can’t reach the unit. Check the Wi-Fi.')}
  if(response.ok&&/image/.test(response.headers.get('content-type')))return response.blob();
  const value=await response.json().catch(()=>({}));
  if(!response.ok)throw Object.assign(Error(value.error||'That didn’t work. Try again.'),{status:response.status});
  return value;
}
const sleep=ms=>new Promise(done=>setTimeout(done,ms));

// A line leaves the picture where a point is missing.
const line=(points,cls)=>{
  const parts=[[]];
  for(const p of points)p?parts.at(-1).push(p.join()):parts.at(-1).length&&parts.push([]);
  return parts.filter(p=>p.length>1).map(p=>`<polyline class="${cls}" points="${p.join(' ')}"/>`).join('');
};
export const drawing=found=>found?.draw?`<svg viewBox="0 0 960 720" aria-hidden="true">${['side','stripe','circle','arc','rim'].map((name,i)=>
  (found.draw[name]||[]).map(points=>line(points,'lu-under')+line(points,'lu-'+(name==='rim'?'rim':'floor'))).join('')).join('')}</svg>`:'';
const feet=n=>Number.isInteger(n)?`${n} ft`:`${Math.floor(n)} ft ${Math.round(n%1*12)} in`;
// What it measured, in a few short facts. A value it could not measure is never shown as if it had.
export function facts(found){
  const c=found.court,out=[`${found.height==='usual'?'Rim set to':found.height==='entered'?'Rim at':'Rim at about'} ${feet(c.height)}`];
  if(found.lines)out.push(`${feet(c.lane)} lane`,'free throw line');
  if(found.arc)out.push('three-point line');
  if(found.paired)out.push('both cameras lined up');
  return out;
}
// The other camera is only worth a sentence when something is wrong with it.
export function other(found){
  const state=found?.others?.find(Boolean),n=2-found?.camera;
  return state==='blurry'?`Camera ${n} is out of focus, so camera ${3-n} does the counting. You can turn its lens later.`:
    state==='missing'?`Camera ${n} has no picture, so camera ${3-n} does the counting.`:state==='unseen'?`Camera ${n} can’t see the hoop well, so camera ${3-n} does the counting.`:'';
}
export const heights=[10,9.5,9,8.5,8,7.5,7];
export const heightPicker=found=>`<div class="lu-height"><b>How high is your rim?</b><div class="su-chips" role="group" aria-label="Rim height">${heights.map(h=>`<button type="button" data-height="${h}" aria-pressed="${h===found.court.height}">${feet(h)}</button>`).join('')}</div></div>`;

export function lineup(node){
  node.classList.add('lu');
  node.innerHTML=`<div class="lu-view"><img alt="What the camera sees" hidden><div class="lu-lines"></div><p class="lu-wait">${icon('camera')}<span>Waiting for the picture</span></p></div>`;
  const img=node.querySelector('img'),lines=node.querySelector('.lu-lines'),wait=node.querySelector('.lu-wait');
  let eye=null,looks=0,found=null,stopped=false,url='';
  const self={
    get found(){return found},
    show(next){found=next;eye=next?.camera??eye;lines.innerHTML=drawing(next);node.classList.toggle('found',!!next)},
    stop(){stopped=true;URL.revokeObjectURL(url)},
    // Looks through the sharpest camera until the unit has chosen one.
    async watch(){
      while(!stopped&&node.isConnected){
        if(!document.hidden&&node.getClientRects().length)try{
          // Which one is sharper only shows once the lights are on, so ask again until the hoop is found.
          if(eye===null||!found&&++looks%5===0){const {cameras}=await camera('status');eye=cameras[1]?.online&&(cameras[1].focus??0)>(cameras[0]?.focus??0)?1:cameras[0]?.online?0:cameras[1]?.online?1:null}
          if(eye!==null){
            const next=URL.createObjectURL(await camera('frame',{i:eye}));
            if(stopped)return URL.revokeObjectURL(next);
            img.src=next;await img.decode();URL.revokeObjectURL(url);url=next;img.hidden=false;wait.hidden=true;
          }
        }catch{}
        await sleep(found?1500:600);
      }
    },
    // Finds the hoop. Reports each step in words, and returns what it found.
    async run(say=()=>{}){
      self.show(null);node.classList.add('working');
      try{
        for(let n=0;;n++)try{await camera('calibrate',{action:'auto'});break}catch(e){
          // Just after power-up the camera service needs a moment.
          if(n>25||e.status&&e.status!==503)throw e;
          say('Waiting for the cameras to start');await sleep(1500);
        }
        for(;;){
          await sleep(700);
          if(stopped)return null;
          const p=await camera('calibrate',{action:'progress'}).catch(e=>{if(e.status&&e.status!==503)throw e;return {state:'working'}});
          if(p.step)say(p.step);
          if(p.state==='failed'||p.state==='none')throw Error(p.error||'The unit restarted while lining up. Try again.');
          if(p.state==='done'){self.show(p.result);return p.result}
        }
      }finally{node.classList.remove('working')}
    },
    async height(value){self.show(await camera('calibrate',{action:'height',height:value}));return found},
  };
  self.watch();
  return self;
}
export const factLine=found=>escape(facts(found).join(', '));

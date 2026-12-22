// Production shot compositor fed by the same synthetic scorebook as the demo.
import {video} from '../../src/replay-video.js';
import {shotBook,collections} from '../../src/replays.js';
import demo from '../../src/demo-game.js';

await Promise.all(['styles','fieldhouse'].map(name=>new Promise((resolve,reject)=>{
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';sheet.href='/assets/'+name+'.css';
  sheet.onload=resolve;sheet.onerror=reject;document.head.append(sheet);
})));
for(const face of ['600 26px Inter','700 48px "Barlow Condensed"']){
  if(!(await document.fonts.load(face)).length)throw Error('Missing export font '+face);
}
const events=[];
for(const scene of demo.scenes){
  if(scene.play)events.push({...scene.play,period:scene.q,clock:scene.clock,trace:scene.sample});
  if(scene.credit)Object.assign(events.at(-1),scene.credit);
}
const all=shotBook(events,{home:'Lakeside Lightning',away:'Summit Select'});
const options=window.options||{};
const list=collections(all).find(([name])=>name.includes(options.group||'Rim contact'))[1];
const shots=list.filter(s=>s.track);
const canvas=document.createElement('canvas');
canvas.width=options.vertical?1080:1920;canvas.height=options.vertical?1920:1080;
const player=video(canvas,true);
let previous;
window.durations=shots.map(s=>s.timing.duration/1000);
window.stills=shots.slice(0,5).flatMap((s,i)=>[[i,.7],[i,Number((s.timing.impact/1000+.12).toFixed(2))]]);
window.frame=(i,t)=>{
  const shot=shots[i];
  if(previous!==shot){player.load(shot);previous=shot}
  const mode=options.angle||'auto';
  const view=mode==='cut'?(t*1000>=shot.timing.impact+400?'top':'auto'):mode;
  player.draw(shot.timing.sample(t*1000),view);
  return canvas.toDataURL('image/jpeg',.96).split(',')[1];
};

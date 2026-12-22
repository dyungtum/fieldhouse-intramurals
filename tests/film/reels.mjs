// Production shot compositor fed by the same synthetic scorebook as the demo.
import {video} from '../../src/replay-video.js';
import {shotBook,collections,reelTitle} from '../../src/replays.js';
import {sequence} from '../../src/replay-track.js';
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
const all=shotBook(events,{home:'Lakeside Lightning',away:'Summit Select'},{home:0,away:0},{home:'demo-lightning',away:'demo-select'});
const options=window.options||{};
const [name,list,player]=collections(all).find(([name])=>name.includes(options.group||'Rim contact'));
const reel=sequence(list,{card:options.angle==='clip'?0:2100});
const shots=list.filter(s=>s.track);
const canvas=document.createElement('canvas');
canvas.width=options.vertical?1080:1920;canvas.height=options.vertical?1920:1080;
const shot=video(canvas,{simulation:true});
shot.load(shots[0]);await shot.ready();
const title=reelTitle(name,list,player);
const jpeg=()=>canvas.toDataURL('image/jpeg',.96).split(',')[1];
// One continuous silent film: the title card, then every tracked clip.
window.durations=[reel.duration/1000];
window.stills=reel.clips.slice(0,6).map((c,i)=>[0,Number(((c.start+(c.card?1500:c.item.timing.impact+600))/1000).toFixed(2))]);
window.frame=(_,t)=>{
  const at=reel.at(t*1000);
  shot.load(at.item);
  shot.draw(at.t,{title:at.card&&title,enter:at.index?at.enter:null,leave:at.index<reel.clips.length-1?at.leave:null});
  return jpeg();
};
// A single clip at a chosen moment and angle, for inspecting composition.
window.clip=(i,t,view='auto',live=false)=>{
  shot.load(shots[i]);
  shot.draw(t*1000,{view,graphics:!live,unit:2});
  return jpeg();
};

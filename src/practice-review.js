import {icon} from './identity.js';
import {replayTrack} from './replay-track.js';
import {createScene} from './replay-scene.js';

const find=selector=>document.querySelector(selector);
const movie=find('video'),canvas=find('canvas'),slider=find('#seek'),play=find('#play'),speed=find('#speed');
const status=find('[role=status]'),note=find('#note');
let scene,shots,index,track,angle='rim',sequence=false,frame,preview=true;
const mark=(selector,value)=>{
  for(const b of find(selector).children)b.setAttribute('aria-pressed',String(b.value===value));
};
// Both views follow the video clock. An absent observation stays absent,
// including the lead-in and follow-through preserved in the camera clips.
function paint(seconds=movie.currentTime){
  if(!track)return;
  const ms=seconds*1000-shots[index].end;
  slider.value=seconds;
  find('#time').textContent=seconds.toFixed(2)+' / '+Number(slider.max).toFixed(2)+' s';
  if(!scene)return;
  note.textContent=track.at(ms)?'':ms<track.start?'Before tracking':ms>track.stop?'End of track':'Tracking gap';
  scene.paint({ms,view:angle,aspect:canvas.clientWidth/canvas.clientHeight,
    size:Math.min(1280,canvas.clientWidth*devicePixelRatio)});
}
function tick(){
  paint();
  if(!movie.paused)frame=requestAnimationFrame(tick);
}
function controls(){
  play.textContent=movie.paused?'Play':'Pause';
  find('#all').textContent=sequence?'Stop reel':'Play all';
}
function start(){
  preview=false;
  movie.playbackRate=Number(speed.value);
  movie.play().catch(error=>{
    if(error.name!=='AbortError'){sequence=false;controls();status.textContent='Tap Play to start the clip.'}
  });
}
function stop(){
  sequence=false;movie.pause();controls();
}
function load(camera,seconds,run){
  mark('#camera',camera);
  movie.pause();
  movie.onloadedmetadata=()=>{
    slider.max=movie.duration;
    movie.currentTime=seconds;
    movie.playbackRate=Number(speed.value);
    paint(seconds);
  };
  movie.src='/review/'+(index+1)+'-'+camera+'.mp4';
  if(run)start();
  controls();
}
function select(i,run){
  index=i;
  const shot=shots[i];
  mark('nav',String(i));
  find('#call').textContent='Shot '+(i+1)+' · '+(shot.made?'Made':'Missed');
  track=replayTrack({...shot,type:'shot'});
  if(!track)throw Error('Missing shot track');
  scene?.load(track);
  find('#freeze').disabled=!scene||!track.rimVisible;
  load(shot.camera,run?0:(shot.end+track.focus)/1000,run);
}
movie.onplaying=()=>{cancelAnimationFrame(frame);controls();tick()};
movie.onpause=()=>{cancelAnimationFrame(frame);controls();paint()};
movie.onseeked=()=>paint();
movie.onended=()=>{
  if(sequence&&index+1<shots.length)select(index+1,true);
  else stop();
};
movie.onerror=()=>{stop();status.textContent='The clip could not load. Check your court Wi-Fi and sign-in.'};
play.onclick=()=>{
  if(!movie.paused)return stop();
  if(preview||movie.ended)movie.currentTime=0;
  start();
};
find('#all').onclick=()=>{
  if(sequence)return stop();
  sequence=true;select(0,true);
};
find('#freeze').onclick=()=>{preview=false;stop();movie.currentTime=(shots[index].end+track.focus)/1000;paint()};
slider.oninput=()=>{const time=slider.valueAsNumber;preview=false;stop();movie.currentTime=time;paint(time)};
speed.onchange=()=>{movie.playbackRate=Number(speed.value)};
for(const b of find('#camera').children)b.onclick=()=>load(b.value,movie.currentTime,!movie.paused);
for(const b of find('#angle').children)b.onclick=()=>{angle=b.value;mark('#angle',angle);paint()};
new ResizeObserver(()=>paint()).observe(canvas);

async function init(){
  const response=await fetch('/review/shots');
  if(!response.ok)throw Error('Review unavailable');
  shots=await response.json();
  find('#total').textContent=shots.filter(s=>s.made).length+' / '+shots.length;
  status.textContent='The dotted arc is estimated. The ball disappears when tracking drops out. Camera timing is approximate.';
  try{scene=createScene(canvas)}catch{
    note.textContent='3D needs WebGL on this device';
    for(const b of find('#angle').children)b.disabled=true;
  }
  shots.forEach(({made},i)=>{
    const b=document.createElement('button');
    b.value=i;
    b.innerHTML=(i+1)+icon(made?'check':'close');
    b.setAttribute('aria-label','Shot '+(i+1)+(made?', made':', missed'));
    b.onclick=()=>{sequence=false;select(i,true)};
    find('nav').append(b);
  });
  select(0,false);
}
init().catch(()=>{
  status.textContent='Review unavailable. Reopen this page on the device that started practice.';
  for(const el of document.querySelectorAll('button,input,select'))el.disabled=true;
});

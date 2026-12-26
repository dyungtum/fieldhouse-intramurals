import {test} from 'node:test';
import assert from 'node:assert/strict';
import demo from '../src/demo-game.js';
import {replayTrack,sequence,timeline} from '../src/replay-track.js';
import {replayMotion} from '../src/replay-motion.js';
import {collections,evidence,reelTitle,shotBook} from '../src/replays.js';
import {frameAt,rimFrame} from '../src/court.js';

test('replays never bridge a missing camera interval',()=>{
  const trace=[[0,1,2,3],[40,3,4,5],[200,7,8,9]];
  assert.deepEqual(frameAt(trace,20),[20,2,3,4]);
  assert.deepEqual(frameAt(trace,70),trace[1]);
  assert.equal(frameAt(trace,150),null);
});
test('only a confirmed miss with a valid sector highlights the rim',()=>{
  const elements={b:{},small:{},'.lt-impact':{}};
  const panel={querySelector:key=>elements[key]};
  for(const [shot,label] of [[{made:true,sector:'back'},'Made'],[{made:false},'Missed'],[{made:false,sector:'unknown'},'Missed'],[{made:false,sector:'front'},'Front rim']]){
    rimFrame(panel,{length:94,width:50,height:10,rim:5.25},'left',shot,[[0,6,25,10]],0,true);
    assert.equal(elements.b.textContent,label);
    assert.equal(elements['.lt-impact'].innerHTML.includes('rotate(90)'),label==='Front rim');
  }
});

const shots=demo.scenes.filter(s=>s.play).map(s=>({...s.play,trace:s.sample,period:s.q}));
const front=shots.find(s=>s.contact?.sector==='front');
test('replay steadies near-rim stereo spikes without moving the scorebook or bridging gaps',()=>{
  const points=[[-340,0,.8,.4],[-310,0,.7,.3],[-280,0,.6,1.1],[-250,0,.5,.1],[-220,0,.4,0],
    [-120,1,.8,1],[-30,1,.7,.8],[0,1,.6,.6]];
  const original=structuredClone(points),motion=replayMotion({points});
  assert.ok(Math.abs(motion.at(-280)[3]-.2)<.06);
  for(const ms of [-400,-218,-180,-119,-31,1])assert.equal(motion.at(ms),null);
  for(const i of [0,4,5,6,7])assert.deepEqual(motion.at(points[i][0]),points[i]);
  assert.deepEqual(points,original);
  const sample=motion.at(-290);
  motion.at(-10);
  assert.deepEqual(motion.at(-290),sample,'seeking is frame-rate independent');
});
test('contact stays exact, rebound changes direction and interpolation cannot overshoot',()=>{
  const t=replayTrack(front);
  assert.deepEqual(replayMotion(t).at(t.focus),t.impact);
  const points=[[-155,0,1,.9],[-124,0,.68,.8],[-93,0,.4,.75],[-62,0,.6,.5],[0,0,.72,.2]];
  const motion=replayMotion({points});
  assert.deepEqual(motion.at(-93),points[2]);
  for(let ms=-155;ms<=0;ms++){
    const p=motion.at(ms);
    assert.ok(p[2]>=.4&&p[2]<=1);
    assert.ok(p[3]>=.2&&p[3]<=.9);
  }
});
test('a dotted approach joins the first sample and proximity alone never stops playback',()=>{
  const t=replayTrack({...front,contact:null,sector:null,arc:[[-3000,24,25,7],front.trace[0]]});
  const motion=replayMotion(t),clock=timeline(t);
  assert.equal(motion.estimate(t.start),null);
  assert.equal(motion.at(t.start-1),null);
  motion.estimate(t.start-.001).slice(1).forEach((v,k)=>assert.ok(Math.abs(v-t.points[0][k+1])<.001));
  assert.equal(clock.sample(clock.impact),t.focus);
  assert.ok(clock.sample(clock.impact+50)>t.focus);
});
test('Gamecast builds the library from existing attempts and excludes voids',()=>{
  const book=shotBook([...shots,{...front,voided:true}],{home:'Lightning',away:'Select'});
  assert.equal(book.length,20);
  assert.equal(book.at(-1).score,'17 – 18');
  const groups=new Map(collections(book));
  assert.equal(groups.get('Tracked shots').length,13);
  assert.equal(groups.has('Misses'),false,'an identical reel is listed once');
  assert.deepEqual(groups.get('Rim contact').map(s=>s.track.sector),['front','left','back','right']);
  assert.equal(groups.get('Free throws').length,2);
  assert.equal(book[1].track,null);
});
test('impact time holds on the detector fit and mirrors with the monitored end',()=>{
  const t=replayTrack(front), time=timeline(t);
  const flip=([x,y,z])=>[94-x,50-y,z];
  const mirrored=replayTrack({...front,basket:'left',trace:front.trace.map(([ms,...p])=>[ms,...flip(p)]),
    contact:{...front.contact,ball:flip(front.contact.ball)}});
  assert.equal(time.sample(time.impact+500),front.contact.ms);
  assert.deepEqual(t.at(t.focus),t.impact);
  assert.equal(mirrored.sector,t.sector);
  mirrored.impact.forEach((v,i)=>assert.ok(Math.abs(v-t.impact[i])<1e-6));
});
test('no invented apex or impact for gaps, corrections, invalid times or mismatched sectors',()=>{
  const t=replayTrack(shots[0]);
  assert.equal(t.at(-500),null);
  assert.equal(replayTrack({...front,voided:true}),null);
  assert.equal(replayTrack({...front,made:true}).impact,null);
  for(const diff of [{ms:20},{sector:'back'},{ball:[1,2,3]}]){
    assert.equal(replayTrack({...front,contact:{...front.contact,...diff}}).sector,null);
  }
  assert.equal(replayTrack({...front,contact:null,sector:null}).impact,null);
});
test('the camera cuts to the rim before contact and overhead during the hold',()=>{
  for(const s of shotBook(shots,{home:'Lightning',away:'Select'}).filter(s=>s.track)){
    const {track:t,timing}=s;
    let last=-Infinity;
    for(let at=0;at<=timing.duration;at+=20){
      const ms=timing.sample(at);
      assert.ok(ms>=last&&ms<=t.stop,'recorded time never runs backward');
      last=ms;
    }
    assert.equal(timing.camera(0),'wide');
    assert.equal(timing.camera(timing.impact),t.rimVisible?'rim':'wide');
    assert.equal(timing.camera(timing.impact+1000)==='top',!!t.sector);
    for(const [a,b] of timing.gaps)assert.equal(t.at(timing.sample((a+b)/2)),null);
  }
});
test('Quick play opens on the court and keeps estimated flight separate from observations',()=>{
  const first=front.trace[0],start=first[0];
  const arc=[[start-950,20,25,7],[start-450,12,25,13],first];
  const track=replayTrack({...front,arc}),time=timeline(track,{overview:true});
  assert.equal(time.camera(0),'court');
  assert.equal(time.camera(time.when(start-500)),'wide');
  assert.equal(time.camera(time.impact),'rim');
  assert.equal(track.at(start-500),null);
  assert.equal(track.estimate(start-500)[0],start-500);
  assert.equal(track.estimate(start),null);
  assert.equal(replayTrack({...front,arc:arc.slice(0,2)}).arc,null);
});
test('a reel plays every tracked clip once behind a title that counts them',()=>{
  const book=shotBook(shots,{home:'Lightning',away:'Select'}),player=collections(book).find(([,,who])=>who?.playerName==='Alex Ellis');
  const film=sequence(book),clips=film.clips.filter(c=>!c.card);
  assert.equal(clips.length,13);
  assert.equal(film.at(0).card,true);
  assert.equal(film.at(film.duration+5).item,clips.at(-1).item);
  assert.equal(film.at(clips[3].start+10).item,clips[3].item);
  const title=reelTitle(...player);
  assert.equal(title.name,'Alex Ellis');
  assert.equal(title.note,'2 tracked shots, 1 made');
});
test('the evidence line states uncertainty',()=>{
  const book=shotBook(shots,{home:'Lightning',away:'Select'});
  assert.match(evidence(book.find(s=>s.track?.sector==='front')),/^Front rim, estimated/);
  assert.match(evidence(book.find(s=>s.track?.gaps.length)),/out of view for 0\.\d s/);
  assert.match(evidence(book.find(s=>!s.track)),/No ball tracking/);
  assert.match(evidence(book.find(s=>s.track&&!s.track.rimVisible)),/ends before the rim/);
});

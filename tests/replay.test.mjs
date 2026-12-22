import {test} from 'node:test';
import assert from 'node:assert/strict';
import demo from '../src/demo-game.js';
import {replayTrack,timeline} from '../src/replay-track.js';
import {collections,shotBook} from '../src/replays.js';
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
test('Gamecast builds the library from existing attempts and excludes voids',()=>{
  const book=shotBook([...shots,{...front,voided:true}],{home:'Lightning',away:'Select'});
  assert.equal(book.length,20);
  assert.equal(book.at(-1).score,'17 – 18');
  const groups=new Map(collections(book));
  assert.equal(groups.get('Camera shots').length,13);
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

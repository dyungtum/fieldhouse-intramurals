import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeServer} from '../server/main.mjs';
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
test('video chapters support range requests and reject invalid offsets',async t=>{
  const server=makeServer(null,{PUBLIC_ORIGIN:'http://localhost'});
  t.after(()=>server.close());
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+'/assets/shot-replay.mp4';
  const head=await fetch(url,{method:'HEAD'});
  const size=Number(head.headers.get('content-length'));
  assert.equal(head.headers.get('content-type'),'video/mp4');
  assert.ok(size>100);
  for(const [range,start] of [['0-9',0],['-10',size-10],[(size-10)+'-',size-10]]){
    const response=await fetch(url,{headers:{range:'bytes='+range}});
    assert.equal(response.status,206);
    assert.equal(response.headers.get('content-range'),'bytes '+start+'-'+(start+9)+'/'+size);
    assert.equal((await response.arrayBuffer()).byteLength,10);
  }
  assert.equal((await fetch(url,{headers:{range:'bytes='+size+'-'}})).status,416);
});

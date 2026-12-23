// Optional cross-language integration test. Requires Python with the device dependencies.
const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
async function main(){
  const {openDatabase}=await import('../server/accounts.mjs');
  const {transaction,read}=await import('../server/store.mjs');
  const {bridge,setupCamera,assign}=await import('../server/camera.mjs');
  const db=openDatabase(':memory:');
  setupCamera(db);
  transaction(db,d=>{
    d.sports.b={name:'Basketball'};
    d.tours.cup={id:'cup',name:'Cup',sport:'b'};
    d.teams.h={id:'h',name:'Home',tour:'cup',roster:[{name:'Example',num:'12',playerId:'shooter'}]};
    d.teams.a={id:'a',name:'Away',tour:'cup',roster:[]};
    d.games.g={id:'g',tour:'cup',home:'h',away:'a',status:'live'};
  });
  const token=randomUUID();
  const proc=spawn(process.env.PYTHON||'python',['device/trial.py'],{env:{...process.env,TRIAL_TOKEN:token},stdio:['ignore','pipe','inherit']});
  const timer=setTimeout(()=>proc.kill(),15000);
  let link,done=false;
  try{
    for await(const line of createInterface({input:proc.stdout})){
      if(line==='delivered'){done=true;break}
      assign(db,{username:'scorer'},{mode:'auto',game:'g',team:'home',basket:'right',colors:{home:'#141414',away:'#eeeeee'}});
      link=bridge(db,{VISION_PORT:+line,VISION_TOKEN:token});
    }
    assert.ok(done);
    const g=read(db).data.games.g;
    assert.equal(g.hs,3);
    assert.equal(g.scoring.events.length,1);
    assert.equal(g.scoring.events[0].playerId,'shooter');
    assert.deepEqual(g.scoring.events[0].spot,{x:63.8,y:25});
    console.log('Synthetic #12 three-pointer, SQLite retry and scorebook passed');
  }finally{
    clearTimeout(timer);link?.close();proc.kill();db.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});

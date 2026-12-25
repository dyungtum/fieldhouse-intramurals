// The whole first evening with a new unit at home, on simulated cameras: one tap to add it, it finds the hoop,
// free throws from start to summary, then a 2 on 2 with each player's stats. Every picture and shot is drawn.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
async function main(){
  process.env.HOME_SPEED??='.25';
  const {home}=await import('./home.mjs');
  // HOME_UNIT is a fresh simulated unit that already runs somewhere else, such as on a real unit's hardware.
  const away=process.env.HOME_UNIT,slow=1/process.env.HOME_SPEED;
  const unit=away?{origin:away,async close(){},async sim(body){
    const r=await fetch(away+'/sim',{method:'POST',body:JSON.stringify(body)}),value=await r.json();
    if(!r.ok)throw Error(value.error);
    return value;
  }}:await home();
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN}),errors=[];
  const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:process.env.HOME_SCHEME||'light',deviceScaleFactor:2,isMobile:true,hasTouch:true,
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/status of 4\d\d/.test(m.text()))errors.push(m.text())});
  const look=async name=>{
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,name+' fits the screen');
    if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/${name}.png`,fullPage:!/full/.test(name)});
  };
  const wait=ms=>page.waitForTimeout(ms*slow);
  const count=()=>page.evaluate(async()=>{const r=await fetch('/api/play/list',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return (await r.json()).sessions[0].shots.filter(e=>!e.removed).length});
  async function shoot(shot){
    const before=await count(),{seconds}=await unit.sim({shoot:shot});
    await page.waitForTimeout(seconds*1000);
    for(let n=0;n<20&&await count()===before;n++)await wait(250);
    const got=await count()-before;
    // On a very busy computer the drawn cameras can fall behind. Say so next to the shot that went missing.
    if(!got)console.log('Not counted:',shot.by,shot.made,await page.evaluate(async()=>{
      const s=await (await fetch('/api/camera/status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
      return JSON.stringify({errors:s.errors,latency:s.latency,cameras:s.cameras?.map(c=>[c.fps,c.processing])})}));
    return got;
  }
  try{
    // One tap, and the unit does the rest. The lights are still off, so it waits for them.
    await unit.sim({lights:false});
    if(!away)await wait(14000);
    await page.goto(unit.origin+'/');
    await page.getByRole('heading',{name:'We found your hoop camera'}).waitFor();
    await look('01-add');
    await page.getByRole('button',{name:'Add my hoop'}).click();
    await page.getByRole('heading',{name:'Finding your hoop'}).waitFor();
    await page.locator('.lu img:not([hidden])').waitFor();
    await page.getByText('Turn the lights on').waitFor();
    await look('02-dark');
    await unit.sim({lights:true});
    await page.getByText('Looking for the rim').waitFor({timeout:240000});
    await look('02-finding');
    await page.getByRole('heading',{name:'Your hoop is ready'}).waitFor({timeout:400000});
    assert.match(await page.locator('.su-lead').innerText(),/Rim at about 10 ft, 12 ft lane, free throw line/);
    assert.match(await page.locator('.su-panel').innerText(),/out of focus/);
    await wait(900);await look('03-ready');
    // Free throws, straight from the setup.
    await unit.sim({people:[{id:'a',feet:13.75,degrees:0,shirt:'blue'}]});
    await page.getByRole('link',{name:'Shoot free throws'}).click();
    await page.getByRole('heading',{name:'Free throws'}).waitFor();
    await page.getByText('Simulated cameras').waitFor();
    await wait(1500);
    const plan=[true,false,true,true];
    // About one miss in twenty leaves the picture and is never noticed. Then it is taken again. A make never is.
    for(const made of plan){
      let n=0;
      for(let tries=0;tries<(made?1:3)&&!n;tries++)n=await shoot({by:'a',made});
      assert.equal(n,1,'each shot counts once');
    }
    await page.locator('.qp-big strong',{hasText:'3'}).waitFor();
    assert.equal(await page.locator('.qp-big').innerText().then(t=>t.replace(/\s/g,'')),'3/10');
    await look('04-free');
    await page.getByRole('button',{name:'Finish'}).click();
    await page.getByRole('heading',{name:'3 of 4'}).waitFor();
    await look('05-free-done');
    await page.getByRole('button',{name:'Done'}).click();
    await page.getByRole('button',{name:'Start shooting'}).waitFor();
    await look('06-home');
    // 2 on 2 with names.
    await page.getByRole('button',{name:/^Pickup game/}).click();
    const names=['Ann','Bo','Cy','Di'];
    for(const [i,name] of names.entries())await page.getByLabel('Player '+(i+1)).fill(name);
    await look('07-setup');
    const spots={Ann:[15,-35,'red'],Bo:[19,22,'yellow'],Cy:[8,-5,'blue'],Di:[13,40,'white']};
    const place=()=>unit.sim({people:Object.entries(spots).map(([id,[feet,degrees,shirt]])=>({id,feet,degrees,shirt}))});
    await place();
    await page.getByRole('button',{name:'Start',exact:true}).click();
    // Whose shirt is that? The page shows colors and how far away each person is.
    const shirts={red:[190,50,60],yellow:[215,190,60],blue:[40,90,170],white:[210,215,215]};
    for(const name of names){
      await page.getByRole('heading',{name:`Which one is ${name}?`}).waitFor();
      const all=page.locator('.qp-looks button');
      let best;
      for(let n=0;n<40&&!best;n++){
        await wait(200);
        const list=await all.evaluateAll(b=>b.map(x=>x.querySelector('i').style.background.match(/rgb\((\d+), (\d+), (\d+)\)/).slice(1).map(Number)));
        // The way a person picks: by the color of the shirt.
        const kind=list.map(c=>Object.keys(shirts).sort((x,y)=>Math.hypot(...c.map((v,k)=>v-shirts[x][k]))-Math.hypot(...c.map((v,k)=>v-shirts[y][k])))[0]);
        if(kind.filter(k=>k===spots[name][2]).length===1&&list.length>=names.length-names.indexOf(name))best=all.nth(kind.indexOf(spots[name][2]));
      }
      assert.ok(best,name+' is in view');
      if(name==='Ann')await look('08-who');
      await best.click();
    }
    await page.locator('.qp-who').waitFor({state:'hidden'});
    await wait(1500);
    const shots=[['Ann',true],['Bo',false,'Cy'],['Cy',true],['Di',false,'Di'],['Bo',true]];
    const called=[];
    for(const [by,made,rebound] of shots){
      let n=0;
      for(let tries=0;tries<(made?1:3)&&!n;tries++){await place();await wait(2200);n=await shoot({by,made,rebound})}
      called.push(n);
    }
    await look('09-game');
    const s=await page.evaluate(async()=>{const r=await fetch('/api/play/list',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return (await r.json()).sessions[0]});
    const who=id=>s.people.find(p=>p.id===id)?.name;
    console.log('Truth ',shots.map(x=>x.join('/')).join('  '));
    console.log('Called',s.shots.map(e=>[who(e.by),e.made??'asks',who(e.rebound)].join('/')).join('  '));
    assert.deepEqual(called,shots.map(()=>1),'every shot counts once');
    for(const [i,e] of s.shots.entries()){
      assert.ok([null,shots[i][1]].includes(e.made),'the camera is right or it asks');
      assert.ok([undefined,shots[i][0]].includes(e.by&&who(e.by)),'a shot has its shooter or a blank, never someone else');
      assert.ok(!e.rebound||who(e.rebound)===shots[i][2],'so does a rebound');
    }
    // A person fills in what the camera could not see.
    const asked=page.locator('.qp-ask .qp-add').first();
    for(let n=0;n<8&&await asked.isVisible();n++){const id=await asked.getAttribute('data-id');await asked.click();await page.locator(`.qp-ask .qp-add[data-id="${id}"]`).first().waitFor({state:'detached'})}
    await page.getByRole('button',{name:'Finish'}).click();
    await page.locator('.qp-result').waitFor();
    await look('10-game-done');
    assert.equal(await page.locator('.qp-box tbody tr').count(),4);
    // A second phone cannot take a hoop someone owns.
    assert.equal((await (await fetch(unit.origin+'/api/unit')).json()).open,false);
    // Lining up again lives on the court camera page.
    await page.goto(unit.origin+'/device#align');
    await page.getByRole('heading',{name:'Lined up',exact:true}).waitFor();
    await page.locator('#autoView img:not([hidden])').waitFor();
    await look('11-align');
    assert.deepEqual(errors,[]);
    console.log('PASS home');
  }catch(e){
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/failed.png'}).catch(()=>{});
    throw e;
  }finally{await browser.close();await unit.close()}
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});

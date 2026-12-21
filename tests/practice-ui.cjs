// Run with Playwright installed. Starts and destroys its own loopback trial.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {createInterface}=require('node:readline');
const assert=require('node:assert/strict');
async function check(){
  const service=spawn(process.execPath,['tests/practice.mjs'],{
    env:{...process.env,PRACTICE_PORT:'18765'},stdio:['ignore','pipe','inherit']});
  let browser;
  try{
    const output=createInterface({input:service.stdout});
    const [url]=await Promise.race([once(output,'line'),once(service,'exit').then(()=>{throw Error('Practice failed to start')})]);
    assert.equal(url,'http://127.0.0.1:18765/practice');
    const origin=new URL(url).origin;
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
    const context=await browser.newContext();
    const errors=[];
    context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    context.setDefaultTimeout(6500);
    const page=await context.newPage();
    await page.goto(url);
    const score=async expected=>{
      await page.waitForFunction(e=>document.querySelector('#score strong')?.textContent===e,expected);
    };
    const play=async key=>{
      await page.bringToFront();
      if(key!=='retry')await page.locator('#case').selectOption(key);
      await page.locator(key==='retry'?'#retry':'#run').click();
      await page.waitForFunction(()=>!document.querySelector('#run').disabled);
      console.log(key,await page.locator('#result').innerText());
    };
    const get=async()=> (await (await page.request.get(origin+'/api/state')).json()).data.games['demo-pool-second'];
    await score('0 – 0');
    const game=await context.newPage();
    await game.goto(origin+'/?game=demo-pool-second&section=gamecast');
    await play('three');
    await score('3 – 0');
    await game.bringToFront();
    await game.locator('.court-caption').getByText(/Alex Ellis makes/).waitFor();
    await game.locator('[data-act=gdCourt][data-id=chart]').click();
    await game.locator('#gdChartPlayer').selectOption({index:1});
    assert.equal(await game.locator('.court-shot').count(),1);
    assert.match(await game.locator('.court-zones').innerText(),/100%/);
    await game.locator('[data-act=gdEdit]').first().click();
    await game.locator('#modal [name=result]').selectOption('missed');
    await game.getByText('Save correction',{exact:true}).click();
    await game.locator('#modal [name=result]').waitFor({state:'hidden'});
    await play('retry');
    await score('0 – 0');
    assert.equal((await get()).scoring.events.length,1);
    assert.equal((await get()).scoring.events[0].made,false);
    await play('boundary');
    const device=await context.newPage();
    await device.goto(origin+'/device');
    await device.locator('[data-page=game]').click();
    await device.locator('#queue .review select[aria-label=Points]').selectOption('2');
    await device.getByText('Record shot',{exact:true}).click();
    await device.locator('#queue .review').waitFor({state:'detached'});
    assert.equal((await get()).hs,2);
    await device.locator('#pause').click();
    await device.getByText(/Paused ·/).waitFor();
    await play('two');
    assert.match(await page.locator('#result').innerText(),/paused/);
    await device.bringToFront();
    await device.locator('#policy').selectOption('shadow');
    await device.locator('#team').selectOption('away');
    await device.locator('#start').click();
    await device.locator('#number').fill('8');
    await play('miss');
    await device.bringToFront();
    await device.locator('#miss').click();
    await device.waitForFunction(()=>document.querySelector('#results').innerText.includes('1 / 1'));
    assert.equal((await get()).scoring.events.length,2);
    device.on('dialog',d=>d.accept());
    await device.locator('#policy').selectOption('auto');
    await device.locator('#start').click();
    await device.getByText(/Automatic ·/).waitFor();
    await play('stripe');
    await score('2 – 1');
    assert.equal((await get()).scoring.events.at(-1).jersey,'8');
    await play('pass');
    assert.equal((await get()).scoring.events.length,3);
    assert.deepEqual(errors,[]);
    console.log('Practice workflow passed');
  }finally{
    if(browser)await browser.close();
    service.kill();
  }
}
check().catch(e=>{console.error(e);process.exitCode=1});

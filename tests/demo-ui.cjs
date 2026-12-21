const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{
    for(const [width,height,theme] of [[1280,800,'light'],[390,844,'dark']]){
      const page=await browser.newPage({viewport:{width,height},colorScheme:theme});
      page.setDefaultTimeout(7500);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('requestfailed',r=>errors.push(r.url().slice(0,60)));
      await page.goto(process.env.DEMO_URL||pathToFileURL(resolve('../Fieldhouse-Demo.html')).href);
      await page.waitForSelector('.lt-floor');
      const seek=async t=>page.locator('#timeline').evaluate((slider,t)=>{
        slider.value=t==='end'?slider.max:t;slider.dispatchEvent(new Event('input'));
      },t);
      const score=()=>page.locator('#board strong').textContent();
      assert.equal(await score(),'0 – 0');
      await page.locator('#play').click();
      await page.waitForFunction(()=>Number(document.querySelector('#timeline').value)>.2);
      await seek(3);
      assert.equal(await score(),'3 – 0');
      await seek(11);
      if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/demo'+width+'.png'});
      assert.equal(await page.locator('.lt-height').count(),0);
      assert.equal(await page.locator('.lt-call b').textContent(),'Front rim');
      await page.locator('#hits').click();
      for(const [i,side] of ['Front','Left','Back','Right'].entries()){
        if(i)await page.locator('#forward').click();
        await page.waitForFunction(side=>document.querySelector('.lt-call b')?.textContent===side+' rim',side);
        assert.equal(await page.locator('.lt-impact path[stroke-width="9"]').count(),1);
      }
      await page.locator('#watch').click();
      assert.equal(await page.locator('#theater').isVisible(),true);
      await page.waitForFunction(()=>document.querySelector('#reel').readyState>=2);
      await page.locator('[data-at="24"]').click();
      await page.waitForFunction(()=>document.querySelector('#reel').currentTime>=24 && !document.querySelector('#reel').seeking);
      assert.equal(await page.locator('#reel').evaluate(v=>v.videoWidth),1280);
      if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/reel'+width+'.png'});
      await page.locator('#closeReel').click();
      await page.waitForFunction(()=>document.querySelector('#reel').paused);
      await page.locator('[data-q="3"]').click();
      assert.equal(await score(),'8 – 7');
      await page.locator('#back').click();
      await page.locator('#forward').click();
      await seek('end');
      assert.equal(await score(),'17 – 18');
      assert.equal(await page.locator('#play').textContent(),'Replay');
      await page.locator('#map').click();
      assert.equal(await page.locator('.lt-marks title').count(),20);
      await page.locator('#player').selectOption({index:1});
      assert.ok(await page.locator('.lt-marks title').count()<20);
      await page.locator('#court').click();
      await page.locator('[data-jump="0"]').click();
      assert.equal(await score(),'0 – 0');
      await page.locator('#play').click();
      assert.deepEqual(errors.filter(e=>!e.endsWith('/assets/shot-replay.mp4')),[]);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.close();
      console.log('Demo passed',width,theme);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,700));process.exitCode=1});

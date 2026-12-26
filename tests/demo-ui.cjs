const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu','--ignore-gpu-blocklist']});
  try{
    for(const [width,height,theme] of [[1280,800,'light'],[390,844,'dark']]){
      const page=await browser.newPage({viewport:{width,height},colorScheme:theme});
      page.setDefaultTimeout(15000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('requestfailed',r=>errors.push(r.url().slice(0,60)));
      await page.goto(process.env.DEMO_URL||pathToFileURL(resolve('../Fieldhouse-Demo.html')).href);
      await page.waitForSelector('.lt-floor');
      const seek=async t=>page.locator('#timeline').evaluate((slider,t)=>{
        slider.value=t==='end'?slider.max:t;slider.dispatchEvent(new Event('input'));
      },t);
      const score=()=>page.locator('#board strong').textContent();
      assert.equal(await score(),'0–0');
      await page.locator('#play').click();
      await page.waitForFunction(()=>Number(document.querySelector('#timeline').value)>.2);
      await seek(3);
      assert.equal(await score(),'3–0');
      await seek(11);
      if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/demo'+width+'.png'});
      assert.equal(await page.locator('.lt-height').count(),0);
      assert.equal(await page.locator('.lt-call b').textContent(),'Front rim');
      if(width>395){
      await page.locator('#hits').click();
      for(const [i,side] of ['Front','Left','Back','Right'].entries()){
        if(i)await page.locator('#forward').click();
        await page.waitForFunction(side=>document.querySelector('.lt-call b')?.textContent===side+' rim',side);
        assert.equal(await page.locator('.lt-impact path[stroke-width="9"]').count(),1);
      }
      }
      const close=async()=>{
        await page.locator('[data-close]').click();
        await page.locator('.fh-replays').waitFor({state:'detached'});
      };
      await page.locator('[data-jump="1"]').click();
      await page.locator('.rp-empty').getByText(/No ball tracking/).waitFor();
      await close();
      await page.locator('[data-jump="2"]').click();
      await page.locator('.rp-picture canvas').waitFor();
      assert.equal(await page.locator('.rp-sim').isVisible(),true);
      await page.locator('[data-focus]').click();
      assert.match(await page.locator('.rp-caption').innerText(),/Front rim, estimated/);
      assert.equal(await page.locator('[data-focus]').getAttribute('aria-pressed'),'true');
      for(const angle of ['court','wide','rim','top','auto']){
        await page.locator(`[data-angle=${angle}]`).click();
        assert.equal(await page.locator(`[data-angle=${angle}]`).getAttribute('aria-pressed'),'true');
      }
      assert.equal(await page.locator('.fh-replays').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
      if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/reel'+width+'.png'});
      await close();
      await page.locator('#watch').click();
      await page.locator('.rp-picture canvas').waitFor();
      await page.locator('.rp-set select').selectOption({index:3});
      assert.equal(await page.locator('.rp-shots button').count(),4);
      await page.locator('[data-run]').click();
      await page.waitForFunction(()=>Number(document.querySelector('.rp-scrub input').value)>20);
      await page.keyboard.press('n');
      assert.match(await page.locator('.rp-caption').innerText(),/Alex Ellis/i);
      await close();
      await page.locator('[data-q="3"]').click();
      assert.equal(await score(),'8–7');
      await page.locator('#back').click();
      await page.locator('#forward').click();
      await seek('end');
      assert.equal(await score(),'17–18');
      assert.equal(await page.locator('#play').textContent(),'Replay');
      await page.locator('#map').click();
      assert.equal(await page.locator('.lt-marks title').count(),20);
      await page.locator('#player').selectOption({index:1});
      assert.ok(await page.locator('.lt-marks title').count()<20);
      await page.locator('#court').click();
      await page.locator('[data-jump="0"]').click();
      await page.locator('.rp-picture canvas').waitFor();
      assert.match(await page.locator('.rp-caption').innerText(),/Alex Ellis/i);
      await close();
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.close();
      console.log('Demo passed',width,theme);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});

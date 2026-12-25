// Run with Playwright installed: node tests/quick-play-ui.cjs
// At home the sessions stay in the browser and the demo camera is simulated. On a court unit its cameras count.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {createInterface}=require('node:readline');
const assert=require('node:assert/strict');
const port=process.env.PRACTICE_PORT||'18767';
async function check(){
  const service=spawn(process.execPath,['tests/practice.mjs'],{env:{...process.env,PRACTICE_PORT:port},stdio:['ignore','pipe','inherit']});
  let browser;
  try{
    await Promise.race([once(createInterface({input:service.stdout}),'line'),once(service,'exit').then(()=>{throw Error('Practice failed to start')})]);
    const origin='http://127.0.0.1:'+port,home=process.env.FIELDHOUSE_TEST_URL||'http://127.0.0.1:3000/';
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu','--ignore-gpu-blocklist']});
    const errors=[];
    for(const [width,height,colorScheme] of [[320,640,'light'],[390,844,'dark'],[1440,950,'light']]){
      const context=await browser.newContext({viewport:{width,height},colorScheme,serviceWorkers:'block',reducedMotion:'reduce',hasTouch:width<500});
      context.setDefaultTimeout(40000);
      const page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      const act=(name,more='')=>page.locator(`[data-qp=${name}]${more}`);
      const count=()=>page.locator('.qp-big').innerText().then(t=>t.replace(/\s/g,''));
      const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'nothing runs off the side');
      // One tap from the first page to the first shot.
      await page.goto(home);
      await page.locator('#nav').getByText('Quick play',{exact:true}).click();
      await fits();
      await act('start','[data-kind=shoot]').click();
      const floor=page.locator('.qp-board .arena'),box=await floor.boundingBox();
      await floor.click({position:{x:box.width*.5,y:box.height*.97}});
      await act('shot','[data-made=true]').filter({hasText:'Make 3'}).click();
      await act('shot','[data-made=false]').click();
      await page.waitForFunction(()=>document.querySelector('.qp-big strong').textContent==='1');
      assert.equal(await count(),'1/2');
      await act('undo').click();
      await page.waitForFunction(()=>document.querySelector('.qp-big span').textContent==='/1');
      // The session has its own address, survives a reload, and Back leaves it.
      await page.reload();
      await page.locator('.qp-big').waitFor();
      assert.equal(await count(),'1/1');
      await page.goBack();
      await act('open').first().waitFor();
      assert.match(await page.locator('.qp-side-by').innerText(),/1 of 1, 100%/);
      // Free throws for two, five each. The ball changes hands by itself.
      await act('setup','[data-kind=free]').click();
      await page.locator('.qp-setup [data-value="5"]').click();
      await page.getByRole('button',{name:'Add a shooter'}).click();
      await page.locator('.qp-setup [name=name]').nth(1).fill('Sam');
      await page.locator('.qp-setup .pri').click();
      for(let i=0;i<10;i++){
        await act('shot',`[data-made=${i<8}]`).click();
        await page.waitForFunction(n=>[...document.querySelectorAll('.qp-people small')].reduce((s,e)=>s+Number(e.textContent.split('/')[1]),0)===n,i+1);
      }
      await page.getByText('You had the best set').waitFor();
      await fits();
      await act('home').first().click();
      // A 2 on 2 tournament from names to a champion, scored by hand.
      await act('setup','[data-kind=cup]').click();
      await page.locator('.qp-setup .fold summary').click();
      await page.locator('.qp-setup [data-key=by] [data-value=\'"teams"\']').click();
      const names=page.locator('.qp-setup [name=name]');
      for(const [i,name] of ['Hawks','Owls','Foxes','Bears'].entries())await names.nth(i).fill(name);
      await page.locator('.qp-setup [data-key=to] [data-value="7"]').click();
      await fits();
      await page.locator('.qp-setup .pri').click();
      for(let game=0;game<3;game++){
        if(game)await act('next').click();
        for(let i=0;i<4;i++){
          await act('score','[data-side=home][data-value="2"]').click();
          if(i<3)await page.waitForFunction(n=>document.querySelector('.qp-team.home strong')?.textContent===String(n),2*i+2);
        }
        await act(game<2?'next':'again').waitFor();
      }
      await page.getByText(/won the tournament/).waitFor();
      await fits();
      await act('home').first().click();
      // Four people, no teams: partners rotate, and everyone keeps their own points, rebounds and assists.
      await act('setup','[data-kind=cup]').click();
      await page.locator('.qp-setup .fold summary').click();
      await page.locator('.qp-setup [data-key=by] [data-value=\'"players"\']').click();
      for(const [i,name] of ['Ann','Bo','Cy','Di'].entries())await page.getByLabel('Player '+(i+1),{exact:true}).fill(name);
      await page.getByText('Everyone partners with everyone once').waitFor();
      await page.locator('.qp-setup .pri').click();
      const tap=async(name,what)=>{await page.locator('.qp-crew').getByRole('button',{name:new RegExp('^'+name+'.*'+what)}).first().click()};
      const points=n=>page.waitForFunction(n=>[...document.querySelectorAll('.qp-team strong')].reduce((s,e)=>s+Number(e.textContent),0)===n,n);
      for(let game=0;game<3;game++){
        if(game)await act('next').click();
        if(!game){
          await tap('Cy','missed');
          await page.getByRole('group',{name:'Rebound'}).getByRole('button',{name:'Bo'}).click();
          await fits();
        }
        for(let i=1;i<=4;i++){await tap('Ann','2');if(i<4)await points(2*i)}
        await act(game<2?'next':'again').waitFor();
      }
      await page.getByText('Ann won the tournament').waitFor();
      const row=await page.locator('.qp-box tbody tr',{hasText:'Bo'}).first().innerText();
      assert.match(row.replace(/\s+/g,' '),/^Bo \d–\d 0 0\/0 0\/0 1 0/,'Bo has one rebound');
      await fits();
      await act('home').first().click();
      // The demo camera says what it is, asks when it is not sure, and its tracks open in 3D.
      // A new unit gets the home Wi-Fi from this phone's screen. Nothing is sent or saved.
      await act('connect').click();
      await page.getByRole('button',{name:'Set up a new unit'}).click();
      const guide=page.locator('.su-dialog'),sent=[],shot=async name=>{
        if(width>900&&name!=='handoff')assert.doesNotMatch(await guide.innerText(),/phone/i,name+' talks about the computer');
        assert.equal(await guide.evaluate(e=>e.scrollWidth<=e.clientWidth&&e.querySelector('.su-panel').scrollWidth<=e.querySelector('.su-panel').clientWidth),true,name+' fits');
        if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/wifi-${name}-${width}.png`});
      };
      page.on('request',r=>sent.push(r.url()+(r.postData()||'')));
      if(width>900){
        // A computer hands setup to the phone, and the link opens it there.
        await guide.getByRole('heading',{name:'Continue on your phone'}).waitFor();
        await shot('handoff');
        const phone=await context.newPage();
        await phone.setViewportSize({width:390,height:844});
        await phone.goto(home+'?play=setup');
        await phone.getByRole('heading',{name:'Plug in your unit'}).waitFor();
        await phone.close();
        await guide.getByRole('button',{name:'Use this computer instead'}).click();
      }
      await shot('plug');
      // A cold unit gets its minute while the person types.
      await guide.getByRole('button',{name:'I just plugged it in'}).click();
      await guide.getByRole('button',{name:'Next'}).click();
      await guide.getByText('Enter your network’s name.').waitFor();
      await guide.getByLabel('Network name').fill('Sam’s; House');
      await guide.getByLabel('Password',{exact:true}).fill('short');
      await guide.getByRole('button',{name:'Next'}).click();
      await guide.getByText('at least 8 characters').waitFor();
      await guide.getByLabel('Password',{exact:true}).fill('basketball2024');
      await shot('form');
      await guide.getByRole('button',{name:'Next'}).click();
      await guide.getByRole('button',{name:/Unit starting up 1:/}).waitFor();
      await shot('hold');
      await guide.getByRole('button',{name:'Back'}).click();
      assert.equal(await guide.getByLabel('Network name').inputValue(),'Sam’s; House');
      await guide.getByRole('button',{name:'Back'}).click();
      await guide.getByRole('button',{name:'It’s already on'}).click();
      await guide.getByRole('button',{name:'Next'}).click();
      await guide.getByRole('button',{name:'Show the code'}).click();
      await guide.locator('.qr svg').waitFor();
      await shot('code');
      await guide.getByRole('button',{name:'Done'}).click();
      const link=guide.locator('[data-go=open]');
      assert.match(await link.getAttribute('href'),/^https:\/\/basketball\.local:8443\/pair#wifi=[0-9a-f]{32}$/);
      assert.equal(await link.getAttribute('aria-disabled'),'true','the unit gets half a minute to join');
      await shot('join');
      await guide.getByRole('button',{name:'Close'}).click();
      assert.ok(!sent.concat(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).some(text=>text.includes('basketball2024')));
      await act('connect').click();
      await page.locator('[data-demo]').click();
      await act('start','[data-kind=shoot]').click();
      await page.getByText('Demo camera · simulated shots').waitFor();
      let asked=0;
      for(let i=0;i<12;i++){
        await act('demo',':not([disabled])').click();
        await page.waitForFunction(n=>document.querySelectorAll('.qp-ask:not([hidden])').length||document.querySelector('.qp-big span')?.textContent==='/'+n,i+1);
        const question=page.locator('.qp-ask [data-made=false]');
        if(await question.isVisible()){asked++;await question.click();await page.waitForFunction(n=>document.querySelector('.qp-big span')?.textContent==='/'+n,i+1)}
      }
      assert.equal(asked,2);
      await page.locator('[data-fold=rim] summary').click();
      await page.getByText('Estimated from ball tracking').waitFor();
      await act('replay','.btn').first().click();
      await page.locator('.fh-replays').getByText(/simulat/i).first().waitFor();
      assert.match(await page.locator('.rp-score').innerText(),/of/);
      await page.locator('.fh-replays [data-close]').click();
      const small=await page.locator('[data-play-view] button:visible').evaluateAll(all=>all.filter(b=>{const r=b.getBoundingClientRect();return r.height<43.5||r.width<43.5}).map(b=>b.outerHTML.slice(0,90)));
      assert.deepEqual(small,[],'every button is easy to hit');
      await context.close();
      console.log(width,colorScheme,'home flow');
    }
    // On the unit: the scheduled game holds the cameras until someone stops it.
    const context=await browser.newContext({viewport:{width:390,height:844}});
    context.setDefaultTimeout(40000);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    const post=async(path,data={})=>{const res=await page.request.post(origin+path,{data,headers:{origin}});assert.ok(res.ok(),path+' '+await res.text());return res.json()};
    await page.goto(origin+'/practice');
    const score=async()=>JSON.stringify((await (await page.request.get(origin+'/api/state')).json()).data.games['demo-pool-second'].scoring);
    const before=await score();
    await page.goto(origin+'/?play=1');
    await page.getByRole('button',{name:'Cameras in use'}).waitFor();
    const {config}=await post('/api/camera/dashboard',{game:'demo-pool-second'});
    await post('/api/camera/assign',{mode:'stop',previous:config.epoch});
    await page.reload();
    await page.getByRole('button',{name:'Simulated cameras'}).waitFor();
    await page.locator('[data-qp=start][data-kind=shoot]').click();
    await page.locator('.qp-tag').getByText('Simulated cameras').waitFor();
    for(const [i,drill] of ['two','three','front'].entries()){
      await post('/drill/'+drill);
      await page.waitForFunction(n=>document.querySelector('.qp-big span')?.textContent==='/'+n,i+1);
    }
    assert.match(await page.locator('.qp-last').innerText(),/Missed 2-pointer[\s\S]*Front rim, estimated/i);
    // The replay lives beside scoring. Check the return trip to the live floor.
    await page.locator('.qp-theater').waitFor();
    await page.locator('.qp-switch').click();
    await page.locator('.qp-board .arena').waitFor();
    await page.locator('.qp-switch').click();
    await page.locator('.qp-theater').click();
    await page.locator('.rp-picture canvas').waitFor();
    await page.locator('.fh-replays [data-close]').click();
    const device=await context.newPage();
    device.on('pageerror',e=>errors.push(e.message));
    await device.goto(origin+'/device');
    await device.getByText('Quick play is using the cameras').waitFor();
    await device.close();
    await page.locator('[data-qp=end]').click();
    await page.getByText('2 of 3',{exact:true}).waitFor();
    assert.equal((await post('/api/play/list')).unit.session,null,'finishing lets go of the cameras');
    // A set that ends with its last shot lets go too, without a warning.
    await page.locator('[data-qp=home]').first().click();
    await page.locator('[data-qp=setup][data-kind=free]').click();
    await page.locator('.qp-setup [data-value="5"]').click();
    await page.locator('.qp-setup .pri').click();
    await page.locator('.qp-tag').getByText('Simulated cameras').waitFor();
    for(let i=1;i<=5;i++){
      await post('/drill/stripe');
      await page.waitForFunction(n=>document.querySelectorAll('.qp-dots .made').length===n,i);
      if(i===1){
        await page.locator('.qp-theater.playing canvas').waitFor();
        await page.locator('.qp-theater').click();
        await page.locator('[data-angle=court]:enabled').click();
        assert.equal(await page.locator('[data-angle=court]').getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.rp-compare').isVisible(),false,'no original footage for simulation');
        await page.locator('.fh-replays [data-close]').click();
      }
    }
    await page.getByText('5 of 5',{exact:true}).waitFor();
    assert.equal(await page.locator('.qp-log .row-open').count(),5);
    assert.equal(await page.locator('.qp-log [aria-haspopup=menu]').count(),5);
    await page.locator('.qp-log .row-open').nth(1).click();
    await page.locator('.rp-picture canvas').waitFor();
    assert.match(await page.locator('.rp-who').innerText(),/Shot 2/i);
    assert.equal(await page.locator('.rp-shots').isVisible(),false);
    await page.locator('.rp-library').click();
    await page.locator('[data-clip="3"]').click();
    assert.match(await page.locator('.rp-who').innerText(),/Shot 4/i);
    assert.equal(await page.locator('.rp-shots').isVisible(),false);
    assert.equal(await page.locator('.rp-shots [data-clip]').count(),5);
    await page.locator('.fh-replays [data-close]').click();
    await page.waitForFunction(()=>!document.querySelector('.qp-tag'));
    assert.equal(await page.getByText('The cameras stopped counting').count(),0);
    assert.equal(await score(),before,'the scorebook never changes');
    assert.deepEqual(errors,[]);
    console.log('Quick play works at home and on the court unit.');
  }finally{
    await browser?.close();
    service.kill('SIGINT');
  }
}
check().catch(e=>{console.error(e);process.exitCode=1});

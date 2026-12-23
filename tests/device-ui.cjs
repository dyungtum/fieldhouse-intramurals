// Optional browser integration test of the staff pages. All scores and credentials are ephemeral.
// The camera service is a stand-in whose state the test changes, so no camera is opened.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {randomUUID}=require('node:crypto');
async function main(){
  const {openDatabase,provision}=await import('../server/accounts.mjs');
  const {makeServer}=await import('../server/main.mjs');
  const {transaction,read}=await import('../server/store.mjs');
  const {ingest,assign,settings}=await import('../server/camera.mjs');
  const {changeScore}=await import('../src/scoring.js');
  const db=openDatabase(':memory:');
  const password=randomUUID();
  provision(db,'director','organizer',password);
  provision(db,'scorer','scorekeeper',password);
  transaction(db,d=>{
    const demo=require('../data/prototype.json').collections;
    for(const key of ['tours','teams','leagues','games','sports']){
      for(const [id,value] of Object.entries(demo[key]))d[key][id]={...value,id,...key==='games'&&{when:new Date().toISOString()}};
    }
  });
  const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server.address().port)));
  const court={length:84,width:50,lane:12,ft:19,rim:5.25,height:10,arc:19.75,corner:19.75,diameter:.77};
  const lens=()=>({size:[960,720],K:[[330,0,480],[0,330,360],[0,0,1]],D:[0,0,0,0],rotation:[0,50,0],marks:{}});
  const points={'Rim center':[5.25,25,10],'Stripe center':[19,25,0],'Center court':[42,25,0],'Baseline center':[0,25,0]};
  for(const [s,sign] of [['A',-1],['B',1]])Object.assign(points,{[s+' baseline corner']:[0,25+25*sign,0],[s+' lane baseline']:[0,25+6*sign,0],
    [s+' lane elbow']:[19,25+6*sign,0],[s+' half court']:[42,25+25*sign,0],[s+' board lower']:[4,25+3*sign,9],[s+' board upper']:[4,25+3*sign,12.5]});
  const camera=()=>({online:true,synchronized:true,fps:30,processing:28,exposure:8333,gain:2});
  const unit={down:false,ready:true,canPost:true,cameras:[camera(),camera()],active:'Court',profiles:{Court:{views:[lens(),lens()],court}}};
  const calls=[];
  const service=createServer(async(req,res)=>{
    let text='';for await(const chunk of req)text+=chunk;
    if(unit.down)return res.destroy();
    const body=JSON.parse(text),reply=value=>res.end(JSON.stringify(value));
    if(req.url==='/sync')return reply([]);
    if(req.url==='/calibrate'){
      calls.push(body);
      const solved=v=>({...v,error:1.2,fov:[150,110],residuals:Object.fromEntries(Object.keys(v.marks).map(k=>[k,k==='B lane elbow'?11:1]))});
      if(body.action==='pose')return reply(solved(body.view));
      if(body.action==='delete'){delete unit.profiles[body.name];return reply({ok:true})}
      if(body.action==='load'){unit.active=body.name;return reply({...unit.profiles[body.name],name:body.name,ids:['a','b']})}
      const profile={name:body.name,court:body.court,views:body.views.map(solved),ids:['a','b'],baseline:136,approved:body.approved,coverage:[Array(2499).fill(1),Array(2499).fill(0)]};
      if(body.action==='save'){unit.profiles[body.name]=profile;unit.active=body.name;unit.ready=true}
      return reply(profile);
    }
    reply({ready:unit.ready,canPost:unit.canPost,cameras:unit.cameras,profiles:Object.keys(unit.profiles),marks:points,samples:[3,0],network:['wlan0'],errors:[],
      profile:unit.active?{ids:['a','b'],...unit.profiles[unit.active],name:unit.active}:{views:[lens(),lens()],court},cpu:25,memory:10,temperature:45,latency:35,skew:.7,pending:0,version:'test'});
  });
  const temp=createServer();const port=await listen(temp);await new Promise(r=>temp.close(r));
  const env={PUBLIC_ORIGIN:'http://127.0.0.1:'+port,VISION_PORT:await listen(service),VISION_TOKEN:randomUUID()};
  const server=makeServer(db,env);
  const base=env.PUBLIC_ORIGIN;await new Promise(r=>server.listen(port,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  const game='demo-pool-second',colors={home:'#111111',away:'#eeeeee'};
  const book=()=>read(db).data.games[game];
  const setup=input=>assign(db,{username:'director'},{game,mode:'review',team:'home',basket:'left',colors,previous:settings(db).epoch,...input});
  const detect=(extra={})=>{const id=randomUUID();ingest(db,{id,epoch:settings(db).epoch,captured:Date.now(),team:'home',jersey:'12',made:true,points:3,confidence:.91,spot:{x:30,y:10},...extra});return id};
  const change=command=>transaction(db,d=>{d.games[game]=changeScore(d.games[game],{id:randomUUID(),actor:'other',at:new Date().toISOString(),...command})});
  const errors=[];
  async function open(username,options={}){
    const context=await browser.newContext({viewport:{width:1280,height:900},...options});
    context.setDefaultTimeout(8000);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.yes=name=>page.locator('.unit-dialog').getByRole('button',{name,exact:true}).click();
    if(username)assert.equal((await context.request.post(base+'/api/login',{headers:{origin:base},data:{username,password}})).status(),200);
    await page.goto(base+'/device?game='+game);
    page.state=text=>page.locator('#state').getByText(text).waitFor().catch(async e=>{console.log(await page.locator('main').innerText());throw e});
    page.tab=id=>page.locator(`[data-page=${id}]`).click();
    // Scrolling closes an open menu, so bring the button into view first.
    page.more=async(button,item)=>{const more=page.getByRole('button',{name:button});await more.scrollIntoViewIfNeeded();await page.waitForTimeout(100);await more.click();await page.getByRole('menuitem',{name:item}).click()};
    let n=0;
    page.look=async name=>{
      const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(over<=1,name+' overflow '+over);
      assert.equal(await page.evaluate(()=>[...document.querySelectorAll('main *')].filter(x=>x.getClientRects().length&&x.childNodes.length&&!x.closest('svg,.lt')&&
        [...x.childNodes].some(t=>t.nodeType===3&&t.data.trim())&&parseFloat(getComputedStyle(x).fontSize)<13).map(x=>x.outerHTML)[0]),undefined,name+' small text');
      if(process.env.SHOTS)await page.waitForTimeout(700);
      if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/${username}-${name}-${page.viewportSize().width}.png`,fullPage:true});
    };
    return page;
  }
  try{
    // A visitor without a staff account gets a page, not the tool.
    const guest=await open('');
    await guest.getByText('Staff sign-in needed').waitFor();
    await guest.context().close();

    change({type:'period',period:1});
    setup();detect();
    for(const [width,height,colorScheme] of [[390,844,'dark'],[820,1180,'light'],[1280,900,'light']]){
      const page=await open('director',{viewport:{width,height},colorScheme});
      await page.state('Lakeside Lightning attacks the left basket');
      for(const id of ['live','align','health','game']){await page.tab(id);await page.look(id)}
      if(width===390)for(const b of await page.locator('main button:visible,main select:visible,header button:visible').all()){
        const box=await b.boundingBox();
        assert.ok(await b.evaluate(n=>n.className==='info-tip-btn')||box.height>=43.5,'Tap target '+await b.innerText());
      }
      await page.context().close();
    }

    const page=await open('director');
    await page.state('Lakeside Lightning attacks the left basket');
    await page.tab('game');
    // Two shots in a row: the second must not go stale because the first changed the score.
    detect({captured:Date.now()-9000,points:null,jersey:null,reason:'Check release location'});
    await page.locator('#queue .review').nth(1).waitFor();
    // Only the first shot shows its buttons. The other opens from its own line.
    assert.equal(await page.locator('#queue .record:visible').count(),1);
    const clear=page.locator('#queue .review').filter({hasText:'Record 3 for'});
    if(await clear.locator('.unfold').isVisible())await clear.locator('.unfold').click();
    const score=book().hs;
    await page.getByText('Record 3 for Lakeside Lightning',{exact:true}).click();
    await page.waitForFunction(()=>document.querySelectorAll('#queue .review').length===1);
    assert.equal(book().hs,score+3);
    const record=page.locator('#queue .record');
    assert.equal(await record.isDisabled(),true);
    await page.locator('#queue [data-field=points] [data-value="2"]').click();
    // Someone enters a shot by hand meanwhile. Warn, keep the choices, and let staff decide.
    change({type:'shot',side:'home',playerId:null,value:2,made:true,period:book().scoring.period});
    await page.locator('#queue').getByText(/was entered by hand/).waitFor();
    assert.equal(await page.locator('#queue [data-value="2"]').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('#queue .dismiss').innerText(),/Already entered/);
    await page.locator('#queue .dismiss').click();
    await page.getByText('Nothing to check.').waitFor();
    assert.equal(book().hs,score+5);
    // Undo from the message, which outlasts a few refreshes, then record it after all.
    await page.waitForTimeout(2500);
    await page.locator('#notice button').click();
    await page.locator('#queue .review').waitFor();
    await page.locator('#queue [data-field=points] [data-value="2"]').click();
    await record.click();
    await page.getByText('Nothing to check.').waitFor();
    assert.equal(book().hs,score+7);
    await page.locator('#history').getByRole('button',{name:/^Undo Made 2-pointer/}).first().click();
    await page.locator('#queue .review').waitFor();
    assert.equal(book().hs,score+5);
    await page.locator('#queue .dismiss').click();
    await page.getByText('Nothing to check.').waitFor();

    // When the rim crossing was not confirmed, the made or missed guess is not offered as an answer.
    detect({reason:'Check rim crossing'});
    await page.getByText('Choose the result',{exact:true}).waitFor();
    assert.equal(await record.isDisabled(),true);
    await page.locator('#queue [data-field=made] [data-value=false]').click();
    await page.getByText('Record miss for Lakeside Lightning',{exact:true}).click();
    await page.getByText('Nothing to check.').waitFor();
    assert.equal(book().hs,score+5);

    // A recorded miss is not mistaken for the make that was entered by hand.
    assert.equal(await page.locator('#history > *').filter({hasText:'Missed 3-pointer'}).filter({hasText:'Possible double entry'}).count(),0);
    assert.equal(await page.locator('#history > *').filter({hasText:'Missed 3-pointer'}).count(),1);

    // Halftime: the unit pauses itself, suggests the other team and keeps the colors and scoring choice.
    const second=await open('scorer');
    await second.state('Lakeside Lightning attacks the left basket');
    assert.equal(await second.locator('[data-page=align]').isVisible(),false);
    change({type:'period',period:2});
    await page.state('Who attacks the left basket now?');
    await page.locator('[data-resume].pri').getByText('Lakeside').waitFor();
    await page.locator('[data-resume].pri').click();
    await page.state('Lakeside Lightning attacks the left basket');
    change({type:'period',period:3});
    await page.state('Who attacks the left basket now?');
    await page.look('halftime');
    await page.locator('[data-resume].pri').getByText('Summit Select').click();
    await page.state('Summit Select attacks the left basket');
    assert.equal(settings(db).mode,'review');assert.deepEqual(settings(db).colors,colors);
    // The other person's page follows, then pauses for everyone.
    await second.state('Summit Select attacks the left basket');
    await second.locator('#pause').click();
    await page.state('Who attacks the left basket now?');
    await page.reload();
    await page.state('Who attacks the left basket now?');
    await page.locator('[data-resume].pri').getByText('Summit Select').click();
    await page.state('Summit Select attacks the left basket');
    assert.equal(settings(db).mode,'review');
    // Setup edits that lost a race show the newer choice instead of overwriting it.
    await page.tab('game');
    // Setup is folded to one line while tracking.
    assert.equal(await page.locator('#start').isVisible(),false);
    await page.getByText('Left basket · Review every shot').click();
    await page.locator('#team [data-value=unknown]').click();
    await second.locator('#ft').click();
    await second.getByText('Free throws are on.').waitFor();
    await page.getByText('Free throws are on.').waitFor();
    await page.locator('#start').click();
    await page.locator('#error').getByText(/Someone else changed tracking/).waitFor();
    assert.equal(settings(db).team,'away');
    assert.equal(await page.locator('#team [data-value=away]').getAttribute('aria-pressed'),'true');
    await second.locator('#ft').click();
    await second.context().close();

    // Losses: one camera, the service, this browser, then the sign-in.
    unit.cameras[1].online=false;
    await page.getByText('Camera 2 has no signal. Shots wait for review until it returns.').waitFor();
    assert.equal(await page.locator('[name=policy][value=auto]').isDisabled(),true);
    await page.look('camera-lost');
    // Diagnostics says it in one line and points at the fix. Back returns to the game.
    await page.tab('health');
    assert.equal(await page.locator('#verdict').innerText(),'Camera 2 has no signal');
    await page.getByText('Check its cable. If it stays off, pause tracking, then restart the camera service.').waitFor();
    await page.getByRole('button',{name:'More camera service actions'}).click();
    assert.equal(await page.getByRole('menuitem',{name:/Restart camera service/}).isDisabled(),true);
    await page.keyboard.press('Escape');
    await page.look('verdict');
    await page.goBack();
    assert.equal(await page.locator('[aria-current=page]').getAttribute('data-page'),'game');
    unit.cameras[1].online=true;unit.down=true;
    await page.state('The camera service is not answering');
    await page.look('offline');
    await page.tab('align');
    await page.getByText('Waiting for the camera service.').waitFor();
    unit.down=false;
    await page.state('Summit Select attacks the left basket');
    await page.context().setOffline(true);
    await page.state('This device lost its connection');
    await page.look('disconnected');
    await page.context().setOffline(false);
    await page.state('Summit Select attacks the left basket');

    // A new mount from nothing: stop, mark each camera, check it, save, replace and delete.
    await page.more('More tracking actions','Stop tracking');await page.yes('Stop tracking');
    await page.state('Ready to track');
    assert.equal(await page.getByRole('button',{name:'More tracking actions'}).isVisible(),false,'nothing left for the More menu');
    unit.ready=unit.canPost=false;unit.active='';unit.profiles={};
    await page.state('The cameras are not ready to track');
    await page.getByText('Nothing is saved for this unit yet.').waitFor();
    const editor=page.locator('#editor');
    for(const camera of [0,1]){
      await page.locator(`#lens [data-value="${camera}"]`).click();
      assert.equal(await page.locator('#pose').isDisabled(),true);
      assert.match(await page.locator('#prompt').innerText(),/center of the rim\. 6 more/);
      for(let i=0;i<6;i++){
        if(i===2)await page.locator('#skip').click();
        await editor.click({position:{x:100+i*60,y:120+i%3*70}});
      }
      await page.locator('#pose').click();
      await page.locator('#fitInfo').getByText(/Check the left end of the free throw line. It is 11 px off/).waitFor();
      assert.equal(calls.at(-1).i,camera);
      const marks=calls.at(-1).view.marks;
      assert.equal(Object.keys(marks).length,6);
      const [last,at]=Object.entries(marks).at(-1);
      await page.locator('[data-nudge="1,0"]').click();
      await page.locator('#pose').click();
      await page.waitForFunction(()=>/Check the/.test(document.querySelector('#fitInfo').innerText));
      assert.ok(Math.abs(calls.at(-1).view.marks[last][0]-at[0]-1)<.01,'Nudge moves one pixel');
    }
    // The keyboard can mark a point too.
    await editor.focus();
    for(const key of ['ArrowRight','Shift+ArrowDown','Enter'])await page.keyboard.press(key);
    await page.getByText('All landmarks (7 marked)').waitFor();
    await page.locator('#preview').click();
    await page.getByText('Alignment calculated',{exact:true}).waitFor();
    assert.equal(await page.locator('#profileState').innerText(),'Unsaved changes');
    await page.look('calibrated');
    await page.locator('#save').click();
    await page.locator('#error').getByText(/Name the profile first/).waitFor();
    for(const name of ['North court','South court']){
      if(name==='South court')await page.getByText('Saved profiles (1)').click();
      await page.locator('#name').fill(name);
      await page.locator('#save').click();
      await page.locator(`[data-profile="${name}"]`).getByText('In use').waitFor({state:name==='South court'?'visible':'attached'});
      assert.equal(await page.locator('#profileState').innerText(),'Saved');
    }
    await page.more('More actions for North court','Delete North court');await page.yes('Delete profile');
    await page.locator('[data-profile="North court"]').waitFor({state:'detached'});
    // Ready, but not approved: posting stays unavailable and says why.
    await page.tab('game');
    await page.getByText('Not available until the calibration checks pass.').waitFor();
    assert.equal(await page.locator('[name=policy][value=auto]').isDisabled(),true);
    await page.locator('[name=policy][value=review]').check();
    await page.locator('#start').click();
    await page.state('Summit Select attacks the left basket');
    assert.deepEqual(settings(db).colors,colors);
    await page.look('restarted');
    change({type:'status',status:'final'});
    await page.state(/is not open for scoring/);
    db.exec('UPDATE sessions SET expires=0');
    await page.state('Your staff sign-in ended');
    await page.look('signed-out');
    assert.equal(await page.locator('#pause').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('Staff pages passed');
  }finally{
    await browser.close();server.close();service.close();db.close();
  }
}
main().catch(e=>{console.error(e);process.exit(1)});

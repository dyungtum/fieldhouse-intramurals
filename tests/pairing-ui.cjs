// Optional browser test of first-time setup and adding devices. Credentials are ephemeral.
// The camera service is a stand-in, so no camera is opened.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {createHash,randomUUID}=require('node:crypto');
async function main(){
  const {openDatabase}=await import('../server/accounts.mjs');
  const {makeServer}=await import('../server/main.mjs');
  const {issue}=await import('../server/pairing.mjs');
  const db=openDatabase(':memory:'),listen=s=>new Promise(resolve=>s.listen(0,'127.0.0.1',()=>resolve(s.address().port)));
  const camera=()=>({online:true,synchronized:true,fps:30,processing:0,exposure:8333,gain:2});
  const court={length:84,width:50,lane:12,ft:19,rim:5.25,height:10,arc:19.75,corner:19.75,diameter:.77};
  const lens=()=>({size:[960,720],K:[[330,0,480],[0,330,360],[0,0,1]],D:[0,0,0,0],rotation:[0,50,0],marks:{}});
  const unit={scan:{codes:[],seen:false,online:2},cameras:[camera(),camera()]};
  const service=createServer(async(req,res)=>{
    let body='';for await(const part of req)body+=part;
    if(req.url==='/calibrate'&&unit.found)return res.end(JSON.stringify(/progress/.test(body)?unit.found:{state:'working',step:'Looking through the cameras'}));
    if(req.url==='/sync')return res.end('[]');
    if(req.url==='/shown')return res.end(JSON.stringify({proofs:unit.proofs||[]}));
    if(req.url==='/scan')return res.end(JSON.stringify(unit.scan));
    res.end(JSON.stringify({ready:false,canPost:false,cameras:unit.cameras,profiles:[],marks:{},samples:[0,0],network:['wlan0'],errors:[],
      profile:{views:[lens(),lens()],court},cpu:12,memory:9,temperature:49.4,pending:0,version:'test'}));
  });
  const temp=createServer(),port=await listen(temp);await new Promise(r=>temp.close(r));
  const base='http://127.0.0.1:'+port;
  const server=makeServer(db,{PUBLIC_ORIGIN:base,VISION_PORT:await listen(service),VISION_TOKEN:randomUUID()});
  await new Promise(r=>server.listen(port,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN}),errors=[];
  const open=async(width,height,colorScheme,extra={})=>{
    const context=await browser.newContext({viewport:{width,height},colorScheme,...extra});
    context.setDefaultTimeout(30000);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.look=async name=>{
      await page.waitForTimeout(150);
      const bad=await page.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,
        small:[...document.querySelectorAll('main *,dialog *')].filter(x=>x.getClientRects().length&&!x.closest('svg,.lt')&&
          [...x.childNodes].some(t=>t.nodeType===3&&t.data.trim())&&parseFloat(getComputedStyle(x).fontSize)<13).map(x=>x.outerHTML)[0],
        short:innerWidth<700&&[...document.querySelectorAll('main :is(button,a),dialog :is(button,a)')].filter(x=>x.getClientRects().length&&!x.closest('.lt')&&x.getBoundingClientRect().height<43).map(x=>x.outerHTML)[0]}));
      assert.ok(bad.over<=1,name+' overflow '+bad.over);
      assert.equal(bad.small,undefined,name+' small text');
      assert.ok(!bad.short,name+' short target '+bad.short);
      if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/${name}-${width}-${colorScheme}.png`,fullPage:true});
    };
    return page;
  };
  const phone={isMobile:true,hasTouch:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'};
  try{
    // The first person at a new unit proves they are next to it, then makes a login.
    const owner=await open(390,844,'light',phone);
    await owner.goto(base+'/');
    await owner.getByRole('heading',{name:'We found your hoop camera'}).waitFor();
    await owner.look('0-found');
    await owner.getByRole('button',{name:'It’s for a gym or league'}).click();
    await owner.getByRole('heading',{name:'Set up your court unit'}).waitFor();
    await owner.look('1-welcome');
    const begun=owner.waitForResponse(r=>r.url().endsWith('/pair/begin'));
    await owner.getByRole('button',{name:'Get started'}).click();
    const {token}=await (await begun).json();
    await owner.getByText('Both cameras are looking').waitFor();
    await owner.look('2-show');
    unit.scan={codes:[],seen:true,online:2};
    await owner.getByText('Almost. Hold still').waitFor();
    unit.scan={codes:[token],seen:true,online:2};
    await owner.getByRole('heading',{name:'Where’s your hoop?'}).waitFor();
    assert.equal(await owner.getByLabel('Name it').inputValue(),'Driveway');
    await owner.look('3-hoop');
    await owner.getByRole('button',{name:'Gym or league'}).click();
    assert.equal(await owner.getByLabel('Name it').inputValue(),'Court 1');
    await owner.look('3-gym');
    await owner.getByRole('button',{name:'Main gym'}).click();
    await owner.getByRole('button',{name:'Next'}).click();
    // What is missing is said under its own field.
    await owner.getByLabel('Username').fill('co');
    await owner.getByRole('button',{name:'Create login'}).click();
    await owner.getByText('Use at least 3 characters.').waitFor();
    await owner.getByRole('button',{name:'Suggest one'}).click();
    assert.match(await owner.getByLabel('Password',{exact:true}).inputValue(),/^([a-z]+-){4}\d\d$/);
    await owner.look('3-login');
    await owner.getByRole('button',{name:'Back'}).click();
    assert.equal(await owner.getByLabel('Name it').inputValue(),'Main gym');
    await owner.getByRole('button',{name:'Next'}).click();
    await owner.getByLabel('Username').fill('coach');
    await owner.getByLabel('Password',{exact:true}).fill(randomUUID());
    unit.cameras[1].online=false;
    await owner.getByRole('button',{name:'Create login'}).click();
    await owner.getByText('No picture.').waitFor();
    unit.cameras[1].online=true;
    await owner.getByRole('heading',{name:'The unit works'}).waitFor();
    await owner.look('4-cameras');
    await owner.getByRole('link',{name:'Finish setup'}).click();
    await owner.getByText('2 of 5 ready').waitFor();
    await owner.look('5-devices');

    // A desk computer cannot repeat the setup, and an unknown code is refused politely.
    const desk=await open(1280,900,'dark');
    await desk.goto(base+'/pair');
    await desk.getByRole('heading',{name:'Pair this device'}).waitFor();
    await desk.getByLabel('Code').fill('zzzz1111');
    assert.equal(await desk.getByLabel('Code').inputValue(),'ZZZZ-1111');
    await desk.getByRole('button',{name:'Continue'}).click();
    await desk.getByText('That code has expired or was already used').waitFor();
    await desk.look('6-code');

    // Add device: the QR code's address signs a tablet in as a scorekeeper.
    const add=async(from,role)=>{
      if(role){
        const next=from.waitForResponse(async r=>r.url().endsWith('/pair/invite')&&(await r.json()).role===role.toLowerCase());
        await from.getByRole('button',{name:role,exact:true}).click();await next;
      }
      const shown=()=>from.locator('.digits').textContent();
      await from.waitForFunction(()=>document.querySelector('.digits')?.textContent);
      await from.waitForTimeout(200);
      return shown();
    };
    await owner.getByRole('button',{name:'Add device'}).click();
    const code=await add(owner);
    await owner.look('7-add');
    const tablet=await open(820,1180,'light',{hasTouch:true});
    await tablet.goto(base+'/pair#'+code);
    await tablet.getByRole('heading',{name:'Join Main gym'}).waitFor();
    assert.equal(new URL(tablet.url()).hash,'','the code leaves the address bar');
    await tablet.getByLabel('Device name').fill('Front table iPad');
    await tablet.look('8-join');
    await tablet.getByRole('button',{name:'Pair this device'}).click();
    await tablet.getByRole('heading',{name:'You’re in'}).waitFor();
    await tablet.look('9-in');
    await owner.getByRole('heading',{name:'Device added'}).waitFor();
    await owner.look('10-added');
    await owner.getByRole('button',{name:'Add another'}).click();
    const second=await add(owner,'Organizer');
    await desk.goto(base+'/pair#'+second);
    await desk.getByText('an organizer').waitFor();
    await desk.getByRole('button',{name:'Pair this device'}).click();
    await owner.getByRole('button',{name:'Done'}).click();
    await desk.getByRole('link',{name:'Open the court camera'}).click();
    await desk.getByRole('button',{name:'Devices',exact:true}).click();
    await desk.getByText('Front table iPad').waitFor();
    await desk.getByText('You',{exact:true}).waitFor();
    await desk.look('11-devices');
    await desk.getByRole('button',{name:'Add device'}).click();await add(desk);
    await desk.look('12-add');
    // Closing the dialog cancels the code it showed.
    const codes=()=>db.prepare('SELECT COUNT(*) n FROM pairing').get().n;
    assert.equal(codes(),1);
    await desk.keyboard.press('Escape');
    for(let i=0;i<40&&codes();i++)await desk.waitForTimeout(50);
    assert.equal(codes(),0);

    // The scorekeeper sees no device controls. Removing the tablet signs it out.
    await tablet.getByRole('link',{name:'Open the court camera'}).click();
    await tablet.getByText('The cameras are not ready to track').waitFor();
    assert.equal(await tablet.getByRole('button',{name:'Devices',exact:true}).count(),0);
    await tablet.goto(base+'/');
    await tablet.getByRole('button',{name:/Account menu/}).click();
    await tablet.getByText('Scorekeeper · Paired device').waitFor();
    await tablet.look('13-menu');
    await desk.getByRole('button',{name:'Remove Front table iPad'}).click();
    await desk.look('14-remove');
    await desk.getByRole('button',{name:'Remove',exact:true}).click();
    await desk.getByText('Front table iPad removed').waitFor();
    await tablet.goto(base+'/device');
    await tablet.getByText('Staff sign-in needed').waitFor();
    await tablet.look('15-signin');
    await tablet.getByRole('link',{name:'Sign in'}).click();
    await tablet.getByRole('link',{name:'Pair this device with a code'}).waitFor();
    await tablet.look('16-password');
    await owner.goto(base+'/');
    await owner.getByRole('button',{name:/Account menu/}).click();
    await owner.look('17-menu');
    await owner.getByRole('link',{name:/Add a phone or tablet/}).click();
    await add(owner);

    // At home the unit speaks to a family. Playing comes first and nobody is staff.
    db.exec('DELETE FROM staff; DELETE FROM devices; DELETE FROM sessions; DELETE FROM pairing; DELETE FROM unit');
    const home=await open(390,844,'light',phone);
    const key=randomUUID().replaceAll('-','');
    // A code the unit never saw falls back to showing it one.
    await home.goto(base+'/pair#wifi='+key);
    await home.getByRole('heading',{name:'We found your hoop camera'}).waitFor();
    unit.proofs=[createHash('sha256').update(key).digest('hex').slice(0,20)];
    await home.goto(base+'/');
    await home.goto(base+'/pair#wifi='+key);
    await home.getByRole('heading',{name:'Where’s your hoop?'}).waitFor();
    assert.equal(new URL(home.url()).hash,'','the key leaves the address bar');
    await home.getByRole('button',{name:'Backyard'}).click();
    await home.getByRole('button',{name:'Next'}).click();
    // The unit then finds the hoop by itself. Here it cannot, then it can.
    unit.found={state:'failed',error:'The cameras could not find the hoop.'};
    await home.getByLabel('Username').fill('sam');
    await home.getByLabel('Password',{exact:true}).fill(randomUUID());
    await home.getByRole('button',{name:'Create login'}).click();
    await home.getByRole('heading',{name:'Can’t find the hoop yet'}).waitFor();
    await home.getByRole('link',{name:'Line it up by hand'}).waitFor();
    await home.look('18-home-lost');
    unit.found={state:'done',result:{camera:1,court:{...court,height:9.5},height:'measured',lines:true,arc:false,others:['blurry'],
      draw:{rim:[[[400,300],[480,330],[560,300],[480,270],[400,300]]],stripe:[[[300,500],null,[660,500]]]}}};
    await home.getByRole('button',{name:'Try again'}).click();
    await home.getByRole('heading',{name:'Your hoop is ready'}).waitFor();
    await home.getByText('Rim at about 9 ft 6 in, 12 ft lane, free throw line.').waitFor();
    await home.getByText('Camera 1 is out of focus').waitFor();
    await home.look('18-home-ready');
    unit.found=null;
    await home.getByRole('link',{name:'More ways to play'}).click();
    await home.getByRole('heading',{name:'Quick play'}).waitFor();
    assert.deepEqual((await home.locator('#nav button').allInnerTexts()).map(t=>t.trim()),['Quick play','Games','Tournaments']);
    await home.goto(base+'/');
    await home.getByRole('heading',{name:'Quick play'}).waitFor();
    await home.getByRole('button',{name:/Account menu/}).click();
    await home.getByText('Can play and manage the hoop').waitFor();
    await home.look('19-home-menu');
    await home.getByRole('link',{name:/Add a phone or tablet/}).click();
    const family=await add(home);
    await home.look('20-home-add');
    const kid=await open(390,844,'dark',phone);
    await kid.goto(base+'/pair#'+family);
    await kid.getByRole('heading',{name:'Join Backyard'}).waitFor();
    await kid.look('21-home-join');
    await kid.getByRole('button',{name:'Pair this device'}).click();
    await kid.getByRole('link',{name:'Start playing'}).waitFor();
    await kid.look('22-home-in');
    assert.doesNotMatch(await kid.locator('main').innerText(),/scorekeeper|organizer/i);
    await home.getByRole('heading',{name:'Device added'}).waitFor();
    await home.getByRole('button',{name:'Done'}).click();
    await home.getByRole('link',{name:'Quick play'}).waitFor();
    await home.look('23-home-devices');
    assert.doesNotMatch(await home.locator('#devices').innerText(),/scorekeeper|organizer|scorer/i);
    assert.deepEqual(errors,[]);
    console.log('Pairing pages passed');
  }catch(e){
    if(process.env.SHOTS)for(const [i,c] of browser.contexts().entries())await c.pages()[0].screenshot({path:`${process.env.SHOTS}/fail-${i}.png`});
    throw e;
  }finally{await browser.close();server.close();service.close();server.closeAllConnections();service.closeAllConnections()}
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});

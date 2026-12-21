// Optional browser integration smoke test. All scores and credentials are ephemeral.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {randomUUID}=require('node:crypto');
async function main(){
  const {openDatabase,provision}=await import('../server/accounts.mjs');
  const {makeServer}=await import('../server/main.mjs');
  const {transaction,read}=await import('../server/store.mjs');
  const {ingest,assign}=await import('../server/camera.mjs');
  const db=openDatabase(':memory:');
  const password=randomUUID();
  provision(db,'director','organizer',password);
  transaction(db,d=>{
    const demo=require('../data/prototype.json').collections;
    for(const key of ['tours','teams','leagues','games','sports']){
      for(const [id,value] of Object.entries(demo[key]))d[key][id]={...value,id};
    }
  });
  const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server.address().port)));
  const service=createServer(async(req,res)=>{
    for await(const chunk of req){}
    const v={size:[960,720],K:[[330,0,480],[0,330,360],[0,0,1]],D:[0,0,0,0],rotation:[0,50,0],marks:{}};
    res.end(JSON.stringify(req.url==='/sync'?[]:{ready:true,profile:{name:'Court',views:[v,v],
      court:{width:50,length:84,lane:12,ft:19,rim:5.25}},profiles:['Court'],marks:{'Rim center':[5,25,10]},
      cameras:[],samples:[0,0],network:['wlan0'],errors:[],cpu:25,memory:10,temperature:45,latency:35,skew:7,pending:0}));
  });
  const temp=createServer();const port=await listen(temp);await new Promise(r=>temp.close(r));
  const env={PUBLIC_ORIGIN:'http://127.0.0.1:'+port,VISION_PORT:await listen(service),VISION_TOKEN:randomUUID()};
  const server=makeServer(db,env);
  const base=env.PUBLIC_ORIGIN;await new Promise(r=>server.listen(port,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{
    assert.equal((await fetch(base+'/device')).status,403);
    const game='demo-pool-second';
    const c=assign(db,{username:'director'},{game,mode:'review',team:'home',basket:'left',colors:{home:'#111111',away:'#eeeeee'}});
    ingest(db,{id:randomUUID(),epoch:c.epoch,captured:Date.now(),team:'home',jersey:'12',made:true,points:3,confidence:.91,spot:{x:30,y:10}});
    for(const [width,colorScheme] of [[390,'dark'],[1280,'light']]){
      const page=await browser.newPage({viewport:{width,height:900},colorScheme});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(5000);
      const login=await page.request.post(base+'/api/login',{headers:{origin:env.PUBLIC_ORIGIN},data:{username:'director',password}});
      assert.equal(login.status(),200);
      await page.goto(base+'/device?game='+game);
      await page.getByText('Court · Calibrated').waitFor().catch(async e=>{console.log((await page.locator('body').innerText()).slice(0,600));throw e});
      for(const id of ['live','align','health','game']){
        await page.locator('[data-page='+id+']').click();
        if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+id+width+'.png'});
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(overflow<=1,id+' overflow '+overflow);
      }
      if(width===1280){
        const score=read(db).data.games[game].hs;
        await page.getByText('Record shot',{exact:true}).click();
        await page.waitForSelector('#queue .review',{state:'detached'});
        assert.equal(read(db).data.games[game].hs,score+3);
      }
      await page.goto(base+'/?game='+game+'&section=gamecast');
      await page.locator('[data-act=gdCourt][data-id=chart]').click();
      await page.locator('#gdChartPlayer').selectOption({index:1});
      await page.locator('.court-zones b').first().waitFor();
      assert.deepEqual(errors,[]);
      console.log(width,colorScheme,'passed');
      await page.close();
    }
  }finally{
    await browser.close();server.close();service.close();db.close();
  }
}
main().catch(e=>{console.error(e);process.exit(1)});

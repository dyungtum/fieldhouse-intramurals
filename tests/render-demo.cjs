// Render the isolated synthetic walkthrough. This never connects to Fieldhouse or a camera.
// node tests/render-demo.cjs [Fieldhouse-Demo.html] [Fieldhouse-Walkthrough.mp4]
const [,,input='../Fieldhouse-Demo.html',output='../Fieldhouse-Walkthrough.mp4']=process.argv;
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
 const fps=30;
 const render=spawn(process.env.FFMPEG||'ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate',String(fps),
  '-f','image2pipe','-vcodec','mjpeg','-i','-','-c:v','libx264','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-preset','veryfast','-threads','3',
  '-crf','17','-movflags','+faststart',resolve(output)],{stdio:['pipe','ignore','inherit']});
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5,colorScheme:'dark'});
   await page.goto(pathToFileURL(resolve(input)).href);
   await page.waitForSelector('#floor svg');
   await page.addStyleTag({content:`
     .showcase .lt-nav,#transport,#quarters button,.showcase details{display:none}
     .showcase .lt-list{height:522px;overflow:hidden}
     .showcase #floor{height:434px;display:grid;align-items:center}
     .showcase #floor>svg{height:434px;width:100%}
     #plays{scrollbar-width:none}
     #box{margin-top:60px}
     #box td,#box th{padding:11px 15px}
   `});
   await page.evaluate(()=>document.fonts.ready);
   const slider=page.locator('#timeline');
   const end=Number(await slider.getAttribute('max'));
   const snap=async(n=1)=>{
     const bytes=await page.screenshot({type:'jpeg',quality:94});
     for(let i=0;i<n;i++)if(!render.stdin.write(bytes))await once(render.stdin,'drain');
   };
   const {default:demo}=await import('../src/demo-game.js');
   const scenes=[];
   let start=0;
   for(const s of demo.scenes){
     const duration=s.sample?4.8:3.55;
     scenes.push({start,stop:start+duration,hold:start+(s.sample?2.45:.78)});
     start+=duration;
   }
   for(let frame=0;frame<=Math.ceil((Number(process.env.FIELDHOUSE_SECONDS)||end)*fps);frame++){
     await slider.evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},frame/fps);
     const scene=scenes.findLast(s=>s.start<=frame/fps+.00001);
     const repeat=frame/fps>=scene.hold?Math.max(1,Math.round(scene.stop*fps)-frame):1;
     await snap(repeat);
     frame+=repeat-1;
     if(frame%400===0)console.log(frame/fps,'seconds rendered');
   }
   await page.locator('#map').evaluate(el=>el.click());
   await snap(5*fps);
   await page.evaluate(()=>{document.querySelector('.lt-grid').style.display='none';document.querySelector('#box').style.marginTop='16px'});
   await snap(7*fps);
 }finally{
   render.stdin.end();
   const [code]=await once(render,'exit');
   await browser.close();
   if(code)throw Error('Video export failed '+code);
 }
})().catch(e=>{console.error(e);process.exitCode=1})

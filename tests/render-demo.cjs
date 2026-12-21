// Render the isolated synthetic walkthrough. This never connects to Fieldhouse or a camera.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
 const fps=20;
 const render=spawn(process.env.FFMPEG||'ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate',String(fps),
  '-f','image2pipe','-vcodec','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-threads','3',
  '-crf','17','-movflags','+faststart','../Fieldhouse-Walkthrough.mp4'],{stdio:['pipe','ignore','inherit']});
 try{
   const page=await browser.newPage({viewport:{width:1280,height:800},colorScheme:'light'});
   await page.goto(pathToFileURL(resolve('../Fieldhouse-Demo.html')).href);
   await page.waitForSelector('.lt-floor');
   await page.addStyleTag({content:'.transport-row button,.transport-row select{display:none!important}#transport{padding:12px 18px} .showcase main .lt-grid{margin-block:18px}#box{margin-top:60px}.lt-box td,.lt-box th{padding:16px!important}.showcase details{display:none}.showcase main{padding-bottom:100px}'});
   await page.evaluate(()=>document.fonts.ready);
   const slider=page.locator('#timeline');
   const end=Number(await slider.getAttribute('max'));
   const snap=async(n=1)=>{
     const bytes=await page.screenshot({type:'jpeg',quality:94});
     for(let i=0;i<n;i++)if(!render.stdin.write(bytes))await once(render.stdin,'drain');
   };
   for(let frame=0;frame<=Math.ceil(end*fps);frame++){
     await slider.evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},frame/fps);
     await snap();
     if(frame%400===0)console.log(frame/fps,'seconds rendered');
   }
   await page.locator('#map').click();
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

// Run in repository root with playwright and three installed.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
   const page=await browser.newPage({viewport:{width:1920,height:1080}});
   page.on('pageerror',err=>console.error(err));
   page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
   const entry=process.env.FILM||'reels';
   await page.addInitScript(options=>{window.options=options},{group:process.env.REEL,vertical:process.env.VERTICAL==='1'});
   await page.route('**/*',async route=>{
     const url=new URL(route.request().url());
     if(url.origin!=='http://localhost')return route.abort();
     if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module" src="/tests/film/'+entry+'.mjs"></script>'});
     const f=url.pathname.slice(1);
     if(/^three\.(module|core)\.js$/.test(f))return route.fulfill({path:path.resolve(path.dirname(require.resolve('three')),f)});
     if(!/^(src|assets|tests\/film)\/[\w./-]+$/.test(f)||f.includes('..'))return route.abort();
     return route.fulfill({path:path.resolve(f)});
   });
   await page.goto('http://localhost/');
   await page.waitForFunction(()=>window.frame!==undefined,null,{timeout:10000});
   const fps=30;
   const get=(i,t)=>page.evaluate(([i,t])=>window.frame(i,t),[i,t]);
   if(!process.argv[2]){
     for(const [i,t] of await page.evaluate(()=>window.stills||[[0,0],[0,1.8],[1,3.5],[2,4],[3,5]])){
       fs.writeFileSync('../'+entry+'-'+i+'-'+t+'.jpg',Buffer.from(await get(i,t),'base64'));
     }
     return;
   }
   const proc=spawn(process.env.FFMPEG||'ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate',String(fps),
     '-f','image2pipe','-vcodec','mjpeg','-i','-','-c:v','libx264','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-preset','veryfast','-threads','5','-crf','16','-movflags','+faststart',process.argv[2]],{stdio:['pipe','ignore','inherit']});
   const exit=once(proc,'exit');
   try{
     const durations=await page.evaluate(()=>window.durations||[6,6,6,6]);
     for(const [i,d] of durations.entries()){
       for(let f=0;f<Math.round(fps*d);f++){
         const jpeg=Buffer.from(await get(i,f/fps),'base64');
         if(!proc.stdin.write(jpeg))await once(proc.stdin,'drain');
       }
       console.log('Rendered',i+1,'of',durations.length);
     }
   }finally{proc.stdin.end()}
   if((await exit)[0])throw Error('Video encoding failed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

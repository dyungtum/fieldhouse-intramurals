// A local, opt-in practice review. Footage lives outside the static site.
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {join} from 'node:path';
import {requireValue} from './store.mjs';
import {create,change} from '../src/play.js';

export const reviewId='film-review';

// Reprocessings are read-only Quick Play sessions. Never add their attempts to
// the live counter, or put the camera clips in the shared session database.
export async function practiceSession(dir,user){
  if(!dir||!user.username)return null;
  const file=join(dir,'review.json');
  const data=await readFile(file,'utf8').catch(()=>null);
  if(!data)return null;
  const {owner,shots}=JSON.parse(data);
  if(!owner||owner!==user.username||!shots?.length)return null;
  const at=(await stat(file)).mtime.toISOString();
  let s=create({id:reviewId,kind:'free',goal:0,at,by:owner});
  for(const [i,row] of shots.entries()){
    const {trace,court,basket,spot,arc,made}=row;
    s=change(s,{type:'shot',id:'throw-'+(i+1),source:'camera',at,trace,court,basket,spot,arc,made});
    const e=s.shots.at(-1);
    e.clip={number:i+1,camera:row.camera==='left'?'left':'right',end:row.end};
  }
  return {...s,review:true,ended:at};
}

export async function practiceReview(req,res,path,user,dir){
  requireValue(['GET','HEAD'].includes(req.method),'Not found.',404);
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const staff=['organizer','scorekeeper'].includes(user.role);
  if(!staff&&path==='/review'){
    res.writeHead(403,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(await readFile(new URL('../device/signin.html',import.meta.url)));
  }
  requireValue(staff);
  const manifest=await readFile(join(dir,'review.json'),'utf8').catch(()=>null);
  requireValue(manifest,'Review unavailable.',404);
  const {owner,shots}=JSON.parse(manifest);
  requireValue(owner&&owner===user.username,'Open this review on the device that started practice.');
  if(path==='/review'){
    res.writeHead(302,{Location:'/?play='+reviewId});
    return res.end();
  }
  if(path==='/review/shots'){
    res.writeHead(200,{'Content-Type':'application/json'});
    return res.end(JSON.stringify(shots));
  }
  const clip=path.match(/^\/review\/([1-9]\d*)-(left|right)\.mp4$/);
  requireValue(clip&&Number(clip[1])<=shots.length,'Not found.',404);
  const file=join(dir,clip[1]+'-'+clip[2]+'.mp4');
  const info=await stat(file).catch(()=>null);
  requireValue(info?.isFile(),'Clip unavailable.',404);
  const size=info.size,range=req.headers.range;
  let start=0,end=size-1;
  // Safari checks the first two bytes before requesting the rest of a video.
  if(range){
    const match=/^bytes=(\d+)-(\d*)$/.exec(range);
    if(match){
      start=Number(match[1]);
      if(match[2])end=Math.min(end,Number(match[2]));
    }
    if(!match||start>end){
      res.writeHead(416,{'Content-Range':'bytes */'+size});
      return res.end();
    }
    res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);
  }
  res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1});
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(file,{start,end});
  res.once('close',()=>stream.destroy());
  stream.on('error',()=>res.destroy()).pipe(res);
}

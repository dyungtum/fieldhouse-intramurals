import {createServer} from 'node:http';
import {createServer as createTLS} from 'node:https';
import {readFileSync,createReadStream} from 'node:fs';
import {bridge} from './camera.mjs';
import {readFile,stat} from 'node:fs/promises';
import {extname} from 'node:path';
import {openDatabase,session,authenticate} from './accounts.mjs';
import {requireValue,register,snapshot,transaction,update} from './store.mjs';
import {checkout,webhook} from './checkout.mjs';

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png'};
const send=(res,obj,code=200)=>{
  res.writeHead(code,{'Content-Type':'application/json'});
  res.end(JSON.stringify(obj));
};
async function body(req){
  const parts=[];
  let length=0;
  for await(const chunk of req){
    length+=chunk.length;
    requireValue(length<=2_000_000,'Request too large.',413);
    parts.push(chunk);
  }
  return Buffer.concat(parts).toString();
}
// Keep the public simulation seekable without buffering the movie on the Pi.
async function replay(req,res){
  const url=new URL('../assets/shot-replay.mp4',import.meta.url);
  const {size}=await stat(url);
  const range=req.headers.range;
  let start=0,end=size-1;
  const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
  if(range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(match?.[1]){
      start=Number(match[1]);
      if(match[2])end=Math.min(end,Number(match[2]));
    }else if(match?.[2])start=Math.max(0,size-Number(match[2]));
    else start=size;
    if(start>end){
      res.writeHead(416,{'Content-Range':'bytes */'+size});
      return res.end();
    }
    headers['Content-Range']=`bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length']=end-start+1;
  res.writeHead(range?206:200,headers);
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(url,{start,end});
  res.on('close',()=>stream.destroy());
  stream.on('error',()=>res.destroy());
  stream.pipe(res);
}
async function serve(res,path,camera){
  if(path==='/')path='/index.html';
  if(path==='/demo')path='/assets/demo.html';
  const type=types[extname(path)];
  requireValue(type&&(path==='/index.html'||/^\/(assets|src)\/[\w./-]+$/.test(path))&&!path.includes('..'),'Not found.',404);
  let file=await readFile(new URL('..'+path,import.meta.url)).catch(()=>null);
  requireValue(file,'Not found.',404);
  if(path==='/index.html')file=file.toString().replace('<head>','<head><meta name="fieldhouse-api" content="/api">'+(camera?'<meta name="fieldhouse-camera" content="/device">':''));
  res.writeHead(200,{'Content-Type':type});
  res.end(file);
}
export function makeServer(db,env){
  const origin=new URL(env.PUBLIC_ORIGIN);
  const secure=origin.protocol==='https:';
  if(origin.origin!==env.PUBLIC_ORIGIN||(!secure&&!['127.0.0.1','localhost'].includes(origin.hostname)))
    throw Error('Use an HTTPS origin without a trailing slash, or HTTP on localhost.');
  const rates=new Map();
  function throttle(req,key,limit){
    const bucket=key+req.socket.remoteAddress,time=Date.now();
    for(const [k,v] of rates)if(v.until<time)rates.delete(k);
    if(!rates.has(bucket))rates.set(bucket,{count:0,until:time+60000});
    requireValue(++rates.get(bucket).count<=limit,'Too many attempts. Retry in a minute.',429);
  }
  const camera=env.VISION_TOKEN?.length>=32?bridge(db,env):null;
  const handler=async(req,res)=>{
    try{
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Referrer-Policy','no-referrer');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:");
      const path=new URL(req.url,origin).pathname;
      if(path==='/assets/shot-replay.mp4'&&['GET','HEAD'].includes(req.method))return await replay(req,res);
      if(path==='/device'&&camera){
        requireValue(session(db,req,res,secure).role,'Sign in to Fieldhouse as staff first.');
        res.writeHead(200,{'Content-Type':types['.html']});
        return res.end(await readFile(new URL('../device/index.html',import.meta.url)));
      }
      if(!path.startsWith('/api/'))return await serve(res,path,camera);
      if(path==='/api/webhook'&&req.method==='POST'){
        await webhook(db,await body(req),req.headers['stripe-signature'],env);
        return send(res,{ok:true});
      }
      if(req.method==='GET'&&path==='/api/state'){
        const user=session(db,req,res,secure);
        const state=snapshot(db,user);
        return send(res,state);
      }
      requireValue(req.method==='POST'&&req.headers.origin===origin.origin&&req.headers['content-type']==='application/json');
      const input=JSON.parse(await body(req));
      if(path==='/api/login'){
        throttle(req,'login',10);
        requireValue(typeof input.username==='string'&&typeof input.password==='string'&&input.password.length<500&&
          authenticate(db,input.username,input.password,req),'Incorrect username or password.',401);
        session(db,req,res,secure,input.username,input.remember);
        return send(res,{ok:true});
      }
      if(path==='/api/logout'){
        session(db,req,res,secure,null);
        return send(res,{ok:true});
      }
      const user=session(db,req,res,secure);
      if(path.startsWith('/api/camera/')&&camera){
        requireValue(user.role==='organizer'||user.role==='scorekeeper');
        const result=await camera.handle(path.slice('/api/camera/'.length),user,input);
        if(Buffer.isBuffer(result)){
          res.writeHead(200,{'Content-Type':'image/jpeg'});
          return res.end(result);
        }
        return send(res,result);
      }
      if(path==='/api/update')update(db,user,input);
      else if(path==='/api/register'){
        throttle(req,'registration',30);
        transaction(db,data=>register(data,user,input));
      }else if(path==='/api/checkout'){
        throttle(req,'checkout',30);
        return send(res,await checkout(db,user,input,env));
      }else requireValue(false,'Not found.',404);
      send(res,snapshot(db,user));
    }catch(e){
      if(!e.status)console.error('Request error',e.name,e.code||'');
      send(res,{error:e.status?e.message:'Unable to process this request.'},e.status||500);
    }
  };
  const server=env.TLS_KEY?createTLS({key:readFileSync(env.TLS_KEY),cert:readFileSync(env.TLS_CERT)},handler):createServer(handler);
  if(camera)server.on('close',camera.close);
  return server;
}
if(import.meta.main){
  const server=makeServer(openDatabase(process.env.FIELDHOUSE_DB),process.env);
  server.listen(Number(process.env.PORT||3000),process.env.BIND||'127.0.0.1',()=>console.log('Fieldhouse listening on '+process.env.PUBLIC_ORIGIN));
}

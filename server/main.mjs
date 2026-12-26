import {createServer} from 'node:http';
import {createServer as createTLS} from 'node:https';
import {X509Certificate} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {bridge} from './camera.mjs';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {openDatabase,session,authenticate} from './accounts.mjs';
import {requireValue,register,snapshot,transaction,update} from './store.mjs';
import {access,add,addable,addLogin,check,claimed,finish,fresh,issue,leave,presence,rename,unitName,unitPlace,unpair} from './pairing.mjs';
import {checkout,webhook} from './checkout.mjs';
import {practiceReview,practiceSession,reviewId} from './practice-review.mjs';

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png'};
const send=(res,obj,code=200)=>{
  res.writeHead(code,{'Content-Type':'application/json'});
  res.end(JSON.stringify(obj));
};
async function body(req,limit=2_000_000){
  const parts=[];
  // Refuse a declared oversize body before reading it, so the sender gets the message
  // instead of a dropped connection.
  requireValue(!(req.headers['content-length']>limit),'Request too large.',413);
  let length=0;
  for await(const chunk of req){
    length+=chunk.length;
    requireValue(length<=limit,'Request too large.',413);
    parts.push(chunk);
  }
  return Buffer.concat(parts).toString();
}
async function serve(res,path,camera,place){
  if(path==='/')path='/index.html';
  if(path==='/demo')path='/assets/demo.html';
  const type=types[extname(path)];
  requireValue(type&&(path==='/index.html'||/^\/(assets|src)\/[\w./-]+$/.test(path))&&!path.includes('..'),'Not found.',404);
  let file=await readFile(new URL('..'+path,import.meta.url)).catch(()=>null);
  requireValue(file,'Not found.',404);
  if(path==='/index.html')file=file.toString().replace('<head>','<head><meta name="fieldhouse-api" content="/api">'+(camera?`<meta name="fieldhouse-camera" content="/device"><meta name="fieldhouse-place" content="${place}">`:''));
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
  const nearby=presence(db,camera),since=Date.now();
  const open=req=>!!camera&&addable(db,req.socket.remoteAddress,since,!!(req.headers.forwarded||req.headers['x-forwarded-for']));
  const certificate=env.TLS_CERT?new X509Certificate(readFileSync(env.TLS_CERT)).fingerprint256:null;
  const handler=async(req,res)=>{
    try{
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Referrer-Policy','no-referrer');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:");
      requireValue(URL.canParse(req.url,origin),'Not found.',404);
      const path=new URL(req.url,origin).pathname;
      if(camera&&env.FIELDHOUSE_REVIEW_DIR&&(path==='/review'||path.startsWith('/review/'))){
        const user=session(db,req,res,secure);
        return await practiceReview(req,res,path,user,env.FIELDHOUSE_REVIEW_DIR);
      }
      if(path==='/device'&&camera){
        const staff=session(db,req,res,secure).role;
        res.writeHead(staff?200:403,{'Content-Type':types['.html']});
        const page=(await readFile(new URL(staff?'../device/index.html':'../device/signin.html',import.meta.url))).toString();
        return res.end(unitPlace(db)==='home'?page.replace('href="/">Game day<','href="/?play=1">Quick play<'):page);
      }
      if(path==='/pair'){
        res.writeHead(200,{'Content-Type':types['.html']});
        return res.end(await readFile(new URL('../device/pair.html',import.meta.url)));
      }
      // A new court unit opens on its setup page. Nothing else works until someone owns it.
      if(path==='/'&&camera&&fresh(db)){
        res.writeHead(302,{Location:'/pair'});
        return res.end();
      }
      if(!path.startsWith('/api/'))return await serve(res,path,camera,unitPlace(db));
      if(path==='/api/webhook'&&req.method==='POST'){
        await webhook(db,await body(req),req.headers['stripe-signature'],env);
        return send(res,{ok:true});
      }
      if(req.method==='GET'&&path==='/api/state'){
        const user=session(db,req,res,secure);
        const state=snapshot(db,user);
        return send(res,state);
      }
      if(req.method==='GET'&&path==='/api/unit')
        return send(res,{name:unitName(db),place:unitPlace(db),claimed:claimed(db),fresh:!!camera&&fresh(db),open:open(req),cameras:!!camera});
      requireValue(req.method==='POST'&&req.headers.origin===origin.origin&&req.headers['content-type']==='application/json');
      const quick=path.startsWith('/api/play/'),onUnit=quick||path.startsWith('/api/camera/');
      let input;
      const text=await body(req,onUnit?200_000:undefined);
      try{input=JSON.parse(text)}catch{}
      requireValue(input&&typeof input==='object'&&!Array.isArray(input),'Check the request and try again.',400);
      if(path==='/api/login'){
        throttle(req,'login',10);
        requireValue(typeof input.username==='string'&&typeof input.password==='string'&&input.password.length<500&&
          authenticate(db,input.username,input.password,req),'Incorrect username or password.',401);
        session(db,req,res,secure,input.username,input.remember);
        return send(res,{ok:true});
      }
      if(path==='/api/logout'){
        leave(db,session(db,req,res,secure).username);
        session(db,req,res,secure,null);
        return send(res,{ok:true});
      }
      const user=session(db,req,res,secure);
      if(path.startsWith('/api/pair/')){
        const action=path.slice('/api/pair/'.length);
        if(action==='begin'){
          throttle(req,'claim',20);
          return send(res,nearby.begin(user.owner,req.socket.remoteAddress));
        }
        if(action==='wifi'){
          throttle(req,'claim',20);
          return send(res,await nearby.wifi(input.key));
        }
        if(action==='look'){
          throttle(req,'look',150);
          return send(res,await nearby.look(user.owner));
        }
        if(action==='add'){
          throttle(req,'claim',20);
          requireValue(open(req),claimed(db)?'Someone already added this hoop. Ask them to add your phone.':
            'Unplug the unit, plug it back in, then try again on the same Wi-Fi.',409);
          const {username,unit}=add(db,input);
          leave(db,user.username);
          session(db,req,res,secure,username,true);
          return send(res,{unit});
        }
        if(action==='check'||action==='finish'){
          throttle(req,'pair',10);
          if(action==='check')return send(res,check(db,input.code));
          const paired=finish(db,input);
          // Pairing again replaces what this browser was before.
          leave(db,user.username);
          session(db,req,res,secure,paired.username,true);
          return send(res,{kind:paired.kind,role:paired.role});
        }
        requireValue(user.role==='organizer','Only an organizer can add or remove devices.');
        if(action==='list')return send(res,{...access(db,user),origin:env.PUBLIC_ORIGIN,certificate});
        if(action==='invite')return send(res,issue(db,{kind:'device',role:input.role,by:user.username}));
        if(action==='cancel')db.prepare('DELETE FROM pairing WHERE maker=?').run(user.username);
        else if(action==='rename')rename(db,input.name);
        else if(action==='login'){throttle(req,'login',10);addLogin(db,input)}
        else if(action==='remove')unpair(db,user,input.username);
        else requireValue(false,'Not found.',404);
        return send(res,access(db,user));
      }
      if(onUnit&&camera){
        requireValue(user.role==='organizer'||user.role==='scorekeeper','Sign in as staff to use the camera unit.',401);
        if(quick){
          const action=path.slice('/api/play/'.length);
          if(input.id===reviewId||action==='list'){
            // A missing or damaged film must never block a new scoring session.
            const review=await practiceSession(env.FIELDHOUSE_REVIEW_DIR,user).catch(()=>null);
            if(action==='list'){
              const result=await camera.play(action,user,input);
              if(review){
                result.sessions.unshift({...review,shots:review.shots.map(({id,by,made,value,source})=>({id,by,made,value,source}))});
              }
              return send(res,result);
            }
            requireValue(review,'This review is unavailable.',404);
            if(action==='get')return send(res,{camera:false,session:review});
            if(action==='replay')return send(res,{shots:review.shots});
            requireValue(false,'This review is read-only.',409);
          }
          return send(res,await camera.play(action,user,input));
        }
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

import {createHmac,randomInt,timingSafeEqual} from 'node:crypto';
import {serviceFee,ticketAlphabet} from '../src/tickets.js';
import {requireValue,emailField,textField,today,now,pending,transaction,read} from './store.mjs';

const cents=n=>Math.round(n*100);
const code=()=>Array.from({length:2},()=>Array.from({length:4},()=>ticketAlphabet[randomInt(ticketAlphabet.length)]).join('')).join('-');
const current=(db,id)=>db.prepare('SELECT * FROM orders WHERE id=?').get(id);
const status=(db,id,value)=>db.prepare('UPDATE orders SET status=? WHERE id=?').run(value,id);
function fulfill(data,o){
  if(o.team){
    const team=data.teams[o.team];
    requireValue(team&&team.tour===o.tour,'Registration unavailable.',409);
    team.payments??=[];
    team.payments.push({method:'card',amount:o.total/100,note:o.id,at:now()});
    team.paid='card';team.paidAt=now();team.amount=team.entryFee;
    return;
  }
  const used=new Set(Object.values(data.tix).map(t=>t.code));
  for(let i=0;i<o.quantity;i++){
    const id=crypto.randomUUID();
    let value=code();
    while(used.has(value))value=code();
    used.add(value);
    data.tix[id]={id,tour:o.tour,order:o.id,code:value,holder:o.name,buyer:o.owner,
      price:o.price/100,fee:o.fee/100,status:'valid',created:now()};
  }
}

function reserve(db,user,request,env){
  return transaction(db,data=>{
    requireValue(!user.role);
    const t=data.tours[request.tour],holds=pending(db);
    requireValue(t&&!t.archive&&t.status!=='complete'&&t.end>=today(),'Event unavailable.',409);
    const o={id:crypto.randomUUID(),tour:t.id,title:t.name,owner:user.owner,quantity:1,fee:0};
    if(request.team){
      const team=data.teams[request.team];
      requireValue(team&&team.tour===t.id&&team.coach===o.owner);
      requireValue(!holds.some(h=>h.team===team.id),'An entry checkout is already open. Finish that checkout or wait for it to expire.',409);
      o.team=team.id;o.email=emailField(team.email);
      o.price=cents(team.entryFee)-(team.payments||[]).reduce((sum,p)=>sum+cents(p.amount),0);
      requireValue(o.price>0&&!team.paid,'No remaining balance.',409);
    }else{
      o.email=emailField(request.email);o.name=textField(request.name);
      o.quantity=request.quantity;
      requireValue(Number.isInteger(o.quantity)&&o.quantity>0&&o.quantity<=10,'Choose 1 to 10 tickets.',400);
      const sold=Object.values(data.tix).filter(ticket=>ticket.tour===t.id).length;
      const held=holds.filter(h=>!h.team&&h.tour===t.id).reduce((s,h)=>s+h.quantity,0);
      requireValue(t.tix?.on&&(!+t.tix.cap||sold+held+o.quantity<=+t.tix.cap),'Not enough tickets available.',409);
      o.price=cents(t.tix.price);o.fee=cents(serviceFee(+t.tix.price));
    }
    requireValue(o.price===cents(request.price)&&o.price>=0,'The price changed. Review the new amount.',409);
    o.total=(o.price+o.fee)*o.quantity;
    requireValue(!o.total||(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_DESTINATION),'Online checkout is not connected yet.',503);
    db.prepare('INSERT INTO orders VALUES (?,?,?,?)').run(o.id,o.total?'pending':'paid',Date.now(),JSON.stringify(o));
    if(!o.total)fulfill(data,o);
    return o;
  });
}
export async function checkout(db,user,request,env,send=fetch){
  const o=reserve(db,user,request,env);
  if(!o.total){
    await emailTickets(db,o,env,send).catch(()=>console.error('Ticket email failed for order',o.id));
    return {order:o.id};
  }
  const back=env.PUBLIC_ORIGIN+'/?event='+encodeURIComponent(o.tour)+'&tab='+(o.team?'teams':'mytix');
  const params=new URLSearchParams({
    mode:'payment','payment_method_types[0]':'card',customer_email:o.email,client_reference_id:o.id,
    'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':o.price+o.fee,
    'line_items[0][price_data][product_data][name]':o.title+(o.team?' entry':' admission including service fee'),
    'line_items[0][quantity]':o.quantity,'metadata[fieldhouse_order]':o.id,
    'payment_intent_data[transfer_data][destination]':env.STRIPE_DESTINATION,
    success_url:back+'&order='+o.id,cancel_url:back+'&cancelled=1',
    expires_at:Math.floor(Date.now()/1000)+1860,
  });
  if(o.fee)params.set('payment_intent_data[application_fee_amount]',o.fee*o.quantity);
  // A network interruption may occur after Stripe accepts the request.
  // Keep the hold in that case. Only a verified expiration releases it.
  const res=await send('https://api.stripe.com/v1/checkout/sessions',{method:'POST',body:params,
    headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Idempotency-Key':o.id},signal:AbortSignal.timeout(15000)});
  if(!res.ok){
    if(res.status>=400&&res.status<500)status(db,o.id,'failed');
    requireValue(false,'Unable to start checkout.',502);
  }
  const result=await res.json();
  requireValue(result.url?.startsWith('https://checkout.stripe.com/'),'Unexpected checkout destination.',502);
  return {url:result.url};
}

export async function emailTickets(db,o,env,send=fetch){
  if(o.team||!env.RESEND_API_KEY||!env.TICKET_FROM)return;
  const codes=Object.values(read(db).data.tix).filter(t=>t.order===o.id).map(t=>t.code);
  const res=await send('https://api.resend.com/emails',{method:'POST',headers:{
    Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':o.id},
    body:JSON.stringify({from:env.TICKET_FROM,to:[o.email],subject:'Your Fieldhouse tickets',
      text:o.title+'\nShow these codes at the door. Each admits one person.\n\n'+codes.join('\n')}),
    signal:AbortSignal.timeout(10000)});
  requireValue(res.ok,'Delivery failed.',502);
}
export async function webhook(db,raw,header,env,send=fetch){
  const parts=(header||'').split(','),timestamp=parts.find(p=>p.startsWith('t='))?.slice(2);
  requireValue(env.STRIPE_WEBHOOK_SECRET&&Math.abs(Date.now()/1000-Number(timestamp))<=300);
  const signature=createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(timestamp+'.'+raw).digest();
  requireValue(parts.some(p=>/^v1=[0-9a-f]{64}$/.test(p)&&timingSafeEqual(signature,Buffer.from(p.slice(3),'hex'))));
  const event=JSON.parse(raw),session=event.data.object;
  if(!['checkout.session.completed','checkout.session.expired'].includes(event.type))return;
  const id=session.metadata?.fieldhouse_order;
  if(!id)return;
  const row=current(db,id);
  requireValue(row&&session.client_reference_id===id);
  const o=JSON.parse(row.data);
  if(event.type==='checkout.session.expired'){
    if(row.status==='pending')status(db,id,'expired');
    return;
  }
  requireValue(session.payment_status==='paid'&&session.currency==='usd'&&session.amount_total===o.total);
  transaction(db,data=>{
    const state=current(db,id).status;
    if(state==='paid')return;
    requireValue(state==='pending');
    fulfill(data,o);
    status(db,id,'paid');
  });
  await emailTickets(db,o,env,send);
}

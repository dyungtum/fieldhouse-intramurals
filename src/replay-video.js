// Shared compositor for Gamecast, the standalone demo and silent video exports.
// Live playback draws the picture and its callouts. Exports add the broadcast graphics.
import {createScene} from './replay-scene.js';
import {crest} from './identity.js';

const cap=s=>s[0].toUpperCase()+s.slice(1);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>1-(1-clamp(v))**3;
const SLANT=.24;
const shotName={1:'free throw',2:'2-pointer',3:'3-pointer'};
export const resultText=p=>(p.made?'Made ':'Missed ')+shotName[p.value];

function palette(){
  const styles=getComputedStyle(document.documentElement);
  const read=(key,fallback)=>styles.getPropertyValue('--'+key).match(/#[\da-f]{6}/i)?.[0]||fallback;
  return {home:read('home','#2262e9'),away:read('away','#db334d'),brand:read('brand','#ff6035'),
    navy:read('stadium','#0c1628'),silver:read('on-stadium','#c1ccde')};
}
const art=new Map();
function artwork(id,name){
  const src=crest(id,name).match(/src="([^"]+)"/)?.[1];
  if(!src)return null;
  if(!art.has(src)){
    const image=new Image();
    image.src=src;image.ready=image.decode().catch(()=>{});
    art.set(src,image);
  }
  return art.get(src);
}

export function video(output,{simulation=false}={}){
  const ctx=output.getContext('2d',{alpha:false}),gl=document.createElement('canvas');
  const model=createScene(gl),tone=palette();
  let item,marks;
  const font=(size,face)=>`${face==='text'?600:700} ${size}px "${face==='text'?'Inter':'Barlow Condensed'}"`;
  function text(str,x,y,size,{face='title',fill='#fff',align='left',max}={}){
    ctx.font=font(size,face);ctx.fillStyle=fill;ctx.textAlign=align;ctx.textBaseline='alphabetic';
    if(max){
      const width=ctx.measureText(str).width;
      if(width>max)ctx.font=font(Math.max(size*.62,size*max/width),face);
      ctx.fillText(str,x,y,max);
    }else ctx.fillText(str,x,y);
  }
  const measure=(str,size,face='title')=>{ctx.font=font(size,face);return ctx.measureText(str).width};
  // The bars in the Fieldhouse mark lean forward. Every plate shares that slant.
  function plate(x,y,w,h,fill,{left=true,right=true}={}){
    const s=h*SLANT;
    ctx.fillStyle=fill;ctx.beginPath();
    ctx.moveTo(x+(left?s:0),y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-(right?s:0),y+h);ctx.lineTo(x,y+h);ctx.fill();
  }
  function logo(x,y,h,fill=tone.brand){
    const k=h/36;
    ctx.fillStyle=fill;
    for(const bar of [[10,1,44,1,37,9,8,9],[7,13,34,13,27,21,5,21],[4,25,16,25,12,25,0,36]]){
      ctx.beginPath();
      for(let i=0;i<bar.length;i+=2)ctx.lineTo(x+bar[i]*k,y+bar[i+1]*k);
      ctx.fill();
    }
  }
  function badge(side,x,y,size){
    const image=marks?.[side];
    if(image?.naturalWidth){ctx.drawImage(image,x,y,size,size);return}
    ctx.fillStyle=tone[side];ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2,0,Math.PI*2);ctx.fill();
    text((item.teams?.[side]||'').match(/\b\w/g)?.slice(0,2).join('').toUpperCase()||'',x+size/2,y+size*.68,size*.5,{align:'center'});
  }

  // A pointer to the estimated sector and a plain statement when the ball was not seen.
  function callouts(t,view,box,u,graphics){
    const {track,timing}=item,ms=timing.sample(t);
    if(track.sector&&view!=='wide'&&ms>=track.focus-.01&&t>=timing.impact){
      const at=model.project('contact');
      if(!at)return;
      const show=ease((t-timing.impact-60)/260),x=at.x*box.w,y=at.y*box.h;
      const title=cap(track.sector)+' rim',size=30*u,small=14*u,pad=14*u;
      const w=Math.max(measure(title,size),measure('Estimated contact',small,'text'))+pad*2+10*u,h=62*u;
      const lead=Math.min(box.w*.16,96*u),dir=track.sector==='left'||(track.sector==='back'&&view==='rim')?-1:1;
      const px=clamp(x+dir*lead+(dir<0?-w:0),box.left,box.w-box.right-w);
      const py=clamp(y+(track.sector==='front'?46:-104)*u,box.top,box.h-box.bottom-h);
      ctx.save();ctx.globalAlpha=show;
      ctx.strokeStyle='#fff';ctx.lineWidth=2*u;ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(x+(px+(dir>0?0:w)-x)*show,y+(py+h/2-y)*show);ctx.stroke();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,5*u,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=tone.brand;ctx.beginPath();ctx.arc(x,y,3*u,0,Math.PI*2);ctx.fill();
      plate(px,py,w,h,tone.navy);
      text(title,px+w/2,py+31*u,size,{align:'center'});
      text('Estimated contact',px+w/2,py+51*u,small,{face:'text',fill:tone.silver,align:'center'});
      ctx.restore();
    }else if(!track.at(ms)){
      const label='Ball out of view',size=16*u,w=measure(label,size,'text')+44*u,h=38*u;
      const x=(box.w+box.left-box.right-w)/2,y=box.h-box.bottom-h-10*u;
      plate(x,y,w,h,tone.navy);
      text(label,x+w/2,y+25*u,size,{face:'text',align:'center'});
    }else if(!graphics&&view==='wide'&&track.distance!=null&&item.play.value!==1){
      const at=model.project('spot'),show=ease((t-120)/300);
      if(!at||at.x<0||at.x>1||at.y>1)return;
      const label=track.distance.toFixed(1)+' ft',size=24*u;
      ctx.save();ctx.globalAlpha=show;
      const w=measure(label,size)+28*u,h=34*u;
      const x=clamp(at.x*box.w+44*u,box.left,box.w-box.right-w),y=clamp(at.y*box.h-h/2,box.top,box.h-box.bottom-h);
      plate(x,y,w,h,tone.navy);
      text(label,x+w/2,y+25*u,size,{align:'center'});
      ctx.restore();
    }
  }

  function brandTag(x,y,k){
    const tag=simulation?'Simulation':'3D reconstruction';
    const w=64*k+measure('FIELDHOUSE',38*k)+18*k,extra=measure(tag,20*k,'text')+44*k;
    plate(x,y,w+10*k,54*k,tone.navy,{left:false});
    plate(x+w,y,extra,54*k,simulation?'#fff':'#1d2c48');
    logo(x+14*k,y+15*k,24*k);
    text('FIELDHOUSE',x+54*k,y+41*k,38*k);
    text(tag,x+w+(extra)/2,y+34*k,20*k,{face:'text',align:'center',fill:simulation?tone.navy:'#fff'});
  }
  const before=()=>{
    const p=item.play,score={...item.tally};
    if(p.made)score[p.side]-=p.value;
    return score;
  };
  // Score, then period. The scoring side counts up once the ball is through.
  function scorebug(x,y,w,h,t){
    const settled=t>=item.timing.impact+(item.play.made?500:0),score=settled?item.tally:before();
    const pop=item.play.made?1-clamp((t-item.timing.impact-500)/420):0;
    const clockWidth=h*1.12,row=h/2;
    plate(x,y,w,h,tone.navy,{right:false});
    ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(x+h*SLANT*.5+6,y+row-1,w-clockWidth-h*SLANT*.5-6,2);
    ['home','away'].forEach((side,i)=>{
      const top=y+i*row,inset=h*SLANT*(1-i*.5);
      if(settled&&pop&&item.play.side===side){
        ctx.globalAlpha=clamp(pop*1.6);
        plate(x+w-clockWidth-row*1.35,top,row*1.35,row,tone[side],{right:false});ctx.globalAlpha=1;
      }
      badge(side,x+inset+16,top+row*.18,row*.64);
      text(item.teams[side].toUpperCase(),x+inset+row*.64+30,top+row*.72,row*.56,{max:w-clockWidth-row*2.4-inset-30});
      text(String(score[side]),x+w-clockWidth-row*.62,top+row*.79,row*.8,{align:'center'});
    });
    ctx.fillStyle='#1d2c48';ctx.fillRect(x+w-clockWidth,y,clockWidth,h);
    text(item.period,x+w-clockWidth/2,y+(item.clock?h*.44:h*.62),h*.36,{align:'center'});
    if(item.clock)text(item.clock,x+w-clockWidth/2,y+h*.8,h*.29,{align:'center',fill:tone.silver});
  }
  function lowerThird(x,y,w,h,t){
    const p=item.play,color=tone[p.side],known=p.jersey!=null&&p.jersey!=='',lead=known?h*1.3:h*.34;
    const show=ease((t-60)/360),out=t>=item.timing.impact+(p.made?500:120);
    ctx.save();ctx.beginPath();ctx.rect(x-4,y-4,(w+8)*show,h+8);ctx.clip();
    plate(x+lead-h*SLANT,y,w-lead+h*SLANT,h,tone.navy);
    plate(x,y,lead,h,color);
    if(known)text(String(p.jersey),x+lead/2,y+h*.76,h*.74,{align:'center',max:lead*.7});
    const tx=x+lead+h*.2,room=w-lead-h*.62;
    text((p.playerName||item.team).toUpperCase(),tx+h*.06,y+h*.5,h*.5,{max:room});
    const detail=out?resultText(p):'Shot'+(item.track.distance!=null&&p.value!==1?' from '+item.track.distance.toFixed(1)+' ft':p.value===1?' at the line':'');
    const size=h*.24;
    let dx=tx;
    if(out){
      const w2=measure(detail,size,'text')+size*1.6;
      plate(dx-size*.2,y+h*.6,w2,size*1.42,p.made?'#fff':'#2a3b5c');
      text(detail,dx-size*.2+w2/2,y+h*.6+size*1.07,size,{face:'text',align:'center',fill:p.made?tone.navy:'#fff'});
      dx+=w2+size*.4;
    }else{text(detail,dx,y+h*.6+size*1.07,size,{face:'text',fill:tone.silver});dx+=measure(detail,size,'text')+size}
    const note=out&&(item.track.sector?'Estimated: '+item.track.sector+' rim':!item.track.rimVisible?'Track ends before the rim':'');
    if(note&&dx+measure(note,size,'text')<x+w-h*.4)text(note,dx,y+h*.6+size*1.07,size,{face:'text',fill:tone.silver});
    ctx.restore();
  }
  // Three leaning bars cross the frame between clips. Covered at .5, clear at 0 and 1.
  function wipe(p,w,h){
    const s=h*SLANT,span=w+s*2+w*.5,x=w+s-(span+w)*p;
    plate(x,0,span*.72,h,tone.brand);
    plate(x+w*.07,0,span*.72,h,tone.navy);
    plate(x+span*.72+w*.02,0,w*.05,h,tone.brand);
    if(p>.2&&p<.8)logo(x+w*.07+span*.36-h*.09,h*.41,h*.18);
  }
  function card(t,title,w,h){
    const {detail='',number,side,note}=title,tall=h>w;
    const k=tall?w/900:h/900,x=tall?70*k:110*k,y=h*(tall?.42:.46),show=ease(t/520);
    ctx.fillStyle=tone.navy;ctx.globalAlpha=.8;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
    const color=tone[side]||tone.brand,s=h*SLANT;
    for(const [offset,width,fill] of [[.74,.12,color],[.89,.05,'#fff'],[.965,.2,color]]){
      ctx.globalAlpha=fill==='#fff'?.95:1;
      if(tall)plate(w*(offset-.52+(1-show)*.9),h*.7,w*width*2.1,h*.3,fill);
      else plate(w*(offset+(1-show)*.5)-s*.35,0,w*width,h,fill);
    }
    ctx.globalAlpha=show;
    logo(x,y-(tall?330:250)*k,60*k);
    text('FIELDHOUSE',x+88*k,y-(tall?281:201)*k,58*k);
    if(simulation){
      const at=x+(88+20)*k+measure('FIELDHOUSE',58*k),w2=measure('Simulation',24*k,'text')+40*k;
      plate(at,y-(tall?325:245)*k,w2,46*k,'#fff');
      text('Simulation',at+w2/2,y-(tall?293:213)*k,24*k,{face:'text',align:'center',fill:tone.navy});
    }
    const size=(tall?150:158)*k,room=w*(tall?.66:.56),words=title.name.toUpperCase().split(' ');
    const lines=[];
    for(const word of words){
      const next=lines.length?lines.at(-1)+' '+word:word;
      if(lines.length&&measure(next,size)<=room)lines[lines.length-1]=next;else lines.push(word);
    }
    let top=y;
    if(number!=null&&number!==''){text('#'+number,x-4*k,top,size,{fill:color==='#fff'?'#fff':tone.silver});top+=size*.92}
    for(const line of lines.slice(0,3)){text(line,x-4*k,top,size,{max:room});top+=size*.92}
    text(detail,x,top-size*.28,(tall?34:32)*k,{face:'text',fill:'#fff',max:w*.62});
    if(note)text(note,x,top-size*.28+52*k,(tall?30:26)*k,{face:'text',fill:tone.silver,max:w*.62});
    ctx.globalAlpha=1;
  }

  // t is time inside the clip. A title turns the clip into the reel's opening card.
  function draw(t,{view='auto',graphics=true,notes=true,unit=1,orbit,title,enter=null,leave=null}={}){
    const {timing}=item,W=output.width,H=output.height,ms=title?item.track.start+(item.track.focus-item.track.start)*.8:timing.sample(t);
    const angle=title?'wide':view==='auto'?timing.camera(t):view;
    const tall=H>W,k=graphics?(tall?W/900:H/900):unit;
    const safe=!graphics?{top:18*unit/H,bottom:18*unit/H,left:18*unit/W,right:18*unit/W}:
      tall?{top:.17,bottom:.23,left:.05,right:.05}:{top:.12,bottom:.23,left:.05,right:.05};
    model.paint({ms,view:angle,aspect:W/H,size:W,orbit,safe,since:Math.max(0,t-timing.impact)});
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
    ctx.drawImage(gl,0,0,W,H);
    if(title)card(t,title,W,H);
    else{
      if(notes)callouts(t,angle,{w:W,h:H,top:safe.top*H,bottom:safe.bottom*H,left:safe.left*W,right:safe.right*W},graphics?k*(tall?1.5:1.35):unit,graphics);
      if(graphics){
        if(tall){
          brandTag(0,112*k,1.12*k);
          scorebug(44*k,H-236*k,W-88*k,116*k,t);
          lowerThird(44*k,H-382*k,W-88*k,126*k,t);
        }else{
          brandTag(0,44*k,k);
          lowerThird(48*k,H-164*k,860*k,116*k,t);
          scorebug(W-(48+560)*k,H-164*k,560*k,116*k,t);
        }
      }
    }
    if(enter!==null&&enter<260)wipe(.5+.5*enter/260,W,H);
    else if(leave!==null&&leave<260)wipe(.5-.5*leave/260,W,H);
  }
  return {
    load(next){
      if(item===next)return;
      item=next;
      marks={home:artwork(next.ids?.home,next.teams?.home),away:artwork(next.ids?.away,next.teams?.away)};
      model.load(next.track,{color:tone[next.play.side],brand:tone.brand,jersey:next.play.jersey});
    },
    ready:()=>Promise.all([marks?.home?.ready,marks?.away?.ready]),
    draw,dispose:()=>model.dispose()
  };
}

// A poster frame for the Gamecast card. One renderer is kept briefly, then released.
let studio,idle;
export async function still(item){
  if(!item?.track)return null;
  await document.fonts.ready;
  if(!studio){
    const canvas=document.createElement('canvas');
    canvas.width=960;canvas.height=540;
    studio={canvas,shot:video(canvas)};
  }
  clearTimeout(idle);
  idle=setTimeout(()=>{studio?.shot.dispose();studio=null},8000);
  const {canvas,shot}=studio,{track,timing}=item;
  shot.load(item);
  // The ball at the rim, or the last place it was seen.
  let t=track.rimVisible?timing.impact:timing.duration;
  while(t>0&&!track.at(timing.sample(t)))t-=40;
  shot.draw(t,{graphics:false,notes:false,view:track.rimVisible?'rim':'wide'});
  const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.86));
  return blob&&URL.createObjectURL(blob);
}

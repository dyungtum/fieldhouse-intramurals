// Shared compositor for Gamecast, the standalone demo and silent video exports.
import {createScene} from './replay-scene.js';

const sectors=['front','right','back','left'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
export function video(output,simulation=false){
  const ctx=output.getContext('2d',{alpha:false}), gl=document.createElement('canvas');
  const model=createScene(gl);
  const styles=getComputedStyle(document.documentElement);
  const color=key=>styles.getPropertyValue('--'+key).trim();
  const navy=color('stadium'),accent=color('brand'),silver=color('on-stadium');
  let item;
  function label(str,x,y,size,face='Inter',fill='white',align='left',max=1200){
    ctx.fillStyle=fill;ctx.textAlign=align;
    ctx.font=(face==='Inter'?600:700)+' '+size+'px "'+face+'"';
    ctx.fillText(str,x,y,max);
  }
  function block(x,y,w,h,fill){
    ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
  }
  function arc(x,y,r,stroke,width,start=0,end=Math.PI*2){
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke();
  }
  function draw(ms,angle='auto'){
    const {track:t,play:p}=item;
    const close=angle==='rim'||angle==='top'||(angle==='auto'&&t.rimVisible&&ms>=t.focus-158);
    const gap=!t.at(ms);
    const contact=t.sector&&ms>=t.focus-.01;
    const wide=output.width/output.height>1;
    const w=wide?1600:900,h=wide?900:1600,band=wide?154:276;
    const top=wide?0:135;
    model.paint(ms,angle,w/(h-band-top),output.width);
    ctx.save();ctx.scale(output.width/w,output.height/h);
    block(0,0,w,h,navy);
    ctx.drawImage(gl,0,top,w,h-band-top);
    // Score and attribution are part of the frame, including in local exports.
    const tag=item.period+(item.clock?'   '+item.clock:'');
    if(wide){
      block(34,32,simulation?439:408,62,navy);block(34,32,6,62,accent);
      label('FIELDHOUSE',55,77,42,'Barlow Condensed','white','left',205);
      label(simulation?'SIMULATION':'3D REPLAY',282,75,24,'Inter',silver);
    }else{
      label('FIELDHOUSE',32,89,64,'Barlow Condensed');
      label(simulation?'SIMULATION':'3D REPLAY',862,83,32,'Inter',silver,'right');
    }
    const angleLabel=gap?'TRACKING GAP':angle==='top'?'OVERHEAD':close?'RIM VIEW':'SIDELINE';
    const tagX=w-282;
    block(tagX,top+32,250,62,navy);
    label(angleLabel,tagX+125,top+73,25,'Inter','white','center');
    if(contact&&close){
      const a=Math.PI/2-sectors.indexOf(t.sector)*Math.PI/2;
      const x=tagX+125,y=top+217;
      block(tagX,y-112,250,267,navy);
      block(x-72,y-85,144,6,silver);block(x-3,y-80,6,23,silver);
      arc(x,y,58,silver,6);arc(x,y,58,accent,15,a-Math.PI/6,a+Math.PI/6);
      label(cap(t.sector)+' rim',x,y+111,37,'Barlow Condensed','white','center');
      label('Estimated',x,y+141,22,'Inter',silver,'center');
    }
    const y=h-band;
    const team=p.side==='home'?'#2262E9':'#DB334D';
    block(0,y,w,band,navy);block(0,y,12,band,team);
    const result=(p.made?'Made ':'Missed ')+(p.value===1?'FT':p.value+'PT');
    const player=p.playerName?((p.jersey!=null&&p.jersey!==''?'#'+p.jersey+'   ':'')+p.playerName):item.team;
    const meta=[item.team,tag,t.distance!=null?t.distance.toFixed(1)+' ft':''].filter(Boolean).join('    /    ');
    label(meta,48,y+53,wide?26:31,'Inter',silver,'left',wide?880:808);
    label(player.toUpperCase(),46,y+121,wide?64:66,'Barlow Condensed','white','left',wide?865:814);
    const row=wide?y+103:y+225;
    if(!wide)block(45,y+151,w-90,2,'#314059');
    label(result.toUpperCase(),wide?955:44,row,wide?52:54,'Barlow Condensed','white','left',wide?270:410);
    label(item.score,w-44,row,wide?70:68,'Barlow Condensed','white','right',wide?283:370);
    ctx.restore();
  }
  return {
    load(next){item=next;model.load(next.track)},
    draw,dispose:()=>model.dispose()
  };
}

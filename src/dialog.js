// The plain dialogs: a sheet and a yes or no question. On a phone they come up from the bottom, in reach of a thumb.
import {icon} from './identity.js';
import {calm} from './motion.js';
export const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function sheet(title,html,close){
  const dialog=document.createElement('dialog');
  dialog.className='unit-dialog';
  dialog.innerHTML=`<header><h2 id="sheetTitle">${escape(title)}</h2><button type="button" class="ghost" data-close aria-label="Close">${icon('close')}</button></header>${html}`;
  dialog.setAttribute('aria-labelledby','sheetTitle');
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{leave(dialog);dialog.remove();close?.(dialog.returnValue)});
  let typed=false,from=null,by=0;
  dialog.addEventListener('input',()=>{typed=true});
  // A tap outside closes it, unless something was typed. That would be lost.
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog||typed||!e.detail)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  // On a phone the top of the sheet can be pulled down.
  const head=dialog.querySelector('header'),low=()=>matchMedia('(max-width:680px)').matches;
  head.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&low()&&!e.target.closest('button')){from=e.clientY;by=0;head.setPointerCapture(e.pointerId)}});
  head.addEventListener('pointermove',e=>{if(from!==null){by=Math.max(0,e.clientY-from);dialog.style.translate=`0 ${by}px`}});
  const drop=()=>{
    if(from===null)return;
    from=null;
    if(by>90)return dialog.close();
    if(!calm())dialog.animate([{translate:`0 ${by}px`},{translate:'none'}],{duration:200,easing:'ease-out'});
    dialog.style.translate='';
  };
  head.addEventListener('pointerup',drop);head.addEventListener('pointercancel',()=>{by=0;drop()});
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
// It leaves as a picture of itself, so the page underneath is ready at once.
function leave(dialog){
  if(calm()||!dialog.animate)return;
  const copy=document.createElement('div'),low=matchMedia('(max-width:680px)').matches;
  copy.className=dialog.className+' leaving';copy.inert=true;copy.setAttribute('aria-hidden','true');
  copy.innerHTML=dialog.innerHTML;copy.style.translate=dialog.style.translate;
  for(const node of copy.querySelectorAll('[name],[data-close]')){node.removeAttribute('name');node.removeAttribute('data-close')}
  document.body.append(copy);
  copy.animate(low?{transform:'translateY(100%)'}:{opacity:0,transform:'translateY(6px)'},{duration:low?200:140,easing:'ease-in',fill:'forwards'}).finished.finally(()=>copy.remove());
}
// Resolves true only when the person picks the named action.
export const ask=(title,detail,verb,danger=false)=>new Promise(resolve=>{
  const dialog=sheet(title,`<p>${escape(detail)}</p><form method="dialog" class="row"><button class="ghost" value="">Cancel</button><button class="${danger?'btn dan':'pri'}" value="yes">${escape(verb)}</button></form>`,
    value=>resolve(value==='yes'));
  dialog.classList.add('ask');
  dialog.querySelector('[value=yes]').focus();
});
export function qr(text,mode,{level=mode?'L':'M',margin=mode?16:32}={}){
  // Names of networks and people are not always plain letters.
  window.qrcode.stringToBytes=window.qrcode.stringToBytesFuncs['UTF-8'];
  const code=window.qrcode(mode?1:0,level);
  code.addData(text,mode||undefined);code.make();
  return code.createSvgTag({cellSize:8,margin,scalable:true});
}

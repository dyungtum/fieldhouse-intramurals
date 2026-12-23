// The two dialogs the staff device pages use: a plain sheet and a yes or no question.
import {icon} from './identity.js';
export const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function sheet(title,html,close){
  const dialog=document.createElement('dialog');
  dialog.className='unit-dialog';
  dialog.innerHTML=`<header><h2 id="sheetTitle">${escape(title)}</h2><button type="button" class="ghost" data-close aria-label="Close">${icon('close')}</button></header>${html}`;
  dialog.setAttribute('aria-labelledby','sheetTitle');
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{dialog.remove();close?.(dialog.returnValue)});
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
// Resolves true only when the person picks the named action.
export const ask=(title,detail,verb,danger=false)=>new Promise(resolve=>{
  const dialog=sheet(title,`<p>${escape(detail)}</p><form method="dialog" class="row"><button class="ghost" value="">Cancel</button><button class="${danger?'btn dan':'pri'}" value="yes">${escape(verb)}</button></form>`,
    value=>resolve(value==='yes'));
  dialog.querySelector('[value=yes]').focus();
});
export function qr(text,mode,{level=mode?'L':'M',margin=mode?16:32}={}){
  // Names of networks and people are not always plain letters.
  window.qrcode.stringToBytes=window.qrcode.stringToBytesFuncs['UTF-8'];
  const code=window.qrcode(mode?1:0,level);
  code.addData(text,mode||undefined);code.make();
  return code.createSvgTag({cellSize:8,margin,scalable:true});
}

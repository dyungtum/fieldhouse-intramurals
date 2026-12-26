// Private profiles are separate from the public tournament demo accounts.
// A one-use invitation travels in a fragment, never in requests or referrers.
export const profileSite='https://fieldhouse.duncany12.workers.dev';
const marker='fieldhouse-linked';
const eligible=()=>location.origin===profileSite||['localhost','127.0.0.1'].includes(location.hostname);
let invitation='';
if(typeof location!=='undefined'&&eligible()&&location.hash.startsWith('#connect=')){
  invitation=location.hash.slice(9);
  history.replaceState(history.state,'',location.pathname+location.search);
}
export function linkedProfile(){
  try{return eligible()&&localStorage.getItem(marker)==='yes'}catch{return false}
}
export function hasInvitation(){return !!invitation}
export function takeInvitation(){const code=invitation;invitation='';return code}
export async function profileCall(action,input={},code){
  if(!eligible())throw Error('Open the hosted Quick Play site to link a profile.');
  const response=await fetch('/profile-api/'+action,{method:'POST',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json',...(code?{'X-Profile-Link':code}:{})},body:JSON.stringify(input)});
  if(!response.headers.get('Content-Type')?.includes('application/json'))throw Error('The profile service is unavailable. Please try again.');
  const value=await response.json();
  if(!response.ok)throw Object.assign(Error(value.error||'Could not reach your profile.'),{status:response.status});
  if(action==='claim')localStorage.setItem(marker,'yes');
  if(action==='disconnect')localStorage.removeItem(marker);
  return value;
}
export function profileStore(){
  return {cloud:true,remote:false,
    list:()=>profileCall('list'),get:id=>profileCall('get',{id}),
    create:async session=>(await profileCall('create',{session})).session,
    change:async(id,command)=>(await profileCall('change',{id,command})).session,
    remove:id=>profileCall('remove',{id}),tracks:async id=>(await profileCall('replay',{id})).shots};
}

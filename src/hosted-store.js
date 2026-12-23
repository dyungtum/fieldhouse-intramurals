// This module loads only when the Fieldhouse server opts the page into its API.
async function request(path,input){
  const options=input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{};
  let response,value;
  try{response=await fetch('/api/'+path,{...options,cache:'no-store'})}
  catch{throw unreachable('Can’t reach Fieldhouse. Check the connection and try again.')}
  // A proxy answers with its own HTML page while the server restarts.
  try{value=await response.json()}
  catch{throw unreachable('Fieldhouse isn’t responding. Try again in a minute.')}
  if(!response.ok)throw Error(value.error||'Unable to save changes.');
  return value;
}
const unreachable=message=>Object.assign(Error(message),{offline:true});
const endedKey='fieldhouse-session-ended';
const signedOut='You’ve been signed out. Sign in again to save changes.';
// Reloading would throw away whatever is typed into an open dialog.
const draftOpen=()=>Boolean(document.querySelector('#modal:not([hidden]) :is(input,textarea,select)'));
function takeSessionNotice(){
  try{
    const ended=sessionStorage.getItem(endedKey)==='1';
    sessionStorage.removeItem(endedKey);
    return ended;
  }catch{return false}
}
export async function openHostedStore(onChange,onError){
  let version=-1,data,owner,account,offline=false,updatedAt,replaced=false,leaving=false;
  function apply(next){
    if(leaving)return;
    if(data&&(next.owner!==owner||next.account?.id!==account?.id)){
      const ended=Boolean(account&&!next.account);
      if(draftOpen()){
        if(!replaced)onError(Error(ended?'You’ve been signed out. Copy anything you need, then close this window to sign in again.':
          'The signed-in account changed. Close this window to continue.'));
        replaced=true;
        return;
      }
      if(ended)try{sessionStorage.setItem(endedKey,'1')}catch{}
      leaving=true;
      location.reload();
      return;
    }
    replaced=false;
    updatedAt=new Date().toISOString();
    if(next.version<=version&&!offline)return;
    if(next.version<version)return;
    ({version,data,owner,account}=next);
    offline=false;
    for(const [name,items] of Object.entries(data))onChange(name,structuredClone(items));
  }
  const refresh=async()=>apply(await request('state'));
  await refresh();
  const sessionEnded=takeSessionNotice()&&!account;
  async function poll(){
    if(!document.hidden)try{await refresh()}catch(error){
      if(!offline)onError(error);
      offline=true;
    }
    setTimeout(poll,interval());
  }
  const interval=()=>document.querySelector('meta[name=fieldhouse-camera]')&&
    Object.values(data.games).some(g=>g.status==='live')?1000:5000;
  setTimeout(poll,interval());
  const editCollections=async(names,transform)=>{
    if(replaced)throw Error(signedOut);
    const expected=version;
    const changes=transform(structuredClone(data));
    try{apply(await request('update',{version:expected,changes}))}
    catch(e){await refresh().catch(()=>{});throw e}
  };
  const editMany=(name,transform)=>editCollections([name],records=>({[name]:transform(records[name],records)}));
  const edit=(name,id,transform)=>editMany(name,rows=>{
    if(!rows[id])throw Error('This record was removed.');
    return {[id]:transform(rows[id])};
  });
  return {
    account,owner,sessionEnded,refresh,refreshMany:refresh,retrySeed:refresh,
    get usingSavedSchedule(){return offline},
    get scheduleUpdatedAt(){return updatedAt},
    hasPublishedTournament:id=>!!data.tours[id],
    hasPublishedMatchup:g=>!!data.games[g.id]?.home&&!!data.games[g.id]?.away,
    editCollections,editMany,edit,
    set:(name,id,value)=>editMany(name,()=>({[id]:value})),
    update:(name,id,patch)=>edit(name,id,row=>({...row,...patch})),
    remove:(name,id)=>edit(name,id,()=>null),
    login:async(username,password,remember=false)=>{await request('login',{username,password,remember});leaving=true;location.reload()},
    logout:async()=>{await request('logout',{});leaving=true;location.assign('/')},
    register:async input=>apply(await request('register',input)),
    checkout:async input=>{
      const result=await request('checkout',input);
      if(result.url){location.assign(result.url);return true}
      await refresh();
      return false;
    },
  };
}

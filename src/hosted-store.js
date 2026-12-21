// This module loads only when the Fieldhouse server opts the page into its API.
async function request(path,input){
  const options=input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{};
  const response=await fetch('/api/'+path,{...options,cache:'no-store'});
  const value=await response.json();
  if(!response.ok)throw Error(value.error||'Unable to save changes.');
  return value;
}
export async function openHostedStore(onChange,onError){
  let version=-1,data,owner,account,offline=false;
  function apply(next){
    if(data&&(next.owner!==owner||next.account?.id!==account?.id)){
      location.reload();
      return;
    }
    if(next.version<=version&&!offline)return;
    if(next.version<version)return;
    ({version,data,owner,account}=next);
    offline=false;
    for(const [name,items] of Object.entries(data))onChange(name,structuredClone(items));
  }
  const refresh=async()=>apply(await request('state'));
  await refresh();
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
    account,owner,refresh,refreshMany:refresh,retrySeed:refresh,
    get usingSavedSchedule(){return offline},
    hasPublishedTournament:id=>!!data.tours[id],
    hasPublishedMatchup:g=>!!data.games[g.id]?.home&&!!data.games[g.id]?.away,
    editCollections,editMany,edit,
    set:(name,id,value)=>editMany(name,()=>({[id]:value})),
    update:(name,id,patch)=>edit(name,id,row=>({...row,...patch})),
    remove:(name,id)=>edit(name,id,()=>null),
    login:async(username,password,remember=false)=>{await request('login',{username,password,remember});location.reload()},
    logout:async()=>{await request('logout',{});location.assign('/')},
    register:async input=>apply(await request('register',input)),
    checkout:async input=>{
      const result=await request('checkout',input);
      if(result.url){location.assign(result.url);return true}
      await refresh();
      return false;
    },
  };
}

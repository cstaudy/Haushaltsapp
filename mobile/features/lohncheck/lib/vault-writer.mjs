// A single connection owns a revision and a serialized write queue.
// A queued full-state replacement must not overwrite a newer successful write.
export function createVaultWriter({initialState,initialRevision,normalize,isEmpty,update,close}){
 let payload=JSON.stringify(normalize(initialState)),revision=initialRevision;
 let closed=false,queue=Promise.resolve(),closing=null;
 const snapshot=()=>JSON.parse(payload);
 function write(next,restore=false,active=()=>true){
  if(closed)return Promise.reject(Error('Tresor geschlossen'));
  let candidate;
  const expected=revision;
  try{
   if(typeof active!=='function'||active()!==true)throw Error('Tresorsitzung oder Prüfung geändert.');
   candidate=JSON.stringify(normalize(next));
  }catch(e){return Promise.reject(e);}
  const job=queue.then(async()=>{
   if(active()!==true)throw Error('Tresorsitzung oder Prüfung geändert.');
   if(restore&&!isEmpty(snapshot()))throw Error('Wiederherstellung nur in leerem Tresor');
   if(expected!==revision||!Number.isSafeInteger(revision+1))throw Error('Speicherkonflikt. Bitte erneut öffnen.');
   if(active()!==true)throw Error('Tresorsitzung oder Prüfung geändert.');
   const result=await update(candidate,expected);
   if(result?.changes!==1)throw Error('Speicherkonflikt. Bitte erneut öffnen.');
   revision++;payload=candidate;
   return snapshot();
  });
  queue=job.catch(()=>{});
  return job;
 }
 return {
  get state(){if(closed)throw Error('Tresor geschlossen');return snapshot();},
  save(next,active){return write(next,false,active);},
  restore(next,active){return write(next,true,active);},
  close(){if(closing)return closing;closed=true;closing=queue.then(()=>{payload=null;return close();});return closing;}
 };
}

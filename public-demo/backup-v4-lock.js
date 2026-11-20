'use strict';
// Isolated exclusive lock for restore/recovery operations. No UI integration.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Lock=api;})(typeof window!=='undefined'?window:null,function(){
 const NAME='haushaltsapp-demo-v4-recovery';
 function create({locks,name=NAME}={}){
  if(!locks||typeof locks.request!=='function')throw Error('Web Locks API fehlt: Wiederherstellung gesperrt');
  if(typeof name!=='string'||!name.trim())throw Error('Ungültiger Sperrname');
  let active=false;
  async function run(operation){
   if(typeof operation!=='function')throw Error('Restore-Funktion fehlt');
   if(active)throw Error('Restore in diesem Tab bereits aktiv');
   active=true;
   try{
    return await locks.request(name,{mode:'exclusive',ifAvailable:true},async lock=>{
     if(!lock)throw Error('Restore durch anderen Tab gesperrt');
     return await operation();
    });
   }finally{active=false}
  }
  return Object.freeze({run});
 }
 return Object.freeze({create,NAME});
});

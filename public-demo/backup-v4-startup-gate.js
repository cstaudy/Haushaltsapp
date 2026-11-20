'use strict';
// Explicit fail-closed startup barrier for browser application initialization.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4StartupGate=api;})(typeof window!=='undefined'?window:null,function(){
 function create({recover}={}){
  if(typeof recover!=='function')throw Error('Recovery-Startfunktion fehlt');
  let state='idle',pending=null,lastError=null,generation=0;
  function start(){
   if(state==='running')return pending;
   if(state==='ready')return Promise.resolve({ready:true});
   state='running';lastError=null;
   const ticket=++generation;
   pending=Promise.resolve().then(()=>{
    if(ticket!==generation)throw Error('Recovery-Startprüfung abgebrochen');
    return recover();
   }).then(result=>{
    if(ticket!==generation)throw Error('Recovery-Startprüfung abgebrochen');
    if(!result||Object.getPrototypeOf(result)!==Object.prototype||typeof result.recovered!=='boolean'||Object.keys(result).some(k=>!['recovered','cleaned'].includes(k))||(Object.prototype.hasOwnProperty.call(result,'cleaned')&&result.cleaned!==true))throw Error('Ungültiges Recovery-Prüfergebnis');
    state='ready';pending=null;return {ready:true,recovery:result};
   }).catch(error=>{
    if(ticket===generation){state='blocked';lastError=error;pending=null}
    throw error;
   });
   return pending;
  }
  function assertReady(){if(state!=='ready')throw Error('App-Start gesperrt: Recovery-Prüfung nicht abgeschlossen')}
  function guard(operation){
   if(typeof operation!=='function')throw Error('Schreiboperation fehlt');
   return function(...args){assertReady();return operation.apply(this,args)};
  }
  function block(){generation++;state='blocked';pending=null;lastError=null}
  return Object.freeze({start,assertReady,guard,block,status:()=>({state,error:lastError})});
 }
 return Object.freeze({create});
});

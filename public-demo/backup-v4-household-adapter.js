'use strict';
// Isolated household localStorage adapter. Not connected to index.html.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4HouseholdAdapter=api;})(typeof window!=='undefined'?window:null,function(){
 const KEYS=Object.freeze({
  current:'haushaltsapp-browser-preview-v1',
  previous:'haushaltsapp-browser-preview-v1-previous',
  archive:'haushaltsapp-browser-preview-v1-receipt-archive'
 });
 const NAMES=Object.keys(KEYS);
 function valid(s){
  if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).sort().join(',')!==NAMES.slice().sort().join(','))throw Error('Haushalts-Snapshot unvollständig');
  for(const name of NAMES)if(s[name]!==null&&typeof s[name]!=='string')throw Error('Ungültiger Haushaltswert');
 }
 function create({storage}={}){
  if(!storage||['getItem','setItem','removeItem'].some(k=>typeof storage[k]!=='function'))throw Error('localStorage-Adapter fehlt');
  async function snapshot(){
   const result={};
   for(const name of NAMES)result[name]=storage.getItem(KEYS[name]);
   valid(result);return result;
  }
  async function replace(next){
   valid(next);
   // localStorage has no cross-key transaction. Attempt immediate compensation
   // on synchronous failure, but preserve the V2 journal for crash recovery.
   const before=await snapshot(),changed=[];
   try{
    for(const name of NAMES){
     if(next[name]===null)storage.removeItem(KEYS[name]);
     else storage.setItem(KEYS[name],next[name]);
     changed.push(name);
    }
   }catch(error){
    const failures=[];
    for(const name of changed.reverse())try{
     if(before[name]===null)storage.removeItem(KEYS[name]);
     else storage.setItem(KEYS[name],before[name]);
    }catch(e){failures.push({key:name,error:e})}
    if(failures.length){const e=Error('Haushaltsteilrollback unvollständig');e.cause=error;e.rollbackErrors=failures;throw e}
    throw error;
   }
  }
  return Object.freeze({snapshot,replace});
 }
 return Object.freeze({create,KEYS,valid});
});

'use strict';
// Versioned, fail-closed contract for the complete local backup inventory.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Contract=api;})(typeof window!=='undefined'?window:null,function(){
 const VERSION=4, FORMAT='haushaltsapp-demo-backup-v4';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
 const id=o=>typeof o==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(o);
 function list(value,name){if(!Array.isArray(value))throw Error(name+' fehlt');return value}
 function validate(input){
  if(!plain(input)||input.format!==FORMAT||input.version!==VERSION)throw Error('Unbekanntes oder unvollständiges Backupformat');
  for(const k of ['exportedAt','household','photos','documents','outbox','conflicts'])if(!own(input,k))throw Error('Backupfeld fehlt: '+k);
  if(typeof input.exportedAt!=='string'||!Number.isFinite(Date.parse(input.exportedAt)))throw Error('Ungültiges Exportdatum');
  if(!plain(input.household)||typeof input.household.current!=='string')throw Error('Haushaltsbestand fehlt');
  list(input.photos,'Fotos');list(input.documents,'Dokumente');list(input.outbox,'Offline-Outbox');list(input.conflicts,'Konflikte');
  const seen=new Set();
  for(const item of input.photos){if(!plain(item)||!Number.isSafeInteger(item.id)||item.id<=0||typeof item.sha256!=='string'||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('Ungültige Fotoreferenz');const k='p:'+item.id;if(seen.has(k))throw Error('Doppelte Fotoreferenz');seen.add(k)}
  for(const item of input.documents){if(!plain(item)||!id(item.id)||typeof item.sha256!=='string'||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('Ungültige Dokumentreferenz');const k='d:'+item.id;if(seen.has(k))throw Error('Doppelte Dokumentreferenz');seen.add(k)}
  for(const item of input.outbox){if(!plain(item)||!id(item.requestId)||!id(item.owner)||typeof item.householdId!=='string'||!item.householdId)throw Error('Ungültiger Outboxeintrag')}
  for(const item of input.conflicts){if(!plain(item)||!id(item.requestId)||!id(item.owner)||typeof item.householdId!=='string'||!item.householdId)throw Error('Ungültiger Konflikt')}
  return true;
 }
 function create(parts={}){const result={format:FORMAT,version:VERSION,exportedAt:parts.exportedAt||new Date().toISOString(),household:parts.household,photos:parts.photos||[],documents:parts.documents||[],outbox:parts.outbox||[],conflicts:parts.conflicts||[]};validate(result);return result}
 return Object.freeze({VERSION,FORMAT,validate,create});
});
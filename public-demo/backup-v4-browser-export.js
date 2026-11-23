'use strict';
// Isolated browser-only v4 export core. It never writes files or exposes a user download.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4BrowserExport=api;})(typeof window!=='undefined'?window:null,function(){
 const FORMAT='haushaltsapp-demo-backup-v4',VERSION=4;
 const REQUIRED=Object.freeze(['household.current','household.previous','household.archive','receipts.images','statements.documents']);
 const plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function config(options={}){
  if(!plain(options)||options.source&&options.source!=='browser')throw Error('Nur Browserquelle erlaubt');
  if(options.mobile||options.backend||options.sqlite||options.secureStore)throw Error('Fremde Quellenklassen abgewiesen');
  const a=options.adapters||{};
  if(!a.household||typeof a.household.snapshot!=='function'||!a.photo||typeof a.photo.snapshot!=='function'||!a.statement||typeof a.statement.snapshot!=='function')throw Error('Browseradapter unvollständig');
  if(!options.manifest||typeof options.manifest.build!=='function')throw Error('Manifestadapter fehlt');
  if(!options.crypto||!options.crypto.subtle||typeof options.crypto.subtle.digest!=='function')throw Error('SHA-256 nicht verfügbar');
  return {a,manifest:options.manifest,crypto:options.crypto};
 }
 function parseSnapshot(raw,name,expected){
  if(raw===null)return null;
  if(typeof raw!=='string')throw Error(name+' ist nicht textuell');
  let value;try{value=JSON.parse(raw)}catch{throw Error(name+' ist kein gültiges JSON')}
  if(expected==='object'&&(!plain(value)||Array.isArray(value)))throw Error(name+' ist kein Objekt');
  if(expected==='array'&&!Array.isArray(value))throw Error(name+' ist keine Liste');
  return value;
 }
 function count(value){return value===null?0:1}
 async function exportBrowser(options={}){
  const {a,manifest,crypto}=config(options);
  const household=await a.household.snapshot();
  if(!plain(household)||!has(household,'current')||!has(household,'previous')||!has(household,'archive'))throw Error('Haushaltsinventar unvollständig');
  const current=parseSnapshot(household.current,'Haushaltsbestand','object');
  const previous=parseSnapshot(household.previous,'Vorheriger Haushaltsbestand','object');
  const archive=parseSnapshot(household.archive,'Belegarchiv','array');
  const photos=await a.photo.snapshot();
  const documents=await a.statement.snapshot();
  if(!Array.isArray(photos)||!Array.isArray(documents))throw Error('Binärinventar unvollständig');
  // build() reads every byte and fails closed on missing, malformed or changing sources.
  const binaryManifest=await manifest.build({photos,documents});
  const photoIds=new Set(photos.map(x=>x.id)),documentIds=new Set(documents.map(x=>x.id));
  const inventory={
   'household.current':{present:household.current!==null,count:count(current)},
   'household.previous':{present:household.previous!==null,count:count(previous)},
   'household.archive':{present:household.archive!==null,count:archive.length},
   'receipts.images':{present:true,count:photos.length,ids:[...photoIds]},
   'statements.documents':{present:true,count:documents.length,ids:[...documentIds]}
  };
  if(Object.keys(inventory).sort().join(',')!==REQUIRED.slice().sort().join(','))throw Error('Erwartete Datenbereiche fehlen');
  return Object.freeze({format:FORMAT,version:VERSION,source:'browser',source_complete:true,ready_for_user_export:false,requiresEncryption:true,encryption:{mode:'not-integrated',reason:'AES-256-GCM noch nicht implementiert'},household:{localStorage:household,data:current,previous,archive},photos,documents,manifest:binaryManifest,store_inventory:inventory,integrity:{algorithm:'SHA-256',file_manifest_verified:true}});
 }
 return Object.freeze({FORMAT,VERSION,REQUIRED,exportBrowser});
});


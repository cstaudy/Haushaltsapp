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
  if(options.manifest.hashMode!=='incremental'||typeof options.manifest.verify!=='function')throw Error('Inkrementeller SHA-256-Provider erforderlich');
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
 const encodeBytes=b=>{let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
 const decodeBytes=s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]*$/.test(s)||s.length%4===1)throw Error('Ungültige Nutzdaten');const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))};
 const jsonBytes=value=>new TextEncoder().encode(JSON.stringify(value));
 function payloadGroups(payload){
  if(!payload||payload.source!=='browser'||!Array.isArray(payload.files))throw Error('Browser-Backupnutzdaten ungültig');
  const photos=[],documents=[];
  for(const file of payload.files){
   if(!file||!['photo','document'].includes(file.kind)||!Number.isSafeInteger(file.size)||file.size<1||typeof file.type!=='string')throw Error('Binärpayload ungültig');
   const bytes=decodeBytes(file.bytes);
   if(bytes.byteLength!==file.size)throw Error('Binärpayload-Größe stimmt nicht');
   const blob={type:file.type,size:bytes.byteLength,slice:(start,end)=>({arrayBuffer:async()=>bytes.slice(start,end).buffer}),arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
   if(file.kind==='photo')photos.push({id:file.id,blob});
   else {if(!file.metadata||typeof file.metadata!=='object')throw Error('Dokumentmetadaten fehlen');documents.push({id:file.id,blob,metadata:file.metadata});}
  }
  return {photos,documents};
 }
 async function wirePayload(snapshot,manifest){
  const files=[];
  for(const item of snapshot.photos){const bytes=new Uint8Array(await item.blob.arrayBuffer());files.push({kind:'photo',id:item.id,type:item.blob.type,size:bytes.byteLength,bytes:encodeBytes(bytes)})}
  for(const item of snapshot.documents){const sourceBlob=item.file||item.blob;if(!sourceBlob)throw Error('Dokumentdatei fehlt');const metadata=item.metadata||{id:item.id,name:item.name,size:item.size,month:item.month,createdAt:item.createdAt};const bytes=new Uint8Array(await sourceBlob.arrayBuffer());const documentMetadata={id:metadata.id,name:metadata.name,size:metadata.size,month:metadata.month,createdAt:metadata.createdAt};files.push({kind:'document',id:item.id,type:sourceBlob.type,size:bytes.byteLength,metadata:documentMetadata,bytes:encodeBytes(bytes)})}
  const payload={format:'haushaltsapp-browser-v4-payload',version:1,source:'browser',household:snapshot.household.localStorage,store_inventory:snapshot.store_inventory,binary_manifest:snapshot.manifest,files};
  try { await manifest.verify(snapshot.manifest,payloadGroups(payload)); }
  catch(e){const error=Error('Binärpayload stimmt nicht mit dem Manifest überein');error.cause=e;throw error}
  return payload;
 }
 function split(bytes,size){const out=[];for(let i=0;i<bytes.length;i+=size)out.push(bytes.slice(i,i+size));return out}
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
  const binaryDocuments=documents.map(item=>{const sourceBlob=item.file||item.blob;if(!sourceBlob)throw Error('Dokumentdatei fehlt');const metadata=item.metadata||{id:item.id,name:item.name,size:item.size,month:item.month,createdAt:item.createdAt};return {id:item.id,blob:sourceBlob,metadata}});
  const binaryManifest=await manifest.build({photos,documents:binaryDocuments});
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
 async function exportEncryptedBrowser({key,adapters,manifest,crypto,chunks}={}){
  if(!key||key.type!=='secret'||key.extractable!==false)throw Error('Nicht exportierbarer Test-CryptoKey erforderlich');
  if(!chunks||typeof chunks.manifest!=='function'||typeof chunks.encryptChunks!=='function'||typeof chunks.assemble!=='function')throw Error('Chunkadapter fehlt');
  if(!manifest||typeof manifest.verify!=='function')throw Error('Manifestverifikation fehlt');
  const snapshot=await exportBrowser({adapters,manifest,crypto});
  const wire=jsonBytes(await wirePayload(snapshot,manifest));
  const plainChunks=split(wire,chunks.MAX_CHUNK),chunkManifest=await chunks.manifest({chunks:plainChunks,source:'browser',containerId:'browser_v4_test'}),encrypted=[];
  for await(const item of chunks.encryptChunks({key,manifest:chunkManifest,chunks:plainChunks}))encrypted.push(item);
  return Object.freeze({format:'haushaltsapp-browser-backup-v4-encrypted',version:1,source:'browser',source_complete:snapshot.source_complete,verified:false,ready_for_user_export:false,production_ready:false,requiresPasswordKdf:true,buffering:'adapter-snapshot-not-streaming',chunk_container:chunks.assemble(chunkManifest,encrypted)});
 }
 async function verifyEncryptedBrowser({key,container,chunks,manifest,crypto,stage}={}){
  if(!key||key.type!=='secret'||key.extractable!==false)throw Error('Nicht exportierbarer Test-CryptoKey erforderlich');
  if(!container||container.format!=='haushaltsapp-browser-backup-v4-encrypted'||container.version!==1||container.source!=='browser'||!container.chunk_container)throw Error('Ungültiger Browser-Backupcontainer');
  const staged=[];const sink=stage||{write:async(i,b)=>{staged[i]=new Uint8Array(b)},commit:async()=>staged.slice(),abort:async()=>{staged.length=0}};
  const bytes=await chunks.verifyAndDecrypt({key,container:container.chunk_container,stage:sink});
  const merged=bytes instanceof Uint8Array?bytes:bytes.reduce((all,b)=>{const next=new Uint8Array(all.length+b.length);next.set(all);next.set(b,all.length);return next},new Uint8Array());
  let payload;try{payload=JSON.parse(new TextDecoder().decode(merged))}catch{throw Error('Browser-Backupnutzdaten ungültig')}
  if(!payload||payload.format!=='haushaltsapp-browser-v4-payload'||payload.version!==1||payload.source!=='browser'||!Array.isArray(payload.files)||!payload.binary_manifest)throw Error('Browser-Backupnutzdaten unvollständig');
  const photos=[],documents=[],manifestDocuments=[];for(const file of payload.files){const b=decodeBytes(file.bytes);if(b.byteLength!==file.size)throw Error('Dateigröße stimmt nicht');const blob=new Blob([b],{type:file.type});if(file.kind==='photo')photos.push({id:file.id,blob});else if(file.kind==='document'){documents.push({...file.metadata,file:blob});manifestDocuments.push({...file.metadata,blob,metadata:file.metadata})}else throw Error('Unbekannter Dateibereich')}
  await manifest.verify(payload.binary_manifest,{photos,documents:manifestDocuments});
  if(!payload.store_inventory||payload.store_inventory['receipts.images']?.count!==photos.length||payload.store_inventory['statements.documents']?.count!==documents.length)throw Error('Browserinventar unvollständig');
  return Object.freeze({verified:true,source:'browser',production_ready:false,ready_for_user_export:false,household:payload.household,photos,documents,store_inventory:payload.store_inventory,binary_manifest:payload.binary_manifest});
 }
 return Object.freeze({FORMAT,VERSION,REQUIRED,exportBrowser,exportEncryptedBrowser,verifyEncryptedBrowser});
});


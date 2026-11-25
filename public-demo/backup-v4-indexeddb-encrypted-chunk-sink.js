'use strict';
// Isolated persistent sink for encrypted backup-v4 chunks. Never opens app or recovery databases.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4IndexedDbEncryptedChunkSink=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-encrypted-export-staging-v1',VERSION=1,SESSIONS='sessions',CHUNKS='chunks';
 const LOCK_PREFIX='haushaltsapp-demo-v4-encrypted-export/';
 const ID=/^[A-Za-z0-9_-]{1,128}$/,B64=/^[A-Za-z0-9_-]+$/,STATES=new Set(['pending','complete','aborted']);
 const RESERVED=new Set(['haushaltsapp-demo-receipts-v1','haushaltsapp-demo-statement-docs-v1','haushaltsapp-demo-binary-staging-v2','haushaltsapp-demo-restore-journal-v1','haushaltsapp-demo-restore-journal-v2']);
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
 const copy=value=>typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value));
 const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
 function bytesFromBase64(value,name){if(typeof value!=='string'||!B64.test(value)||value.length%4===1)throw Error(name+' ungültig');const raw=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
 function validateDbName(name){if(typeof name!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(name)||RESERVED.has(name))throw Error('Isolierter Export-Datenbankname erforderlich')}
 function validateKey(key){if(!key||key.type!=='secret'||key.extractable!==false||key.algorithm?.name!=='AES-GCM'||key.algorithm?.length!==256)throw Error('Nicht exportierbarer AES-256-GCM-Schlüssel erforderlich')}
 function create({indexedDB,locks,chunkCodec,containerCrypto,crypto,dbName=DB,now=()=>Date.now()}={}){
  if(!indexedDB||typeof indexedDB.open!=='function')throw Error('IndexedDB nicht verfügbar');
  if(!locks||typeof locks.request!=='function')throw Error('Web Locks API fehlt: persistentes Chunk-Staging gesperrt');
  if(!chunkCodec||typeof chunkCodec.validateManifest!=='function'||typeof chunkCodec.manifestHash!=='function')throw Error('Chunkcodec unvollständig');
  if(!containerCrypto||typeof containerCrypto.decrypt!=='function')throw Error('Containerkrypto unvollständig');
  if(!crypto?.subtle?.digest)throw Error('WebCrypto-Digest erforderlich');
  validateDbName(dbName);
  const handles=new Map();
  function open(){return new Promise((resolve,reject)=>{
   let request,done=false;
   const fail=e=>{if(done)return;done=true;reject(e)};
   try{request=indexedDB.open(dbName,VERSION)}catch(e){fail(e);return}
   request.onupgradeneeded=()=>{try{
    const db=request.result;
    const sessions=db.objectStoreNames.contains(SESSIONS)?request.transaction.objectStore(SESSIONS):db.createObjectStore(SESSIONS,{keyPath:'sessionId'});
    const chunks=db.objectStoreNames.contains(CHUNKS)?request.transaction.objectStore(CHUNKS):db.createObjectStore(CHUNKS,{keyPath:['sessionId','chunkIndex']});
    if(!sessions.keyPath||sessions.keyPath!=='sessionId')throw Error('Sessions-Schema ungültig');
    if(!chunks.keyPath||JSON.stringify(chunks.keyPath)!=='["sessionId","chunkIndex"]')throw Error('Chunks-Schema ungültig');
    if(!chunks.indexNames.contains('session_nonce'))chunks.createIndex('session_nonce',['sessionId','nonce'],{unique:true});
    if(!chunks.indexNames.contains('session_id'))chunks.createIndex('session_id','sessionId',{unique:false});
   }catch(e){try{request.transaction.abort()}catch(_){}fail(e)}};
   request.onerror=()=>fail(request.error||Error('Export-Staging-Datenbankfehler'));
   request.onblocked=()=>fail(Error('Export-Staging-Datenbank blockiert'));
   request.onsuccess=()=>{if(done){request.result.close();return}done=true;resolve(request.result)};
  })}
  function transaction(mode,operation){return open().then(db=>new Promise((resolve,reject)=>{
   let tx,value,failure,finished=false;
   const finish=(error)=>{if(finished)return;finished=true;try{db.close()}catch(_){}if(error)reject(error);else resolve(value)};
   const fail=(error)=>{if(!failure)failure=error;try{tx.abort()}catch(_){} };
   try{
    tx=db.transaction([SESSIONS,CHUNKS],mode);
    const set=v=>{value=v};
    operation({sessions:tx.objectStore(SESSIONS),chunks:tx.objectStore(CHUNKS),tx,set,fail});
    tx.oncomplete=()=>finish();
    tx.onerror=()=>finish(failure||tx.error||Error('Export-Staging-Transaktion fehlgeschlagen'));
    tx.onabort=()=>finish(failure||tx.error||Error('Export-Staging-Transaktion abgebrochen'));
   }catch(e){if(tx)fail(e);else finish(e)}
  }))}
  const getSession=sessionId=>transaction('readonly',({sessions,set})=>{const r=sessions.get(sessionId);r.onsuccess=()=>set(r.result)});
  const getChunk=(sessionId,index)=>transaction('readonly',({chunks,set})=>{const r=chunks.get([sessionId,index]);r.onsuccess=()=>set(r.result)});
  const getChunkKeys=sessionId=>transaction('readonly',({chunks,set})=>{const r=chunks.getAllKeys();r.onsuccess=()=>set((r.result||[]).filter(key=>Array.isArray(key)&&key[0]===sessionId))});
  async function withLock(sessionId,operation){return locks.request(LOCK_PREFIX+sessionId,{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock)throw Error('Export-Session durch anderen Tab gesperrt');return operation()})}
  function expectedFromManifest(manifest){return manifest.chunks.map(x=>({index:x.index,size:x.size,sha256:x.sha256}))}
  async function createSession({sessionId,manifest,key}={}){
   if(typeof sessionId!=='string'||!ID.test(sessionId))throw Error('Ungültige Staging-ID');validateKey(key);chunkCodec.validateManifest(manifest);
   if(handles.has(sessionId))throw Error('Staging-ID bereits verwendet');
   const manifestHash=await chunkCodec.manifestHash(manifest),createdAt=now();
   const record={schemaVersion:1,sessionId,containerId:manifest.container_id,source:manifest.source,format:manifest.format,manifestVersion:manifest.version,manifestHash,expectedChunks:expectedFromManifest(manifest),expectedCount:manifest.total_count,expectedSize:manifest.total_size,receivedCount:0,receivedSize:0,revision:0,status:'pending',createdAt,updatedAt:createdAt,cleanupAfter:null,cleanupState:'none',cleanupError:null};
   await withLock(sessionId,()=>transaction('readwrite',({sessions,set})=>{const r=sessions.add(record);r.onsuccess=()=>set(record)}));
   let cleaned=false;const accepted=new Map();
   const state=()=>getSession(sessionId).then(x=>{if(!x)throw Error('Export-Session nicht gefunden');return x});
   const pending=async()=>{const x=await state();if(x.status!=='pending')throw Error('Export-Session ist nicht mehr pending');return x};
   function validateEncrypted(session,chunk){
    if(!plain(chunk)||Object.keys(chunk).sort().join(',')!=='aad,algorithm,ciphertext,container_version,format,kdf,key_mode,nonce')throw Error('Verschlüsselter Chunk unvollständig');
    if(chunk.format!==containerCrypto.FORMAT||chunk.container_version!==containerCrypto.VERSION||chunk.algorithm!=='AES-256-GCM'||chunk.key_mode!=='external-key'||!plain(chunk.kdf)||chunk.kdf.name!=='argon2id'||chunk.kdf.status!=='external-implementation-required')throw Error('Verschlüsselter Chunkformat ungültig');
    const nonce=bytesFromBase64(chunk.nonce,'Nonce'),cipher=bytesFromBase64(chunk.ciphertext,'Ciphertext'),aad=chunk.aad,meta=aad&&aad.chunk;
    if(nonce.byteLength!==12||cipher.byteLength<16||!plain(aad)||!plain(meta))throw Error('Chunk-AAD oder Binärdaten ungültig');
    if(aad.source!==session.source||aad.export_id!==session.containerId||aad.manifest_hash!==session.manifestHash)throw Error('Chunkmanifestbindung ungültig');
    if(!Number.isSafeInteger(meta.index)||meta.index<0||meta.index>=session.expectedCount||meta.total_count!==session.expectedCount||meta.total_size!==session.expectedSize)throw Error('Chunkindex oder Gesamtbindung ungültig');
    const expected=session.expectedChunks[meta.index];
    if(meta.plain_size!==expected.size||meta.plain_hash!==expected.sha256||cipher.byteLength!==expected.size+16)throw Error('Chunkgröße oder Hashbindung ungültig');
    return {index:meta.index,nonce:chunk.nonce,nonceKey:hex(nonce),cipherSize:cipher.byteLength,plainSize:expected.size,plainHash:expected.sha256};
   }
   async function internalAccept(session,chunk){
    const details=validateEncrypted(session,chunk);if(accepted.has(details.index))throw Error('Chunkindex doppelt');
    if(await getChunk(sessionId,details.index))throw Error('Chunkindex bereits gespeichert');
    let plainBytes;try{plainBytes=await containerCrypto.decrypt({key,container:chunk});const digest=hex(await crypto.subtle.digest('SHA-256',plainBytes));if(plainBytes.byteLength!==details.plainSize||digest!==details.plainHash)throw Error('AES-Chunkprüfung fehlgeschlagen')}finally{if(plainBytes)plainBytes.fill(0)}
    const receipt=Object.freeze({sessionId,index:details.index,nonce:details.nonce,nonceKey:details.nonceKey,chunk:copy(chunk),details});accepted.set(details.index,receipt);return receipt;
   }
   const accept=chunk=>withLock(sessionId,async()=>{const session=await pending();return internalAccept(session,chunk)});
   async function internalStore(session,receipt){
    if(!receipt||receipt.sessionId!==sessionId||accepted.get(receipt.index)!==receipt)throw Error('Chunkannahme ungültig');
    const d=validateEncrypted(session,receipt.chunk),record={sessionId,containerId:session.containerId,manifestHash:session.manifestHash,chunkIndex:d.index,chunkCount:session.expectedCount,plainSize:d.plainSize,plainSha256:d.plainHash,ciphertextSize:d.cipherSize,ciphertextSha256:hex(await crypto.subtle.digest('SHA-256',bytesFromBase64(receipt.chunk.ciphertext,'Ciphertext'))),nonce:d.nonce,ciphertext:receipt.chunk.ciphertext,createdAt:now()};
    await transaction('readwrite',({sessions,chunks,tx,set,fail})=>{const sr=sessions.get(sessionId);sr.onsuccess=()=>{const current=sr.result;if(!current||current.status!=='pending'){fail(Error('Export-Session ist nicht mehr pending'));return}const cr=chunks.add(record);cr.onsuccess=()=>{const updated={...current,receivedCount:current.receivedCount+1,receivedSize:current.receivedSize+d.plainSize,revision:current.revision+1,updatedAt:now()};const pr=sessions.put(updated);pr.onsuccess=()=>set({state:'pending',stored:true,index:d.index})}}});
    accepted.delete(receipt.index);return {state:'pending',stored:true,index:d.index};
   }
   const store=receipt=>withLock(sessionId,async()=>{try{return await internalStore(await pending(),receipt)}catch(error){if(receipt?.sessionId===sessionId)accepted.delete(receipt.index);throw error}});
   const write=chunk=>withLock(sessionId,async()=>{const session=await pending(),receipt=await internalAccept(session,chunk);try{return await internalStore(session,receipt)}catch(error){accepted.delete(receipt.index);throw error}});
   async function validateAll(session){
    if(session.receivedCount!==session.expectedCount||session.receivedSize!==session.expectedSize)throw Error('Chunks unvollständig');
    const keys=await getChunkKeys(sessionId),seenIndexes=new Set();
    if(keys.length!==session.expectedCount)throw Error('Unerwartete oder fehlende Chunks');
    for(const key of keys){if(key[0]!==sessionId||!Number.isSafeInteger(key[1])||key[1]<0||key[1]>=session.expectedCount||seenIndexes.has(key[1]))throw Error('Unerwarteter oder doppelter Chunkindex');seenIndexes.add(key[1])}
    if(seenIndexes.size!==session.expectedCount)throw Error('Chunkindexmenge unvollständig');
    for(let index=0;index<session.expectedCount;index++){
     const record=await getChunk(sessionId,index);if(!record)throw Error('Chunk fehlt');
     if(record.sessionId!==sessionId||record.containerId!==session.containerId||record.manifestHash!==session.manifestHash||record.chunkIndex!==index||record.chunkCount!==session.expectedCount||record.plainSize!==session.expectedChunks[index].size||record.plainSha256!==session.expectedChunks[index].sha256)throw Error('Persistierter Chunk ungültig');
     const cipher=bytesFromBase64(record.ciphertext,'Ciphertext');if(cipher.byteLength!==record.ciphertextSize||hex(await crypto.subtle.digest('SHA-256',cipher))!==record.ciphertextSha256)throw Error('Persistierter Ciphertext beschädigt');
     let plainBytes;try{const container={format:containerCrypto.FORMAT,container_version:containerCrypto.VERSION,algorithm:'AES-256-GCM',key_mode:'external-key',kdf:{name:'argon2id',status:'external-implementation-required'},nonce:record.nonce,aad:{format:containerCrypto.FORMAT,version:containerCrypto.VERSION,source:session.source,export_id:session.containerId,manifest_hash:session.manifestHash,chunk:{index,total_count:session.expectedCount,total_size:session.expectedSize,plain_size:record.plainSize,plain_hash:record.plainSha256}},ciphertext:record.ciphertext};plainBytes=await containerCrypto.decrypt({key,container});const digest=hex(await crypto.subtle.digest('SHA-256',plainBytes));if(plainBytes.byteLength!==record.plainSize||digest!==record.plainSha256)throw Error('Persistierter Chunk nicht authentifiziert')}finally{if(plainBytes)plainBytes.fill(0)}
    }
   }
   const complete=()=>withLock(sessionId,async()=>{const before=await pending();try{await validateAll(before);return await transaction('readwrite',({sessions,set,fail})=>{const r=sessions.get(sessionId);r.onsuccess=()=>{const current=r.result;if(!current||current.status!=='pending'||current.revision!==before.revision||current.receivedCount!==before.expectedCount||current.receivedSize!==before.expectedSize){fail(Error('Session änderte sich vor der Freigabe'));return}const updated={...current,status:'complete',completedAt:now(),updatedAt:now()};const p=sessions.put(updated);p.onsuccess=()=>set(updated)}})}catch(error){try{await internalAbort()}catch(_){}throw error}});
   const internalAbort=async()=>transaction('readwrite',({sessions,set,fail})=>{const r=sessions.get(sessionId);r.onsuccess=()=>{const current=r.result;if(!current){fail(Error('Export-Session nicht gefunden'));return}if(current.status==='complete'){fail(Error('Complete-Session kann nicht abgebrochen werden'));return}if(current.status==='aborted'){set({state:'aborted',changed:false});return}const updated={...current,status:'aborted',abortedAt:now(),updatedAt:now(),cleanupAfter:now(),cleanupState:'pending'};const p=sessions.put(updated);p.onsuccess=()=>set({state:'aborted',changed:true})}});
   const abort=()=>withLock(sessionId,internalAbort);
   const cleanup=()=>withLock(sessionId,async()=>{if(cleaned)return {state:'aborted',cleaned:true};const session=await state();if(session.status==='complete')return {state:'complete',cleaned:false};if(session.status==='pending')await internalAbort();const result=await transaction('readwrite',({sessions,chunks,set})=>{const keys=chunks.getAllKeys();keys.onsuccess=()=>{for(const key of keys.result||[]){if(Array.isArray(key)&&key[0]===sessionId)chunks.delete(key)}const d=sessions.delete(sessionId);d.onsuccess=()=>set({state:'aborted',cleaned:true})}});cleaned=true;return result});
   const status=async()=>{const x=await state();return x.status};
   const result=async()=>{const x=await state();if(x.status!=='complete')throw Error('Export-Session noch nicht freigegeben');let index=0;const reader={async next(){if(index>=x.expectedCount)return {done:true,value:undefined};const current=await getSession(sessionId);if(!current||current.status!=='complete')throw Error('Freigegebene Session nicht mehr verfügbar');const record=await getChunk(sessionId,index++);if(!record)throw Error('Freigegebener Chunk fehlt');return {done:false,value:copy({format:containerCrypto.FORMAT,container_version:containerCrypto.VERSION,algorithm:'AES-256-GCM',key_mode:'external-key',kdf:{name:'argon2id',status:'external-implementation-required'},nonce:record.nonce,aad:{format:containerCrypto.FORMAT,version:containerCrypto.VERSION,source:current.source,export_id:current.containerId,manifest_hash:current.manifestHash,chunk:{index:record.chunkIndex,total_count:record.chunkCount,total_size:current.expectedSize,plain_size:record.plainSize,plain_hash:record.plainSha256}},ciphertext:record.ciphertext})}},[Symbol.asyncIterator](){return this}};return Object.freeze({sessionId,manifestHash:x.manifestHash,chunkCount:x.expectedCount,reader})};
   const handle=Object.freeze({id:sessionId,accept,store,write,complete,abort,cleanup,status,result});handles.set(sessionId,handle);return handle;
  }
  const begin=createSession;
  const status=async({sessionId}={})=>{if(typeof sessionId!=='string'||!ID.test(sessionId))throw Error('Ungültige Staging-ID');const s=await getSession(sessionId);return s?s.status:null};
  return Object.freeze({begin,status,DB,VERSION,SESSIONS,CHUNKS,STATES:Object.freeze(['pending','complete','aborted'])});
 }
 return Object.freeze({create,DB,VERSION,SESSIONS,CHUNKS});
});

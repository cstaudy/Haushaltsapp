'use strict';
// Isolated encrypted-chunk sink contract. In-memory only; no production storage or export wiring.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4EncryptedChunkSink=api;})(typeof window!=='undefined'?window:null,function(){
 const ID=/^[A-Za-z0-9_-]{1,128}$/,B64=/^[A-Za-z0-9_-]+$/,STATES=new Set(['pending','complete','aborted']);
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
 const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
 function bytesFromBase64(value,name){if(typeof value!=='string'||!B64.test(value)||value.length%4===1)throw Error(name+' ungültig');const raw=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
 function copy(value){return typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value))}
 function create({chunkCodec,containerCrypto,faults={}}={}){
  if(!chunkCodec||typeof chunkCodec.validateManifest!=='function'||typeof chunkCodec.manifestHash!=='function'||typeof chunkCodec.assemble!=='function')throw Error('Chunkcodec unvollständig');
  if(!containerCrypto||typeof containerCrypto.FORMAT!=='string'||!Number.isSafeInteger(containerCrypto.VERSION)||typeof containerCrypto.decrypt!=='function')throw Error('Containerkrypto unvollständig');
  if(!crypto?.subtle?.digest)throw Error('WebCrypto-Digest erforderlich');
  const usedIds=new Set(),sessions=new Map();
  const hook=async(name,...args)=>{if(typeof faults[name]==='function')return await faults[name](...args)};
  function failState(state){state.status='aborted';state.accepted.clear();state.acceptedNonces.clear();state.stored.clear();state.nonces.clear();state.result=null}
  function pending(state){if(state.status!=='pending')throw Error('Staging-Sitzung ist nicht mehr pending')}
  function validateChunk(state,chunk){
   if(!plain(chunk)||Object.keys(chunk).sort().join(',')!=='aad,algorithm,ciphertext,container_version,format,kdf,key_mode,nonce')throw Error('Verschlüsselter Chunk unvollständig');
   if(chunk.format!==containerCrypto.FORMAT||chunk.container_version!==containerCrypto.VERSION||chunk.algorithm!=='AES-256-GCM'||chunk.key_mode!=='external-key'||!plain(chunk.kdf)||chunk.kdf.name!=='argon2id'||chunk.kdf.status!=='external-implementation-required')throw Error('Verschlüsselter Chunkformat ungültig');
   const nonce=bytesFromBase64(chunk.nonce,'Nonce'),cipher=bytesFromBase64(chunk.ciphertext,'Ciphertext');
   if(nonce.byteLength!==12||cipher.byteLength<16)throw Error('Nonce oder Ciphertext ungültig');
   const aad=chunk.aad,meta=aad&&aad.chunk;if(!plain(aad)||!plain(meta))throw Error('Chunk-AAD fehlt');
   if(aad.source!==state.manifest.source||aad.export_id!==state.manifest.container_id||aad.manifest_hash!==state.manifestHash)throw Error('Chunkmanifestbindung ungültig');
   if(!Number.isSafeInteger(meta.index)||meta.index<0||meta.index>=state.manifest.total_count||state.stored.has(meta.index)||state.accepted.has(meta.index))throw Error('Chunkindex fehlt, doppelt oder ungültig');
   const expected=state.manifest.chunks[meta.index];
   if(meta.total_count!==state.manifest.total_count||meta.total_size!==state.manifest.total_size||meta.plain_size!==expected.size||meta.plain_hash!==expected.sha256||cipher.byteLength!==expected.size+16)throw Error('Chunkgröße oder Hashbindung ungültig');
   const nonceKey=hex(nonce);
   if(state.nonces.has(nonceKey)||state.acceptedNonces.has(nonceKey))throw Error('Nonce doppelt');
   return {index:meta.index,expected,nonce:chunk.nonce,nonceKey};
  }
  async function begin({sessionId,manifest,key}={}){
   if(typeof sessionId!=='string'||!ID.test(sessionId))throw Error('Ungültige Staging-ID');
   if(usedIds.has(sessionId)||sessions.has(sessionId))throw Error('Staging-ID bereits verwendet');
   if(!key||key.type!=='secret'||key.extractable!==false||key.algorithm?.name!=='AES-GCM'||key.algorithm?.length!==256)throw Error('Nicht exportierbarer AES-256-GCM-Schlüssel erforderlich');
   chunkCodec.validateManifest(manifest);const manifestHash=await chunkCodec.manifestHash(manifest);
   const state={sessionId,manifest:copy(manifest),manifestHash,key,status:'pending',accepted:new Map(),acceptedNonces:new Set(),stored:new Map(),nonces:new Set(),result:null,cleaned:false};
   usedIds.add(sessionId);sessions.set(sessionId,state);
   const abort=async()=>{
    if(state.status==='complete')throw Error('Staging-Sitzung bereits complete');
    if(state.status==='aborted')return {state:'aborted',changed:false};
    failState(state);return {state:'aborted',changed:true};
   };
   const cleanup=async()=>{
    if(state.cleaned)return {state:state.status,cleaned:true};
    if(state.status==='pending')await abort();
    await hook('beforeCleanup',state);
    state.accepted.clear();state.acceptedNonces.clear();state.stored.clear();state.nonces.clear();state.result=null;state.cleaned=true;
    return {state:state.status,cleaned:true};
   };
   const accept=async(chunk,{signal}={})=>{
    pending(state);if(signal?.aborted){await abort();throw Error('Staging abgebrochen')}
    const details=validateChunk(state,chunk);
    const plainBytes=await containerCrypto.decrypt({key:state.key,container:chunk});
    if(plainBytes.byteLength!==details.expected.size||hex(await crypto.subtle.digest('SHA-256',plainBytes))!==details.expected.sha256)throw Error('AES-Chunkprüfung fehlgeschlagen');
    if(signal?.aborted||state.status!=='pending'){if(state.status==='pending')await abort();throw Error('Staging abgebrochen')}
    const receipt=Object.freeze({sessionId,index:details.index,nonce:details.nonce,nonceKey:details.nonceKey,chunk:copy(chunk)});state.accepted.set(details.index,receipt);state.acceptedNonces.add(details.nonceKey);return receipt;
   };
   const store=async(receipt,{signal}={})=>{
    pending(state);if(!receipt||receipt.sessionId!==state.sessionId||state.accepted.get(receipt.index)!==receipt)throw Error('Chunkannahme ungültig');
    if(signal?.aborted){await abort();throw Error('Staging abgebrochen')}
    try{await hook('beforeStore',state,receipt)}catch(error){if(state.status==='pending'&&state.accepted.get(receipt.index)===receipt){state.accepted.delete(receipt.index);state.acceptedNonces.delete(receipt.nonceKey)}throw error}
    if(signal?.aborted||state.status!=='pending'){if(state.status==='pending')await abort();throw Error('Staging abgebrochen')}
    state.accepted.delete(receipt.index);state.acceptedNonces.delete(receipt.nonceKey);state.stored.set(receipt.index,receipt.chunk);state.nonces.add(receipt.nonceKey);return {state:'pending',stored:true,index:receipt.index};
   };
   const write=async(chunk,options={})=>store(await accept(chunk,options),options);
   const complete=async()=>{
    pending(state);try{
     if(state.accepted.size)throw Error('Chunks angenommen, aber noch nicht gespeichert');
     if(state.stored.size!==state.manifest.total_count)throw Error('Chunks unvollständig');
     await hook('beforeComplete',state);
     const ordered=[];for(let index=0;index<state.manifest.total_count;index++){if(!state.stored.has(index))throw Error('Chunk fehlt');ordered.push(state.stored.get(index))}
     const result=chunkCodec.assemble(state.manifest,ordered);state.result=result;state.status='complete';return result;
    }catch(error){failState(state);throw error}
   };
   const result=()=>{if(state.status!=='complete'||state.cleaned||!state.result)throw Error('Staging-Ergebnis noch nicht freigegeben');return state.result};
   const inspect=()=>Object.freeze({state:state.status,stored_indices:[...state.stored.keys()].sort((a,b)=>a-b),accepted_indices:[...state.accepted.keys()].sort((a,b)=>a-b),stored_count:state.stored.size,expected_count:state.manifest.total_count,cleaned:state.cleaned});
   return Object.freeze({id:sessionId,status:()=>state.status,accept,store,write,complete,abort,cleanup,result,inspect});
  }
  return Object.freeze({begin,states:Object.freeze([...STATES])});
 }
 return Object.freeze({create});
});

'use strict';
// Isolated AES-256-GCM container. No password storage, UI, file I/O or restore writes.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Crypto=api;})(typeof window!=='undefined'?window:null,function(){
 const FORMAT='haushaltsapp-backup-v4-encrypted',VERSION=1,ALGORITHM='AES-256-GCM',NONCE_BYTES=12,MAX_PLAINTEXT=64*1024*1024,HEX64=/^[a-f0-9]{64}$/,ID=/^[A-Za-z0-9_-]{1,128}$/;
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
 const bytes=x=>x instanceof Uint8Array?x:new Uint8Array(x);
 const b64=x=>{let s='';for(const n of x)s+=String.fromCharCode(n);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
 const unb64=s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]*$/.test(s))throw Error('Ungültige Binärdarstellung');const p=s.replace(/-/g,'+').replace(/_/g,'/');if(p.length%4===1)throw Error('Ungültige Binärdarstellung');const raw=atob(p+'='.repeat((4-p.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))};
 const canonical=o=>{if(Array.isArray(o))return '['+o.map(canonical).join(',')+']';if(plain(o))return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}';return JSON.stringify(o)};
 function validateCrypto(crypto){if(!crypto||!crypto.subtle||typeof crypto.subtle.encrypt!=='function'||typeof crypto.subtle.decrypt!=='function'||typeof crypto.getRandomValues!=='function')throw Error('WebCrypto AES-GCM nicht verfügbar')}
 function validateKey(key){if(!key||key.type!=='secret'||key.algorithm?.name!=='AES-GCM'||key.algorithm?.length!==256)throw Error('AES-256-GCM-Schlüssel erforderlich')}
 function validateAad(aad){if(!plain(aad)||aad.format!==FORMAT||aad.version!==VERSION||!['browser','mobile','backend'].includes(aad.source)||!ID.test(aad.export_id||'')||!HEX64.test(aad.manifest_hash))throw Error('Ungültige authentifizierte Metadaten');const keys=Object.keys(aad).sort(),base=['export_id','format','manifest_hash','source','version'];if(!own(aad,'chunk')){if(keys.join(',')!==base.join(','))throw Error('Ungültige authentifizierte Metadaten');return}if(keys.join(',')!=='chunk,export_id,format,manifest_hash,source,version'||!plain(aad.chunk)||Object.keys(aad.chunk).sort().join(',')!=='index,plain_hash,plain_size,total_count,total_size'||!Number.isSafeInteger(aad.chunk.index)||aad.chunk.index<0||!Number.isSafeInteger(aad.chunk.total_count)||aad.chunk.total_count<1||aad.chunk.index>=aad.chunk.total_count||!Number.isSafeInteger(aad.chunk.total_size)||aad.chunk.total_size<1||!Number.isSafeInteger(aad.chunk.plain_size)||aad.chunk.plain_size<1||aad.chunk.plain_size>64*1024*1024||!HEX64.test(aad.chunk.plain_hash))throw Error('Ungültige Chunk-AAD')}
 function create({crypto}={}){
  validateCrypto(crypto);const used=new Set();
  async function encrypt({key,plaintext,source,exportId,manifestHash,chunk}){
   validateKey(key);const data=bytes(plaintext);if(data.byteLength>MAX_PLAINTEXT)throw Error('Backupinhalt zu groß');
   const aad={format:FORMAT,version:VERSION,source,export_id:exportId,manifest_hash:manifestHash,...(chunk?{chunk}: {})};validateAad(aad);
   let nonce;do{nonce=crypto.getRandomValues(new Uint8Array(NONCE_BYTES))}while(used.has(b64(nonce)));used.add(b64(nonce));
   const additional=encoder.encode(canonical(aad));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData:additional,tagLength:128},key,data);
   return Object.freeze({format:FORMAT,container_version:VERSION,algorithm:ALGORITHM,key_mode:'external-key',kdf:{name:'argon2id',status:'external-implementation-required'},nonce:b64(nonce),aad, ciphertext:b64(new Uint8Array(cipher))});
  }
  async function decrypt({key,container}){
   validateKey(key);if(!plain(container)||container.format!==FORMAT||container.container_version!==VERSION||container.algorithm!==ALGORITHM||container.key_mode!=='external-key'||!plain(container.kdf)||container.kdf.name!=='argon2id'||container.kdf.status!=='external-implementation-required')throw Error('Ungültiger verschlüsselter Container');
   validateAad(container.aad);const nonce=unb64(container.nonce),cipher=unb64(container.ciphertext);if(nonce.length!==NONCE_BYTES||cipher.length<16)throw Error('Ungültiger verschlüsselter Container');
   try{return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:nonce,additionalData:encoder.encode(canonical(container.aad)),tagLength:128},key,cipher))}catch{throw Error('Backup konnte nicht authentifiziert oder entschlüsselt werden')}
  }
  return Object.freeze({encrypt,decrypt,MAX_PLAINTEXT,FORMAT,VERSION});
 }
 function derivePasswordKey(){throw Error('Argon2id ist in dieser Laufzeit nicht als geprüfte Bibliothek verfügbar; Passwortableitung BLOCKED')}
 return Object.freeze({create,derivePasswordKey,FORMAT,VERSION,MAX_PLAINTEXT});
});


'use strict';
// Device-independent recovery envelope. The Windows Credential Manager is not part of this protocol.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4KeyRecovery=api;})(typeof window!=='undefined'?window:null,function(){
 const VERSION=1,ITERATIONS=310000,ENC='AES-GCM';
 const bytes=v=>v instanceof Uint8Array?v:new Uint8Array(v);
 const b64=v=>{let s='';for(const b of bytes(v))s+=String.fromCharCode(b);return btoa(s)};
 const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const cryptoApi=()=>{if(!globalThis.crypto?.subtle)throw Error('WebCrypto nicht verfügbar');return globalThis.crypto};
 async function derive(passphrase,salt){if(typeof passphrase!=='string'||passphrase.length<12)throw Error('Wiederherstellungspassphrase muss mindestens 12 Zeichen haben');const c=cryptoApi(),base=await c.subtle.importKey('raw',new TextEncoder().encode(passphrase),'PBKDF2',false,['deriveKey']);return c.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},base,{name:ENC,length:256},false,['encrypt','decrypt'])}
 async function createRecoveryEnvelope(rawKey,passphrase){const c=cryptoApi(),salt=c.getRandomValues(new Uint8Array(16)),nonce=c.getRandomValues(new Uint8Array(12)),key=await derive(passphrase,salt),ciphertext=await c.subtle.encrypt({name:ENC,iv:nonce,additionalData:new TextEncoder().encode('haushaltsapp-recovery-v1')},key,bytes(rawKey));return {version:VERSION,kdf:'PBKDF2-SHA-256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:b64(salt),nonce:b64(nonce),ciphertext:b64(new Uint8Array(ciphertext))}}
 async function unlockRecoveryEnvelope(envelope,passphrase){if(!envelope||envelope.version!==VERSION||envelope.kdf!=='PBKDF2-SHA-256'||envelope.cipher!=='AES-256-GCM')throw Error('Ungültige Wiederherstellungshülle');const c=cryptoApi(),key=await derive(passphrase,unb64(envelope.salt));try{return new Uint8Array(await c.subtle.decrypt({name:ENC,iv:unb64(envelope.nonce),additionalData:new TextEncoder().encode('haushaltsapp-recovery-v1')},key,unb64(envelope.ciphertext)))}catch{throw Error('Wiederherstellungspassphrase oder Hülle ungültig')}}
 return Object.freeze({VERSION,ITERATIONS,createRecoveryEnvelope,unlockRecoveryEnvelope});
});

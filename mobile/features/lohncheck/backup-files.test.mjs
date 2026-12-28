import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState} from './lib/store.mjs';
import {makeFullBackup} from './lib/backup.mjs';
import {importBackupFile,exportBackupFile} from './lib/backup-files.mjs';

const fakeCrypto={
 async random(length){return new Uint8Array(length).fill(19)},
 async derive(password,salt){const key=new Uint8Array(32);for(let i=0;i<32;i++)key[i]=password[i%password.length]^salt[i%salt.length];return key},
 async encrypt(key,clear){const sealed=new Uint8Array(clear.length+28);let tag=0;for(let i=0;i<clear.length;i++){sealed[i+12]=clear[i]^key[i%32];tag^=sealed[i+12]}sealed.fill(tag,clear.length+12);return sealed},
 async decrypt(key,sealed){const clear=new Uint8Array(sealed.length-28);let tag=0;for(let i=0;i<clear.length;i++){clear[i]=sealed[i+12]^key[i%32];tag^=sealed[i+12]}if(!sealed.subarray(clear.length+12).every(value=>value===tag))throw Error('authentication failed');return clear},
};

test('full backup above legacy text limit remains encrypted and can cross file boundary',async()=>{
 const content=new Uint8Array(1_300_000);for(let i=0;i<content.length;i++)content[i]=i%251;
 const raw=await makeFullBackup(emptyState(),[{name:'synthetic-large.pdf',mimeType:'application/pdf',bytes:content}],'long synthetic backup passphrase',fakeCrypto);
 assert.ok(raw.length>4_000_000);
 let stored=raw,removed=false,sharedUri='';
 const file={uri:'cache/full-backup.json',size:async()=>stored.length,read:async()=>stored,write:async value=>{stored=value},remove:async()=>{removed=true}};
 const imported=await importBackupFile({pick:async()=>({canceled:false,assets:[{uri:file.uri,size:raw.length}]}),openCacheCopy:()=>file});
 assert.equal(imported,raw);assert.equal(removed,true);
 const exported=await exportBackupFile(raw,{available:async()=>true,create:async()=>file,share:async uri=>{sharedUri=uri}},()=>true);
 assert.equal(exported,true);assert.equal(sharedUri,file.uri);assert.equal(removed,true);
});

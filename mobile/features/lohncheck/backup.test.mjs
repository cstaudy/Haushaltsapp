import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState} from './lib/store.mjs';
import {makeBackup,makeFullBackup,readBackup,readBackupPackage,parseBackup,FULL_BACKUP_DOCUMENT_LIMIT} from './lib/backup.mjs';

const fakeCrypto={
 async random(length){return new Uint8Array(length).fill(19)},
 async derive(password,salt){const key=new Uint8Array(32);for(let i=0;i<32;i++)key[i]=password[i%password.length]^salt[i%salt.length];return key},
 async encrypt(key,clear){const sealed=new Uint8Array(clear.length+28);sealed.fill(31,0,12);let tag=0;for(let i=0;i<clear.length;i++){sealed[i+12]=clear[i]^key[i%key.length];tag^=clear[i]^key[i%key.length]}sealed.fill(tag,clear.length+12);return sealed},
 async decrypt(key,sealed){const clear=new Uint8Array(sealed.length-28);let tag=0;for(let i=0;i<clear.length;i++){clear[i]=sealed[i+12]^key[i%key.length];tag^=clear[i]^key[i%key.length]}if(!sealed.subarray(clear.length+12).every(value=>value===tag))throw Error('authentication failed');return clear},
};

test('legacy encrypted text backup still restores through package reader',async()=>{
 const state=emptyState();state.targets['2026-03']=160;
 const raw=await makeBackup(state,'long synthetic backup passphrase',fakeCrypto);
 const restored=await readBackupPackage(raw,'long synthetic backup passphrase',fakeCrypto);
 assert.deepEqual(restored.state,state);assert.deepEqual(restored.documents,[]);
 assert.deepEqual(await readBackup(raw,'long synthetic backup passphrase',fakeCrypto),state);
});

test('full encrypted backup includes original bytes and metadata only inside AES-GCM envelope',async()=>{
 const state=emptyState();state.targets['2026-04']=152;
 const documents=[{name:'synthetic-april.txt',mimeType:'text/plain',bytes:new TextEncoder().encode('SYNTHETIC NET 2345.67')},{name:'scan.pdf',mimeType:'application/pdf',bytes:new Uint8Array([37,80,68,70,45,49])}];
 const raw=await makeFullBackup(state,documents,'long synthetic backup passphrase',fakeCrypto);
 assert.equal(parseBackup(raw).format,'lohncheck-native-backup-v2');
 assert.equal(raw.includes('synthetic-april.txt'),false);assert.equal(raw.includes('SYNTHETIC NET'),false);
 const restored=await readBackupPackage(raw,'long synthetic backup passphrase',fakeCrypto);
 assert.deepEqual(restored.state,state);assert.equal(restored.documents.length,2);
 assert.deepEqual(restored.documents.map(item=>item.name),['synthetic-april.txt','scan.pdf']);
 assert.deepEqual(restored.documents[0].bytes,documents[0].bytes);assert.deepEqual(restored.documents[1].bytes,documents[1].bytes);
});

test('full backup rejects unbounded, unsafe and duplicate document input',async()=>{
 const state=emptyState(),one={name:'same.txt',mimeType:'text/plain',bytes:new Uint8Array([1,2,3])};
 await assert.rejects(makeFullBackup(state,[{...one,name:'../same.txt'}],'long synthetic backup passphrase',fakeCrypto),/Dokument im Backup ungültig/);
 await assert.rejects(makeFullBackup(state,[one,{...one,name:'copy.txt'}],'long synthetic backup passphrase',fakeCrypto),/Doppelte Originaldateien/);
 await assert.rejects(makeFullBackup(state,[{name:'large.bin',mimeType:'application/octet-stream',bytes:new Uint8Array(FULL_BACKUP_DOCUMENT_LIMIT+1)}],'long synthetic backup passphrase',fakeCrypto),/überschreiten 8 MB/);
});

test('full backup rejects wrong passphrase and tampered encrypted content',async()=>{
 const raw=await makeFullBackup(emptyState(),[{name:'synthetic.txt',mimeType:'text/plain',bytes:new Uint8Array([7,8,9])}],'long synthetic backup passphrase',fakeCrypto);
 await assert.rejects(readBackupPackage(raw,'incorrect synthetic backup passphrase',fakeCrypto),/Passphrase falsch/);
 const envelope=JSON.parse(raw),tamper=envelope.sealed[24]==='0'?'1':'0';envelope.sealed=envelope.sealed.slice(0,24)+tamper+envelope.sealed.slice(25);
 await assert.rejects(readBackupPackage(JSON.stringify(envelope),'long synthetic backup passphrase',fakeCrypto),/Passphrase falsch/);
});

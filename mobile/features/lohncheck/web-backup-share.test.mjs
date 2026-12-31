import test from 'node:test';
import assert from 'node:assert/strict';
import {shareEncryptedBackupWeb} from './lib/web-backup-share.mjs';

test('shares the encrypted backup as a file when the browser supports file sharing',async()=>{
 const calls=[];
 class FakeFile{constructor(parts,name,options){this.parts=parts;this.name=name;this.options=options}}
 const result=await shareEncryptedBackupWeb({bytes:new Uint8Array([1,2,3]),navigatorObject:{canShare:({files})=>files[0].name.endsWith('.json'),share:async value=>calls.push(value)},FileConstructor:FakeFile});
 assert.equal(result,'shared');assert.equal(calls.length,1);assert.equal(calls[0].files[0].options.type,'application/json');
});

test('downloads the encrypted backup locally when file sharing is unavailable',async()=>{
 const events=[];
 class FakeBlob{constructor(parts,options){this.parts=parts;this.options=options}}
 const anchor={style:{},click(){events.push(['click',this.href,this.download])},remove(){events.push(['remove'])}};
 const result=await shareEncryptedBackupWeb({bytes:new Uint8Array([7,8,9]),name:'LohnCheck-Backup.json',navigatorObject:{share:async()=>{throw Error('must not share a URL')}},documentObject:{body:{appendChild(){events.push(['append'])}},createElement:()=>anchor},urlObject:{createObjectURL:blob=>{assert.equal(blob.options.type,'application/json');return 'blob:encrypted-backup'},revokeObjectURL:url=>events.push(['revoke',url])},BlobConstructor:FakeBlob,FileConstructor:undefined});
 assert.equal(result,'download');assert.deepEqual(events.slice(0,3),[['append'],['click','blob:encrypted-backup','LohnCheck-Backup.json'],['remove']]);
});

test('rejects invalid names and oversized or empty encrypted payloads',async()=>{
 await assert.rejects(shareEncryptedBackupWeb({bytes:new Uint8Array(),name:'backup.json'}),/Ungültige verschlüsselte Backup-Datei/);
 await assert.rejects(shareEncryptedBackupWeb({bytes:new Uint8Array([1]),name:'../backup.json'}),/Ungültige verschlüsselte Backup-Datei/);
});

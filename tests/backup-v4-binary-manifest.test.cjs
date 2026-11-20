'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const {create}=require('../public-demo/backup-v4-binary-manifest.js');
const codec=create({crypto:webcrypto});
const blob=(text,type='text/plain')=>new Blob([text],{type});
const empty=()=>({photos:[],documents:[]});
test('empty manifest roundtrip',async()=>{const g=empty(),m=await codec.build(g);assert.deepEqual(m,{version:2,algorithm:'SHA-256',files:[]});assert.equal(await codec.verify(m,g),true)});
test('synthetic document SHA-256 is deterministic',async()=>{const g={photos:[],documents:[{id:'doc_1',blob:blob('abc')}]},m=await codec.build(g);assert.equal(m.files[0].sha256,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');assert.equal(await codec.verify(m,g),true)});
test('tampered bytes fail verification',async()=>{const g={photos:[],documents:[{id:'doc_1',blob:blob('abc')}]},m=await codec.build(g);await assert.rejects(codec.verify(m,{photos:[],documents:[{id:'doc_1',blob:blob('abd')}]}),/Manifest stimmt/)});
test('photo and document have independent IDs',async()=>{const g={photos:[{id:1,blob:blob('image','image/png')}],documents:[{id:'1',blob:blob('text')}]};assert.equal((await codec.build(g)).files.length,2)});
test('duplicate IDs rejected',async()=>{await assert.rejects(codec.build({photos:[],documents:[{id:'a',blob:blob('x')},{id:'a',blob:blob('y')}]}),/Doppelte/)});
test('invalid types and zero bytes rejected',async()=>{await assert.rejects(codec.build({photos:[{id:1,blob:blob('x','application/pdf')}],documents:[]}),/Dateityp/);await assert.rejects(codec.build({photos:[],documents:[{id:'a',blob:blob('')}]}),/Ungültige Datei/)});
test('oversized document rejected',async()=>{await assert.rejects(codec.build({photos:[],documents:[{id:'a',blob:new Blob([new Uint8Array(1024*1024+1)],{type:'text/plain'})}]}),/Ungültige Datei/)});
test('invalid manifest version rejected',async()=>{await assert.rejects(codec.verify({version:1,algorithm:'SHA-256',files:[]},empty()),/Ungültiges Manifest/)});
test('missing SHA-256 rejected before build',()=>assert.throws(()=>create({crypto:{}}),/SHA-256/));

test('unexpected top-level manifest field rejected',async()=>{
 const g=empty(),m=await codec.build(g);m.unexpected='value';
 await assert.rejects(codec.verify(m,g),/Ungültiges Manifest/);
});
test('unexpected file field and malformed digest rejected',async()=>{
 const g={photos:[],documents:[{id:'d',blob:blob('synthetic')}]};
 const extra=await codec.build(g);extra.files[0].unexpected='value';
 await assert.rejects(codec.verify(extra,g),/Ungültiges Manifest/);
 const invalid=await codec.build(g);invalid.files[0].sha256='bad';
 await assert.rejects(codec.verify(invalid,g),/Ungültiges Manifest/);
});

const doc=()=>({id:'doc_1',blob:new Blob(['abc'],{type:'text/csv'}),metadata:{id:'doc_1',name:'konto.csv',size:3,month:'2026-11',createdAt:'2026-11-20T05:00:00.000Z'}});
test('document metadata SHA-256 is included and verified',async()=>{
 const g={photos:[],documents:[doc()]},m=await codec.build(g);
 assert.match(m.files[0].metadataSha256,/^[a-f0-9]{64}$/);
 assert.equal(await codec.verify(m,g),true);
});
test('tampered document month is detected',async()=>{
 const g={photos:[],documents:[doc()]},m=await codec.build(g);
 const changed=doc();changed.metadata.month='2026-10';
 await assert.rejects(codec.verify(m,{photos:[],documents:[changed]}),/Manifest stimmt/);
});
test('tampered document filename is detected',async()=>{
 const g={photos:[],documents:[doc()]},m=await codec.build(g);
 const changed=doc();changed.metadata.name='anders.csv';
 await assert.rejects(codec.verify(m,{photos:[],documents:[changed]}),/Manifest stimmt/);
});
test('removed document metadata is detected',async()=>{
 const g={photos:[],documents:[doc()]},m=await codec.build(g);
 await assert.rejects(codec.verify(m,{photos:[],documents:[{id:'doc_1',blob:doc().blob}]}),/Manifest stimmt/);
});
test('invalid metadata and malformed metadata digest are rejected',async()=>{
 const changed=doc();changed.metadata.size=4;
 await assert.rejects(codec.build({photos:[],documents:[changed]}),/Dokumentmetadaten/);
 const g={photos:[],documents:[doc()]},m=await codec.build(g);m.files[0].metadataSha256='bad';
 await assert.rejects(codec.verify(m,g),/Ungültiges Manifest/);
});

test('strict V2 mode rejects documents without metadata',async()=>{
 const strict=create({crypto:webcrypto,requireDocumentMetadata:true});
 await assert.rejects(strict.build({photos:[],documents:[{id:'d',blob:blob('abc')}] }),/Dokumentmetadaten fehlen/);
});
test('strict V2 mode hashes and verifies document metadata',async()=>{
 const strict=create({crypto:webcrypto,requireDocumentMetadata:true});
 const item={id:'d',blob:blob('abc','text/csv'),metadata:{id:'d',name:'konto.csv',size:3,month:'2026-11',createdAt:'2026-11-20T12:00:00.000Z'}};
 const groups={photos:[],documents:[item]},manifest=await strict.build(groups);
 assert.match(manifest.files[0].metadataSha256,/^[a-f0-9]{64}$/);
 assert.equal(await strict.verify(manifest,groups),true);
});
test('strict V2 mode rejects tampered metadata and Windows path separators',async()=>{
 const strict=create({crypto:webcrypto,requireDocumentMetadata:true});
 const item={id:'d',blob:blob('abc','text/csv'),metadata:{id:'d',name:'konto.csv',size:3,month:'2026-11',createdAt:'2026-11-20T12:00:00.000Z'}};
 const groups={photos:[],documents:[item]},manifest=await strict.build(groups);
 await assert.rejects(strict.verify(manifest,{photos:[],documents:[{...item,metadata:{...item.metadata,month:'2026-10'}}]}),/Manifest stimmt/);
 await assert.rejects(strict.build({photos:[],documents:[{...item,metadata:{...item.metadata,name:'folder\\konto.csv'}}]}),/Dokumentmetadaten/);
});

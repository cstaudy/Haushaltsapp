'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-document-bridge.js');
const codec=require('../public-demo/backup-v4-documents.js');
const bridge=create({documentsCodec:codec});
const fixture=()=>[{id:'d_1',name:'konto.csv',size:4,month:'2026-11',createdAt:'2026-11-20T05:00:00.000Z',file:new Blob(['test'],{type:'text/csv'})}];
test('native document metadata and file roundtrip',async()=>{
 const staged=await bridge.toStage(fixture());
 const restored=await bridge.fromStage(staged);
 assert.deepEqual(restored.map(({file,...meta})=>meta),fixture().map(({file,...meta})=>meta));
 assert.equal(await restored[0].file.text(),'test');
});
test('missing metadata fails closed',async()=>{
 const staged=await bridge.toStage(fixture());delete staged[0].metadata;
 await assert.rejects(bridge.fromStage(staged),/Dokumentmetadaten fehlen/);
});
test('mismatched document ID fails closed',async()=>{
 const staged=await bridge.toStage(fixture());staged[0].id='other';
 await assert.rejects(bridge.fromStage(staged),/Dokumentmetadaten fehlen/);
});
test('invalid month rejected',async()=>{
 const records=fixture();records[0].month='2026-99';
 await assert.rejects(bridge.toStage(records),/Dokumentmonat/);
});
test('invalid size rejected on restoration',async()=>{
 const staged=await bridge.toStage(fixture());staged[0].metadata.size=5;
 await assert.rejects(bridge.fromStage(staged),/Größe/);
});
test('extra metadata rejected',async()=>{
 const staged=await bridge.toStage(fixture());staged[0].metadata.extra='x';
 await assert.rejects(bridge.fromStage(staged),/Dokumentmetadaten fehlen/);
});

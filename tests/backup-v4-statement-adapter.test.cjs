'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,DB,STORE}=require('../public-demo/backup-v4-statement-adapter.js');
const codec=require('../public-demo/backup-v4-documents.js');
const record=()=>({id:'doc_1',name:'konto.csv',size:4,month:'2026-11',createdAt:'2026-11-20T10:00:00.000Z',file:new Blob(['test'],{type:'text/csv'})});
test('production document DB and keyPath store names',()=>{assert.equal(DB,'haushaltsapp-demo-statement-docs-v1');assert.equal(STORE,'documents')});
test('missing IndexedDB or codec fails closed',()=>{assert.throws(()=>create({documentsCodec:codec}),/Konfiguration/);assert.throws(()=>create({indexedDB:{open(){}}}),/Konfiguration/)});
test('invalid document rejects before IndexedDB open',async()=>{
 let opens=0;const adapter=create({indexedDB:{open(){opens++;throw Error('should not open')}},documentsCodec:codec});
 const bad=record();bad.month='2026-99';
 await assert.rejects(adapter.replace([bad]),/Dokumentmonat/);assert.equal(opens,0);
});
test('duplicate document IDs reject before writes',async()=>{
 let opens=0;const adapter=create({indexedDB:{open(){opens++;throw Error('should not open')}},documentsCodec:codec});
 await assert.rejects(adapter.replace([record(),record()]),/Doppelte Dokument-ID/);assert.equal(opens,0);
});

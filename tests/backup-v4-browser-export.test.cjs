'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const core=require('../public-demo/backup-v4-browser-export.js');
const createHashProvider=require('./backup-v4-test-hash-provider.cjs');
const manifest=require('../public-demo/backup-v4-binary-manifest.js').create({crypto:globalThis.crypto,hashProvider:createHashProvider(),hashMode:'incremental'});
const blob=(text,type='text/plain')=>new Blob([text],{type});
function fixture({photos=[{id:1,blob:blob('photo','image/png')}],documents=[{id:'doc_1',blob:blob('statement','text/plain'),metadata:{id:'doc_1',name:'statement.txt',size:9,month:'2026-11',createdAt:'2026-11-23T10:00:00.000Z'}}]}={}){return {household:{snapshot:async()=>({current:JSON.stringify({entries:[]}),previous:null,archive:'[]'})},photo:{snapshot:async()=>photos},statement:{snapshot:async()=>documents}}}
const run=async opts=>core.exportBrowser({adapters:fixture(opts),manifest,crypto:globalThis.crypto});
test('browser export rejects the legacy buffered manifest mode',async()=>{const legacy=require('../public-demo/backup-v4-binary-manifest.js').create({crypto:globalThis.crypto,hashMode:'legacy-buffered'});await assert.rejects(core.exportBrowser({adapters:fixture(),manifest:legacy,crypto:globalThis.crypto}),/Inkrementeller SHA-256-Provider erforderlich/) });
test('complete browser inventory includes empty previous snapshot and files',async()=>{const x=await run();assert.equal(x.source_complete,true);assert.equal(x.ready_for_user_export,false);assert.equal(x.store_inventory['household.previous'].count,0);assert.equal(x.store_inventory['receipts.images'].count,1);assert.equal(x.store_inventory['statements.documents'].count,1)});
test('empty browser stores are represented, not omitted',async()=>{const x=await run({photos:[],documents:[]});assert.equal(x.manifest.files.length,0);assert.equal(x.store_inventory['receipts.images'].count,0);assert.equal(x.store_inventory['statements.documents'].count,0)});
test('missing or unreadable statement source aborts before result',async()=>{const adapters=fixture();adapters.statement={snapshot:async()=>{throw Error('IndexedDB unreadable')}};await assert.rejects(core.exportBrowser({adapters,manifest,crypto:globalThis.crypto}),/IndexedDB unreadable/)});
test('document metadata and bytes mismatch aborts',async()=>{await assert.rejects(run({documents:[{id:'doc_1',blob:blob('changed','text/plain'),metadata:{id:'doc_1',name:'statement.txt',size:9,month:'2026-11',createdAt:'2026-11-23T10:00:00.000Z'}}]}),/Dokumentmetadaten/) });
test('foreign source classes are rejected',async()=>{await assert.rejects(core.exportBrowser({...fixture(),mobile:{},manifest,crypto:globalThis.crypto}),/Fremde Quellenklassen/) });


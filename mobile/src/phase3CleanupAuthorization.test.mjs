import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizeLocalFileCleanup as authorize} from './phase3CleanupAuthorization.mjs';

const path='1_1000_abcdef.pdf';
const now=Date.parse('2026-11-20T12:00:00Z');
const row=()=>({household_id:1,relative_path:path,removed_at:'2026-10-01 00:00:00',document_name:'Bon',mime_type:'application/pdf',document_type:'receipt',entry_id:null,sha256:'a'.repeat(64)});
const run=(overrides={})=>{const selectedRetention=row();return authorize({householdId:1,path,selectedRetention,retention:[{...selectedRetention}],documents:[],filenames:[path],now,...overrides});};
test('authorizes only unchanged expired unreferenced file',()=>assert.deepEqual(run(),{authorized:true,reason:'eligible'}));
test('blocks modified metadata and missing selected row',()=>{
 assert.equal(run({retention:[{...row(),document_name:'Changed'}]}).reason,'changed_retention');
 assert.equal(run({retention:[]}).reason,'changed_retention');
});
test('blocks duplicate retention entries',()=>assert.equal(run({retention:[row(),row()]}).reason,'changed_retention'));
test('blocks referenced files in any household',()=>assert.equal(run({documents:[{household_id:2,relative_path:path}]}).reason,'incomplete_references'));
test('blocks missing files and incomplete inventories',()=>{
 assert.equal(run({filenames:[]}).reason,'missing');
 assert.equal(run({documents:[{relative_path:null}]}).reason,'incomplete_references');
 assert.equal(run({documents:null}).reason,'incomplete_inventory');
});
test('blocks files younger than 30 days',()=>assert.equal(run({retention:[{...row(),removed_at:'2026-11-19 00:00:00'}],selectedRetention:{...row(),removed_at:'2026-11-19 00:00:00'}}).reason,'waiting'));
test('blocks unsafe path and invalid clock',()=>{
 assert.equal(run({path:'../outside'}).authorized,false);
 assert.equal(run({now:NaN}).reason,'invalid_inventory');
});

test('blocks ambiguous duplicate file inventory',()=>{
 assert.deepEqual(run({filenames:[path,path]}),{authorized:false,reason:'ambiguous_file_inventory'});
});


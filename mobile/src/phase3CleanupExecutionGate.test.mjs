import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateCleanupExecutionGate as gate} from './phase3CleanupExecutionGate.mjs';

const path='1_1000_abcdef.pdf';
const removed={household_id:1,relative_path:path,removed_at:'2026-10-01 00:00:00',document_name:'Fiktiver Bon',mime_type:'application/pdf',document_type:'receipt',entry_id:null,sha256:'a'.repeat(64)};
const base=()=>({
 householdId:1,currentHouseholdId:1,path,selectedRetention:{...removed},
 retention:[{...removed}],documents:[],filenames:[path],now:Date.parse('2026-11-21T00:00:00Z'),
 writersIdle:true,backupOrRestoreIdle:true,inventoryComplete:true,quarantineReady:true,journalReady:true
});
test('allows only a quarantined candidate after 30 days, never performs deletion',()=>{
 const result=gate(base());
 assert.deepEqual(result,{allowed:true,reason:'eligible_for_quarantine_only',read_only:true});
 assert.ok(Object.isFrozen(result));
});
test('fails closed if household switches or current household is unknown',()=>{
 for(const currentHouseholdId of [2,null,undefined,'1'])assert.equal(gate({...base(),currentHouseholdId}).reason,'household_changed');
});
test('blocks writers, backup/restore and unknown activity flags',()=>{
 for(const key of ['writersIdle','backupOrRestoreIdle']){
  for(const value of [false,undefined,null])assert.equal(gate({...base(),[key]:value}).allowed,false);
 }
});
test('requires complete inventory and recoverable quarantine/journal',()=>{
 for(const key of ['inventoryComplete','quarantineReady','journalReady']){
  for(const value of [false,undefined])assert.equal(gate({...base(),[key]:value}).allowed,false);
 }
});
test('blocks active reference, missing file, changed snapshot, duplicate and incomplete inventory',()=>{
 const cases=[
  {...base(),documents:[{household_id:1,relative_path:path}]},
  {...base(),filenames:[]},
  {...base(),retention:[{...removed,document_name:'Modified'}]},
  {...base(),retention:[{...removed},{...removed}]},
  {...base(),documents:[{household_id:1,relative_path:null}]}
 ];
 for(const input of cases)assert.equal(gate(input).allowed,false);
});
test('blocks under 30 days, future timestamp and unsafe paths',()=>{
 const younger={...removed,removed_at:'2026-11-20 00:00:00'};
 for(const input of [
  {...base(),selectedRetention:younger,retention:[younger]},
  {...base(),now:Date.parse('2026-09-01T00:00:00Z')},
  {...base(),path:'../secret'}
 ])assert.equal(gate(input).allowed,false);
});

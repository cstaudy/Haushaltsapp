import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCleanupJournal as audit,auditCleanupInventory} from './phase3CleanupJournalAudit.mjs';
const path='1_1000_abcdef.pdf';
const item=()=>({household_id:1,relative_path:path,removed_at:'2026-10-01 00:00:00',sha256:'a'.repeat(64),document_name:'Bon',mime_type:'application/pdf',document_type:'receipt',entry_id:null,snapshot_complete:1,state:'planned'});
const run=(changes={})=>audit({householdId:1,journal:[item()],retention:[item()],documents:[],originalNames:[path],quarantineNames:[],...changes});
test('planned original is retained',()=>assert.deepEqual(run(),[{path,action:'keep_original',reason:'move_not_started'}]));
test('interrupted move keeps quarantined copy',()=>assert.equal(run({originalNames:[],quarantineNames:[path]})[0].action,'keep_quarantine'));
test('active reference in quarantine requires review',()=>assert.equal(run({originalNames:[],quarantineNames:[path],documents:[{household_id:1,relative_path:path}]})[0].reason,'active_reference_needs_verified_restore'));
test('changed retention blocks recovery',()=>assert.equal(run({retention:[{...item(),sha256:'b'.repeat(64)}]})[0].reason,'changed_retention'));
test('duplicate original or quarantine inventory blocks recovery',()=>{
 assert.equal(run({originalNames:[path,path]})[0].reason,'ambiguous_inventory');
 assert.equal(run({originalNames:[],quarantineNames:[path,path]})[0].reason,'ambiguous_inventory');
});
test('unknown references fail closed',()=>assert.equal(run({documents:[{}]})[0].reason,'incomplete_references'));
test('missing inventory rejects the audit',()=>assert.throws(()=>run({quarantineNames:null}),/Unvollständige/));
test('duplicate journal rows block every copy',()=>assert.deepEqual(run({journal:[item(),item()]}).map(x=>x.reason),['duplicate_journal','duplicate_journal']));
test('missing retention row blocks recovery',()=>assert.equal(run({retention:[]})[0].reason,'changed_retention'));
test('unknown state cannot authorize any action',()=>assert.equal(run({journal:[{...item(),state:'unknown'}]})[0].action,'manual_review'));
test('duplicate journal paths across households block cleanup',()=>{
 assert.equal(run({journal:[item(),{...item(),household_id:2} ]})[0].reason,'duplicate_journal');
});
test('malformed retention row blocks all recovery decisions',()=>{
 assert.equal(run({retention:[item(),{relative_path:null} ]})[0].reason,'incomplete_retention');
});
test('malformed journal row fails closed',()=>{
 assert.throws(()=>run({journal:[item(),{}]}),/Unvollständiges Bereinigungsjournal/);
});
test('unknown household on active reference fails closed',()=>{
 assert.equal(run({documents:[{relative_path:path}]})[0].reason,'incomplete_references');
});
test('invalid filesystem inventory item fails closed',()=>{
 assert.equal(run({originalNames:[path,null]})[0].reason,'incomplete_file_inventory');
 assert.equal(run({quarantineNames:[{}]})[0].reason,'incomplete_file_inventory');
});
test('legacy journal row with incomplete snapshot requires manual review',()=>{
 assert.deepEqual(run({journal:[{...item(),snapshot_complete:0}]}),[{path,action:'manual_review',reason:'incomplete_snapshot'}]);
});
test('changed document metadata blocks recovery even if timestamp and hash match',()=>{
 assert.equal(run({retention:[{...item(),document_name:'Changed'}]})[0].reason,'changed_retention');
 assert.equal(run({retention:[{...item(),entry_id:42}]})[0].reason,'changed_retention');
});
test('cross-household retention collision blocks recovery',()=>{
 assert.equal(run({retention:[item(),{...item(),household_id:2} ]})[0].reason,'changed_retention');
});
test('database inventory adapter requires read-only proof and both file listings',()=>{
 const inventory={householdId:1,journal:[item()],retention:[item()],documents:[],read_only:true};
 assert.deepEqual(auditCleanupInventory(inventory,{originalNames:[path],quarantineNames:[]}),[{path,action:'keep_original',reason:'move_not_started'}]);
 assert.throws(()=>auditCleanupInventory({...inventory,read_only:false},{originalNames:[path],quarantineNames:[]}),/Ungültige Datenbankinventur/);
 assert.throws(()=>auditCleanupInventory(inventory,{originalNames:[path]}),/Unvollständige Bereinigungsinventur/);
});
test('inventory adapter retains cross-household reference protection',()=>{
 const inventory={householdId:1,journal:[item()],retention:[item()],documents:[{household_id:2,relative_path:path}],read_only:true};
 assert.equal(auditCleanupInventory(inventory,{originalNames:[path],quarantineNames:[]})[0].reason,'active_reference');
});

test('malformed SHA-256 requires manual review even when retention agrees',()=>{
 assert.equal(run({journal:[{...item(),sha256:null}],retention:[{...item(),sha256:null}]})[0].reason,'invalid_file_metadata');
 assert.equal(run({journal:[{...item(),sha256:'A'.repeat(64)}],retention:[{...item(),sha256:'A'.repeat(64)}]})[0].reason,'invalid_file_metadata');
});
test('MIME and extension mismatch requires manual review',()=>{
 assert.equal(run({journal:[{...item(),mime_type:'image/png'}],retention:[{...item(),mime_type:'image/png'}]})[0].reason,'invalid_file_metadata');
});

test('purged journal and absent file cannot prove a successful deletion',()=>{
 const purged={...item(),state:'purged'};
 assert.deepEqual(run({journal:[purged],retention:[purged],originalNames:[],quarantineNames:[]}),
  [{path,action:'manual_review',reason:'purge_not_independently_verified'}]);
});
test('purged journal with surviving file still requires review',()=>{
 const purged={...item(),state:'purged'};
 assert.equal(run({journal:[purged],retention:[purged]})[0].action,'manual_review');
});

test('purged journal with active reference must never be marked keep_original',()=>{
 const purged={...item(),state:'purged'};
 assert.deepEqual(run({journal:[purged],retention:[purged],
  documents:[{household_id:1,relative_path:path}]}),
  [{path,action:'manual_review',reason:'purge_not_independently_verified'}]);
});
test('purged journal with a quarantined copy still requires manual review',()=>{
 const purged={...item(),state:'purged'};
 assert.deepEqual(run({journal:[purged],retention:[purged],
  originalNames:[],quarantineNames:[path]}),
  [{path,action:'manual_review',reason:'purge_not_independently_verified'}]);
});

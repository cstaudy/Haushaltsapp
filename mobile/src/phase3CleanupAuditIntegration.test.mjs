import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCleanupInventory} from './phase3CleanupJournalAudit.mjs';
import {isCleanupAuditStillCurrent} from './phase3CleanupAuditRecheck.mjs';

// Integration contract: read-only SQLite inventory shape -> recovery audit ->
// post-hash recheck. No database or filesystem side effects.
const path='1_1000_abcdef.pdf';
const entry=()=>({id:1,created_at:'2026-10-01 00:00:00',household_id:1,relative_path:path,removed_at:'2026-10-01 00:00:00',
 sha256:'a'.repeat(64),mime_type:'application/pdf',document_name:'Bon',
 document_type:'receipt',entry_id:null,snapshot_complete:1,state:'planned'});
const inventory=()=>({read_only:true,householdId:1,journal:[entry()],retention:[entry()],documents:[]});
const inspect=(data,originalNames=[path],quarantineNames=[])=>auditCleanupInventory(data,{originalNames,quarantineNames});
const recheck=(before,decision,after,originalNames=[path],quarantineNames=[])=>
 isCleanupAuditStillCurrent({beforeEntry:before,afterInventory:after,beforeDecision:decision,
  afterDecisions:inspect(after,originalNames,quarantineNames)});

test('unchanged original survives audit and post-hash consistency check',()=>{
 const before=inventory(),after=inventory(),decision=inspect(before)[0];
 assert.equal(decision.action,'keep_original');
 assert.equal(recheck(before.journal[0],decision,after),true);
});
test('quarantined copy survives read-only recheck without granting deletion',()=>{
 const before=inventory(),after=inventory();
 before.journal[0].state='quarantined';after.journal[0].state='quarantined';
 const decision=inspect(before,[],[path])[0];
 assert.equal(decision.action,'keep_quarantine');
 assert.equal(recheck(before.journal[0],decision,after,[],[path]),true);
});
test('file disappears between inventories and verification fails',()=>{
 const before=inventory(),decision=inspect(before)[0];
 assert.equal(recheck(before.journal[0],decision,inventory(),[],[]),false);
});
test('new active reference changes recovery reason and invalidates prior verification',()=>{
 const before=inventory(),decision=inspect(before)[0],after=inventory();
 after.documents.push({household_id:1,relative_path:path});
 assert.equal(recheck(before.journal[0],decision,after),false);
});
test('cross-household journal collision is rejected after hashing',()=>{
 const before=inventory(),decision=inspect(before)[0],after=inventory();
 after.journal.push({...entry(),household_id:2});
 assert.equal(recheck(before.journal[0],decision,after),false);
});
test('purged journal never produces a verified retention decision',()=>{
 const before=inventory(),after=inventory();
 before.journal[0].state='purged';after.journal[0].state='purged';
 const decision=inspect(before,[],[])[0];
 assert.equal(decision.action,'manual_review');
 assert.equal(recheck(before.journal[0],decision,after,[],[]),false);
});
test('foreign-household filename is rejected throughout the audit chain',()=>{
 const before=inventory(),after=inventory();
 before.journal[0].relative_path='2_1000_abcdef.pdf';
 after.journal[0].relative_path='2_1000_abcdef.pdf';
 const decision=inspect(before)[0];
 assert.equal(decision.action,'manual_review');
 assert.equal(recheck(before.journal[0],decision,after),false);
});

test('replacement journal row with identical snapshot cannot pass recheck',()=>{
 const before=inventory(),after=inventory(),decision=inspect(before)[0];
 after.journal[0].id=2;
 assert.equal(recheck(before.journal[0],decision,after),false);
});

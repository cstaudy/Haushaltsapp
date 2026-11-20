import test from 'node:test';
import assert from 'node:assert/strict';
import {isCleanupAuditStillCurrent as current} from './phase3CleanupAuditRecheck.mjs';
const entry={id:1,created_at:'2026-10-01 00:00:00',household_id:1,relative_path:'1_1000_abcdef.pdf',removed_at:'2026-10-01 00:00:00',
 sha256:'a'.repeat(64),mime_type:'application/pdf',document_name:'Bon',
 document_type:'receipt',entry_id:null,state:'planned',snapshot_complete:1};
const decision={path:entry.relative_path,action:'keep_original',reason:'move_not_started'};
const check=(changes={})=>current({beforeEntry:entry,afterInventory:{read_only:true,householdId:1,journal:[{...entry}]},
 beforeDecision:decision,afterDecisions:[{...decision}],...changes});
test('unchanged journal snapshot and decision pass diagnostic recheck',()=>assert.equal(check(),true));
test('duplicate journal paths across households fail closed',()=>{
 assert.equal(check({afterInventory:{read_only:true,householdId:1,journal:[entry,{...entry,household_id:2}]}}),false);
});
test('state and metadata changes fail closed',()=>{
 for(const changed of [{state:'quarantined'},{sha256:'b'.repeat(64)},{snapshot_complete:0},{document_name:'Changed'}])
  assert.equal(check({afterInventory:{read_only:true,householdId:1,journal:[{...entry,...changed}]}}),false);
});
test('recovery reason change fails even when action stays unchanged',()=>{
 assert.equal(check({afterDecisions:[{...decision,reason:'active_reference'}]}),false);
});
test('missing evidence and duplicate decisions fail closed',()=>{
 assert.equal(check({afterDecisions:[]}),false);
 assert.equal(check({afterDecisions:[decision,decision]}),false);
 assert.equal(check({afterInventory:{read_only:false,journal:[entry]}}),false);
 assert.equal(check({afterInventory:{read_only:true,householdId:1,journal:[]}}),false);
});

test('mismatched original decision path cannot be verified',()=>{
 assert.equal(check({beforeDecision:{...decision,path:'1_1000_other12.pdf'}}),false);
});
test('manual review and completed purge can never count as verified bytes',()=>{
 for(const action of ['manual_review','complete','delete','restore'])
  assert.equal(check({beforeDecision:{...decision,action},
   afterDecisions:[{...decision,action}]}),false,action);
});

test('wrong household inventory cannot verify a different household file',()=>{
 assert.equal(check({afterInventory:{read_only:true,householdId:2,journal:[entry]}}),false);
 assert.equal(check({afterInventory:{read_only:true,journal:[entry]}}),false);
});
test('invalid original household id is rejected',()=>{
 assert.equal(check({beforeEntry:{...entry,household_id:0}}),false);
});

test('invalid original file metadata cannot pass a matching post-hash inventory',()=>{
 for(const changed of [{sha256:'invalid'},{mime_type:'image/png'},
  {relative_path:'../1_1000_abcdef.pdf'}]){
  const original={...entry,...changed};
  assert.equal(check({beforeEntry:original,
   beforeDecision:{...decision,path:original.relative_path},
   afterInventory:{read_only:true,householdId:1,journal:[original]},
   afterDecisions:[{...decision,path:original.relative_path}]}),false);
 }
});
test('legacy incomplete original snapshot cannot pass post-hash recheck',()=>{
 const original={...entry,snapshot_complete:0};
 assert.equal(check({beforeEntry:original,
  afterInventory:{read_only:true,householdId:1,journal:[original]}}),false);
});

test('missing or empty recovery rationale cannot count as verified',()=>{
 for(const reason of [undefined,null,'']){
  assert.equal(check({beforeDecision:{...decision,reason},
   afterDecisions:[{...decision,reason}]}),false);
 }
});

test('filename household prefix must match audited household',()=>{
 const foreign={...entry,relative_path:'2_1000_abcdef.pdf'};
 assert.equal(check({beforeEntry:foreign,
  beforeDecision:{...decision,path:foreign.relative_path},
  afterInventory:{read_only:true,householdId:1,journal:[foreign]},
  afterDecisions:[{...decision,path:foreign.relative_path}]}),false);
});
test('household prefix must be exact, not a partial number',()=>{
 const foreign={...entry,relative_path:'10_1000_abcdef.pdf'};
 assert.equal(check({beforeEntry:foreign,
  beforeDecision:{...decision,path:foreign.relative_path},
  afterInventory:{read_only:true,householdId:1,journal:[foreign]},
  afterDecisions:[{...decision,path:foreign.relative_path}]}),false);
});

test('replacement journal row with identical metadata fails identity check',()=>{
 assert.equal(check({afterInventory:{read_only:true,householdId:1,
  journal:[{...entry,id:2}]}}),false);
 assert.equal(check({beforeEntry:{...entry,id:null}}),false);
});

test('journal creation timestamp mutation invalidates recheck',()=>{
 assert.equal(check({beforeEntry:{...entry,created_at:'2026-10-01 00:00:00'},
  afterInventory:{read_only:true,householdId:1,journal:[{...entry,created_at:'2026-10-02 00:00:00'}]}}),false);
});

test('missing or malformed original creation timestamp fails closed',()=>{
 for(const created_at of [undefined,null,'','not-a-date']){
  const original={...entry,created_at};
  assert.equal(check({beforeEntry:original,
   afterInventory:{read_only:true,householdId:1,journal:[original]}}),false);
 }
});

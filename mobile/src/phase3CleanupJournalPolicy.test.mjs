import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanupJournalTransition as transition} from './phase3CleanupJournalPolicy.mjs';
const base={originalExists:false,quarantineExists:true,hasActiveReference:false,retentionUnchanged:true};
test('allows planned to quarantined only after physical move',()=>assert.deepEqual(transition('planned','quarantined',base),{allowed:true,reason:'quarantined'}));
test('rejects transition before move',()=>assert.equal(transition('planned','quarantined',{...base,originalExists:true,quarantineExists:false}).allowed,false));
test('rejects active references',()=>assert.equal(transition('planned','quarantined',{...base,hasActiveReference:true}).reason,'active_reference'));
test('rejects changed retention',()=>assert.equal(transition('planned','quarantined',{...base,retentionUnchanged:false}).reason,'changed_retention'));
test('rejects duplicate or absent copies',()=>{
 assert.equal(transition('planned','quarantined',{...base,originalExists:true}).reason,'ambiguous_files');
 assert.equal(transition('planned','quarantined',{...base,quarantineExists:false}).reason,'ambiguous_files');
});
test('does not authorize purge',()=>assert.equal(transition('quarantined','purged',base).allowed,false));
test('rejects missing evidence and unknown states',()=>{
 assert.equal(transition('planned','quarantined',{}).reason,'invalid_evidence');
 assert.equal(transition('unknown','quarantined',base).reason,'invalid_evidence');
});

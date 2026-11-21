import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planExplicitHouseholdMappings as plan} from './phase3HouseholdMapping.mjs';
const snapshot={snapshot_version:1,personal_entries:[],households:[{id:'remote-a',name:'Gleicher Name',role:'owner'},{id:'remote-b',name:'Gleicher Name',role:'member'}],shared_entries:[{household_id:'remote-a',entries:[]},{household_id:'remote-b',entries:[]}]};
const row=(local,remote)=>({owner_id:'owner_1',local_household_id:local,remote_household_id:remote});
test('new explicit mapping proposal is metadata only and does not mutate input',()=>{
 const before=JSON.stringify(snapshot),p=plan(snapshot,'owner_1',[],{local_household_id:1,remote_household_id:'remote-a'});
 assert.deepEqual(p,{mode:'mapping-preview',action:'propose',owner_id:'owner_1',local_household_id:1,remote_household_id:'remote-a'});
 assert.equal(JSON.stringify(snapshot),before);
});
test('same mapping is idempotent',()=>assert.equal(plan(snapshot,'owner_1',[row(1,'remote-a')],{local_household_id:1,remote_household_id:'remote-a'}).action,'unchanged'));
test('same local ID cannot silently switch remote household',()=>assert.throws(()=>plan(snapshot,'owner_1',[row(1,'remote-a')],{local_household_id:1,remote_household_id:'remote-b'})));
test('same remote ID cannot be assigned to another local household',()=>assert.throws(()=>plan(snapshot,'owner_1',[row(1,'remote-a')],{local_household_id:2,remote_household_id:'remote-a'})));
test('duplicate stored mappings fail closed',()=>assert.throws(()=>plan(snapshot,'owner_1',[row(1,'remote-a'),row(2,'remote-a')],{local_household_id:3,remote_household_id:'remote-b'})));
test('mapping from another owner is not trusted',()=>assert.throws(()=>plan(snapshot,'owner_2',[row(1,'remote-a')],{local_household_id:2,remote_household_id:'remote-b'})));
test('unauthorized remote household is rejected',()=>assert.throws(()=>plan(snapshot,'owner_1',[],{local_household_id:1,remote_household_id:'unknown'})));
test('local IDs must be positive integers',()=>assert.throws(()=>plan(snapshot,'owner_1',[],{local_household_id:'1',remote_household_id:'remote-a'})));
test('invalid snapshot is rejected before mapping',()=>assert.throws(()=>plan({...snapshot,shared_entries:[]},'owner_1',[],{local_household_id:1,remote_household_id:'remote-a'})));
test('matching household names never authorize or select mappings',()=>assert.equal(plan(snapshot,'owner_1',[],{local_household_id:2,remote_household_id:'remote-b'}).remote_household_id,'remote-b'));

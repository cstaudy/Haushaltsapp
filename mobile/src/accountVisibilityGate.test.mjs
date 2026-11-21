import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizeAccountVisibility as gate,filterVisibleAccounts as filter} from './accountVisibilityGate.mjs';
const privateA={id:'personal_a',scope:'private',owner_user_id:'alice',household_id:null};
const privateB={id:'personal_b',scope:'private',owner_user_id:'bob',household_id:null};
const shared={id:'shared_a',scope:'shared',owner_user_id:null,household_id:'house_1'};
const ctx={authenticatedUserId:'alice',sessionVerified:true,authorizedHouseholds:[{id:'house_1',role:'member',verified:true}]};
const decision=(account,requestedScope=account.scope,changes={})=>gate({...ctx,account,requestedScope,...changes});
test('owner sees private account, never another person private account',()=>{
 assert.equal(decision(privateA).allowed,true);
 assert.equal(decision(privateB).allowed,false);
});
test('shared account requires verified current membership',()=>{
 assert.equal(decision(shared).allowed,true);
 for(const authorizedHouseholds of [[],[{id:'house_1',role:'member'}],[{id:'house_1',role:'member',verified:false}],[{id:'house_2',role:'owner',verified:true}],[{id:'house_1',role:'member',verified:true},{id:'house_1',role:'owner',verified:true}]])
  assert.equal(decision(shared,'shared',{authorizedHouseholds}).allowed,false);
});
test('rejects unverified identity and scope mismatch',()=>{
 assert.equal(decision(shared,'shared',{sessionVerified:false}).allowed,false);
 assert.equal(decision(privateA,'shared').allowed,false);
 assert.equal(decision(shared,'private').allowed,false);
});
test('rejects private/shared hybrid records and local numeric IDs',()=>{
 assert.equal(decision({...privateA,household_id:'house_1'}).allowed,false);
 assert.equal(decision({...shared,owner_user_id:'alice'}).allowed,false);
 assert.equal(decision({...shared,household_id:1}).allowed,false);
});
test('filtered list excludes unauthorized private and shared accounts',()=>{
 const result=filter([privateA,privateB,shared,{...shared,id:'unverified',household_id:'other'}],ctx);
 assert.deepEqual(result.map(a=>a.id),['personal_a','shared_a']);
 assert.ok(Object.isFrozen(result));
});
test('does not trust account scope without authenticated user',()=>{
 assert.deepEqual(filter([privateA,shared],{...ctx,sessionVerified:false}),[]);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dependentMutationIds} from './phase2ReplayDependencies.mjs';
const op=(id,kind,entry,household_id=null)=>({id,kind,household_id,payload:{entry_id:entry}});
test('later update stays dependent even if first update will be acknowledged by receipt',()=>{
 const queue=[op('first','personal_update','a'),op('second','personal_delete','a'),op('third','personal_update','b')];
 assert.deepEqual(dependentMutationIds(queue),['second']);
});
test('personal and different household scopes never cross-block',()=>{
 const queue=[op('a','personal_update','same'),op('b','household_update','same','h1'),op('c','household_delete','same','h2'),op('d','household_update','same','h1')];
 assert.deepEqual(dependentMutationIds(queue),['d']);
});
test('creation and malformed targets do not create false dependencies',()=>{
 assert.deepEqual(dependentMutationIds([op('a','personal','same'),op('b','personal_update','same'),op('c','personal_update','other')]),[]);
 assert.throws(()=>dependentMutationIds(null),/ungültig/);
});

test('three successive mutations preserve every later dependency in queue order',()=>{
 const queue=[op('one','personal_update','entry'),op('two','personal_update','entry'),op('three','personal_delete','entry'),op('other','personal_update','different')];
 assert.deepEqual(dependentMutationIds(queue),['two','three']);
});
test('same entry in distinct households is independent, but same household remains blocked',()=>{
 const queue=[op('one','household_update','entry','house-a'),op('two','household_delete','entry','house-b'),op('three','household_update','entry','house-a')];
 assert.deepEqual(dependentMutationIds(queue),['three']);
});

test('receipt dependency recovery rejects malformed mutation targets instead of silently skipping them',()=>{
 for(const bad of [
  op('bad','personal_update',''),
  {...op('bad','personal_delete','entry'),id:''},
  op('bad','household_update','entry',null),
  null
 ])assert.throws(()=>dependentMutationIds([op('first','personal_update','entry'),bad]),/ungültige/);
});

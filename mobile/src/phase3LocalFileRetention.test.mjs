import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateLocalFileRetention as evaluate,RETENTION_DAYS} from './phase3LocalFileRetention.mjs';
const now=Date.parse('2026-11-20T12:00:00Z'),name='1_1000_abcdef.pdf';
const row=removed_at=>({household_id:1,relative_path:name,removed_at});
const run=(changes={})=>evaluate({householdId:1,filenames:[name],documents:[],retention:[row('2026-10-20 12:00:00')],now,...changes});
test('retains files younger than 30 days',()=>{const r=run({retention:[row('2026-11-01 12:00:00')]});assert.equal(r.eligible.length,0);assert.equal(r.waiting[0].days_remaining,11)});
test('marks 30-day-old unreferenced files eligible but never deletes',()=>{const r=run({retention:[row('2026-10-21 12:00:00')]});assert.deepEqual(r.eligible,[name]);assert.equal(r.read_only,true);assert.ok(Object.isFrozen(r))});
test('blocks referenced files regardless of age',()=>assert.deepEqual(run({documents:[{household_id:2,relative_path:name}]}).blocked,[{path:name,reason:'incomplete_references'}]));
test('blocks unsafe filenames and foreign households',()=>{const r=run({retention:[{household_id:1,relative_path:'../secret',removed_at:'2026-01-01 00:00:00'},{household_id:2,relative_path:name,removed_at:'2026-01-01 00:00:00'}]});assert.equal(r.eligible.length,0);assert.equal(r.blocked.length,1)});
test('blocks missing files and untrusted or future timestamps',()=>{assert.equal(run({filenames:[]}).blocked[0].reason,'missing');assert.equal(run({retention:[row('2027-01-01 00:00:00')]}).blocked[0].reason,'invalid_date');assert.equal(run({retention:[row('garbage')]}).blocked[0].reason,'invalid_date')});
test('rejects invalid inputs',()=>assert.throws(()=>run({now:NaN}),/Ungültige/));
test('retention policy remains 30 days',()=>assert.equal(RETENTION_DAYS,30));

test('rejects impossible calendar dates rather than normalizing them',()=>{
 const r=run({retention:[row('2026-02-30 12:00:00')]});
 assert.equal(r.eligible.length,0);
 assert.equal(r.blocked[0].reason,'invalid_date');
});
test('duplicate retention records cannot produce duplicate cleanup candidates',()=>{
 const r=run({retention:[row('2026-10-20 12:00:00'),row('2026-10-20 12:00:00')]});
 assert.deepEqual(r.eligible,[]);
 assert.deepEqual(r.blocked,[{path:name,reason:'duplicate_retention'},{path:name,reason:'duplicate_retention'}]);
});
test('cross-household references block cleanup candidates',()=>{
 const r=run({documents:[{household_id:2,relative_path:name}]});
 assert.equal(r.eligible.length,0);
 assert.equal(r.blocked[0].reason,'incomplete_references');
});

test('incomplete reference inventory blocks all cleanup candidates',()=>{
 const result=run({documents:[{household_id:1,relative_path:null}]});
 assert.deepEqual(result.eligible,[]);
 assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_references'}]);
});

test('duplicate retention blocks both rows regardless of timestamp order',()=>{
 for(const rows of [
  [row('2026-10-20 12:00:00'),row('2026-11-19 12:00:00')],
  [row('2026-11-19 12:00:00'),row('2026-10-20 12:00:00')]
 ]){
  const result=run({retention:rows});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.equal(result.blocked.length,2);
  assert.ok(result.blocked.every(item=>item.reason==='duplicate_retention'));
 }
});

test('cross-household retention path collision blocks local 30-day candidate',()=>{
 const own=row('2026-10-20 12:00:00');
 const foreign={household_id:2,relative_path:name,removed_at:'2026-10-20 12:00:00'};
 for(const rows of [[own,foreign],[foreign,own]]){
  const result=run({retention:rows});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'duplicate_retention'}]);
 }
});
test('unrelated other-household retention paths do not block local candidate',()=>{
 const result=run({retention:[row('2026-10-20 12:00:00'),{household_id:2,relative_path:'2_1000_abcdef.pdf',removed_at:'2026-10-20 12:00:00'}]});
 assert.deepEqual(result.eligible,[name]);
 assert.deepEqual(result.blocked,[]);
});

test('duplicate filesystem names cannot create 30-day candidates',()=>{
 const result=run({filenames:[name,name]});
 assert.deepEqual(result.eligible,[]);
 assert.deepEqual(result.waiting,[]);
 assert.deepEqual(result.blocked,[{path:name,reason:'ambiguous_file_inventory'}]);
});
test('unrelated duplicate filesystem names do not suppress a valid candidate',()=>{
 const result=run({filenames:[name,'2_1000_abcdef.pdf','2_1000_abcdef.pdf']});
 assert.deepEqual(result.eligible,[name]);
});

test('malformed filesystem inventory blocks every candidate, regardless of ordering',()=>{
 for(const filenames of [[name,null],[null,name],[name,{name}],[name,undefined]]){
  const result=run({filenames});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_file_inventory'}]);
 }
});
test('malformed file inventory cannot hide a second valid retention candidate',()=>{
 const second='1_1001_abcdef.pdf';
 const result=run({filenames:[name,second,42],retention:[
  row('2026-10-20 12:00:00'),
  {household_id:1,relative_path:second,removed_at:'2026-10-20 12:00:00'}
 ]});
 assert.deepEqual(result.eligible,[]);
 assert.deepEqual(result.waiting,[]);
 assert.equal(result.blocked.length,2);
 assert.ok(result.blocked.every(item=>item.reason==='incomplete_file_inventory'));
});

test('unknown retention rows block otherwise eligible files',()=>{
 for(const bad of [null,{}, {household_id:2,relative_path:null}, {household_id:'2',relative_path:'2_1000_abcdef.pdf'}, []]){
  const result=run({retention:[row('2026-10-20 12:00:00'),bad]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_retention'}]);
 }
});
test('malformed retention row blocks candidates in either row order',()=>{
 const good=row('2026-10-20 12:00:00');
 for(const rows of [[null,good],[good,null]]){
  const result=run({retention:rows});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_retention'}]);
 }
});


test('empty or whitespace-only document references fail closed for all candidates',()=>{
 for(const relative_path of ['', ' ', '\t', '\n']){
  const result=run({documents:[{household_id:2,relative_path}]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_references'}]);
  assert.equal(result.read_only,true);
 }
});

test('malformed document household identifiers block all cleanup candidates',()=>{
 for(const household_id of [null,undefined,0,-1,'2',1.5,Number.MAX_SAFE_INTEGER+1]){
  const result=run({documents:[{household_id,relative_path:'2_1000_abcdef.pdf'}]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_references'}]);
 }
 for(const invalid of [[],42,'unknown']){
  const result=run({documents:[invalid]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_references'}]);
 }
});

test('unsafe document paths fail closed even if another file appears unreferenced',()=>{
 for(const relative_path of ['../private-document.pdf','1_1000_NOTHEX.pdf','1_1000_testdoc.exe','1_1000_testdoc.pdf/../x','1_1000_testdoc.pdf\u0000']){
  const result=run({documents:[{household_id:2,relative_path}]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_references'}]);
 }
});

test('unsafe or mismatched foreign retention paths block local candidates',()=>{
 for(const relative_path of ['../secret.pdf','', ' ', '2_1000_ABCDEF.pdf','1_1000_abcdef.pdf','2_1000_abcdef.exe']){
  const result=run({retention:[row('2026-10-20 12:00:00'),{household_id:2,relative_path,removed_at:'2026-10-20 12:00:00'}]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.equal(result.blocked.length,1);
  assert.ok(['incomplete_retention','duplicate_retention'].includes(result.blocked[0].reason));
 }
});

test('document path prefix must match owning household even when filename is otherwise safe',()=>{
 const result=run({documents:[{household_id:2,relative_path:'1_1001_abcdef.pdf'}]});
 assert.deepEqual(result.eligible,[]);
 assert.deepEqual(result.waiting,[]);
 assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_references'}]);
});

test('30-day cutoff is exact to the millisecond and read-only',()=>{
 const removed='2026-10-21 12:00:00';
 const cutoff=Date.parse('2026-11-20T12:00:00Z');
 const before=run({retention:[row(removed)],now:cutoff-1});
 assert.deepEqual(before.eligible,[]);
 assert.deepEqual(before.waiting,[{path:name,days_remaining:1}]);
 const at=run({retention:[row(removed)],now:cutoff});
 assert.deepEqual(at.eligible,[name]);
 assert.deepEqual(at.waiting,[]);
 assert.equal(at.read_only,true);
 assert.ok(Object.isFrozen(at.eligible));
});

test('valid foreign inventories do not suppress unrelated local candidates',()=>{
 const foreign='2_1000_abcdef.pdf';
 const result=run({documents:[{household_id:2,relative_path:foreign}],retention:[
  row('2026-10-20 12:00:00'),
  {household_id:2,relative_path:foreign,removed_at:'2026-10-20 12:00:00'}
 ]});
 assert.deepEqual(result.eligible,[name]);
 assert.deepEqual(result.blocked,[]);
});

test('invalid foreign retention timestamps fail closed without changing local date diagnostics',()=>{
 const foreign='2_1000_abcdef.pdf';
 for(const removed_at of [null,'garbage','2026-02-30 12:00:00','2026-10-20T12:00:00Z']){
  const result=run({retention:[row('2026-10-20 12:00:00'),{household_id:2,relative_path:foreign,removed_at}]});
  assert.deepEqual(result.eligible,[]);
  assert.deepEqual(result.waiting,[]);
  assert.deepEqual(result.blocked,[{path:name,reason:'incomplete_retention'}]);
 }
 assert.deepEqual(run({retention:[row('garbage')]}).blocked,[{path:name,reason:'invalid_date'}]);
});


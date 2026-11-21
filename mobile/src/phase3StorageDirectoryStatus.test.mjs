import test from 'node:test';
import assert from 'node:assert/strict';
import {storageDirectoryStatus,storageCountLabel} from './phase3StorageDirectoryStatus.mjs';

test('valid directory permits actual zero and positive counts',()=>{
 const status=storageDirectoryStatus({exists:true,isDirectory:true});
 assert.deepEqual(status,{readable:true,warning:null});
 assert.equal(storageCountLabel(0,status),'0');
 assert.equal(storageCountLabel(3,status),'3');
});
test('missing directory never presents a zero file count or deletion preview',()=>{
 const status=storageDirectoryStatus({exists:false,isDirectory:false});
 assert.equal(status.readable,false);
 assert.match(status.warning,/fehlt/);
 assert.match(storageCountLabel(0,status),/nicht prüfbar/);
});
test('file in place of directory fails closed',()=>{
 const status=storageDirectoryStatus({exists:true,isDirectory:false});
 assert.match(status.warning,/kein Ordner/);
 assert.match(storageCountLabel(12,status),/nicht prüfbar/);
});
test('unknown filesystem metadata and malformed counts fail closed',()=>{
 for(const info of [null,undefined,{}, {exists:true}, {exists:'true',isDirectory:true}]){
  const status=storageDirectoryStatus(info);
  assert.equal(status.readable,false);
  assert.match(storageCountLabel(0,status),/nicht prüfbar/);
 }
 const valid=storageDirectoryStatus({exists:true,isDirectory:true});
 for(const count of [-1,1.5,NaN,null,'0'])assert.match(storageCountLabel(count,valid),/nicht prüfbar/);
});

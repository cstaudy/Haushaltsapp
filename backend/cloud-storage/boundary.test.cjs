'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createCloudBoundary}=require('./boundary.cjs');
const id='12345678-1234-1234-1234-123456789abc', hash='a'.repeat(64);
function harness(handler=()=>({rows:[]}),actor='synthetic_A') {
  const calls=[]; let releases=[];
  const client={async query(sql,args){calls.push([sql,args]);return handler(sql,args)},release(v){releases.push(v)}};
  const pool={async connect(){calls.push(['connect']);return client}};
  return {calls,releases,api:createCloudBoundary({enabled:true,pool,authenticate:async()=>actor})};
}
const file={kind:'receipt',sizeBytes:32,ciphertextSha256:hash};
const backup={requestId:'request1',manifestSha256:hash,expectedParts:1,expectedBytes:32};
test('disabled by default',()=>assert.throws(()=>createCloudBoundary({}),/disabled/));
test('no valid authenticated user means no DB access',async()=>{const h=harness(undefined,null);await assert.rejects(h.api.registerPrivateFile({},file),{status:401});assert.equal(h.calls.length,0)});
test('receipt/document registration uses trusted identity and parameterized transaction',async()=>{for(const kind of ['receipt','document']){const h=harness((sql)=>({rows:sql.startsWith('INSERT')?[{id,kind,state:'pending'}]:[]}));assert.deepEqual(await h.api.registerPrivateFile({owner_id:'evil'}, {...file,kind}),{id,kind,state:'pending'});assert.deepEqual(h.calls[3][1],['synthetic_A']);assert.deepEqual(h.calls[4][1],['synthetic_A',kind,32,hash]);assert.equal(h.calls.at(-1)[0],'COMMIT');assert.deepEqual(h.releases,[false])}});
test('invalid kind, hash, size rejected before connection',async()=>{for(const x of [{kind:'backup'},{kind:'__proto__'},{sizeBytes:0},{sizeBytes:4294967297},{ciphertextSha256:'invalid'}]){const h=harness();await assert.rejects(h.api.registerPrivateFile({}, {...file,...x}),{status:400});assert.equal(h.calls.length,0)}});
test('new backup remains pending',async()=>{const h=harness(sql=>({rows:sql.startsWith('INSERT')?[{id,state:'pending'}]:[]}));assert.deepEqual(await h.api.prepareBackup({},backup),{id,state:'pending',duplicate:false})});
test('same request metadata idempotent; changed metadata conflicts and rolls back',async()=>{const h=harness(sql=>({rows:sql.startsWith('SELECT id')?[{id,state:'pending',manifest_sha256:hash,expected_parts:1,expected_bytes:'32'}]:[]}));assert.deepEqual(await h.api.prepareBackup({},backup),{id,state:'pending',duplicate:true});await assert.rejects(h.api.prepareBackup({}, {...backup,expectedBytes:33}),{status:409});assert.equal(h.calls.at(-1)[0],'ROLLBACK')});
test('missing object rejected, with verified and complete backup filters in query',async()=>{const h=harness();await assert.rejects(h.api.findVerifiedLocator({},id),{status:404});const q=h.calls.find(([sql])=>sql.startsWith('SELECT f.id'));assert.match(q[0],/f.state='verified'/);assert.match(q[0],/b.state='complete'/);assert.deepEqual(q[1],['synthetic_A',id])});
const locator={id,owner_id:'synthetic_A',kind:'backup',bucket:'haushaltsapp-backups',object_key:`v1/${id}`,size_bytes:'32',ciphertext_sha256:hash};
test('all three bucket locators are validated, no URL or key credentials returned',async()=>{for(const [kind,bucket] of [['backup','haushaltsapp-backups'],['receipt','haushaltsapp-receipts'],['document','haushaltsapp-documents']]){const h=harness(sql=>({rows:sql.startsWith('SELECT f.id')?[{...locator,kind,bucket}]:[]}));assert.deepEqual(await h.api.findVerifiedLocator({},id),{bucket,key:`v1/${id}`,sizeBytes:32,ciphertextSha256:hash})}});
test('unexpected owner, bucket, path, kind or checksum fails closed',async()=>{for(const changes of [{owner_id:'synthetic_B'},{bucket:'public'},{object_key:'../other'},{kind:'__proto__'},{ciphertext_sha256:'broken'}]){const h=harness(sql=>({rows:sql.startsWith('SELECT f.id')?[{...locator,...changes}]:[]}));await assert.rejects(h.api.findVerifiedLocator({},id),{status:500});assert.equal(h.calls.at(-1)[0],'ROLLBACK')}});
test('failed transaction rolls back and discards client if rollback fails',async()=>{const h=harness(sql=>{if(sql.startsWith('INSERT')||sql==='ROLLBACK')throw Error('synthetic DB failure');return {rows:[]}});await assert.rejects(h.api.registerPrivateFile({},file),/DB failure/);assert.deepEqual(h.releases,[true])});

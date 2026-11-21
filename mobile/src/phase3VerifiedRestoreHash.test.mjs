import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedRestoreHash} from './phase3VerifiedRestoreHash.mjs';
const hash='a'.repeat(64);
test('restoring a legacy unhashed file stores the freshly verified hash',()=>assert.equal(verifiedRestoreHash(null,hash),hash));
test('existing checksum must match the verified bytes',()=>{
 assert.equal(verifiedRestoreHash(hash,hash),hash);
 assert.throws(()=>verifiedRestoreHash('b'.repeat(64),hash),/stimmt nicht/);
});
test('rejects absent and malformed digests',()=>{
 for(const digest of [null,undefined,'ABC','a'.repeat(63),'g'.repeat(64)])
  assert.throws(()=>verifiedRestoreHash(null,digest),/fehlt/);
});
test('does not accept missing expected checksum as legacy null',()=>assert.throws(()=>verifiedRestoreHash(undefined,hash),/stimmt nicht/));

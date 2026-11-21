import test from 'node:test';
import assert from 'node:assert/strict';
import {hasValidCleanupFileMetadata as valid} from './phase3CleanupFileMetadata.mjs';
const sha='a'.repeat(64);
test('supported extension and MIME pairs with SHA-256 are accepted',()=>{
 assert.equal(valid('1_1000_abcdef.pdf',sha,'application/pdf'),true);
 assert.equal(valid('1_1000_abcdef.jpg',sha,'image/jpeg'),true);
 assert.equal(valid('1_1000_abcdef.png',sha,'image/png'),true);
});
test('missing or malformed digests are rejected',()=>{
 for(const hash of [null,undefined,'',sha.slice(1),sha.toUpperCase(),'z'.repeat(64)])
  assert.equal(valid('1_1000_abcdef.pdf',hash,'application/pdf'),false);
});
test('mismatched and unsupported MIME types are rejected',()=>{
 assert.equal(valid('1_1000_abcdef.pdf',sha,'image/png'),false);
 assert.equal(valid('1_1000_abcdef.gif',sha,'image/gif'),false);
 assert.equal(valid('1_1000_abcdef.pdf',sha,null),false);
});
test('invalid paths and non-string input are rejected',()=>{
 assert.equal(valid(null,sha,'application/pdf'),false);
 assert.equal(valid('1_1000_abcdef',sha,'application/pdf'),false);
 assert.equal(valid('1_1000_abcdef.PDF',sha,'application/pdf'),false);
});

test('path traversal, foreign path forms and malformed names are rejected',()=>{
 for(const name of ['../1_1000_abcdef.pdf','receipts/1_1000_abcdef.pdf',
  '0_1000_abcdef.pdf','1_1000_abc.pdf','1_1000_abcdef.pdf/other',
  '1_1000_abcdef.pdf\\u0000','1_1000_abcdef.pdf.bak'])
  assert.equal(valid(name,sha,'application/pdf'),false,name);
});

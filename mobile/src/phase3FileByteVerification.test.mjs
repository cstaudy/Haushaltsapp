import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyLocalFileBytes as verify} from './phase3FileByteVerification.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pdf=Uint8Array.from([37,80,68,70,45,49,46,55,10]);
const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0]);
const jpeg=Uint8Array.from([255,216,10,255,217]);
const opts=(bytes,mimeType)=>({bytes,mimeType,expectedSha256:sha(bytes),hashSha256:async b=>sha(b)});
test('accepts PDF with matching bytes and hash',async()=>{const r=await verify(opts(pdf,'application/pdf'));assert.equal(r.verified,true);assert.equal(r.size_bytes,pdf.length);assert.ok(Object.isFrozen(r))});
test('accepts PNG signature',async()=>assert.equal((await verify(opts(png,'image/png'))).verified,true));
test('accepts JPEG start and end markers',async()=>assert.equal((await verify(opts(jpeg,'image/jpeg'))).verified,true));
test('rejects spoofed MIME',async()=>assert.rejects(()=>verify(opts(pdf,'image/png')),/Dateisignatur/));
test('rejects wrong hash',async()=>assert.rejects(()=>verify({...opts(pdf,'application/pdf'),expectedSha256:'0'.repeat(64)}),/Prüfsumme/));
test('rejects unsupported MIME',async()=>assert.rejects(()=>verify(opts(pdf,'image/svg+xml')),/Dateiprüfung/));
test('rejects empty file',async()=>assert.rejects(()=>verify(opts(new Uint8Array(),'application/pdf')),/Dateiprüfung/));
test('rejects oversized file',async()=>assert.rejects(()=>verify(opts(new Uint8Array(15*1024*1024+1),'application/pdf')),/Dateiprüfung/));
test('rejects absent hashing implementation',async()=>assert.rejects(()=>verify({...opts(pdf,'application/pdf'),hashSha256:undefined}),/Dateiprüfung/));
test('rejects malformed digest returned by provider',async()=>assert.rejects(()=>verify({...opts(pdf,'application/pdf'),hashSha256:async()=> 'invalid'}),/Prüfsumme/));
test('copies bytes before invoking hash provider',async()=>{let received;await verify({...opts(pdf,'application/pdf'),hashSha256:async b=>{received=b;return sha(b)}});assert.notEqual(received,pdf)});

test('hashing operates on copied bytes even if source is changed by provider',async()=>{
 const source=Uint8Array.from(pdf),expected=sha(source);
 const r=await verify({bytes:source,mimeType:'application/pdf',expectedSha256:expected,hashSha256:async b=>{source.fill(0);return sha(b)}});
 assert.equal(r.verified,true);
 assert.equal(source[0],0);
});
test('rejects mutated hash input when provider returns altered digest',async()=>{
 const source=Uint8Array.from(pdf);
 await assert.rejects(()=>verify({...opts(source,'application/pdf'),hashSha256:async b=>{b[0]=0;return sha(b)}}),/Prüfsumme/);
});

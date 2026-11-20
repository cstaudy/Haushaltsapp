import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyCopiedLocalFile as verify} from './phase3CopiedFileVerification.mjs';
const sourceUri='file:///source.pdf',destinationUri='file:///copy.pdf';
const pdf=Uint8Array.from([37,80,68,70,45,49,46,55,10]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const args={sourceUri,destinationUri,mimeType:'application/pdf',readBytes:async uri=>Uint8Array.from(uri===sourceUri?pdf:pdf),hashSha256:async b=>sha(b)};
test('matching copied PDF is verified',async()=>{const result=await verify(args);assert.equal(result.verified,true);assert.equal(result.sha256,sha(pdf));assert.ok(Object.isFrozen(result))});
test('changed destination is rejected',async()=>assert.rejects(()=>verify({...args,readBytes:async uri=>uri===sourceUri?pdf:Uint8Array.from([...pdf,0])}),/Prüfsumme/));
test('spoofed PDF signature is rejected',async()=>assert.rejects(()=>verify({...args,mimeType:'image/png'}),/Dateisignatur/));
test('unreadable source is rejected',async()=>assert.rejects(()=>verify({...args,readBytes:async()=>null}),/Quelldatei/));
test('identical paths are rejected',async()=>assert.rejects(()=>verify({...args,destinationUri:sourceUri}),/Dateikopierprüfung/));
test('non-file URI is rejected',async()=>assert.rejects(()=>verify({...args,sourceUri:'https://example.org/a'}),/Dateikopierprüfung/));
test('source mutation during hash cannot change snapshot verification',async()=>{const mutable=Uint8Array.from(pdf);const result=await verify({...args,readBytes:async uri=>uri===sourceUri?mutable:pdf,hashSha256:async b=>{mutable.fill(0);return sha(b)}});assert.equal(result.sha256,sha(pdf))});

test('rejects source hash provider tampering with its own input',async()=>{
 await assert.rejects(()=>verify({...args,hashSha256:async b=>{b[0]=0;return sha(b)}}),/Prüfsumme/);
});
test('rejects truncated destination with valid PDF header',async()=>{
 await assert.rejects(()=>verify({...args,readBytes:async uri=>uri===sourceUri?pdf:pdf.slice(0,5)}),/Prüfsumme/);
});

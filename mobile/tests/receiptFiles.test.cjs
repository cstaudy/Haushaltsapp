const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/receiptFiles.js'),'utf8');
const m=import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('file extensions are explicitly allowlisted',async()=>{const x=await m;assert.equal(x.receiptExtension('application/pdf'),'.pdf');assert.equal(x.receiptExtension('image/png'),'.png');assert.throws(()=>x.receiptExtension('text/html'))});
test('size must be known, nonzero and within 15 MB',async()=>{const x=await m;assert.equal(x.validateReceiptSize(100),100);for(const v of [0,-1,NaN,undefined,1.5,15*1024*1024+1])assert.throws(()=>x.validateReceiptSize(v))});
test('orphan cleanup never deletes unrelated or referenced files',async()=>{const x=await m;const a=x.receiptLocalName(1,1700000000000,'abcdef1234','image/jpeg');const b=x.receiptLocalName(1,1700000000001,'abcdef5678','application/pdf');assert.deepEqual(x.orphanReceiptNames([a,b,'notes.txt','../../secret.jpg'],[a]),[b]);assert.equal(x.safeReceiptName('../outside.pdf'),false)});

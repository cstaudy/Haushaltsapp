import test from 'node:test';
import assert from 'node:assert/strict';
import {readPayrollSourceBytes,selectPayrollSource} from './lib/scanner-import.mjs';

test('selected payroll source keeps only safe file metadata and reads original bytes under size guard', async()=>{
 const bytes=new Uint8Array([37,80,68,70,45,115,121,110,116,104,101,116,105,99]);
 const ref=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{uri:'file:///synthetic/payslip.pdf',name:'payslip.pdf',mimeType:'application/pdf',size:bytes.length}]})},true);
 assert.deepEqual({name:ref.name,mimeType:ref.mimeType,kind:ref.kind},{name:'payslip.pdf',mimeType:'application/pdf',kind:'pdf'});
 const read=await readPayrollSourceBytes(ref,{open:uri=>{assert.equal(uri,ref.uri);return {size:async()=>bytes.length,readBytes:async()=>bytes.slice()}}});
 assert.deepEqual(read,bytes);
});

test('payroll source bytes reject changed or oversized files and honor lock cancellation', async()=>{
 const ref={uri:'file:///synthetic/pay.pdf',kind:'pdf',size:4,name:'pay.pdf',mimeType:'application/pdf'};
 const open={open:()=>({size:async()=>5,readBytes:async()=>new Uint8Array(5)})};
 await assert.rejects(readPayrollSourceBytes(ref,open),/Datei zu groß oder geändert/);
 assert.equal(await readPayrollSourceBytes(ref,{open:()=>{throw Error('must not open')}},()=>false),null);
});

test('text source keeps the 400 KB import limit', async()=>{
 const ref={uri:'file:///synthetic/pay.txt',kind:'text',size:4,name:'pay.txt',mimeType:'text/plain'};
 await assert.rejects(readPayrollSourceBytes(ref,{open:()=>({size:async()=>400001,readBytes:async()=>new Uint8Array(400001)})}),/Datei zu groß oder geändert/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readPayrollSourceBytes,selectPayrollSource,readPayrollSource,scannerMode,payrollPickerTypes,validatePageResult} from './lib/scanner-import.mjs';

test('selects one local payroll source with a supported type and file name', async()=>{
 const selected=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'Lohnzettel.txt',uri:'file:///tmp/lohnzettel.txt',size:4}]})},false);
 assert.deepEqual({name:selected.name,mimeType:selected.mimeType,kind:selected.kind},{name:'Lohnzettel.txt',mimeType:'text/plain',kind:'text'});
});

test('accepts browser-local UUID blob files for offline text import',async()=>{
 const uri='blob:http://127.0.0.1:8081/123e4567-e89b-42d3-a456-426614174000';
 const selected=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'Payslip.txt',uri,size:4}]})},false);
 const result=await readPayrollSourceBytes(selected,{open:()=>({size:async()=>4,readBytes:async()=>new Uint8Array([116,101,115,116])})});
 assert.equal(selected.uri,uri);assert.equal(new TextDecoder().decode(result),'test');
});

test('passes the exact browser-picked File object through both reads',async()=>{
 const pickedFile={size:4,arrayBuffer:async()=>new Uint8Array([116,101,115,116]).buffer};
 const selected=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'Payslip.txt',uri:'blob:http://127.0.0.1:8081/123e4567-e89b-42d3-a456-426614174000',size:4,file:pickedFile}]})},false);
 let received;
 const result=await readPayrollSourceBytes(selected,{open:(_uri,file)=>{received=file;return {size:async()=>file.size,readBytes:async()=>new Uint8Array(await file.arrayBuffer())}}});
 assert.equal(received,pickedFile);assert.equal(new TextDecoder().decode(result),'test');
});

test('reads exact selected bytes for encrypted archive without retaining a provider buffer',async()=>{
 const source=new TextEncoder().encode('synthetic');let sizeReads=0;
 const bytes=await readPayrollSourceBytes({uri:'file:///tmp/payslip.txt',kind:'text',size:source.length},{open:()=>({size:async()=>{sizeReads++;return source.length},readBytes:async()=>source.slice()})});
 assert.deepEqual(bytes,source);assert.equal(sizeReads,2);
});

test('rejects source size changes and refuses inactive archive reads',async()=>{
 const io={open:()=>({size:async()=>4,readBytes:async()=>new Uint8Array([1,2,3,4])})};
 await assert.rejects(readPayrollSourceBytes({uri:'file:///tmp/source.pdf',kind:'pdf',size:3},io),/zu groß oder geändert/);
 assert.equal(await readPayrollSourceBytes({uri:'file:///tmp/source.txt',kind:'text',size:4},io,()=>false),null);
});

test('Android contract 3 enables local image and scanned-PDF OCR only on supported builds',async()=>{
 const mode=scannerMode('android',35,{androidPdfContract:3,extractPage(){}});
 assert.equal(mode,'android-pdf-ocr');
 assert.deepEqual(payrollPickerTypes(mode),['text/plain','text/csv','application/pdf','image/jpeg','image/png','image/heic']);
 const io={pick:async()=>({canceled:false,assets:[{name:'synthetic-scan.pdf',uri:'content://provider/document/1',size:4}]}),open:()=>({size:async()=>4})};
 const selected=await selectPayrollSource(io,mode);
 const result=await readPayrollSource(selected,io,{mode,extractPage:async(_uri,kind)=>({text:'Netto: 1.234,56',page:1,pageCount:1,method:kind==='pdf'?'pdf-ocr':'image-ocr'})});
 assert.equal(result.method,'pdf-ocr');
 const image=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'synthetic.png',uri:'content://provider/document/2',size:4}]})},mode);
 assert.equal((await readPayrollSource(image,io,{mode,extractPage:async()=>({text:'Netto: 1.234,56',page:1,pageCount:1,method:'image-ocr'})})).method,'image-ocr');
 assert.equal(scannerMode('android',34,{androidPdfContract:3,extractPage(){}}),false);
});

test('browser-local mode enables local TXT/CSV, PDF, JPG and PNG imports',async()=>{
 assert.deepEqual(payrollPickerTypes('browser-local'),['text/plain','text/csv','application/pdf','image/jpeg','image/png']);
 const file={size:4,arrayBuffer:async()=>new Uint8Array([1,2,3,4]).buffer};
 const uri='blob:http://127.0.0.1:8081/123e4567-e89b-42d3-a456-426614174000';
 const selected=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'synthetic-bank.pdf',mimeType:'application/pdf',uri,size:4,file}]})},'browser-local');
 let receivedFile;
 const result=await readPayrollSource(selected,{open:(_uri,picked)=>({size:async()=>picked.size})},{mode:'browser-local',extractPage:async(_uri,kind,size,page,picked)=>{receivedFile=picked;return {text:'15.12.2026 Gehalt 1.500,00 EUR',page:1,pageCount:1,method:'pdf-text'}}});
 assert.equal(receivedFile,file);
 assert.equal(result.method,'pdf-text');
 assert.equal(result.text,'15.12.2026 Gehalt 1.500,00 EUR');
 await assert.rejects(selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'statement.heic',uri,size:4,file}]})},'browser-local'),/nicht unterstützt/);
});

test('selects a bounded local CSV as text for private bank-statement review',async()=>{
 const uri='blob:http://127.0.0.1:8081/123e4567-e89b-42d3-a456-426614174000';
 const file={size:42,arrayBuffer:async()=>new Uint8Array(42).buffer};
 const selected=await selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'synthetic-bank.csv',mimeType:'text/csv',uri,size:42,file}]})},'browser-local');
 assert.equal(selected.kind,'text');assert.equal(selected.mimeType,'text/csv');assert.equal(selected.file,file);
 await assert.rejects(selectPayrollSource({pick:async()=>({canceled:false,assets:[{name:'large.csv',uri,size:400001}]})},'browser-local'),/400 KB/);
});

test('rejects OCR responses with a mismatched document method, page or unsafe text',()=>{
 const valid={text:'Netto 1.234,56',page:2,pageCount:3,method:'pdf-ocr'};
 assert.deepEqual(validatePageResult(valid,'pdf',2),Object.freeze({...valid}));
 assert.throws(()=>validatePageResult({...valid,method:'image-ocr'},'pdf',2),/PDF-Seite/);
 assert.throws(()=>validatePageResult({...valid,page:1},'pdf',2),/PDF-Seite/);
 assert.throws(()=>validatePageResult({...valid,method:'pdf-text'},'image',0),/Bildergebnis/);
 assert.throws(()=>validatePageResult({...valid,text:'Netto\u0000 1.234,56'},'pdf',2),/Kein eindeutiger Text/);
 assert.throws(()=>validatePageResult({...valid,pageCount:11},'pdf',2),/Seitenangabe/);
});

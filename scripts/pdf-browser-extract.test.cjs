'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const mod=()=>import(pathToFileURL(path.resolve(__dirname,'../public-demo/pdf-browser-extract.mjs')).href);
const fake=(pages)=>{let destroyed=false;const doc={numPages:pages.length,async getPage(n){return {async getTextContent(){return {items:pages[n-1].map((str,i)=>({str,transform:[1,0,0,1,10,700-i*14],hasEOL:true}))}},cleanup(){}}},async destroy(){destroyed=true}};return {api:{getDocument(){return {promise:Promise.resolve(doc),destroy:async()=>{destroyed=true}}}},wasDestroyed:()=>destroyed}};
test('rejects non-PDF and oversized input before parsing',async()=>{const {extractPdfText}=await mod();await assert.rejects(extractPdfText(new Uint8Array([1,2,3,4,5])),/PDF-Dateikopf/);await assert.rejects(extractPdfText(new Uint8Array(8*1024*1024+1)),/Dateigröße/);});
test('extracts text from all pages without network or booking',async()=>{const {extractPdfText}=await mod();const x=fake([['01.11.2026 | Test | -5,00'],['02.11.2026 | Lohn | 100,00']]);const result=await extractPdfText(new TextEncoder().encode('%PDF-1.7'),x.api);assert.equal(result.pages,2);assert.match(result.text,/Test/);assert.match(result.text,/Lohn/);assert.ok(x.wasDestroyed());});
test('rejects PDFs with too many pages and cleans up',async()=>{const {extractPdfText}=await mod();const x=fake(Array.from({length:61},()=>[]));await assert.rejects(extractPdfText(new TextEncoder().encode('%PDF-1.7'),x.api),/zu viele Seiten/);assert.ok(x.wasDestroyed());});

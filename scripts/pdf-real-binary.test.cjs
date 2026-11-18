'use strict';
// Integration: real, synthetic PDF bytes generated in-memory. No private bank documents.
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const pdf=require('../public-demo/pdf-statement-text.js');
const periods=require('../public-demo/statement-periods.js');
const extractor=()=>import(pathToFileURL(path.resolve(__dirname,'../public-demo/pdf-browser-extract.mjs')).href);
function syntheticPdf(pages){
 const objects=[null],add=x=>(objects.push(x),objects.length-1);
 const catalog=add(''),pagesRoot=add('');
 const pageRefs=[];
 for(const lines of pages){
  const commands=['BT','/F1 12 Tf','50 750 Td'];
  lines.forEach((line,i)=>{if(i)commands.push('0 -20 Td');commands.push('('+line.replace(/[\\()]/g,'\\$&')+') Tj');});
  commands.push('ET');
  const stream=commands.join('\n')+'\n';
  const content=add('<< /Length '+Buffer.byteLength(stream,'latin1')+' >>\nstream\n'+stream+'endstream');
  pageRefs.push(add('<< /Type /Page /Parent '+pagesRoot+' 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 0 0 R >> >> /Contents '+content+' 0 R >>'));
 }
 const font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
 for(const ref of pageRefs)objects[ref]=objects[ref].replace('/F1 0 0 R','/F1 '+font+' 0 R');
 objects[catalog]='<< /Type /Catalog /Pages '+pagesRoot+' 0 R >>';
 objects[pagesRoot]='<< /Type /Pages /Kids ['+pageRefs.map(x=>x+' 0 R').join(' ')+'] /Count '+pageRefs.length+' >>';
 let body='%PDF-1.4\n',offsets=[0];
 for(let i=1;i<objects.length;i++){offsets.push(Buffer.byteLength(body,'latin1'));body+=i+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const xref=Buffer.byteLength(body,'latin1');
 body+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let i=1;i<offsets.length;i++)body+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
 body+='trailer\n<< /Size '+objects.length+' /Root '+catalog+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return new Uint8Array(Buffer.from(body,'latin1'));
}
test('PDF.js reads real two-page synthetic PDF and creates read-only month totals',async()=>{
 const {extractPdfText}=await extractor();
 const bytes=syntheticPdf([['31.10.2026 | Gehalt | 2000,00'],['01.11.2026 | Einkauf | -42,30']]);
 const result=await extractPdfText(bytes);
 assert.equal(result.pages,2);
 const parsed=pdf.parseExtractedText(result.text,'testkonto');
 assert.deepEqual(parsed.issues,[]);
 assert.equal(parsed.rows.length,2);
 const grouped=periods.groupStatements([parsed]);
 assert.equal(grouped.readOnly,true);
 assert.equal(grouped.months[0].incomeCents,200000);
 assert.equal(grouped.months[1].expenseCents,4230);
});
test('PDF.js handles a synthetic scanned page without inventing transactions',async()=>{
 const {extractPdfText}=await extractor();
 const result=await extractPdfText(syntheticPdf([[]]));
 assert.equal(result.pages,1);
 assert.equal(result.text.trim(),'');
});

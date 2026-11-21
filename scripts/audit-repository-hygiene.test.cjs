'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const script=path.join(__dirname,'audit-repository-hygiene.cjs');
test('finds exact duplicate files, but does not modify them',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalts-audit-'));
 try{
  fs.mkdirSync(path.join(dir,'docs'));
  fs.mkdirSync(path.join(dir,'nested'));
  fs.mkdirSync(path.join(dir,'node_modules'));
  fs.writeFileSync(path.join(dir,'docs','one.md'),'same contents\n');
  fs.writeFileSync(path.join(dir,'nested','two.md'),'same contents\n');
  fs.writeFileSync(path.join(dir,'docs','unique.md'),'different\n');
  fs.writeFileSync(path.join(dir,'node_modules','ignored.md'),'same contents\n');
  const before=fs.readFileSync(path.join(dir,'docs','one.md'),'utf8');
  const report=JSON.parse(execFileSync(process.execPath,[script,dir],{encoding:'utf8'}));
  assert.equal(report.readOnly,true);
  assert.equal(report.fileCount,3);
  assert.equal(report.exactDuplicateGroups.length,1);
  assert.deepEqual(report.exactDuplicateGroups[0].paths.sort(),['docs/one.md','nested/two.md']);
  assert.equal(report.theoreticalDuplicateWorkingTreeBytes,Buffer.byteLength(before));
  assert.equal(fs.readFileSync(path.join(dir,'docs','one.md'),'utf8'),before);
  assert.ok(fs.existsSync(path.join(dir,'nested','two.md')));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('does not follow symlinks outside audit root',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalts-audit-links-'));
 try{
  fs.writeFileSync(path.join(dir,'own.txt'),'ok');
  fs.symlinkSync(os.tmpdir(),path.join(dir,'outside'),'dir');
  const report=JSON.parse(execFileSync(process.execPath,[script,dir],{encoding:'utf8'}));
  assert.equal(report.fileCount,1);
  assert.equal(report.errors.length,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('sorts duplicate groups by recoverable bytes and handles empty files',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalts-audit-order-'));
 try{
  for(const name of ['large-a.txt','large-b.txt'])fs.writeFileSync(path.join(dir,name),'L'.repeat(80));
  for(const name of ['small-a.txt','small-b.txt','small-c.txt'])fs.writeFileSync(path.join(dir,name),'S'.repeat(25));
  for(const name of ['empty-a.txt','empty-b.txt'])fs.writeFileSync(path.join(dir,name),'');
  const report=JSON.parse(execFileSync(process.execPath,[script,dir],{encoding:'utf8'}));
  assert.deepEqual(report.exactDuplicateGroups.map(g=>g.bytesPerFile*(g.paths.length-1)),[80,50,0]);
  assert.equal(report.theoreticalDuplicateWorkingTreeBytes,130);
  assert.equal(report.fileCount,7);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('counts identical long Markdown lines across distinct documents once',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalts-audit-docs-'));
 try{
  const repeated='This is a deliberately repeated audit sentence with more than eighty characters for reliable comparison.';
  fs.writeFileSync(path.join(dir,'a.md'),repeated+'\n'+repeated+'\n');
  fs.writeFileSync(path.join(dir,'b.md'),'  '+repeated+'  \r\n');
  fs.writeFileSync(path.join(dir,'c.txt'),repeated+'\n');
  fs.writeFileSync(path.join(dir,'short.md'),'short\n');
  const report=JSON.parse(execFileSync(process.execPath,[script,dir],{encoding:'utf8'}));
  assert.equal(report.documentationOverlap.minimumLineCharacters,80);
  assert.equal(report.documentationOverlap.repeatedDistinctLines,1);
  assert.equal(report.documentationOverlap.repeatedCharacters,repeated.length);
  assert.deepEqual(report.documentationOverlap.topExamples[0].paths,['a.md','b.md']);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

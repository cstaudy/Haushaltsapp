'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {commit}=require('../public-demo/backup-import-commit.js');
const KEY='household',PREVIOUS='previous',ARCHIVE='archive';
function storage(initial={},broken=null){
 const values=new Map(Object.entries(initial));
 return {
  getItem:key=>values.has(key)?values.get(key):null,
  setItem:(key,value)=>{if(key===broken)throw Error('quota');values.set(key,value)},
  removeItem:key=>values.delete(key),
  values
 };
}
const old=JSON.stringify({entries:[{id:1,amount:70000}]});
const restored={entries:[{id:2,amount:1299}]};
function run(s,more={}){return commit(s,{key:KEY,previousKey:PREVIOUS,archiveKey:ARCHIVE,restored,archive:[{id:5,label:'Beleg'}],replaceArchive:true,expectedRaw:old,...more})}
test('successful restore writes new snapshot and keeps previous for undo',()=>{
 const s=storage({[KEY]:old,[PREVIOUS]:'older',[ARCHIVE]:'old-archive'});
 assert.equal(run(s).backupSaved,true);
 assert.equal(s.getItem(KEY),JSON.stringify(restored));
 assert.equal(s.getItem(PREVIOUS),old);
 assert.equal(s.getItem(ARCHIVE),JSON.stringify([{id:5,label:'Beleg'}]));
});
test('failed main write leaves main and undo untouched and restores archive',()=>{
 const s=storage({[KEY]:old,[PREVIOUS]:'older',[ARCHIVE]:'old-archive'},KEY);
 assert.throws(()=>run(s),/quota/);
 assert.equal(s.getItem(KEY),old);
 assert.equal(s.getItem(PREVIOUS),'older');
 assert.equal(s.getItem(ARCHIVE),'old-archive');
});
test('failed archive write does not modify any data',()=>{
 const s=storage({[KEY]:old,[PREVIOUS]:'older',[ARCHIVE]:'old-archive'},ARCHIVE);
 assert.throws(()=>run(s),/quota/);
 assert.equal(s.getItem(KEY),old);assert.equal(s.getItem(PREVIOUS),'older');assert.equal(s.getItem(ARCHIVE),'old-archive');
});
test('undo copy failure is explicitly reported after successful primary write',()=>{
 const s=storage({[KEY]:old,[PREVIOUS]:'older',[ARCHIVE]:'old-archive'},PREVIOUS);
 assert.equal(run(s).backupSaved,false);
 assert.equal(s.getItem(KEY),JSON.stringify(restored));
 assert.equal(s.getItem(PREVIOUS),'older');
});
test('concurrent tab change blocks restore before any writes',()=>{
 const s=storage({[KEY]:'newer',[PREVIOUS]:'older',[ARCHIVE]:'old-archive'});
 assert.throws(()=>run(s),/CONFLICT/);
 assert.equal(s.getItem(KEY),'newer');assert.equal(s.getItem(ARCHIVE),'old-archive');
});
test('legacy backup does not alter archive',()=>{
 const s=storage({[KEY]:old,[ARCHIVE]:'old-archive'});
 assert.equal(run(s,{replaceArchive:false}).backupSaved,true);
 assert.equal(s.getItem(ARCHIVE),'old-archive');
});
test('import UI uses the tested commit helper',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/src="\.\/backup-import-commit\.js"/);
 assert.match(html,/DemoBackupCommit\.commit\(localStorage/);
 assert.match(html,/commitResult\.backupSaved/);
});

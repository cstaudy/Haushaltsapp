'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {commit}=require('../public-demo/atomic-preview-save.js');
const KEY='demo',PREVIOUS_KEY='demo-previous';
function fakeStorage(initial={},failKey=null){
 const items=new Map(Object.entries(initial));
 return {getItem:key=>items.has(key)?items.get(key):null,setItem:(key,value)=>{if(key===failKey)throw Error('QuotaExceededError');items.set(key,value)},dump:()=>Object.fromEntries(items)};
}
test('successful commit keeps an exact undo copy and never changes its input',()=>{
 const before=JSON.stringify({fixed:[{id:12,amount:1299},{id:112,amount:70000}],entries:[{id:1,fixedId:12}]});
 const storage=fakeStorage({[KEY]:before});const next={fixed:[{id:112,amount:70000}],entries:[{id:1,fixedId:null}]};
 const result=commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:before,value:next});
 assert.equal(result.backupSaved,true);assert.equal(storage.getItem(PREVIOUS_KEY),before);
 assert.deepEqual(JSON.parse(storage.getItem(KEY)),next);assert.equal(next.entries[0].fixedId,null);
});
test('a failed primary write preserves both stored keys',()=>{
 const before=JSON.stringify({entries:[{id:1}]}),undo=JSON.stringify({entries:[]});
 const storage=fakeStorage({[KEY]:before,[PREVIOUS_KEY]:undo},KEY);
 assert.throws(()=>commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:before,value:{entries:[]}}),/QuotaExceeded/);
 assert.deepEqual(storage.dump(),{[KEY]:before,[PREVIOUS_KEY]:undo});
});
test('failed undo-copy does not misreport a successful primary write',()=>{
 const before=JSON.stringify({fixed:[12]}),undo='older';
 const storage=fakeStorage({[KEY]:before,[PREVIOUS_KEY]:undo},PREVIOUS_KEY);
 const result=commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:before,value:{fixed:[112]}});
 assert.equal(result.backupSaved,false);assert.equal(storage.getItem(KEY),'{"fixed":[112]}');assert.equal(storage.getItem(PREVIOUS_KEY),undo);
});
test('other-tab conflict and invalid values cannot modify storage',()=>{
 const before=JSON.stringify({entries:[1]}),storage=fakeStorage({[KEY]:before});
 assert.throws(()=>commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:'old',value:{entries:[]}}),error=>error.code==='CONFLICT');
 const circular={};circular.self=circular;
 assert.throws(()=>commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:before,value:circular}),/circular/);
 assert.deepEqual(storage.dump(),{[KEY]:before});
});
test('first save has no undo copy, repeated identical save does not replace it',()=>{
 const storage=fakeStorage();const first=commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:null,value:{entries:[]}});
 assert.equal(first.backupSaved,true);assert.equal(storage.getItem(PREVIOUS_KEY),null);
 commit(storage,{key:KEY,previousKey:PREVIOUS_KEY,expectedRaw:first.serialized,value:{entries:[]}});
 assert.equal(storage.getItem(PREVIOUS_KEY),null);
});
test('UI and offline shell integrate the protected commit',()=>{
 const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 const worker=fs.readFileSync(path.join(root,'public-demo/service-worker.js'),'utf8');
 assert.match(html,/src="\.\/atomic-preview-save\.js"/);
 assert.match(html,/AtomicPreviewSave\.commit\(localStorage/);
 assert.match(html,/data=JSON\.parse\(committedSnapshot\)/);
 assert.match(worker,/\.\/atomic-preview-save\.js/);
});

function demoUiSave(storage,seed){
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 const start=html.indexOf('const save=()=>{'),end=html.indexOf('const changeHistoryView',start);
 assert.ok(start>=0&&end>start,'Browser save handler must be present');
 const initial=JSON.stringify(seed),alerts=[];
 const globals={data:JSON.parse(initial),committedRaw:initial,committedSnapshot:initial,invalidStoredData:false,localStorage:storage,KEY,PREVIOUS_KEY,AtomicPreviewSave:require('../public-demo/atomic-preview-save.js'),changeSummary:()=>'',changeHistory:()=>[],alert:message=>alerts.push(message)};
 const names=Object.keys(globals);
 const browser=new Function(...names,html.slice(start,end)+'\\nreturn {save:()=>save(),get:()=>({data,committedRaw,committedSnapshot})};')(...names.map(name=>globals[name]));
 return {browser,alerts,initial};
}
test('Browser UI rolls back in-memory changes after failed primary write',()=>{
 const seed={accounts:[],entries:[{id:1,amount:1299}],fixed:[{id:12},{id:112}],categories:[]};
 const initial=JSON.stringify(seed),storage=fakeStorage({[KEY]:initial},KEY),{browser,alerts}=demoUiSave(storage,seed);
 browser.get().data.fixed.splice(0,1);
 assert.equal(browser.save(),false);
 assert.equal(JSON.stringify(browser.get().data),initial);
 assert.equal(storage.getItem(KEY),initial);
 assert.match(alerts[0],/wiederhergestellt/);
});
test('Browser UI treats failed undo-copy as saved but warns visibly',()=>{
 const seed={accounts:[],entries:[{id:1,amount:1299}],fixed:[{id:12},{id:112}],categories:[]};
 const initial=JSON.stringify(seed),storage=fakeStorage({[KEY]:initial},PREVIOUS_KEY),{browser,alerts}=demoUiSave(storage,seed);
 browser.get().data.fixed.splice(0,1);
 assert.equal(browser.save(),true);
 assert.deepEqual(JSON.parse(storage.getItem(KEY)).fixed.map(p=>p.id),[112]);
 assert.equal(browser.get().committedRaw,storage.getItem(KEY));
 assert.match(alerts[0],/Rückgängig-Kopie/);
});

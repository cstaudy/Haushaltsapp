'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../mobile/src/database.js'),'utf8');
const start=source.indexOf('let savingsSchemaPromise=null;');
const end=source.indexOf('export async function listSavingsGoals(',start);
assert.ok(start>=0&&end>start,'Expected migration implementation');
const migration=source.slice(start,end);
function harness({hasColumn=false,failAlterOnce=false,omitColumnAfterAlter=false}={}){
 let column=hasColumn,alterCount=0,createCount=0,tableInfoCount=0,fail=failAlterOnce;
 const db={
  async execAsync(sql){
   if(sql.startsWith('CREATE TABLE')){createCount++;return;}
   if(sql.startsWith('ALTER TABLE')){
    alterCount++;
    if(fail){fail=false;throw Error('Simulated migration failure');}
    if(!omitColumnAfterAlter)column=true;
    return;
   }
   throw Error('Unexpected SQL '+sql);
  },
  async getAllAsync(sql){if(sql==='PRAGMA table_info(savings_goals)')return [{name:'id'},{name:'target_date'}];assert.equal(sql,'PRAGMA table_info(savings_deposits)');tableInfoCount++;await Promise.resolve();return column?[{name:'id'},{name:'source_account_id'}]:[{name:'id'}];}
 };
 const ensure=new Function('getDb',migration+'\nreturn ensureSavingsTables;') (async()=>db);
 return {ensure,db,stats:()=>({column,alterCount,createCount,tableInfoCount})};
}
test('parallel callers share one schema upgrade and one ALTER',async()=>{
 const h=harness();const results=await Promise.all(Array.from({length:12},()=>h.ensure()));
 assert.ok(results.every(db=>db===h.db));
 assert.equal(h.stats().alterCount,1);
 assert.equal(h.stats().createCount,1);
});
test('existing upgraded database never gets ALTER',async()=>{
 const h=harness({hasColumn:true});await h.ensure();await h.ensure();
 assert.equal(h.stats().alterCount,0);
 assert.equal(h.stats().createCount,1);
});
test('failed ALTER is not cached; next attempt can succeed',async()=>{
 const h=harness({failAlterOnce:true});
 await assert.rejects(()=>h.ensure(),/Simulated migration failure/);
 await h.ensure();
 assert.equal(h.stats().alterCount,2);
 assert.equal(h.stats().column,true);
});
test('missing column after ALTER is reported, never silently accepted',async()=>{
 const h=harness({omitColumnAfterAlter:true});
 await assert.rejects(()=>h.ensure(),/unvollständig/);
 assert.equal(h.stats().column,false);
});
test('migration never deletes or overwrites existing deposits',()=>{
 assert.doesNotMatch(migration,/\bDELETE\s+FROM\b|\bDROP\s+TABLE\b|\bUPDATE\s+savings_deposits\b/i);
});

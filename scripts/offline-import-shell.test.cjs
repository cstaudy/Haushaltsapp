'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Offline-Demo enthält alle lokal benötigten Importskripte im Service-Worker-Cache',()=>{
 const root=path.join(__dirname,'..','public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 for(const name of ['csv-preview.js','statement-periods.js','three-month-preview.js']){
  assert.ok(html.includes('<script src="./'+name+'"></script>'),name+' fehlt im HTML');
  assert.ok(sw.includes("'./"+name+"'"),name+' fehlt im Offline-Cache');
  assert.ok(fs.existsSync(path.join(root,name)),name+' fehlt auf der Festplatte');
 }
});

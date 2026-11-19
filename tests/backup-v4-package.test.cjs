'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const codec=require('../public-demo/backup-v4-documents.js'),pack=require('../public-demo/backup-v4-package.js');
const fixture=()=>({data:{accounts:[],entries:[{id:1,photoStored:true}],fixed:[],categories:[]},archive:[{id:2,label:'Separat'}],photos:[{entryId:1,file:new Blob(['picture'],{type:'image/png'})},{entryId:2,file:new Blob(['archived'],{type:'image/jpeg'})}],documents:[{id:'doc_1',name:'test.csv',month:'2026-11',createdAt:'2026-11-19T18:00:00.000Z',size:4,file:new Blob(['a,b\n'],{type:'text/csv'})}],documentCodec:codec});
const valid=d=>Array.isArray(d.accounts)&&Array.isArray(d.entries)&&Array.isArray(d.fixed)&&Array.isArray(d.categories);
test('v4 roundtrip includes household, linked and archived photos, and CSV',async()=>{const p=await pack.create(fixture());const x=pack.inspect(JSON.parse(JSON.stringify(p)),{documentCodec:codec,validateData:valid});assert.equal(x.photos.length,2);assert.equal(x.documents.length,1);assert.equal(await x.documents[0].file.text(),'a,b\n');assert.equal(await x.photos[1].blob.text(),'archived');assert.equal(x.data.entries[0].id,1)});
test('missing linked photo aborts export',async()=>{const f=fixture();f.photos.pop();await assert.rejects(pack.create(f),/fehlt/)});
test('missing document codec aborts export',async()=>{const f=fixture();delete f.documentCodec;await assert.rejects(pack.create(f),/Dokumentcodec/)});
test('tampered photo bytes are rejected',async()=>{const p=await pack.create(fixture());p.photos[0].base64='@@@@';assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Bild/)});
test('tampered document is rejected',async()=>{const p=await pack.create(fixture());p.documents[0].base64='@@@@';assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Dateiinhalt/)});
test('duplicate photo IDs rejected',async()=>{const p=await pack.create(fixture());p.photos[1].entryId=1;assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Fotozuordnung/)});
test('unknown version rejected',async()=>{const p=await pack.create(fixture());p.version=5;assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Backupformat/)});
test('caller validation is mandatory',async()=>{const p=await pack.create(fixture());assert.throws(()=>pack.inspect(p,{documentCodec:codec}),/nicht validiert/)});

test('missing archived photo aborts export',async()=>{const f=fixture();f.photos.shift();await assert.rejects(pack.create(f),/fehlt|Fotozuordnung/)});
test('unknown photo ID rejected',async()=>{const p=await pack.create(fixture());p.photos[0].entryId=999;assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Fotozuordnung/)});
test('photo length mismatch rejected',async()=>{const p=await pack.create(fixture());p.photos[0].size++;assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Fotogröße/)});
test('missing documents field rejected',async()=>{const p=await pack.create(fixture());delete p.documents;assert.throws(()=>pack.inspect(p,{documentCodec:codec,validateData:valid}),/Backupformat/)});

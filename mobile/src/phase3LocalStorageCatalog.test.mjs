import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLocalStorageCatalog,filterCatalogByAuthorizedEntries,buildAuthorizedLocalStorageCatalog} from './phase3LocalStorageCatalog.mjs';
const hash='a'.repeat(64);
const base={id:'file1',householdId:7,ownerId:'owner_1',type:'receipt',name:'Beleg.pdf',sizeBytes:1024,sha256:hash,createdAt:'2026-11-20T18:00:00Z',available:true,linkedEntryId:3};
const catalog=(items,opts={householdId:7,ownerId:'owner_1'})=>buildLocalStorageCatalog(items,opts);
test('lists only current owner and household',()=>{const a=catalog([base,{...base,id:'foreign',ownerId:'other'},{...base,id:'otherhome',householdId:8}]);assert.equal(a.length,1);assert.equal(a[0].id,'file1')});
test('returns metadata without leaking paths or arbitrary fields',()=>{const a=catalog([{...base,localPath:'/private/secrets',token:'hidden'}]);assert.equal(a[0].localPath,undefined);assert.equal(a[0].token,undefined);assert.ok(Object.isFrozen(a));assert.ok(Object.isFrozen(a[0]))});
test('sorts newest first and preserves missing-file indicator',()=>{const a=catalog([base,{...base,id:'newer',createdAt:'2026-11-20T19:00:00Z',available:false}]);assert.equal(a[0].id,'newer');assert.equal(a[0].available,false)});
test('rejects duplicate IDs',()=>assert.throws(()=>catalog([base,base]),/doppelte/));
test('rejects path-like IDs',()=>assert.throws(()=>catalog([{...base,id:'../file'}]),/Datei-ID/));
test('rejects invalid metadata',()=>assert.throws(()=>catalog([{...base,name:'bad\nname'}]),/Dateimetadaten/));
test('rejects excessive size',()=>assert.throws(()=>catalog([{...base,sizeBytes:16*1024*1024}]),/Dateigröße/));
test('rejects unsafe hash',()=>assert.throws(()=>catalog([{...base,sha256:'invalid'}]),/Prüfdaten/));
test('rejects invalid timestamps',()=>assert.throws(()=>catalog([{...base,createdAt:'not-a-date'}]),/Prüfdaten/));
test('rejects unknown file types',()=>assert.throws(()=>catalog([{...base,type:'developer'}]),/Dateimetadaten/));
test('rejects missing availability',()=>assert.throws(()=>catalog([{...base,available:undefined}]),/Dateistatus/));
test('rejects invalid linked entry IDs',()=>assert.throws(()=>catalog([{...base,linkedEntryId:-1}]),/Buchungsreferenz/));
test('rejects invalid scope',()=>assert.throws(()=>catalog([base],{householdId:0,ownerId:'owner_1'}),/Kataloganfrage/));
test('rejects invalid calendar days',()=>{for(const createdAt of ['2026-02-30T18:00:00Z','2025-02-29T18:00:00Z','2026-04-31T18:00:00Z'])assert.throws(()=>catalog([{...base,createdAt}]),/Prüfdaten/)});
test('rejects noncanonical timestamps',()=>{for(const createdAt of ['2026-11-20T24:00:00Z','2026-11-20T18:60:00Z','2026-11-20T18:00:00.1234Z','2026-11-20T18:00:00+01:00'])assert.throws(()=>catalog([{...base,createdAt}]),/Prüfdaten/)});
test('accepts a real leap day and millisecond UTC',()=>assert.equal(catalog([{...base,createdAt:'2024-02-29T18:00:00.123Z'}]).length,1));

test('linked receipts hidden without authorized booking IDs',()=>{
 const records=catalog([base,{...base,id:'unlinked',linkedEntryId:null}]);
 assert.deepEqual(filterCatalogByAuthorizedEntries(records,[]).map(x=>x.id),['unlinked']);
});
test('only explicitly authorized booking-linked files remain visible',()=>{
 const records=catalog([base,{...base,id:'otherlinked',linkedEntryId:4},{...base,id:'unlinked',linkedEntryId:null}]);
 assert.deepEqual(filterCatalogByAuthorizedEntries(records,[3]).map(x=>x.id),['file1','unlinked']);
});
test('rejects malformed or duplicate booking authorizations',()=>{
 const records=catalog([base]);
 for(const ids of [undefined,null,[0],[-1],['3'],[3,3],[1.5]])assert.throws(()=>filterCatalogByAuthorizedEntries(records,ids),/freigabe/i);
});
test('booking gate returns frozen metadata without extra fields',()=>{
 const records=catalog([base]);
 const result=filterCatalogByAuthorizedEntries(records,[3]);
 assert.ok(Object.isFrozen(result));assert.ok(Object.isFrozen(result[0]));
 assert.equal(result[0].localPath,undefined);assert.equal(result[0].id,'file1');
});
test('booking gate rejects untrusted catalog records',()=>{
 assert.throws(()=>filterCatalogByAuthorizedEntries([{id:'file1'}],[]),/Katalogeintrag/);
 assert.throws(()=>filterCatalogByAuthorizedEntries([{id:'file1',linkedEntryId:-1}],[]),/Buchungsreferenz/);
});

test('combined catalog gate excludes foreign owners and unauthorized linked files',()=>{
 const result=buildAuthorizedLocalStorageCatalog([base,{...base,id:'otherowner',ownerId:'someone_else'},{...base,id:'unlinked',linkedEntryId:null},{...base,id:'otherbooking',linkedEntryId:9}],{householdId:7,ownerId:'owner_1',authorizedEntryIds:[3]});
 assert.deepEqual(result.map(x=>x.id),['file1','unlinked']);
});
test('combined catalog gate refuses omitted booking authorization',()=>{
 assert.throws(()=>buildAuthorizedLocalStorageCatalog([base],{householdId:7,ownerId:'owner_1'}),/Buchungsfreigaben/);
});
test('combined catalog gate never leaks linked files on revoked access',()=>{
 const opts={householdId:7,ownerId:'owner_1',authorizedEntryIds:[]};
 assert.deepEqual(buildAuthorizedLocalStorageCatalog([base],opts),[]);
});

test('booking gate rejects duplicated catalog IDs',()=>{
 const records=catalog([base]);
 assert.throws(()=>filterCatalogByAuthorizedEntries([records[0],records[0]],[3]),/Doppelte Katalog-ID/);
});
test('booking gate rejects malformed metadata even for hidden records',()=>{
 const records=catalog([base]);
 assert.throws(()=>filterCatalogByAuthorizedEntries([{...records[0],name:undefined}],[]),/Katalogmetadaten/);
 assert.throws(()=>filterCatalogByAuthorizedEntries([{...records[0],sha256:'invalid'}],[]),/Katalogmetadaten/);
});
test('booking gate rejects missing availability and invalid dates',()=>{
 const records=catalog([base]);
 assert.throws(()=>filterCatalogByAuthorizedEntries([{...records[0],available:undefined}],[3]),/Katalogmetadaten/);
 assert.throws(()=>filterCatalogByAuthorizedEntries([{...records[0],createdAt:'2026-02-30T00:00:00Z'}],[3]),/Katalogmetadaten/);
});

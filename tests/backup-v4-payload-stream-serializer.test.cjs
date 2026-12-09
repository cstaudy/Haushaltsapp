'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const serializer=require('../public-demo/backup-v4-payload-stream-serializer.js');
const manifestCodec=require('../public-demo/backup-v4-binary-manifest.js');
const createProvider=require('./backup-v4-test-hash-provider.cjs');
const provider=createProvider(),encoder=new TextEncoder();

const bytes=value=>value instanceof ArrayBuffer?new Uint8Array(value):new Uint8Array(value);
function source(data,type){
  const value=bytes(data);let fullReads=0,maxSlice=0;
  return {type,size:value.byteLength,arrayBuffer:async()=>{fullReads++;throw Error('full source buffer forbidden')},slice(start,end){const part=value.slice(start,end);maxSlice=Math.max(maxSlice,part.byteLength);return new Blob([part],{type})},stats:()=>({fullReads,maxSlice})};
}
function regular(data,type){return new Blob([bytes(data)],{type})}
function baseFixture({photoBytes=[65,66,67,68],documentBytes=[83,116,97,116,101,109,101,110,116],documentMetadata={id:'doc_1',name:'statement.txt',size:9,month:'2026-11',createdAt:'2026-11-23T10:00:00.000Z'}}={}){
  const photos=[{id:1,blob:source(photoBytes,'image/png')},{id:2,blob:source([80,104,111,116,111], 'image/jpeg')}];
  const documents=[{id:'doc_1',file:source(documentBytes,'text/plain'),metadata:documentMetadata}];
  return {household:{localStorage:{current:JSON.stringify({entries:[{title:'ä'}]}),previous:null,archive:'[]'}},store_inventory:{'household.current':{present:true,count:1},'household.previous':{present:false,count:0},'household.archive':{present:true,count:0},'receipts.images':{present:true,count:2,ids:[1,2]},'statements.documents':{present:true,count:1,ids:['doc_1']}},photos,documents};
}
async function withManifest(snapshot){
  snapshot.manifest=await manifestCodec.create({crypto:webcrypto,hashProvider:provider,hashMode:'incremental',requireDocumentMetadata:true}).build({photos:snapshot.photos,documents:snapshot.documents.map(item=>({id:item.id,blob:item.file,metadata:item.metadata}))});
  return snapshot;
}
async function legacyPayload(snapshot){
  const files=[];
  for(const item of snapshot.photos){const b=bytes(await regular(await readSlices(item.blob),'image/png').arrayBuffer());files.push({kind:'photo',id:item.id,type:item.blob.type,size:b.byteLength,bytes:encode(b)})}
  for(const item of snapshot.documents){const b=bytes(await readSlices(item.file));const m=item.metadata;const metadata={id:m.id,name:m.name,size:m.size,month:m.month,createdAt:m.createdAt};files.push({kind:'document',id:item.id,type:item.file.type,size:b.byteLength,metadata,bytes:encode(b)})}
  return {format:'haushaltsapp-browser-v4-payload',version:1,source:'browser',household:snapshot.household.localStorage,store_inventory:snapshot.store_inventory,binary_manifest:snapshot.manifest,files};
}
async function readSlices(blob){const out=[];for(let offset=0;offset<blob.size;offset+=13){const part=blob.slice(offset,offset+13);out.push(new Uint8Array(await part.arrayBuffer()))}const merged=new Uint8Array(out.reduce((n,x)=>n+x.byteLength,0));let offset=0;for(const part of out){merged.set(part,offset);offset+=part.byteLength}return merged}
function encode(value){let text='';for(const byte of value)text+=String.fromCharCode(byte);return btoa(text).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function collect(iterable){const parts=[];let total=0;for await(const part of iterable){assert.ok(part instanceof Uint8Array);assert.ok(part.byteLength<=64*1024);parts.push(part);total+=part.byteLength}const merged=new Uint8Array(total);let offset=0;for(const part of parts){merged.set(part,offset);offset+=part.byteLength}return merged}
function makeSerializer(chunkSize=17,maxTotal){return serializer.create({hashProvider:provider,chunkSize,...(maxTotal===undefined?{}:{maxTotal})})}

test('isolated serializer is byte-identical to the existing JSON payload representation',async()=>{
  const snapshot=await withManifest(baseFixture());
  const expected=encoder.encode(JSON.stringify(await legacyPayload(snapshot)));
  const actual=await collect(makeSerializer(17).serialize(snapshot));
  assert.deepEqual(actual,expected);
  assert.equal(Buffer.from(actual).toString('utf8'),Buffer.from(expected).toString('utf8'));
});

test('serializer is reproducible and never calls full source arrayBuffer',async()=>{
  const snapshot=await withManifest(baseFixture());
  const first=await collect(makeSerializer(19).serialize(snapshot));
  const second=await collect(makeSerializer(19).serialize(snapshot));
  assert.deepEqual(first,second);
  for(const item of snapshot.photos)assert.equal(item.blob.stats().fullReads,0);
  assert.equal(snapshot.documents[0].file.stats().fullReads,0);
  assert.ok(snapshot.photos.every(item=>item.blob.stats().maxSlice<=19));
});

test('empty photo and document groups retain the exact empty-array representation',async()=>{
  const snapshot=baseFixture({});snapshot.photos=[];snapshot.documents=[];snapshot.manifest=await manifestCodec.create({crypto:webcrypto,hashProvider:provider,hashMode:'incremental',requireDocumentMetadata:true}).build({photos:[],documents:[]});
  const expected=encoder.encode(JSON.stringify(await legacyPayload(snapshot)));
  assert.deepEqual(await collect(makeSerializer(17).serialize(snapshot)),expected);
});

test('empty binary files remain rejected rather than being serialized ambiguously',async()=>{
  const snapshot=await withManifest(baseFixture());snapshot.photos[0].blob={type:'image/png',size:0,slice:()=>({arrayBuffer:async()=>new ArrayBuffer(0)})};
  await assert.rejects(collect(makeSerializer().serialize(snapshot)),/Ungültige Binärgröße/);
});

test('same-size byte changes fail closed',async()=>{
  const snapshot=await withManifest(baseFixture());
  snapshot.photos[0].blob=source([65,66,67,69],'image/png');
  await assert.rejects(collect(makeSerializer().serialize(snapshot)),/Binärdatei stimmt nicht/);
});

test('size changes fail closed',async()=>{
  const snapshot=await withManifest(baseFixture());
  snapshot.photos[0].blob=source([65,66,67,68,69],'image/png');
  await assert.rejects(collect(makeSerializer().serialize(snapshot)),/Binärdatei stimmt nicht|Binärgröße/);
});

test('missing and swapped files fail closed',async()=>{
  const missing=await withManifest(baseFixture());missing.photos[0].blob=null;
  await assert.rejects(collect(makeSerializer().serialize(missing)),/Binärdatei fehlt/);
  const swapped=await withManifest(baseFixture());const first=swapped.photos[0].blob,second=swapped.photos[1].blob;swapped.photos[0].blob=second;swapped.photos[1].blob=first;
  await assert.rejects(collect(makeSerializer().serialize(swapped)),/Binärdatei stimmt nicht/);
});

test('read errors and abort signals fail closed',async()=>{
  const failing=await withManifest(baseFixture());failing.photos[0].blob={type:'image/png',size:4,slice:()=>({arrayBuffer:async()=>{throw Error('synthetic read error')}})};
  await assert.rejects(collect(makeSerializer().serialize(failing)),/Binärlesung fehlgeschlagen/);
  const aborted=await withManifest(baseFixture()),controller=new AbortController();controller.abort();
  await assert.rejects(collect(makeSerializer().serialize(aborted,{signal:controller.signal})),/Payloadserialisierung abgebrochen/);
});

test('metadata and total-size limits fail closed',async()=>{
  const badMetadata=await withManifest(baseFixture());badMetadata.documents[0].metadata={...badMetadata.documents[0].metadata,name:'changed.txt'};
  await assert.rejects(collect(makeSerializer().serialize(badMetadata)),/Dokumentmetadaten stimmen/);
  const limited=await withManifest(baseFixture());await assert.rejects(collect(makeSerializer(17,3).serialize(limited)),/Payloadgröße überschritten/);
});

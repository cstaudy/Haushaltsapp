'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const browser=require('../public-demo/backup-v4-browser-export.js');
const manifestFactory=require('../public-demo/backup-v4-binary-manifest.js');
const serializerFactory=require('../public-demo/backup-v4-payload-stream-serializer.js');
const adapterFactory=require('../public-demo/backup-v4-async-chunk-adapter.js');
const cryptoFactory=require('../public-demo/backup-v4-crypto.js');
const chunksFactory=require('../public-demo/backup-v4-chunks.js');
const createProvider=require('./backup-v4-test-hash-provider.cjs');

const provider=createProvider(),manifest=manifestFactory.create({crypto:webcrypto,hashProvider:provider,hashMode:'incremental',requireDocumentMetadata:true});
const containerCrypto=cryptoFactory.create({crypto:webcrypto}),chunks=chunksFactory.create({containerCrypto,crypto:webcrypto});
const serializer=serializerFactory.create({hashProvider:provider,chunkSize:64*1024});
const adapter=adapterFactory.create({chunkCodec:chunks,chunkSize:chunks.MAX_CHUNK});

function makeBytes(size,seed){const value=new Uint8Array(size);for(let i=0;i<size;i++)value[i]=(i*17+seed)%256;return value}
function makeSnapshot({large=true}={}){
  const photoASize=large?5*1024*1024:128,photoBSize=large?4*1024*1024:64;
  const photoA=new Blob([makeBytes(photoASize,3)],{type:'image/png'}),photoB=new Blob([makeBytes(photoBSize,7)],{type:'image/jpeg'}),document=new Blob(['synthetic statement ä'],{type:'text/plain'});
  const documents=[{id:'doc_1',name:'statement.txt',size:document.size,month:'2026-11',createdAt:'2026-11-23T10:00:00.000Z',file:document}];
  return {adapters:{household:{snapshot:async()=>({current:JSON.stringify({entries:[{id:1,amount:123}]}),previous:null,archive:'[]'})},photo:{snapshot:async()=>[{id:1,blob:photoA},{id:2,blob:photoB}]},statement:{snapshot:async()=>documents}},photoA,photoB,document,documents};
}
async function exportSnapshot(fixture){return browser.exportBrowser({adapters:fixture.adapters,manifest,crypto:webcrypto})}
async function key(){return webcrypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function outer(chunkContainer){return {format:'haushaltsapp-browser-backup-v4-encrypted',version:1,source:'browser',source_complete:true,verified:false,ready_for_user_export:false,production_ready:false,requiresPasswordKdf:true,chunk_container:chunkContainer}}
async function decryptChunkContainer(key,chunkContainer){const staged=[];return chunks.verifyAndDecrypt({key,container:chunkContainer,stage:{write:async(i,b)=>{staged[i]=new Uint8Array(b)},commit:async()=>staged,abort:async()=>{staged.length=0}}})}
function merge(parts){const total=parts.reduce((n,p)=>n+p.byteLength,0),merged=new Uint8Array(total);let offset=0;for(const part of parts){merged.set(part,offset);offset+=part.byteLength}return merged}
// Test-only legacy payload oracle; the production export uses the streaming path above.
function encodeBytes(value){let text='';for(const byte of value)text+=String.fromCharCode(byte);return btoa(text).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function legacyPayload(snapshot){
  const files=[];
  for(const item of snapshot.photos){const value=new Uint8Array(await item.blob.arrayBuffer());files.push({kind:'photo',id:item.id,type:item.blob.type,size:value.byteLength,bytes:encodeBytes(value)})}
  for(const item of snapshot.documents){const source=item.file||item.blob;if(!source)throw Error('Dokumentdatei fehlt');const metadata=item.metadata||{id:item.id,name:item.name,size:item.size,month:item.month,createdAt:item.createdAt},value=new Uint8Array(await source.arrayBuffer());files.push({kind:'document',id:item.id,type:source.type,size:value.byteLength,metadata:{id:metadata.id,name:metadata.name,size:metadata.size,month:metadata.month,createdAt:metadata.createdAt},bytes:encodeBytes(value)})}
  return {format:'haushaltsapp-browser-v4-payload',version:1,source:'browser',household:snapshot.household.localStorage,store_inventory:snapshot.store_inventory,binary_manifest:snapshot.manifest,files};
}
async function fullPayloadBytes(key,snapshot){const wire=new TextEncoder().encode(JSON.stringify(await legacyPayload(snapshot))),plain=[];for(let offset=0;offset<wire.byteLength;offset+=chunks.MAX_CHUNK)plain.push(wire.slice(offset,offset+chunks.MAX_CHUNK));const chunkManifest=await chunks.manifest({chunks:plain,source:'browser',containerId:'browser_v4_test'}),encrypted=[];for await(const item of chunks.encryptChunks({key,manifest:chunkManifest,chunks:plain}))encrypted.push(item);return {full:{chunk_container:chunks.assemble(chunkManifest,encrypted)},bytes:wire}}
async function streamContainer(key,sourceFactory){return adapter.encryptTwoPass({key,sourceFactory,source:'browser',containerId:'browser_v4_test'})}

test('serializer, two-pass adapter and existing browser verification agree end to end',async()=>{
  const fixture=makeSnapshot(),snapshot=await exportSnapshot(fixture),keyValue=await key(),reference=await fullPayloadBytes(keyValue,snapshot);let passes=0;const streamed=await streamContainer(keyValue,()=>{passes++;return serializer.serialize(snapshot)});assert.equal(passes,2);
  const streamingBytes=merge(await decryptChunkContainer(keyValue,streamed));
  assert.deepEqual(streamingBytes,reference.bytes);
  assert.deepEqual(streamed.manifest,reference.full.chunk_container.manifest);
  assert.deepEqual(streamed.manifest.chunks.map(x=>({index:x.index,size:x.size,sha256:x.sha256})),reference.full.chunk_container.manifest.chunks.map(x=>({index:x.index,size:x.size,sha256:x.sha256})));
  const verified=await browser.verifyEncryptedBrowser({key:keyValue,container:outer(streamed),chunks,manifest,crypto:webcrypto});
  assert.equal(verified.verified,true);assert.deepEqual(verified.binary_manifest,snapshot.manifest);assert.equal(verified.photos.length,2);assert.equal(verified.documents.length,1);
  assert.deepEqual(new Uint8Array(await verified.photos[0].blob.arrayBuffer()),new Uint8Array(await fixture.photoA.arrayBuffer()));
  assert.deepEqual(new Uint8Array(await verified.photos[1].blob.arrayBuffer()),new Uint8Array(await fixture.photoB.arrayBuffer()));
  assert.deepEqual(new Uint8Array(await verified.documents[0].file.arrayBuffer()),new Uint8Array(await fixture.document.arrayBuffer()));
  assert.equal(verified.documents[0].name,fixture.documents[0].name);assert.equal(verified.documents[0].month,fixture.documents[0].month);
});

test('changed bytes, sizes, order and missing files fail before a streaming container is returned',async()=>{
  const fixture=makeSnapshot({large:false}),snapshot=await exportSnapshot(fixture),keyValue=await key();
  const cases=[
    ['bytes',{...snapshot,photos:[{id:1,blob:new Blob([makeBytes(snapshot.photos[0].blob.size,4)],{type:'image/png'})},snapshot.photos[1]]}],
    ['size',{...snapshot,photos:[{id:1,blob:new Blob([makeBytes(snapshot.photos[0].blob.size+1,3)],{type:'image/png'})},snapshot.photos[1]]}],
    ['order',{...snapshot,photos:[snapshot.photos[1],snapshot.photos[0]]}],
    ['missing',{...snapshot,photos:snapshot.photos.slice(0,1)}],
    ['document',{...snapshot,documents:[]}]
  ];
  for(const [label,changed] of cases)await assert.rejects(streamContainer(keyValue,()=>serializer.serialize(changed)),label==='missing'||label==='document'?/Payloaddateien/:/Manifest/,label);
});

test('abort, read errors and reused async sources fail without a container',async()=>{
  const fixture=makeSnapshot({large:false}),snapshot=await exportSnapshot(fixture),keyValue=await key(),controller=new AbortController();controller.abort();
  await assert.rejects(streamContainer(keyValue,()=>serializer.serialize(snapshot,{signal:controller.signal})),/abgebrochen/);
  let pass=0;const failing=()=>{pass++;if(pass===1)return serializer.serialize(snapshot);return {async *[Symbol.asyncIterator](){throw Error('synthetic streaming read error')}}};await assert.rejects(streamContainer(keyValue,failing),/synthetic streaming read error/);
  const shared=serializer.serialize(snapshot);await assert.rejects(streamContainer(keyValue,()=>shared),/nicht frisch/);
});

test('manifest, ciphertext and container bindings remain fail closed',async()=>{
  const fixture=makeSnapshot({large:false}),snapshot=await exportSnapshot(fixture),keyValue=await key(),streamed=await streamContainer(keyValue,()=>serializer.serialize(snapshot));
  const badManifest={...streamed,manifest:{...streamed.manifest,chunks:streamed.manifest.chunks.map((item,index)=>index?item:{...item,sha256:'0'.repeat(64)})}};
  await assert.rejects(browser.verifyEncryptedBrowser({key:keyValue,container:outer(badManifest),chunks,manifest,crypto:webcrypto}),/Chunkmanifestbindung/);
  const first=streamed.chunks[0],badCipher={...first,ciphertext:(first.ciphertext[0]==='A'?'B':'A')+first.ciphertext.slice(1)},badCipherContainer={...streamed,chunks:[badCipher,...streamed.chunks.slice(1)]};
  await assert.rejects(browser.verifyEncryptedBrowser({key:keyValue,container:outer(badCipherContainer),chunks,manifest,crypto:webcrypto}),/Backup konnte nicht authentifiziert/);
  const badBinding={...streamed,manifest:{...streamed.manifest,container_id:'other_container'}};await assert.rejects(browser.verifyEncryptedBrowser({key:keyValue,container:outer(badBinding),chunks,manifest,crypto:webcrypto}),/Chunkmanifestbindung/);
});

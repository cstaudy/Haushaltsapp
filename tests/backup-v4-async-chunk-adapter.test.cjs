'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const adapterFactory=require('../public-demo/backup-v4-async-chunk-adapter.js');
const cryptoCodec=require('../public-demo/backup-v4-crypto.js').create({crypto:webcrypto});
const chunkCodec=require('../public-demo/backup-v4-chunks.js').create({containerCrypto:cryptoCodec,crypto:webcrypto});
const adapter=adapterFactory.create({chunkCodec,chunkSize:5});

const stream=parts=>async function*(){for(const part of parts)yield part instanceof Uint8Array?part:new Uint8Array(part)};
const values=parts=>{const factory=()=>stream(parts)();factory[Symbol.asyncIterator]=()=>factory();return factory};
const bytes=value=>new Uint8Array(value);
async function collect(source){const out=[];for await(const part of source)out.push(bytes(part));return out}
async function key(){return webcrypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function manifest(parts){return adapter.buildManifest({sourceFactory:values(parts),source:'browser',containerId:'synthetic'})}

test('empty source remains an empty split and is rejected before a container exists',async()=>{
  const m=await manifest([]);assert.equal(m.total_count,0);await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:values([]),source:'browser',containerId:'synthetic'}),/Chunkmanifest|ungültig/i)
});

test('small and boundary payloads match split-style chunk sizes exactly',async()=>{
  const parts=[new Uint8Array([1,2]),new Uint8Array([3,4,5,6]),new Uint8Array([7,8,9])];
  const m=await manifest(parts),expected=await chunkCodec.manifest({chunks:values([new Uint8Array([1,2,3,4,5]),new Uint8Array([6,7,8,9])])(),source:'browser',containerId:'synthetic'});assert.deepEqual(m,expected);assert.deepEqual(m.chunks.map(x=>x.size),[5,4]);assert.deepEqual(m.chunks.map(x=>x.index),[0,1]);
  const output=await collect(adapter.chunkStream(values(parts)));assert.deepEqual(output.map(x=>x.byteLength),[5,4]);assert.deepEqual(Array.from(output[0]),[1,2,3,4,5]);assert.deepEqual(Array.from(output[1]),[6,7,8,9]);
});

test('two-pass encryption replays bytes and preserves manifest/AAD bindings',async()=>{
  const parts=[new Uint8Array([10,11,12]),new Uint8Array([13,14,15,16,17,18])],first=await adapter.encryptTwoPass({key:await key(),sourceFactory:values(parts),source:'browser',containerId:'synthetic'}),second=await adapter.encryptTwoPass({key:await key(),sourceFactory:values(parts),source:'browser',containerId:'synthetic'});
  assert.deepEqual(first.manifest,second.manifest);assert.equal(first.chunks.length,2);assert.ok(new Set(first.chunks.map(x=>x.nonce)).size===first.chunks.length);for(const item of first.chunks){assert.equal(item.aad.source,'browser');assert.equal(item.aad.export_id,'synthetic');assert.equal(item.aad.manifest_hash,await chunkCodec.manifestHash(first.manifest));assert.equal(item.aad.chunk.total_count,first.manifest.total_count)}
});

test('a reused async iterator is rejected before the second pass can produce a container',async()=>{
  const shared=stream([[1,2,3,4,5,6]])();
  await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:()=>shared,source:'browser',containerId:'synthetic'}),/nicht frisch/);
});

test('same-size byte changes fail before a container is returned',async()=>{
  let pass=0;const source=()=>stream(pass++===0?[[1,2,3,4,5,6]]:[[1,2,3,4,5,7]])();await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:source,source:'browser',containerId:'synthetic'}),/Chunk stimmt nicht/);assert.equal(pass,2)
});

test('length changes, missing sources and swapped chunks fail closed',async()=>{
  let pass=0;await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:()=>values(pass++===0?[[1,2,3,4,5,6]]:[[1,2,3,4,5,6,7]]),source:'browser',containerId:'synthetic'}),/Chunk stimmt nicht|unvollständig/);
  await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:()=>{throw Error('synthetic source missing')},source:'browser',containerId:'synthetic'}),/synthetic source missing/);
  pass=0;await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:()=>values(pass++===0?[[1,2],[3,4,5]]:[[3,4,5],[1,2]]),source:'browser',containerId:'synthetic'}),/Chunk stimmt nicht|unvollständig/)
});

test('abort and read errors fail before encryption',async()=>{
  const controller=new AbortController();controller.abort();let called=0;await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:()=>{called++;return stream([[1,2,3]])()},source:'browser',containerId:'synthetic',signal:controller.signal}),/abgebrochen/);assert.equal(called,0);
  await assert.rejects(adapter.encryptTwoPass({key:await key(),sourceFactory:()=>({[Symbol.asyncIterator](){return this},async next(){throw Error('synthetic read error')}}),source:'browser',containerId:'synthetic'}),/synthetic read error/)
});

test('chunk size and count limits fail closed',async()=>{
  assert.throws(()=>adapterFactory.create({chunkCodec,chunkSize:chunkCodec.MAX_CHUNK+1}),/Chunkgröße/);
  const tooMany=Array.from({length:513},()=>new Uint8Array([1]));await assert.rejects(adapterFactory.create({chunkCodec,chunkSize:1}).buildManifest({sourceFactory:values(tooMany),source:'browser',containerId:'synthetic'}),/Chunkanzahl/)
});

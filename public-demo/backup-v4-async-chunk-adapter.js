'use strict';
// Isolated two-pass adapter laboratory. It is not wired into the production export.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4AsyncChunkAdapter=api;})(typeof window!=='undefined'?window:null,function(){
  function abort(signal){if(signal?.aborted)throw Error('Chunkserialisierung abgebrochen')}
  function create({chunkCodec,chunkSize}={}){
    if(!chunkCodec||typeof chunkCodec.manifest!=='function'||typeof chunkCodec.encryptChunks!=='function'||typeof chunkCodec.assemble!=='function')throw Error('Chunkcodec unvollständig');
    const maxChunk=chunkCodec.MAX_CHUNK;if(!Number.isSafeInteger(maxChunk)||maxChunk<1)throw Error('Chunklimit fehlt');
    const size=chunkSize===undefined?maxChunk:chunkSize;if(!Number.isSafeInteger(size)||size<1||size>maxChunk)throw Error('Ungültige Adapter-Chunkgröße');
    async function* chunkStream(sourceFactory,{signal,seenSources}={}){
      if(typeof sourceFactory!=='function')throw Error('Replaybare Bytequelle erforderlich');
      abort(signal);const source=sourceFactory();if(!source||typeof source[Symbol.asyncIterator]!=='function')throw Error('Async-Bytequelle fehlt');if(seenSources?.has(source))throw Error('Async-Bytequelle nicht frisch');seenSources?.add(source);
      let pending=new Uint8Array(0);
      for await(const value of source){
        abort(signal);const bytes=value instanceof Uint8Array?value:value instanceof ArrayBuffer?new Uint8Array(value):null;if(!bytes)throw Error('Ungültiger Byteabschnitt');
        let offset=0;while(offset<bytes.byteLength){
          const need=size-pending.byteLength,available=bytes.byteLength-offset;
          if(pending.byteLength===0&&available>=size){const out=bytes.slice(offset,offset+size);offset+=size;yield out;continue}
          const take=Math.min(need,available),next=new Uint8Array(pending.byteLength+take);next.set(pending);next.set(bytes.subarray(offset,offset+take),pending.byteLength);pending=next;offset+=take;
          if(pending.byteLength===size){yield pending;pending=new Uint8Array(0)}
        }
      }
      abort(signal);if(pending.byteLength)yield pending;
    }
    async function buildManifest({sourceFactory,source='browser',containerId='browser_v4_test',signal,seenSources}={}){
      return chunkCodec.manifest({chunks:chunkStream(sourceFactory,{signal,seenSources}),source,containerId});
    }
    async function encryptTwoPass({key,sourceFactory,source='browser',containerId='browser_v4_test',signal}={}){
      const seenSources=new Set(),first=await buildManifest({sourceFactory,source,containerId,signal,seenSources});
      const encrypted=[];
      for await(const item of chunkCodec.encryptChunks({key,manifest:first,chunks:chunkStream(sourceFactory,{signal,seenSources})}))encrypted.push(item);
      return chunkCodec.assemble(first,encrypted);
    }
    return Object.freeze({chunkStream,buildManifest,encryptTwoPass,chunkSize:size,MAX_CHUNK:maxChunk});
  }
  return Object.freeze({create});
});

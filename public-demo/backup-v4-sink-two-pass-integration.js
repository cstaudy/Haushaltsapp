'use strict';
// Isolated two-pass integration. It does not change the browser export or persist data.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4SinkTwoPassIntegration=api;})(typeof window!=='undefined'?window:null,function(){
 function create({adapter,chunkCodec,sink}={}){
  if(!adapter||typeof adapter.buildManifest!=='function'||typeof adapter.chunkStream!=='function')throw Error('Zwei-Pass-Adapter unvollständig');
  if(!chunkCodec||typeof chunkCodec.encryptChunks!=='function')throw Error('Einzelchunk-Kryptoquelle fehlt');
  if(!sink||typeof sink.begin!=='function')throw Error('EncryptedChunkSink fehlt');
  async function discard(session){
   try{await session.abort()}catch{}
   try{await session.cleanup()}catch{}
  }
  async function encryptTwoPassIntoSink({key,sourceFactory,source='browser',containerId='browser_v4_test',sessionId='sink_two_pass_1',signal}={}){
   if(typeof sourceFactory!=='function')throw Error('Replaybare Bytequelle erforderlich');
   const seenSources=new Set();let session;
   try{
    const manifest=await adapter.buildManifest({sourceFactory,source,containerId,signal,seenSources});
    session=await sink.begin({sessionId,manifest,key});
    if(!session||typeof session.write!=='function'||typeof session.complete!=='function'||typeof session.abort!=='function'||typeof session.cleanup!=='function')throw Error('EncryptedChunkSink-Sitzung unvollständig');
    for await(const encryptedChunk of chunkCodec.encryptChunks({key,manifest,chunks:adapter.chunkStream(sourceFactory,{signal,seenSources})})){
     if(signal?.aborted)throw Error('Zwei-Pass-Verschlüsselung abgebrochen');
     await session.write(encryptedChunk,{signal});
    }
    const container=await session.complete();
    return Object.freeze({manifest,container});
   }catch(error){
    if(session)await discard(session);
    throw error;
   }
  }
  return Object.freeze({encryptTwoPassIntoSink});
 }
 return Object.freeze({create});
});

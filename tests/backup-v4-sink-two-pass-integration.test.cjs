'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const integrationFactory=require('../public-demo/backup-v4-sink-two-pass-integration.js');
const cryptoCodec=require('../public-demo/backup-v4-crypto.js').create({crypto:webcrypto});
const chunks=require('../public-demo/backup-v4-chunks.js').create({containerCrypto:cryptoCodec,crypto:webcrypto});
const adapterFactory=require('../public-demo/backup-v4-async-chunk-adapter.js');
const sinkFactory=require('../public-demo/backup-v4-encrypted-chunk-sink.js');
const browser=require('../public-demo/backup-v4-browser-export.js');
const createHashProvider=require('./backup-v4-test-hash-provider.cjs');
const hashProvider=createHashProvider();
const manifestCodec=require('../public-demo/backup-v4-binary-manifest.js').create({crypto:webcrypto,hashProvider,hashMode:'incremental',requireDocumentMetadata:true});
const adapter=adapterFactory.create({chunkCodec:chunks,chunkSize:16});
const key=()=>webcrypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const clone=value=>structuredClone(value);
const b64=bytes=>Buffer.from(bytes).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const stream=parts=>async function*(){for(const part of parts)yield part instanceof Uint8Array?part:new Uint8Array(part)};
const freshSource=bytes=>()=>stream([bytes.slice(0,3),bytes.slice(3,11),bytes.slice(11)])();
function payloadFixture(){
 const photoBytes=new TextEncoder().encode('photo');
 const documentBytes=new TextEncoder().encode('statement');
 const photo={id:1,blob:new Blob([photoBytes],{type:'image/png'})};
 const document={id:'doc_1',name:'statement.txt',size:documentBytes.byteLength,month:'2026-11',createdAt:'2026-11-23T10:00:00.000Z',file:new Blob([documentBytes],{type:'text/plain'})};
 return {photo,document,photoBytes,documentBytes};
}
async function fixture(){
 const f=payloadFixture(),binaryManifest=await manifestCodec.build({photos:[f.photo],documents:[{id:f.document.id,blob:f.document.file,metadata:{id:f.document.id,name:f.document.name,size:f.document.size,month:f.document.month,createdAt:f.document.createdAt}}]});
 const payload={format:'haushaltsapp-browser-v4-payload',version:1,source:'browser',household:{current:{entries:[{id:1,amount:5}]},previous:null,archive:[]},store_inventory:{'receipts.images':{count:1},'statements.documents':{count:1}},binary_manifest:binaryManifest,files:[
  {kind:'photo',id:1,type:'image/png',size:f.photoBytes.byteLength,bytes:b64(f.photoBytes)},
  {kind:'document',id:'doc_1',type:'text/plain',size:f.documentBytes.byteLength,bytes:b64(f.documentBytes),metadata:{id:'doc_1',name:'statement.txt',size:f.documentBytes.byteLength,month:'2026-11',createdAt:'2026-11-23T10:00:00.000Z'}}
 ]};
 return {bytes:new TextEncoder().encode(JSON.stringify(payload)),binaryManifest};
}
function makeSink(faults){return sinkFactory.create({chunkCodec:chunks,containerCrypto:cryptoCodec,faults})}
function makeIntegration(sink){return integrationFactory.create({adapter,chunkCodec:chunks,sink})}
async function run(options={}){const f=await fixture(),k=options.key||await key(),sink=makeSink(options.faults),integration=makeIntegration(sink),result=await integration.encryptTwoPassIntoSink({key:k,sourceFactory:options.sourceFactory||freshSource(f.bytes),source:'browser',containerId:options.containerId||'browser_v4_test',sessionId:options.sessionId||'sink_two_pass_test',signal:options.signal});return {...f,...options,key:k,sink,integration,result}}
function outer(result){return {format:'haushaltsapp-browser-backup-v4-encrypted',version:1,source:'browser',chunk_container:result.container}}
function trackingSink(base){const sessions=[];return {sessions,begin:async options=>{const session=await base.begin(options);sessions.push(session);return session}}}
async function tamperChunks(mode){
 const base=chunks,wrapped={...base,encryptChunks:async function* options(){let index=0,first;for await(const item of base.encryptChunks(options)){if(index===0){first=item;yield mode==='ciphertext'?{...item,ciphertext:(item.ciphertext[0]==='A'?'B':'A')+item.ciphertext.slice(1)}:item}else if(mode==='binding'){yield {...item,aad:{...item.aad,export_id:'other_container'}}}else if(mode==='nonce'){yield {...item,nonce:first.nonce}}else if(mode==='missing'){/* omit final item below */yield item}else if(mode==='swap'){yield item}index++} } };
 if(mode==='swap')wrapped.encryptChunks=async function* options(){const all=[];for await(const item of base.encryptChunks(options))all.push(item);for(const item of [all[1],all[0],...all.slice(2)])yield item};
 if(mode==='missing')wrapped.encryptChunks=async function* options(){let index=0;for await(const item of base.encryptChunks(options)){if(index++<1)yield item}};
 return wrapped;
}

test('Einzelchunk-API speist den Sink ohne encrypted-Liste und bleibt browserverifizierbar',async()=>{
 const f=await fixture(),k=await key(),base=makeSink(),tracked=trackingSink(base),integration=integrationFactory.create({adapter,chunkCodec:chunks,sink:tracked}),result=await integration.encryptTwoPassIntoSink({key:k,sourceFactory:freshSource(f.bytes),source:'browser',containerId:'browser_v4_test',sessionId:'single_chunk_sink'});
 assert.ok(result.manifest.total_count>1);assert.equal(tracked.sessions.length,1);assert.equal(tracked.sessions[0].status(),'complete');
 const verified=await browser.verifyEncryptedBrowser({key:k,container:outer(result),chunks,manifest:manifestCodec,crypto:webcrypto});
 assert.equal(verified.verified,true);assert.deepEqual(verified.photos.map(item=>item.id),[1]);assert.deepEqual(verified.documents.map(item=>item.id),['doc_1']);
 const source=fs.readFileSync(path.join(__dirname,'..','public-demo','backup-v4-sink-two-pass-integration.js'),'utf8');assert.doesNotMatch(source,/encrypted\s*=\s*\[/);
});
test('Quellenänderung gleicher Größe und Größenänderung fail-closed ohne Container',async()=>{
 const f=await fixture(),sameSize=f.bytes.slice();sameSize[sameSize.length-1]^=1;for(const changed of [sameSize,new Uint8Array([...f.bytes,0])]){let pass=0;const base=makeSink(),tracked=trackingSink(base),integration=integrationFactory.create({adapter,chunkCodec:chunks,sink:tracked});await assert.rejects(integration.encryptTwoPassIntoSink({key:await key(),sourceFactory:()=>stream([pass++===0?f.bytes:changed])(),sessionId:'source_change_'+pass}),/Chunk stimmt nicht|unvollständig/);assert.equal(tracked.sessions[0].status(),'aborted');assert.throws(()=>tracked.sessions[0].result(),/nicht freigegeben/)}
});
test('fehlende, vertauschte, manipulierte und falsch gebundene Chunks werden abgewiesen',async()=>{
 const f=await fixture();for(const mode of ['missing','swap','ciphertext','binding','nonce']){const baseChunks=await tamperChunks(mode),sink=makeSink(),tracked=trackingSink(sink),integration=integrationFactory.create({adapter,chunkCodec:baseChunks,sink:tracked});await assert.rejects(integration.encryptTwoPassIntoSink({key:await key(),sourceFactory:freshSource(f.bytes),sessionId:'tamper_'+mode}),/Chunk|authentifiziert|Nonce|unvollständig|Manifestbindung|Staging/);assert.equal(tracked.sessions[0].status(),'aborted');assert.throws(()=>tracked.sessions[0].result(),/nicht freigegeben/)}
});
test('Abbruch und Lesefehler geben auch nach begonnenem Schreiben keinen Container frei',async()=>{
 const f=await fixture(),preController=new AbortController();preController.abort();const aborted=makeSink(),trackedAbort=trackingSink(aborted),integrationAbort=makeIntegration(trackedAbort);await assert.rejects(integrationAbort.encryptTwoPassIntoSink({key:await key(),sourceFactory:freshSource(f.bytes),signal:preController.signal,sessionId:'abort_before'}),/abgebrochen/);assert.equal(trackedAbort.sessions.length,0);
 let pass=0;const midController=new AbortController(),midAbort=makeSink(),trackedMidAbort=trackingSink(midAbort),integrationMidAbort=makeIntegration(trackedMidAbort);await assert.rejects(integrationMidAbort.encryptTwoPassIntoSink({key:await key(),sourceFactory:()=>{if(pass++===0)return freshSource(f.bytes)();return (async function*(){yield f.bytes.slice(0,3);midController.abort();yield f.bytes.slice(3)})()},signal:midController.signal,sessionId:'abort_second_pass'}),/abgebrochen/);assert.equal(trackedMidAbort.sessions[0].status(),'aborted');assert.throws(()=>trackedMidAbort.sessions[0].result(),/nicht freigegeben/);
 pass=0;const failing=makeSink(),trackedFail=trackingSink(failing),integrationFail=makeIntegration(trackedFail);await assert.rejects(integrationFail.encryptTwoPassIntoSink({key:await key(),sourceFactory:()=>{if(pass++===0)return freshSource(f.bytes)();return (async function*(){yield f.bytes.slice(0,3);throw Error('synthetic second pass read failure')})()},sessionId:'read_error_second_pass'}),/synthetic second pass read failure/);assert.equal(trackedFail.sessions[0].status(),'aborted');assert.throws(()=>trackedFail.sessions[0].result(),/nicht freigegeben/)
});
test('Schreibfehler, QuotaExceeded und Abschlussfehler abortieren die Sink-Sitzung',async()=>{
 const f=await fixture();for(const [name,fault] of [['write',()=>{throw Error('synthetic write failure')}],['quota',()=>{throw Error('QuotaExceededError')}],['complete',undefined]]){const faults=fault?{beforeStore:fault}:{beforeComplete:()=>{throw Error('synthetic complete failure')}};const base=makeSink(faults),tracked=trackingSink(base),integration=makeIntegration(tracked);await assert.rejects(integration.encryptTwoPassIntoSink({key:await key(),sourceFactory:freshSource(f.bytes),sessionId:'failure_'+name}),/synthetic|QuotaExceeded/);assert.equal(tracked.sessions[0].status(),'aborted');await tracked.sessions[0].cleanup();await tracked.sessions[0].cleanup()}
});
test('Wiederverwendung einer Async-Quelle und falsche Sink-Schnittstellen werden fail-closed abgewiesen',async()=>{
 const f=await fixture(),shared=stream([f.bytes])();await assert.rejects(makeIntegration(makeSink()).encryptTwoPassIntoSink({key:await key(),sourceFactory:()=>shared,sessionId:'reused_source'}),/nicht frisch/);
 assert.throws(()=>integrationFactory.create({adapter,chunkCodec:chunks,sink:{}}),/EncryptedChunkSink/)
});

'use strict';
// Isolated v4 payload serializer laboratory. It is not wired into any export path.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4PayloadStreamSerializer=api;})(typeof window!=='undefined'?window:null,function(){
  const MAX_CHUNK=64*1024,MAX_PHOTOS=100,MAX_DOCUMENTS=100,MAX_TOTAL=24*1024*1024;
  const encoder=new TextEncoder();
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
  const json=value=>{const text=JSON.stringify(value);if(text===undefined)throw Error('Nicht serialisierbarer Payloadwert');return text};
  const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
  const validProvider=p=>p&&p.algorithm==='SHA-256'&&typeof p.create==='function';
  const expectedKey=(kind,id)=>kind+':'+String(id);
  function base64Url(bytes){let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function digestState(provider){const state=provider.create({algorithm:'SHA-256'});if(!state||typeof state.update!=='function'||typeof state.digest!=='function')throw Error('SHA-256-Provider ungültig');return state}
  function abort(signal){if(signal?.aborted)throw Error('Payloadserialisierung abgebrochen')}
  async function* textParts(text,{chunkSize,signal}={}){
    let buffer=new Uint8Array(chunkSize),used=0;
    for(const character of text){abort(signal);const bytes=encoder.encode(character);if(used&&used+bytes.byteLength>chunkSize){yield buffer.slice(0,used);buffer=new Uint8Array(chunkSize);used=0}buffer.set(bytes,used);used+=bytes.byteLength}
    if(used)yield buffer.slice(0,used);
  }
  async function* binaryParts(blob,{chunkSize,signal,provider}={}){
    if(!blob||typeof blob.slice!=='function'||!Number.isSafeInteger(blob.size))throw Error('Ungültige Binärquelle');
    if(blob.size<1)throw Error('Ungültige Binärgröße');
    const state=digestState(provider);let carry=new Uint8Array(0),read=0;
    for(let offset=0;offset<blob.size;offset+=chunkSize){
      abort(signal);const expected=Math.min(chunkSize,blob.size-offset),part=blob.slice(offset,offset+expected);
      if(!part||typeof part.arrayBuffer!=='function')throw Error('Binärquelle nicht lesbar');
      let bytes;try{bytes=new Uint8Array(await part.arrayBuffer())}catch(error){const e=Error('Binärlesung fehlgeschlagen');e.cause=error;throw e}
      if(bytes.byteLength!==expected)throw Error('Binärgröße während Serialisierung verändert');
      state.update(bytes);read+=bytes.byteLength;
      const combined=new Uint8Array(carry.byteLength+bytes.byteLength);combined.set(carry);combined.set(bytes,carry.byteLength);
      const usable=combined.byteLength-combined.byteLength%3;
      if(usable)for await(const partText of textParts(base64Url(combined.subarray(0,usable)),{chunkSize,signal}))yield partText;
      carry=combined.slice(usable);
    }
    abort(signal);if(carry.byteLength)for await(const partText of textParts(base64Url(carry),{chunkSize,signal}))yield partText;
    if(read!==blob.size)throw Error('Binärgröße stimmt nicht mit der Quelle überein');
    let digest;try{digest=state.digest()}catch(error){const e=Error('SHA-256-Abschluss fehlgeschlagen');e.cause=error;throw e}
    return {size:read,sha256:hex(new Uint8Array(digest))};
  }
  async function* field(key,value,{first=false,chunkSize,signal}={}){
    const serialized=json(value);if(serialized===undefined)return;yield* textParts((first?'':',')+json(key)+':'+serialized,{chunkSize,signal});
  }
  function metadataFor(item){const m=item.metadata||{id:item.id,name:item.name,size:item.size,month:item.month,createdAt:item.createdAt};if(!plain(m))throw Error('Ungültige Dokumentmetadaten');return {id:m.id,name:m.name,size:m.size,month:m.month,createdAt:m.createdAt}}
  function metadataDigest(provider,metadata){const state=digestState(provider);state.update(encoder.encode(json([metadata.id,metadata.name,metadata.size,metadata.month,metadata.createdAt])));return hex(new Uint8Array(state.digest()))}
  function checkExpected(expected,kind,item,blob,read){const manifestKind=kind==='photo'?'photos':'documents';if(!expected||expected.kind!==manifestKind||expected.id!==item.id||expected.type!==blob.type||expected.size!==read||typeof expected.sha256!=='string')throw Error('Binärdatei stimmt nicht mit dem Manifest überein')}
  function create({hashProvider,chunkSize=64*1024,maxTotal=MAX_TOTAL}={}){
    if(!validProvider(hashProvider))throw Error('SHA-256-Provider erforderlich');
    if(!Number.isSafeInteger(chunkSize)||chunkSize<4||chunkSize>MAX_CHUNK)throw Error('Ungültige Serializer-Chunkgröße');
    async function* serialize(snapshot,{signal}={}){
      if(!plain(snapshot)||!plain(snapshot.household)||!own(snapshot.household,'localStorage')||!plain(snapshot.manifest)||!Array.isArray(snapshot.manifest.files)||!Array.isArray(snapshot.photos)||!Array.isArray(snapshot.documents))throw Error('Payloadsnapshot unvollständig');
      const entries=[...snapshot.photos.map(item=>({kind:'photo',item})),...snapshot.documents.map(item=>({kind:'document',item}))];
      if(snapshot.photos.length>MAX_PHOTOS||snapshot.documents.length>MAX_DOCUMENTS||entries.length!==snapshot.manifest.files.length)throw Error('Payloaddateien unvollständig');
      let total=0,index=0;
      const staticFields=[['format','haushaltsapp-browser-v4-payload'],['version',1],['source','browser'],['household',snapshot.household.localStorage],['store_inventory',snapshot.store_inventory],['binary_manifest',snapshot.manifest]];
      yield* textParts('{',{chunkSize,signal});let first=true;
      for(const [key,value] of staticFields){for await(const part of field(key,value,{first,chunkSize,signal}))yield part;first=false}
      yield* textParts(',"files":[',{chunkSize,signal});
      for(const {kind,item} of entries){
        abort(signal);const expected=snapshot.manifest.files[index];const blob=kind==='document'?(item.file||item.blob):item.blob;if(!blob)throw Error('Binärdatei fehlt');
        if(index)yield* textParts(',',{chunkSize,signal});yield* textParts('{',{chunkSize,signal});let fileFirst=true;
        for(const [key,value] of [['kind',kind],['id',item.id],['type',blob.type],['size',blob.size]]){for await(const part of field(key,value,{first:fileFirst,chunkSize,signal}))yield part;fileFirst=false}
        if(kind==='document'){
          const metadata=metadataFor(item);for await(const part of field('metadata',metadata,{first:false,chunkSize,signal}))yield part;
          if(expected.metadataSha256!==null&&expected.metadataSha256!==metadataDigest(hashProvider,metadata))throw Error('Dokumentmetadaten stimmen nicht mit dem Manifest überein');
        }
        for await(const part of textParts(',"bytes":"',{chunkSize,signal}))yield part;
        let result;try{result=yield* binaryParts(blob,{chunkSize,signal,provider:hashProvider})}catch(error){throw error}
        if(result.size>maxTotal-total)throw Error('Payloadgröße überschritten');total+=result.size;
        checkExpected(expected,kind,item,blob,result.size);if(expected.sha256!==result.sha256)throw Error('Binärdatei stimmt nicht mit dem Manifest überein');
        yield* textParts('"}',{chunkSize,signal});index++;
      }
      abort(signal);yield* textParts(']}',{chunkSize,signal});
    }
    return Object.freeze({serialize,MAX_CHUNK,maxTotal});
  }
  return Object.freeze({create,MAX_CHUNK,MAX_TOTAL});
});

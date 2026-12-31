const FORMAT='haushaltsapp-lohncheck-document-v1';
export const PRIVATE_DOCUMENT_LIMIT=8_000_000;
const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true});
const wipe=value=>{if(value instanceof Uint8Array)value.fill(0)};
const hex=value=>Array.from(value,b=>b.toString(16).padStart(2,'0')).join('');
const copyBytes=value=>value instanceof Uint8Array?value.slice():value instanceof ArrayBuffer?new Uint8Array(value.slice(0)):ArrayBuffer.isView(value)?new Uint8Array(value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength)):null;

function validateDocument(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Ungültiger Beleg.');
 const {name,mimeType,bytes}=input;
 if(typeof name!=='string'||!name.trim()||name.length>255||/[\u0000-\u001f\u007f/\\]/.test(name))throw Error('Dateiname ungültig.');
 if(typeof mimeType!=='string'||mimeType.length>120||!/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(mimeType))throw Error('Dateityp ungültig.');
 if(!(bytes instanceof Uint8Array)||bytes.length<1||bytes.length>PRIVATE_DOCUMENT_LIMIT)throw Error('Datei leer oder größer als 8 MB.');
 return {name,mimeType,bytes};
}

function pack(metadata,bytes){
 const header=encoder.encode(JSON.stringify(metadata));
 if(header.length>4096)throw Error('Dokumentdaten ungültig.');
 const result=new Uint8Array(4+header.length+bytes.length);
 new DataView(result.buffer).setUint32(0,header.length,false);
 result.set(header,4);result.set(bytes,4+header.length);
 return result;
}

function unpack(ownerKey,documentId,sealed){
 if(!(sealed instanceof Uint8Array)||sealed.length<5)throw Error('Lohnzettelarchiv beschädigt.');
 const headerLength=new DataView(sealed.buffer,sealed.byteOffset,sealed.byteLength).getUint32(0,false);
 if(headerLength<2||headerLength>4096||4+headerLength>=sealed.length)throw Error('Lohnzettelarchiv beschädigt.');
 let metadata;
 try{metadata=JSON.parse(decoder.decode(sealed.subarray(4,4+headerLength)))}catch{throw Error('Lohnzettelarchiv beschädigt.')}
 if(!metadata||metadata.format!==FORMAT||metadata.ownerKey!==ownerKey||metadata.documentId!==documentId||typeof metadata.name!=='string'||typeof metadata.mimeType!=='string'||typeof metadata.digest!=='string'||!/^[a-f0-9]{64}$/.test(metadata.digest)||metadata.size!==sealed.length-4-headerLength)throw Error('Lohnzettelarchiv beschädigt.');
 const bytes=sealed.slice(4+headerLength);
 if(bytes.length<1||bytes.length>PRIVATE_DOCUMENT_LIMIT)throw Error('Lohnzettelarchiv beschädigt.');
 return {id:documentId,name:metadata.name,mimeType:metadata.mimeType,size:metadata.size,digest:metadata.digest,bytes};
}

export async function createPrivateDocumentVault({db,ownerKey,key,cryptoProvider}){
 if(!db||typeof ownerKey!=='string'||!ownerKey||!(key instanceof Uint8Array)||key.length!==32)throw Error('Privater Belegtresor nicht verfügbar.');
 let closed=false,pending=Promise.resolve();
 const assertOpen=()=>{if(closed)throw Error('Tresor geschlossen.')};
 const run=action=>{if(closed)return Promise.reject(Error('Tresor geschlossen.'));const job=pending.then(()=>{assertOpen();return action()});pending=job.catch(()=>{});return job};
 await db.execAsync(`CREATE TABLE IF NOT EXISTS lohncheck_private_documents (
   owner_user_key TEXT NOT NULL,
   document_id TEXT NOT NULL,
   sealed BLOB NOT NULL,
   PRIMARY KEY(owner_user_key,document_id)
 )`);
 async function decodeRow(row){
  assertOpen();let clear,sealed;
  try{
   // Expo SQLite's web BLOB result can be a view into reusable WASM memory.
   // Copy it before awaiting WebCrypto so another SQLite call cannot change
   // the ciphertext while AES-GCM is reading it.
   sealed=copyBytes(row?.sealed);
   if(!sealed)throw Error('ARCHIVE_DECRYPTION_FAILED');
   try{clear=await cryptoProvider.decrypt(key,sealed)}catch{throw Error('ARCHIVE_DECRYPTION_FAILED')}
   return unpack(ownerKey,row.document_id,clear)
  }finally{wipe(clear);wipe(sealed)}
 }
 async function readStableRows(ownerKey){
  const ids=await db.getAllAsync('SELECT document_id FROM lohncheck_private_documents WHERE owner_user_key=? ORDER BY document_id',ownerKey);
  const rows=[];
  for(const item of ids){
   const row=await db.getFirstAsync('SELECT document_id,sealed FROM lohncheck_private_documents WHERE owner_user_key=? AND document_id=?',ownerKey,item.document_id);
   if(row)rows.push({...row,sealed:copyBytes(row.sealed)});
  }
  return rows;
 }
 return {
  archive(input){return run(async()=>{
   assertOpen();const {name,mimeType,bytes}=validateDocument(input);
   if(typeof cryptoProvider.digest!=='function')throw Error('Sichere Dateiprüfung nicht verfügbar.');
   const digestBytes=await cryptoProvider.digest(bytes);
   if(!(digestBytes instanceof Uint8Array)||digestBytes.length!==32)throw Error('Dateiprüfung fehlgeschlagen.');
   const digest=hex(digestBytes);wipe(digestBytes);
   const existing=await readStableRows(ownerKey);
   try{for(const row of existing){const item=await decodeRow(row);const duplicate=item.digest===digest;wipe(item.bytes);if(duplicate)return item.id}}finally{for(const row of existing)wipe(row.sealed)}
   for(let attempt=0;attempt<4;attempt++){
    const random=await cryptoProvider.random(16);if(!(random instanceof Uint8Array)||random.length!==16)throw Error('Zufallsquelle nicht verfügbar.');
    const documentId=hex(random);wipe(random);
    const clear=pack({format:FORMAT,ownerKey,documentId,name,mimeType,size:bytes.length,digest},bytes);
    let sealed;
    try{try{sealed=await cryptoProvider.encrypt(key,clear)}catch{throw Error('ARCHIVE_ENCRYPTION_FAILED')}}finally{wipe(clear)}
    if(!(sealed instanceof Uint8Array)||sealed.length<28)throw Error('Verschlüsselung fehlgeschlagen.');
    const result=await db.runAsync('INSERT INTO lohncheck_private_documents(owner_user_key,document_id,sealed) VALUES(?,?,?)',ownerKey,documentId,sealed);
    if(result?.changes===1)return documentId;
    const collision=await db.getFirstAsync('SELECT document_id,sealed FROM lohncheck_private_documents WHERE owner_user_key=? AND document_id=?',ownerKey,documentId);
    if(!collision)throw Error('Lohnzettel konnte nicht sicher archiviert werden.');
    const existingDocument=await decodeRow(collision);
    try{if(existingDocument.digest===digest)return documentId}finally{wipe(existingDocument.bytes)}
   }
   throw Error('Sichere Dokument-ID konnte nicht erzeugt werden.');
  })},
  list(){return run(async()=>{
   assertOpen();const stableRows=await readStableRows(ownerKey);
   try{const result=[];for(const row of stableRows){const item=await decodeRow(row);result.push({id:item.id,name:item.name,mimeType:item.mimeType,size:item.size});wipe(item.bytes)}return result}finally{for(const row of stableRows)wipe(row.sealed)}
  })},
  read(documentId){return run(async()=>{
   assertOpen();if(typeof documentId!=='string'||!/^[a-f0-9]{32}$/.test(documentId))throw Error('Ungültiger Archivverweis.');
   const row=await db.getFirstAsync('SELECT document_id,sealed FROM lohncheck_private_documents WHERE owner_user_key=? AND document_id=?',ownerKey,documentId);
   if(!row)throw Error('Dokument nicht gefunden.');return decodeRow(row);
  })},
  async close(){closed=true;await pending}
 };
}

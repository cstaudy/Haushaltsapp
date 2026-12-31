import {normalizeState} from './store.mjs';
export const BACKUP_LIMIT=4_000_000;
export const BACKUP_ENVELOPE_LIMIT=40_000_000;
export const FULL_BACKUP_DOCUMENT_LIMIT=8_000_000;
export const ITERATIONS=600000;
const formats=Object.freeze({state:'lohncheck-native-backup-v1',full:'lohncheck-native-backup-v2'});
const hex=b=>{const parts=[];for(let start=0;start<b.length;start+=4096){let part='';for(let i=start,end=Math.min(start+4096,b.length);i<end;i++)part+=b[i].toString(16).padStart(2,'0');parts.push(part)}return parts.join('')};
const digit=value=>value>=48&&value<=57?value-48:value>=65&&value<=70?value-55:value>=97&&value<=102?value-87:-1;
const bytes=(s,length)=>{if(typeof s!=='string'||s.length%2||(length!==undefined&&s.length!==2*length))throw Error('Ungültiges Backup');const out=new Uint8Array(s.length/2);for(let i=0;i<out.length;i++){const high=digit(s.charCodeAt(i*2)),low=digit(s.charCodeAt(i*2+1));if(high<0||low<0)throw Error('Ungültiges Backup');out[i]=(high<<4)|low}return out};
function password(p){if(typeof p!=='string'||p.length<16||p.length>128||!p.trim()||/[\u0000-\u001f\u007f]/.test(p))throw Error('Backup-Passphrase: 16–128 Zeichen ohne Steuerzeichen');return new TextEncoder().encode(p);}
export function parseBackup(raw){if(typeof raw!=='string'||raw.length>BACKUP_ENVELOPE_LIMIT)throw Error('Backup zu groß oder ungültig');let e;try{e=JSON.parse(raw)}catch{throw Error('Backup zu groß oder ungültig')}if(!e||Array.isArray(e)||Object.keys(e).length!==4||!['format','iterations','salt','sealed'].every(k=>Object.hasOwn(e,k))||![formats.state,formats.full].includes(e.format)||e.iterations!==ITERATIONS)throw Error('Unbekanntes Backupformat');const salt=bytes(e.salt,16),sealed=bytes(e.sealed);if(sealed.length<29)throw Error('Backup unvollständig');return {format:e.format,salt,sealed};}
// Crypto provider implements PBKDF2-SHA256 and AES-256-GCM (12-byte IV || ciphertext || 16-byte tag).
const validBytes=(value,length)=>value instanceof Uint8Array&&value.length===length;
const wipe=value=>{if(value instanceof Uint8Array)value.fill(0);};
export async function makeBackup(state,p,crypto){
 const pw=password(p);let key,clear;
 try{
  const normalized=normalizeState(state);clear=new TextEncoder().encode(JSON.stringify({format:formats.state,state:normalized}));
  if(clear.length>BACKUP_LIMIT/2-256)throw Error('Backup zu groß');
  const salt=await crypto.random(16);if(!validBytes(salt,16))throw Error('Zufallsquelle ungültig');
  key=await crypto.derive(pw,salt,ITERATIONS);if(!validBytes(key,32))throw Error('Backup-Schlüssel ungültig');
  const sealed=await crypto.encrypt(key,clear);if(!validBytes(sealed,clear.length+28))throw Error('Unerwartetes AES-GCM-Format');
  const raw=JSON.stringify({format:formats.state,iterations:ITERATIONS,salt:hex(salt),sealed:hex(sealed)});parseBackup(raw);return raw;
 }finally{wipe(pw);wipe(key);wipe(clear);}
}
function fullDocuments(documents){
 if(!Array.isArray(documents)||documents.length>128)throw Error('Dokumentarchiv zu groß oder ungültig.');
 let total=0;const seen=new Set();
 return documents.map(document=>{
  if(!document||typeof document!=='object'||Array.isArray(document)||typeof document.name!=='string'||!document.name.trim()||document.name.length>255||/[\u0000-\u001f\u007f/\\]/.test(document.name)||typeof document.mimeType!=='string'||document.mimeType.length>120||!/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(document.mimeType)||!(document.bytes instanceof Uint8Array)||document.bytes.length<1)throw Error('Dokument im Backup ungültig.');
  total+=document.bytes.length;if(total>FULL_BACKUP_DOCUMENT_LIMIT)throw Error('Originaldateien überschreiten 8 MB. Bitte einzeln sichern oder Dokumentarchiv verkleinern.');
  const digest=hex(document.bytes);if(seen.has(digest))throw Error('Doppelte Originaldateien im Backup.');seen.add(digest);
  return {name:document.name,mimeType:document.mimeType,bytes:hex(document.bytes)};
 });
}
async function encryptPayload(payload,outerFormat,p,crypto,limit){
 const pw=password(p);let key,clear;
 try{
  clear=new TextEncoder().encode(JSON.stringify(payload));if(clear.length>limit/2-256)throw Error('Backup zu groß.');
  const salt=await crypto.random(16);if(!validBytes(salt,16))throw Error('Zufallsquelle ungültig.');
  key=await crypto.derive(pw,salt,ITERATIONS);if(!validBytes(key,32))throw Error('Backup-Schlüssel ungültig.');
  const sealed=await crypto.encrypt(key,clear);if(!validBytes(sealed,clear.length+28))throw Error('Unerwartetes AES-GCM-Format.');
  const raw=JSON.stringify({format:outerFormat,iterations:ITERATIONS,salt:hex(salt),sealed:hex(sealed)});parseBackup(raw);return raw;
 }finally{wipe(pw);wipe(key);wipe(clear);}
}
export async function makeFullBackup(state,documents,p,crypto){
 const normalized=normalizeState(state),safeDocuments=fullDocuments(documents);
 return encryptPayload({format:formats.full,state:normalized,documents:safeDocuments},formats.full,p,crypto,BACKUP_ENVELOPE_LIMIT);
}
export async function readBackupPackage(raw,p,crypto){
 const envelope=parseBackup(raw),pw=password(p);let key,clear,documents=[];
 try{
  key=await crypto.derive(pw,envelope.salt,ITERATIONS);if(!validBytes(key,32))throw Error('Backup-Schlüssel ungültig');
  clear=await crypto.decrypt(key,envelope.sealed);if(!validBytes(clear,envelope.sealed.length-28))throw Error('Unerwartetes AES-GCM-Format');
  const payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
  if(envelope.format===formats.state){if(!payload||Object.keys(payload).length!==2||payload.format!==formats.state||!Object.hasOwn(payload,'state'))throw Error('Ungültige Nutzdaten');return {state:normalizeState(payload.state),documents:[]};}
  if(!payload||Object.keys(payload).length!==3||payload.format!==formats.full||!Object.hasOwn(payload,'state')||!Array.isArray(payload.documents)||payload.documents.length>128)throw Error('Ungültige Nutzdaten');
  let encodedTotal=0;for(const document of payload.documents){if(!document||typeof document.bytes!=='string'||document.bytes.length%2)throw Error('Ungültige Dokumentdaten');encodedTotal+=document.bytes.length/2;if(encodedTotal>FULL_BACKUP_DOCUMENT_LIMIT)throw Error('Dokumentarchiv überschreitet 8 MB');}
  documents=payload.documents.map(document=>({name:document.name,mimeType:document.mimeType,bytes:bytes(document.bytes)}));
  fullDocuments(documents);
  return {state:normalizeState(payload.state),documents};
 }catch{for(const document of documents)wipe(document.bytes);throw Error('Backup-Passphrase falsch oder Backup beschädigt / ungültig');}finally{wipe(pw);wipe(key);wipe(clear);}
}
export async function readBackup(raw,p,crypto){const result=await readBackupPackage(raw,p,crypto);for(const document of result.documents)wipe(document.bytes);return result.state;}

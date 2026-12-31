// A user-selected reference, never a cache copy. Only text documents in this release.
export const DOCUMENT_BYTE_LIMIT=400000;
export const DOCUMENT_CHAR_LIMIT=200000;
// Validate the URI syntax consistently without relying on optional Hermes URL APIs.
// Content paths remain opaque to us; encoded slashes in provider IDs are legitimate.
export function validDocumentUri(uri,allowContent=true){
 if(typeof uri!=='string'||uri.length>4096||/[\s\u0000-\u001f\u007f\\?#]/.test(uri))return false;
 // Expo DocumentPicker exposes browser-local selections as same-origin blob URLs.
 // Only the canonical UUID form is accepted; no data:, file path or remote URL is allowed here.
 if(/^blob:https?:\/\/[A-Za-z0-9.\[\]:-]+\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uri))return true;
 const file=/^file:\/\/(?:localhost)?(\/[^?#]+)$/.exec(uri);
 const content=allowContent&&/^content:\/\/[A-Za-z0-9._-]+(\/[^?#]+)$/.exec(uri);
 const path=(file||content)?.[1];if(!path)return false;
 let decoded;try{decoded=decodeURIComponent(path);}catch{return false;}
 if(/[\u0000-\u001f\u007f\\]/.test(decoded))return false;
 if(file&&decoded.split('/').slice(1).some(part=>!part||part==='.'||part==='..'))return false;
 return true;
}
export async function selectDocument(io){
 const result=await io.pick();
 if(result?.canceled===true)return null;
 if(result?.canceled!==false||!Array.isArray(result.assets)||result.assets.length!==1)throw Error('Genau eine TXT-Datei auswählen.');
 const {uri,name,size}=result.assets[0]??{};
 if(!validDocumentUri(uri))throw Error('Keine lokale Dateireferenz verfügbar. Text stattdessen einfügen.');
 if(typeof name!=='string'||!/\.txt$/i.test(name))throw Error('Nur TXT-Dateien unterstützt.');
 if(size!==undefined&&(!Number.isSafeInteger(size)||size<1||size>DOCUMENT_BYTE_LIMIT))throw Error('Ungültige Dateigröße (max. 400 KB).');
 return Object.freeze({uri,size});
}
// Strict UTF-8 decoder, independent of optional Hermes TextDecoder support.
export function decodeDocumentBytes(bytes){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>DOCUMENT_BYTE_LIMIT)throw Error('Ungültige Dateigröße (max. 400 KB).');
 let out='';
 for(let i=0;i<bytes.length;){
  const a=bytes[i++];let cp=a,n=0,min=0;
  if(a<0x80){}else if(a>=0xc2&&a<=0xdf){cp=a&31;n=1;min=0x80;}else if(a>=0xe0&&a<=0xef){cp=a&15;n=2;min=0x800;}else if(a>=0xf0&&a<=0xf4){cp=a&7;n=3;min=0x10000;}else throw Error('Datei ist kein gültiger UTF-8-Text.');
  while(n--){if(i>=bytes.length||(bytes[i]&0xc0)!==0x80)throw Error('Datei ist kein gültiger UTF-8-Text.');cp=(cp<<6)|(bytes[i++]&63);}
  if(cp<min||cp>0x10ffff||(cp>=0xd800&&cp<=0xdfff)||cp===0||cp===0x7f||(cp<32&&![9,10,13].includes(cp)))throw Error('Ungültiger Textinhalt.');
  out+=String.fromCodePoint(cp);if(out.length>DOCUMENT_CHAR_LIMIT)throw Error('Text zu lang.');
 }
 out=out.replace(/^\ufeff/,'');if(!out.trim())throw Error('Die Datei enthält keinen Text.');return out;
}
export async function readSelectedDocument(ref,io,active=()=>true){
 if(!ref||typeof active!=='function'||active()!==true)return null;
 // Capture the reference before asynchronous provider calls.
 const {uri,size:expected}=ref;
 if(!validDocumentUri(uri))throw Error('Ungültige Dateireferenz.');
 if(expected!==undefined&&(!Number.isSafeInteger(expected)||expected<1||expected>DOCUMENT_BYTE_LIMIT))throw Error('Ungültige Dateigröße (max. 400 KB).');
 const file=io.open(uri,ref.file);const size=await file.size();
 if(active()!==true)return null;
 if(!Number.isSafeInteger(size)||size<1||size>DOCUMENT_BYTE_LIMIT||(expected!==undefined&&expected!==size))throw Error('Dateigröße stimmt nicht überein oder ist zu groß.');
 const bytes=await file.readBytes();
 if(active()!==true)return null;
 if(!(bytes instanceof Uint8Array)||bytes.length!==size)throw Error('Datei wurde geändert oder konnte nicht vollständig gelesen werden.');
 // Decode now so a provider-owned mutable byte array is not retained across an await.
 const text=decodeDocumentBytes(bytes);
 const after=await file.size();
 if(active()!==true)return null;
 if(after!==size)throw Error('Dateigröße hat sich beim Lesen geändert.');
 return text;
}

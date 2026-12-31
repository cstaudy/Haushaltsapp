import {selectDocument,readSelectedDocument,DOCUMENT_BYTE_LIMIT,DOCUMENT_CHAR_LIMIT,validDocumentUri} from './document-files.mjs';
export const SCAN_BYTE_LIMIT=8_000_000;
export const PDF_PAGE_LIMIT=10;
const kindFor=name=>typeof name==='string'&&/\.pdf$/i.test(name)?'pdf':typeof name==='string'&&/\.(jpe?g|png|heic)$/i.test(name)?'image':null;
// Reject nonlocal authorities in addition to URL metacharacters.
const validUri=uri=>validDocumentUri(uri,false);
const validAndroidUri=uri=>validDocumentUri(uri);
export function scannerMode(platform,version,module){
 if(typeof module?.extractPage!=='function')return false;
 if(platform==='ios')return true;
 if(platform==='android'&&Number.isInteger(version)&&version>=35&&module.androidPdfContract===3)return 'android-pdf-ocr';
 return false;
}
export function payrollPickerTypes(mode){
 return mode==='browser-local'?['text/plain','text/csv','application/pdf','image/jpeg','image/png']:mode===true||mode==='android-pdf-ocr'?['text/plain','text/csv','application/pdf','image/jpeg','image/png','image/heic']:mode==='android-pdf'?['text/plain','text/csv','application/pdf']:'text/plain';
}
export function requestedPdfPage(value){
 if(typeof value!=='string')throw Error('Ungültige Seitennummer.');
 if(value==='')return 0;
 if(!/^(?:[1-9]|10)$/.test(value))throw Error('PDF-Seite 1 bis 10 eingeben.');
 return Number(value);
}
export function sourceWithPage(ref,value){
 if(!ref||ref.kind!=='pdf')return ref;
 return Object.freeze({...ref,page:requestedPdfPage(value)});
}
export async function selectPayrollSource(io,scannerAvailable=false){
 const result=await io.pick();
 if(result?.canceled===true)return null;
 if(result?.canceled!==false||!Array.isArray(result.assets)||result.assets.length!==1)throw Error('Genau ein Dokument auswählen.');
 const asset=result.assets[0]??{};
 if(typeof asset.name==='string'&&/\.txt$/i.test(asset.name))return Object.freeze({...await selectDocument({pick:async()=>result}),name:asset.name,mimeType:'text/plain',file:asset.file,kind:'text'});
 if(typeof asset.name==='string'&&/\.csv$/i.test(asset.name)){
  if(!validDocumentUri(asset.uri))throw Error('Keine lokale CSV-Dateireferenz verfügbar.');
  if(asset.size!==undefined&&(!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>DOCUMENT_BYTE_LIMIT))throw Error('CSV-Datei ungültig oder größer als 400 KB.');
  return Object.freeze({uri:asset.uri,name:asset.name,mimeType:'text/csv',file:asset.file,kind:'text',size:asset.size});
 }
 const kind=kindFor(asset.name);
 const browserSupported=scannerAvailable==='browser-local'&&(kind==='pdf'||kind==='image'&&/\.(?:jpe?g|png)$/i.test(asset.name));
 if(!kind||!(scannerAvailable===true&&validUri(asset.uri)||browserSupported&&validUri(asset.uri)||scannerAvailable==='android-pdf'&&kind==='pdf'&&validAndroidUri(asset.uri)||scannerAvailable==='android-pdf-ocr'&&validAndroidUri(asset.uri)))throw Error('Dateityp oder Dateireferenz nicht unterstützt.');
 if(asset.size!==undefined&&(!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>SCAN_BYTE_LIMIT))throw Error('Datei zu groß oder ungültig.');
 const imageMime=/\.png$/i.test(asset.name)?'image/png':/\.heic$/i.test(asset.name)?'image/heic':'image/jpeg';
 return Object.freeze({uri:asset.uri,name:asset.name,mimeType:asset.mimeType||(kind==='pdf'?'application/pdf':imageMime),file:asset.file,kind,size:asset.size});
}
export function validatePageResult(raw,kind,requested){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='method,page,pageCount,text')throw Error('Ungültiges Scanner-Ergebnis.');
 const {text,page,pageCount,method}=raw;
 if(!Number.isSafeInteger(page)||!Number.isSafeInteger(pageCount)||page<1||pageCount<page||pageCount>PDF_PAGE_LIMIT)throw Error('Ungültige Seitenangabe.');
 if(kind==='pdf'){
  if(!['pdf-text','pdf-ocr'].includes(method)||(requested===0?(page!==1||pageCount!==1):page!==requested))throw Error('PDF-Seite nicht eindeutig ausgewählt.');
 }else if(kind==='image'){
  if(method!=='image-ocr'||page!==1||pageCount!==1||requested!==0)throw Error('Ungültiges Bildergebnis.');
 }else throw Error('Ungültiger Dokumenttyp.');
 if(typeof text!=='string'||text.length>DOCUMENT_CHAR_LIMIT||!text.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))throw Error('Kein eindeutiger Text verfügbar.');
 return Object.freeze({text:text.replace(/\r\n?/g,'\n'),page,pageCount,method});
}
export async function readPayrollSource(ref,io,scanner,active=()=>true){
 if(!ref||typeof active!=='function'||active()!==true)return null;
 const {uri,kind,size:expected,page}=ref;
 if(kind==='text'){
  const text=await readSelectedDocument({uri,size:expected,file:ref.file},io,active);
  return text===null||active()!==true?null:Object.freeze({text,method:'text',page:1,pageCount:1});
 }
 const android=scanner?.mode==='android-pdf'||scanner?.mode==='android-pdf-ocr';
 if(!['pdf','image'].includes(kind)||!(android?validAndroidUri(uri):validUri(uri))||typeof scanner?.extractPage!=='function')throw Error('Lokale Erkennung nicht verfügbar.');
 const requested=page??0;
 if(!Number.isSafeInteger(requested)||requested<0||requested>PDF_PAGE_LIMIT||(kind==='image'&&requested!==0))throw Error('Ungültige Seitennummer.');
 if(expected!==undefined&&(!Number.isSafeInteger(expected)||expected<1||expected>SCAN_BYTE_LIMIT))throw Error('Ungültige Dateigröße.');
 // Android validates the actual size on the same descriptor it passes to PdfRenderer.
 // 0 is an explicit unknown picker size, not permission to read an unlimited file.
 if(android){
  const raw=await scanner.extractPage(uri,kind,expected??0,requested);
  if(active()!==true)return null;
  const result=validatePageResult(raw,kind,requested);
  if(kind==='pdf'&&!['pdf-text','pdf-ocr'].includes(result.method)||kind==='image'&&result.method!=='image-ocr')throw Error('Lokale Android-Erkennung lieferte kein gültiges Ergebnis.');
  return result;
 }
 const file=io.open(uri,ref.file),size=await file.size();
 if(active()!==true)return null;
 if(!Number.isSafeInteger(size)||size<1||size>SCAN_BYTE_LIMIT||(expected!==undefined&&size!==expected))throw Error('Datei zu groß oder geändert.');
 const raw=await scanner.extractPage(uri,kind,size,requested,scanner?.mode==='browser-local'?ref.file:undefined);
 if(active()!==true)return null;
 const result=validatePageResult(raw,kind,requested);
 const after=await file.size();
 if(active()!==true)return null;
 if(after!==size)throw Error('Dateigröße hat sich beim Lesen geändert.');
 return result;
}

export async function readPayrollSourceBytes(ref,io,active=()=>true){
 if(!ref||typeof active!=='function'||active()!==true)return null;
 const {uri,kind,size:expected}=ref;
 const limit=kind==='text'?400_000:SCAN_BYTE_LIMIT;
 if(!['text','pdf','image'].includes(kind)||!validAndroidUri(uri))throw Error('Ungültige lokale Dateireferenz.');
 const file=io.open(uri,ref.file),size=await file.size();
 if(active()!==true)return null;
 if(!Number.isSafeInteger(size)||size<1||size>limit||(expected!==undefined&&size!==expected))throw Error('Datei zu groß oder geändert.');
 const bytes=await file.readBytes();
 if(active()!==true)return null;
 if(!(bytes instanceof Uint8Array)||bytes.length!==size)throw Error('Datei konnte nicht vollständig gelesen werden.');
 const after=await file.size();
 if(active()!==true)return null;
 if(after!==size)throw Error('Datei hat sich beim Lesen geändert.');
 return bytes;
}

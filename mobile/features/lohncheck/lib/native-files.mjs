import {payrollPickerTypes} from './scanner-import.mjs';
import {File,Paths} from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import * as Crypto from 'expo-crypto';
function wrap(file){return {uri:file.uri,size:()=>file.size,read:()=>file.text(),readBytes:()=>file.bytes(),write:raw=>file.write(raw),remove:()=>{if(file.exists)file.delete();}};}
export const nativeFiles={
 pick:()=>DocumentPicker.getDocumentAsync({type:['application/json','text/plain','application/octet-stream'],multiple:false,copyToCacheDirectory:true}),
 openCacheCopy(uri){
  // Never delete an original selected document, only a cache copy created by the picker.
  const root=Paths.cache.uri.replace(/\/+$/,'')+'/';
  if(typeof uri!=='string'||!uri.startsWith(root))throw Error('Keine lokale Cache-Kopie verfügbar. Bitte Backup-Text verwenden.');
  const relative=uri.slice(root.length);let decoded;
  try{decoded=decodeURIComponent(relative);}catch{throw Error('Ungültiger Dateipfad.');}
  if(!decoded||decoded.split('/').some(s=>!s||s==='.'||s==='..')||/[\\?#\u0000-\u001f%]/.test(decoded))throw Error('Ungültiger Dateipfad.');
  return wrap(new File(uri));
 },
 available:()=>Sharing.isAvailableAsync(),
 create(){const file=new File(Paths.cache,`LohnCheck-Backup-${Crypto.randomUUID()}.json`);file.create({overwrite:false});return wrap(file);},
 share:uri=>Sharing.shareAsync(uri,{mimeType:'application/json',UTI:'public.json',dialogTitle:'Verschlüsseltes LohnCheck-Backup speichern'})
};

// Unencrypted report export. The cache file is removed after the share dialog returns.
export const nativeReportFiles={
 available:()=>Sharing.isAvailableAsync(),
 create(){const file=new File(Paths.cache,`LohnCheck-Report-${Crypto.randomUUID()}.pdf`);file.create({overwrite:false});return wrap(file);},
 share:uri=>Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'Unverschlüsselten Prüfbericht teilen'})
};

// Read-only source reference. Never copy or delete a user document.
// A provider may not permit access after the picker closes; then paste text instead.
export const nativeDocumentFiles={
 pick:(scannerAvailable=false)=>DocumentPicker.getDocumentAsync({type:payrollPickerTypes(scannerAvailable),multiple:false,copyToCacheDirectory:false}),
 open(uri){const file=new File(uri);return {size:()=>file.size,readBytes:()=>file.bytes()};},
 async shareArchived(name,mimeType,bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<1)throw Error('Archivdatei ungültig.');
  const safeName=name.replace(/[^a-z0-9._-]/gi,'_').slice(0,100)||'Lohnzettel';
  const file=new File(Paths.cache,`LohnCheck-${Crypto.randomUUID()}-${safeName}`);
  file.create({overwrite:false});
  try{await file.write(bytes);await Sharing.shareAsync(file.uri,{mimeType,dialogTitle:'Privaten Lohnzettel öffnen / sichern'});}
  finally{if(file.exists)file.delete();}
 }
};

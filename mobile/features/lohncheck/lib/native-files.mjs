import {payrollPickerTypes} from './scanner-import.mjs';
import {File,Paths} from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import * as Crypto from 'expo-crypto';
import {Platform} from 'react-native';
import {shareEncryptedBackupWeb} from './web-backup-share.mjs';
function wrap(file){return {uri:file.uri,size:()=>file.size,read:()=>file.text(),readBytes:()=>file.bytes(),write:raw=>file.write(raw),remove:()=>{if(file.exists)file.delete();}};}
const webPicked=new Map(),webCreated=new Map();
function webMemoryFile(uri,initialBytes=new Uint8Array()){
 let bytes=initialBytes.slice(),removed=false;
 const live=()=>{if(removed)throw Error('Temporäre Backup-Datei nicht mehr verfügbar.')};
 return {uri,size:()=>{live();return bytes.length},read:()=>{live();return new TextDecoder().decode(bytes)},readBytes:()=>{live();return bytes.slice()},write:raw=>{live();if(typeof raw!=='string')throw Error('Ungültiger Backup-Inhalt.');bytes.fill(0);bytes=new TextEncoder().encode(raw)},remove:()=>{if(!removed){bytes.fill(0);bytes=new Uint8Array();removed=true;webPicked.delete(uri);webCreated.delete(uri)}}};
}
export const nativeFiles={
 async pick(){const result=await DocumentPicker.getDocumentAsync({type:['application/json','text/plain','application/octet-stream'],multiple:false,copyToCacheDirectory:true});if(Platform.OS==='web'&&result?.canceled===false){for(const asset of result.assets||[])if(asset?.uri&&asset.file instanceof globalThis.File)webPicked.set(asset.uri,asset.file)}return result},
 openCacheCopy(uri){
  if(Platform.OS==='web'){const picked=webPicked.get(uri);if(!picked)throw Error('Keine ausgewählte lokale Backup-Datei verfügbar.');return {size:async()=>picked.size,read:()=>picked.text(),readBytes:async()=>new Uint8Array(await picked.arrayBuffer()),remove:()=>webPicked.delete(uri)}}
  // Never delete an original selected document, only a cache copy created by the picker.
  const root=Paths.cache.uri.replace(/\/+$/,'')+'/';
  if(typeof uri!=='string'||!uri.startsWith(root))throw Error('Keine lokale Cache-Kopie verfügbar. Bitte Backup-Text verwenden.');
  const relative=uri.slice(root.length);let decoded;
  try{decoded=decodeURIComponent(relative);}catch{throw Error('Ungültiger Dateipfad.');}
  if(!decoded||decoded.split('/').some(s=>!s||s==='.'||s==='..')||/[\\?#\u0000-\u001f%]/.test(decoded))throw Error('Ungültiger Dateipfad.');
  return wrap(new File(uri));
 },
 available:()=>Platform.OS==='web'?Promise.resolve(typeof Blob==='function'&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'):Sharing.isAvailableAsync(),
 create(){if(Platform.OS==='web'){const uri=`lohncheck-web:${Crypto.randomUUID()}`,file=webMemoryFile(uri);webCreated.set(uri,file);return file}const file=new File(Paths.cache,`LohnCheck-Backup-${Crypto.randomUUID()}.json`);file.create({overwrite:false});return wrap(file)},
 async share(uri){if(Platform.OS==='web'){const file=webCreated.get(uri);if(!file)throw Error('Temporäre Backup-Datei nicht mehr verfügbar.');return shareEncryptedBackupWeb({bytes:await file.readBytes(),name:'LohnCheck-Backup.json'})}return Sharing.shareAsync(uri,{mimeType:'application/json',UTI:'public.json',dialogTitle:'Verschlüsseltes LohnCheck-Backup speichern'})}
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
 open(uri,pickedFile){
  if(pickedFile&&typeof pickedFile.size==='number'&&typeof pickedFile.arrayBuffer==='function')return {size:async()=>pickedFile.size,readBytes:async()=>new Uint8Array(await pickedFile.arrayBuffer())};
  const file=new File(uri);return {size:()=>file.size,readBytes:()=>file.bytes()};
 },
 async shareArchived(name,mimeType,bytes){
  if(!(bytes instanceof Uint8Array)||!bytes.length)throw Error('Dokument nicht verfügbar.');
  const extension=/\.pdf$/i.test(name)?'.pdf':/\.png$/i.test(name)?'.png':/\.heic$/i.test(name)?'.heic':/\.jpe?g$/i.test(name)?'.jpg':'.txt';
  const file=new File(Paths.cache,`LohnCheck-Dokument-${Crypto.randomUUID()}${extension}`);
  try{
   file.create({overwrite:false});file.write(bytes);
   if(!await Sharing.isAvailableAsync())throw Error('Teilen/Öffnen ist auf diesem Gerät nicht verfügbar.');
   await Sharing.shareAsync(file.uri,{mimeType,UTI:mimeType==='application/pdf'?'com.adobe.pdf':'public.data',dialogTitle:'Privaten Lohnzettel öffnen'});
  }finally{if(file.exists)file.delete();}
 }
};

import {BACKUP_ENVELOPE_LIMIT,parseBackup} from './backup.mjs';
// Only the encrypted envelope crosses the file boundary. Never send decrypted state
// or a password to a picker, a cache file, or a share provider.
function asciiEnvelope(raw){return typeof raw==='string'&&raw.length>0&&raw.length<=BACKUP_ENVELOPE_LIMIT&&/^[\x09\x0a\x0d\x20-\x7e]+$/.test(raw);}
export async function importBackupFile(io){
 const result=await io.pick();
 if(result?.canceled===true)return null;
 if(result?.canceled!==false||!Array.isArray(result.assets)||result.assets.length!==1)throw Error('Genau eine Backup-Datei auswählen.');
 const {uri,size:expectedSize}=result.assets[0];
 const file=io.openCacheCopy(uri); // adapter must reject paths outside its cache
 try{
  const size=await file.size();
  if(!Number.isSafeInteger(size)||size<1||size>BACKUP_ENVELOPE_LIMIT)throw Error('Backup-Datei zu groß oder ungültig.');
  if(expectedSize!==undefined&&(!Number.isSafeInteger(expectedSize)||expectedSize<1||expectedSize>BACKUP_ENVELOPE_LIMIT||expectedSize!==size))throw Error('Dateigröße stimmt nicht überein.');
  const raw=await file.read();
  // The format is ASCII JSON with hex payload; byte and character count must agree.
  if(!asciiEnvelope(raw)||raw.length!==size||await file.size()!==size)throw Error('Ungültige oder veränderte Backup-Datei.');
  parseBackup(raw);return raw;
 }finally{await file.remove();}
}
const allowed=active=>typeof active==='function'&&active()===true;
// Match report export: no file operations without explicit live authorization.
export async function exportBackupFile(raw,io,active=()=>false){
 if(!allowed(active))return false;
 if(!asciiEnvelope(raw))throw Error('Ungültige Backup-Datei.');
 parseBackup(raw);
 if(!allowed(active))return false;
 const available=await io.available();
 if(!allowed(active))return false;
 if(available!==true)throw Error('Dateifreigabe auf diesem Gerät nicht verfügbar.');
 const file=await io.create();
 try{
  if(!allowed(active))return false;
  await file.write(raw);
  if(!allowed(active))return false;
  const size=await file.size();
  if(!allowed(active))return false;
  if(size!==raw.length)throw Error('Backup-Datei nicht vollständig geschrieben.');
  const stored=await file.read();
  if(!allowed(active))return false;
  if(stored!==raw)throw Error('Backup-Datei stimmt nicht mit der erzeugten Sicherung überein.');
  const finalSize=await file.size();
  if(!allowed(active))return false;
  if(finalSize!==size)throw Error('Backup-Datei wurde verändert.');
  await io.share(file.uri);return true;
 }finally{await file.remove();}
}

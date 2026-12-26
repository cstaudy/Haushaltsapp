import {normalizeState} from './store.mjs';
export const BACKUP_LIMIT=4_000_000;
export const ITERATIONS=600000;
const format='lohncheck-native-backup-v1';
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const bytes=(s,length)=>{if(typeof s!=='string'||s.length%2||!/^[a-f0-9]+$/.test(s)||(length!==undefined&&s.length!==2*length))throw Error('Ungültiges Backup');return Uint8Array.from(s.match(/../g),v=>parseInt(v,16));};
function password(p){if(typeof p!=='string'||p.length<16||p.length>128||!p.trim()||/[\u0000-\u001f\u007f]/.test(p))throw Error('Backup-Passphrase: 16–128 Zeichen ohne Steuerzeichen');return new TextEncoder().encode(p);}
export function parseBackup(raw){if(typeof raw!=='string'||raw.length>BACKUP_LIMIT)throw Error('Backup zu groß oder ungültig');const e=JSON.parse(raw);if(!e||Array.isArray(e)||Object.keys(e).length!==4||!['format','iterations','salt','sealed'].every(k=>Object.hasOwn(e,k))||e.format!==format||e.iterations!==ITERATIONS)throw Error('Unbekanntes Backupformat');const salt=bytes(e.salt,16),sealed=bytes(e.sealed);if(sealed.length<29)throw Error('Backup unvollständig');return {salt,sealed};}
// Crypto provider implements PBKDF2-SHA256 and AES-256-GCM (12-byte IV || ciphertext || 16-byte tag).
const validBytes=(value,length)=>value instanceof Uint8Array&&value.length===length;
const wipe=value=>{if(value instanceof Uint8Array)value.fill(0);};
export async function makeBackup(state,p,crypto){
 const pw=password(p);let key,clear;
 try{
  const normalized=normalizeState(state);clear=new TextEncoder().encode(JSON.stringify({format,state:normalized}));
  if(clear.length>BACKUP_LIMIT/2-256)throw Error('Backup zu groß');
  const salt=await crypto.random(16);if(!validBytes(salt,16))throw Error('Zufallsquelle ungültig');
  key=await crypto.derive(pw,salt,ITERATIONS);if(!validBytes(key,32))throw Error('Backup-Schlüssel ungültig');
  const sealed=await crypto.encrypt(key,clear);if(!validBytes(sealed,clear.length+28))throw Error('Unerwartetes AES-GCM-Format');
  const raw=JSON.stringify({format,iterations:ITERATIONS,salt:hex(salt),sealed:hex(sealed)});parseBackup(raw);return raw;
 }finally{wipe(pw);wipe(key);wipe(clear);}
}
export async function readBackup(raw,p,crypto){
 const {salt,sealed}=parseBackup(raw),pw=password(p);let key,clear;
 try{
  key=await crypto.derive(pw,salt,ITERATIONS);if(!validBytes(key,32))throw Error('Backup-Schlüssel ungültig');
  clear=await crypto.decrypt(key,sealed);if(!validBytes(clear,sealed.length-28))throw Error('Unerwartetes AES-GCM-Format');
  const payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
  if(!payload||Object.keys(payload).length!==2||payload.format!==format||!Object.hasOwn(payload,'state'))throw Error('Ungültige Nutzdaten');
  return normalizeState(payload.state);
 }catch{throw Error('Backup-Passphrase falsch oder Backup beschädigt / ungültig');}finally{wipe(pw);wipe(key);wipe(clear);}
}

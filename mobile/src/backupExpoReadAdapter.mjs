// Expo bridge for diagnostics only. It reads metadata/bytes and never writes or restores.
import {readBackupFileInventory} from './backupReadAdapters.mjs';
export async function readExpoReceiptInventory({fileSystem,relativePaths}={}){
 if(!fileSystem||typeof fileSystem.getInfoAsync!=='function'||typeof fileSystem.readAsStringAsync!=='function')throw Error('Expo-Dateiadapter fehlt');
 return readBackupFileInventory({relativePaths,fileSystem:{
  async lstat(path){const info=await fileSystem.getInfoAsync(path,{size:true});return {exists:Boolean(info?.exists),isSymlink:false,size:Number(info?.size)}},
  async readBytes(path){const encoded=await fileSystem.readAsStringAsync(path,{encoding:'base64'});if(typeof encoded!=='string')throw Error('Belegbytes fehlen');const binary=globalThis.atob?globalThis.atob(encoded):Buffer.from(encoded,'base64').toString('binary');return Uint8Array.from(binary,c=>c.charCodeAt(0))}
 }});
}


// Phase 3: platform-independent file-copy verification orchestration.
// Read both paths, validate MIME and SHA-256, and reject changed content.
// No write or deletion operations are performed here.
import {verifyLocalFileBytes} from './phase3FileByteVerification.mjs';
export async function verifyCopiedLocalFile({sourceUri,destinationUri,mimeType,readBytes,hashSha256}={}){
 if(typeof sourceUri!=='string'||!sourceUri.startsWith('file://')||
  typeof destinationUri!=='string'||!destinationUri.startsWith('file://')||
  sourceUri===destinationUri||typeof readBytes!=='function'||typeof hashSha256!=='function')
  throw Error('Ungültige Dateikopierprüfung');
 const original=await readBytes(sourceUri);
 if(!(original instanceof Uint8Array))throw Error('Quelldatei nicht lesbar');
 // One immutable snapshot for the initial digest and signature verification.
 // The source may change while an asynchronous digest is being computed.
 const snapshot=Uint8Array.from(original);
 const sourceHash=await hashSha256(Uint8Array.from(snapshot));
 const source=await verifyLocalFileBytes({bytes:snapshot,mimeType,expectedSha256:sourceHash,hashSha256});
 const copied=await readBytes(destinationUri);
 const result=await verifyLocalFileBytes({bytes:copied,mimeType,expectedSha256:source.sha256,hashSha256});
 if(source.size_bytes!==result.size_bytes)throw Error('Dateikopie stimmt nicht mit Quelle überein');
 return Object.freeze({verified:true,size_bytes:result.size_bytes,sha256:result.sha256,mime_type:mimeType});
}

// Phase 3: validate real bytes before any future receipt/file commit.
// Pure, platform-neutral contract: caller supplies a trusted SHA-256 implementation.
// No file paths, uploads, deletion, network or database writes.
const TYPES=new Set(['application/pdf','image/jpeg','image/png']);
const HASH=/^[a-f0-9]{64}$/;
const MAX=15*1024*1024;
const signatures={
 'application/pdf':b=>b.length>=5&&b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45,
 'image/jpeg':b=>b.length>=4&&b[0]===255&&b[1]===216&&b[b.length-2]===255&&b[b.length-1]===217,
 'image/png':b=>b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)
};
export async function verifyLocalFileBytes({bytes,mimeType,expectedSha256,hashSha256}={}){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength===0||bytes.byteLength>MAX||!TYPES.has(mimeType)||!HASH.test(expectedSha256??'')||typeof hashSha256!=='function')throw Error('Ungültige Dateiprüfung');
 if(!signatures[mimeType](bytes))throw Error('Dateisignatur stimmt nicht mit MIME-Typ überein');
 // Make a copy to prevent the caller from mutating the bytes during hashing.
 const copy=Uint8Array.from(bytes);
 const digest=await hashSha256(copy);
 if(typeof digest!=='string'||!HASH.test(digest)||digest!==expectedSha256)throw Error('Datei-Prüfsumme stimmt nicht überein');
 return Object.freeze({mode:'file-byte-verification',mime_type:mimeType,size_bytes:copy.byteLength,sha256:digest,verified:true});
}

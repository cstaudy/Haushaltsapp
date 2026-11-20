// The verified bytes must be the bytes whose hash becomes the restored record's checksum.
export function verifiedRestoreHash(expectedSha256,actualSha256){
 if(typeof actualSha256!=='string'||!/^[a-f0-9]{64}$/.test(actualSha256))
  throw Error('Geprüfte Dokument-Prüfsumme fehlt');
 if(expectedSha256!==null&&expectedSha256!==actualSha256)
  throw Error('Prüfsumme stimmt nicht mit dem Dokument überein');
 return actualSha256;
}

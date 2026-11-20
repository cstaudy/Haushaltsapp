// Pure metadata gate shared by cleanup planning and read-only recovery audit.
// This does not verify file bytes and must not authorize a physical deletion.
const MIME=Object.freeze({pdf:'application/pdf',jpg:'image/jpeg',png:'image/png'});
export function hasValidCleanupFileMetadata(relativePath,sha256,mimeType){
 if(typeof relativePath!=='string'||typeof sha256!=='string'||typeof mimeType!=='string')return false;
 const match=/^[1-9]\\d*_\\d+_[a-z0-9]{6,40}\\.(pdf|jpg|png)$/.exec(relativePath);
 return Boolean(match&&Object.prototype.hasOwnProperty.call(MIME,match[1])&&
  MIME[match[1]]===mimeType&&/^[a-f0-9]{64}$/.test(sha256));
}

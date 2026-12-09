// Phase 3 draft: receipt metadata contract only. No blobs, uploads, or deletion.
// File bytes must be verified separately before any future server storage.
const MAX=15*1024*1024;
const mimeTypes=new Set(['application/pdf','image/jpeg','image/png']);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const role=new Set(['owner','admin','member']);
const timestamp=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,19)===v.slice(0,19);
function rightsOf(households){
 if(!Array.isArray(households))throw new Error('Haushaltsrechte fehlen');
 const map=new Map();
 for(const h of households){
  if(!plain(h)||!id(h.id)||!role.has(h.role)||map.has(h.id))throw new Error('Ungültige Haushaltsrechte');
  map.set(h.id,h.role);
 }
 return map;
}
function metadataOk(r){
 return plain(r)&&id(r.id)&&id(r.household_id)&&id(r.owner_id)&&id(r.entry_id)&&mimeTypes.has(r.mime_type)&&Number.isSafeInteger(r.size_bytes)&&r.size_bytes>0&&r.size_bytes<=MAX&&hex(r.sha256)&&timestamp(r.created_at)&&Number.isSafeInteger(r.version)&&r.version>=1&&Object.keys(r).every(k=>['id','household_id','owner_id','entry_id','mime_type','size_bytes','sha256','created_at','version'].includes(k));
}
export function validateReceiptMetadataSnapshot(snapshot,households){
 const rights=rightsOf(households);
 if(!plain(snapshot)||snapshot.schema_version!==1||!Array.isArray(snapshot.receipts))throw new Error('Unbekanntes Belegformat');
 const ids=new Set();
 for(const receipt of snapshot.receipts){
  if(!metadataOk(receipt)||!rights.has(receipt.household_id)||ids.has(receipt.id))throw new Error('Ungültige oder fremde Belegmetadaten');
  ids.add(receipt.id);
 }
 return snapshot;
}
// A receipt owner can request removal; the future server must independently
// verify authenticated ownership, household membership and version atomically.
// A preview never removes local or remote files.
export function planReceiptRemoval(snapshot,households,authenticatedUserId,request){
 validateReceiptMetadataSnapshot(snapshot,households);
 if(!id(authenticatedUserId)||!plain(request)||!id(request.receipt_id)||!id(request.request_id)||!Number.isSafeInteger(request.expected_version)||request.expected_version<1||Object.keys(request).some(k=>!['receipt_id','request_id','expected_version'].includes(k)))throw new Error('Ungültiger Löschauftrag');
 const receipt=snapshot.receipts.find(r=>r.id===request.receipt_id);
 if(!receipt)throw new Error('Beleg nicht freigegeben');
 if(receipt.owner_id!==authenticatedUserId)throw new Error('Nur der Belegeigentümer darf Löschung anfordern');
 if(request.expected_version!==receipt.version)throw new Error('Belegversion veraltet');
 return Object.freeze({mode:'receipt-removal-preview',receipt_id:receipt.id,household_id:receipt.household_id,request_id:request.request_id,expected_version:receipt.version});
}

// Phase 3: read-only local file catalog contract. No filesystem or network access.
const TYPES=new Set(['receipt','document','backup','export']);
const SHA=/^[a-f0-9]{64}$/;
const ISO=/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/;
const validTimestamp=v=>typeof v==='string'&&ISO.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,19)===v.slice(0,19);
const ID=/^[a-zA-Z0-9_-]{1,100}$/;
export function buildLocalStorageCatalog(records,{householdId,ownerId}={}){
 if(!Array.isArray(records)||!Number.isSafeInteger(householdId)||householdId<=0||typeof ownerId!=='string'||!ID.test(ownerId))throw Error('Ungültige Kataloganfrage');
 const result=[],seen=new Set();
 for(const item of records){
  if(!item||typeof item!=='object'||Array.isArray(item))throw Error('Ungültiger Dateieintrag');
  // Do not reveal the existence of other households' or users' private files.
  if(item.householdId!==householdId||item.ownerId!==ownerId)continue;
  if(typeof item.id!=='string'||!ID.test(item.id)||seen.has(item.id))throw Error('Ungültige oder doppelte Datei-ID');
  if(!TYPES.has(item.type)||typeof item.name!=='string'||!item.name.trim()||item.name.length>160||/[\x00-\x1f]/.test(item.name))throw Error('Ungültige Dateimetadaten');
  if(!Number.isSafeInteger(item.sizeBytes)||item.sizeBytes<0||item.sizeBytes>15*1024*1024)throw Error('Ungültige Dateigröße');
  if(typeof item.sha256!=='string'||!SHA.test(item.sha256)||!validTimestamp(item.createdAt))throw Error('Ungültige Datei-Prüfdaten');
  if(typeof item.available!=='boolean')throw Error('Unbekannter Dateistatus');
  if(item.linkedEntryId!=null&&(!Number.isSafeInteger(item.linkedEntryId)||item.linkedEntryId<=0))throw Error('Ungültige Buchungsreferenz');
  seen.add(item.id);
  result.push(Object.freeze({id:item.id,type:item.type,name:item.name.trim(),sizeBytes:item.sizeBytes,sha256:item.sha256,createdAt:item.createdAt,available:item.available,linkedEntryId:item.linkedEntryId??null}));
 }
 result.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id));
 return Object.freeze(result);
}

/**
 * Read-only second authorization gate for files linked to bookings.
 * The caller must provide booking IDs already authorized by its own access-control
 * layer; this function cannot infer booking permissions from file ownership.
 * Linked files are hidden by default when no authorized booking is supplied.
 */
export function filterCatalogByAuthorizedEntries(catalog,authorizedEntryIds){
 if(!Array.isArray(catalog)||!Array.isArray(authorizedEntryIds))throw Error('Buchungsfreigaben erforderlich');
 const allowed=new Set();
 for(const entryId of authorizedEntryIds){
  if(!Number.isSafeInteger(entryId)||entryId<=0||allowed.has(entryId))throw Error('Ungültige Buchungsfreigabe');
  allowed.add(entryId);
 }
 const result=[],seen=new Set();
 for(const item of catalog){
  if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.id!=='string'||!ID.test(item.id)||!Object.hasOwn(item,'linkedEntryId'))throw Error('Ungültiger Katalogeintrag');
  if(seen.has(item.id))throw Error('Doppelte Katalog-ID');
  seen.add(item.id);
  if(!TYPES.has(item.type)||typeof item.name!=='string'||!item.name.trim()||item.name.length>160||/[\\x00-\\x1f]/.test(item.name)||!Number.isSafeInteger(item.sizeBytes)||item.sizeBytes<0||item.sizeBytes>15*1024*1024||typeof item.sha256!=='string'||!SHA.test(item.sha256)||!validTimestamp(item.createdAt)||typeof item.available!=='boolean')throw Error('Ungültige Katalogmetadaten');
  if(item.linkedEntryId!==null&&(!Number.isSafeInteger(item.linkedEntryId)||item.linkedEntryId<=0))throw Error('Ungültige Buchungsreferenz');
  if(item.linkedEntryId===null||allowed.has(item.linkedEntryId)){
   result.push(Object.freeze({id:item.id,type:item.type,name:item.name,sizeBytes:item.sizeBytes,sha256:item.sha256,createdAt:item.createdAt,available:item.available,linkedEntryId:item.linkedEntryId}));
  }
 }
 return Object.freeze(result);
}

/**
 * Preferred single entry point for display: owner/household scope and booking
 * authorization are both mandatory. Never call the raw catalog builder alone
 * to render linked files.
 */
export function buildAuthorizedLocalStorageCatalog(records,{householdId,ownerId,authorizedEntryIds}={}){
 if(!Array.isArray(authorizedEntryIds))throw Error('Buchungsfreigaben erforderlich');
 return filterCatalogByAuthorizedEntries(buildLocalStorageCatalog(records,{householdId,ownerId}),authorizedEntryIds);
}

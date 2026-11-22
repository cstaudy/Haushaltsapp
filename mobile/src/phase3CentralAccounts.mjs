// Phase 3 draft: pure, read-only contract for centrally managed financial accounts.
// No API endpoint, DB migration, balance mutation or transfer is implemented here.
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const cents=v=>Number.isSafeInteger(v);
const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const role=new Set(['owner','admin','member']);
export function validateCentralAccountSnapshot(snapshot,authorizedHouseholds){
 if(!plain(snapshot)||snapshot.schema_version!==1||!Array.isArray(snapshot.accounts)||!Array.isArray(authorizedHouseholds))throw new Error('Unbekanntes Kontenformat');
 const rights=new Map();
 for(const h of authorizedHouseholds){
  if(!plain(h)||!id(h.id)||!role.has(h.role)||rights.has(h.id))throw new Error('Ungültige Haushaltsberechtigung');
  rights.set(h.id,h.role);
 }
 const ids=new Set();
 for(const a of snapshot.accounts){
  if(!plain(a)||!id(a.id)||!id(a.household_id)||!rights.has(a.household_id)||ids.has(a.id))throw new Error('Nicht autorisiertes oder doppeltes Konto');
  if(typeof a.name!=='string'||!a.name.trim()||a.name.length>120||!cents(a.balance_cents)||!day(a.as_of)||!Number.isSafeInteger(a.version)||a.version<1)throw new Error('Ungültige Kontenwerte');
  if(Object.keys(a).some(k=>!['id','household_id','name','balance_cents','as_of','version'].includes(k)))throw new Error('Unbekannte oder vertrauliche Kontofelder');
  ids.add(a.id);
 }
 return snapshot;
}
export function planCentralAccountUpdate(snapshot,authorizedHouseholds,change){
 validateCentralAccountSnapshot(snapshot,authorizedHouseholds);
 if(!plain(change)||!id(change.account_id)||!id(change.request_id)||!Number.isSafeInteger(change.expected_version)||change.expected_version<1)throw new Error('Versions- und Auftragskennung erforderlich');
 if(Object.keys(change).some(k=>!['account_id','request_id','expected_version','changes'].includes(k))||!plain(change.changes))throw new Error('Ungültiger Änderungsauftrag');
 const keys=Object.keys(change.changes);
 if(!keys.length||keys.some(k=>!['name','balance_cents','as_of'].includes(k)))throw new Error('Nur explizit erlaubte Kontenfelder');
 const target=snapshot.accounts.find(a=>a.id===change.account_id);
 if(!target)throw new Error('Konto nicht freigegeben');
 const membership=authorizedHouseholds.find(h=>h.id===target.household_id);
 if(!membership||!['owner','admin'].includes(membership.role))throw new Error('Keine Schreibberechtigung für dieses Konto');
 if(change.expected_version!==target.version)throw new Error('Kontoversion veraltet');
 if('name'in change.changes&&(typeof change.changes.name!=='string'||!change.changes.name.trim()||change.changes.name.length>120))throw new Error('Ungültiger Kontoname');
 if('balance_cents'in change.changes&&!cents(change.changes.balance_cents))throw new Error('Ungültiger Kontostand');
 if('as_of'in change.changes&&!day(change.changes.as_of))throw new Error('Ungültiges Stichtagsdatum');
 // Preview only: the server must independently re-check membership and version atomically.
 return Object.freeze({mode:'account-update-preview',account_id:target.id,household_id:target.household_id,request_id:change.request_id,expected_version:target.version,fields:Object.freeze([...keys].sort())});
}

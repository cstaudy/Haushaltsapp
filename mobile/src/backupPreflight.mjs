// Read-only mobile backup preflight. It validates supplied inventories and bytes only.
const SHA=/^[a-f0-9]{64}$/;
const SAFE_PATH=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,240}$/;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const keys=(o,allowed)=>Object.keys(o).every(k=>allowed.includes(k));

export function preflightMobileBackup({manifest,databaseInventory,fileInventory,hashBytes}={}){
 if(typeof hashBytes!=='function'||!plain(manifest)||manifest.schema_version!==1||!plain(databaseInventory)||!Array.isArray(fileInventory))throw Error('UngÃ¼ltiger Backup-PrÃ¼fkontext');
 if(!keys(manifest,['schema_version','households','documents'])||!Array.isArray(manifest.households)||!Array.isArray(manifest.documents))throw Error('UnvollstÃ¤ndiges Backup-Manifest');
 if(!keys(databaseInventory,['households','documents'])||!Array.isArray(databaseInventory.households)||!Array.isArray(databaseInventory.documents))throw Error('UnvollstÃ¤ndiges SQLite-Inventar');
 const householdIds=new Set();
 for(const id of databaseInventory.households){if(!positive(id)||householdIds.has(id))throw Error('UngÃ¼ltiges Haushaltsinventar');householdIds.add(id)}
 if(manifest.households.length!==householdIds.size||manifest.households.some(id=>!householdIds.has(id)))throw Error('Haushaltsinventar stimmt nicht Ã¼berein');
 const dbDocs=new Map();
 for(const d of databaseInventory.documents){if(!plain(d)||!keys(d,['id','household_id','relative_path'])||!positive(d.id)||!householdIds.has(d.household_id)||!SAFE_PATH.test(d.relative_path)||dbDocs.has(d.id))throw Error('UngÃ¼ltiges SQLite-Dokumentinventar');dbDocs.set(d.id,d)}
 const manifestDocs=new Map();
 for(const d of manifest.documents){if(!plain(d)||!keys(d,['id','household_id','relative_path','size','sha256'])||!positive(d.id)||!householdIds.has(d.household_id)||!SAFE_PATH.test(d.relative_path)||!Number.isSafeInteger(d.size)||d.size<=0||d.size>15*1024*1024||!SHA.test(d.sha256)||manifestDocs.has(d.id))throw Error('UngÃ¼ltiges Dokumentmanifest');manifestDocs.set(d.id,d)}
 if(manifestDocs.size!==dbDocs.size||[...dbDocs].some(([id,d])=>{const m=manifestDocs.get(id);return !m||m.household_id!==d.household_id||m.relative_path!==d.relative_path}))throw Error('Dokumentinventar stimmt nicht Ã¼berein');
 const files=new Map();
 for(const f of fileInventory){if(!plain(f)||!keys(f,['relative_path','size','bytes'])||!SAFE_PATH.test(f.relative_path)||!Number.isSafeInteger(f.size)||f.size<=0||f.size>15*1024*1024||files.has(f.relative_path))throw Error('UngÃ¼ltiges Dateiinventar');files.set(f.relative_path,f)}
 if(files.size!==manifestDocs.size)throw Error('Dateiinventar unvollstÃ¤ndig oder unerwartet');
 for(const d of manifestDocs.values()){const f=files.get(d.relative_path);if(!f||f.size!==d.size||f.bytes===undefined)throw Error('Belegdatei fehlt oder ist unvollstÃ¤ndig');const actual=hashBytes(f.bytes);if(typeof actual!=='string'||actual!==d.sha256)throw Error('Beleg-Hash stimmt nicht Ã¼berein')}
 return Object.freeze({mode:'mobile-backup-preflight',read_only:true,can_restore:false,households:householdIds.size,documents:manifestDocs.size});
}


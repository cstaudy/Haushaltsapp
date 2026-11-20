// Read-only Phase 3 recovery inventory. Never delete files based on this result.
const safe=/^([1-9]\d*)_\d+_[a-z0-9]{6,40}\.(?:pdf|jpg|png)$/;
export function auditLocalReceiptInventory({householdId,filenames,documents}={}){
 if(!Number.isSafeInteger(householdId)||householdId<=0||!Array.isArray(filenames)||!Array.isArray(documents))throw Error('Ungültige Speicherprüfung');
 const prefix=String(householdId)+'_';
 const own=filenames.filter(n=>typeof n==='string'&&safe.test(n)&&n.startsWith(prefix));
 const existing=new Set(own);
 const referenced=new Set();
 for(const d of documents){
  if(d?.household_id!==householdId)continue;
  if(typeof d.relative_path==='string'&&safe.test(d.relative_path)&&d.relative_path.startsWith(prefix))referenced.add(d.relative_path);
 }
 return Object.freeze({household_id:householdId,files_found:own.length,referenced_files:referenced.size,unreferenced:Object.freeze([...existing].filter(n=>!referenced.has(n))),missing:Object.freeze([...referenced].filter(n=>!existing.has(n))),read_only:true});
}

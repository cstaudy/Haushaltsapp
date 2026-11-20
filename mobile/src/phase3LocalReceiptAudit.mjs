// Read-only Phase 3 recovery inventory. Never delete files based on this result.
const safe=/^([1-9]\d*)_\d+_[a-z0-9]{6,40}\.(?:pdf|jpg|png)$/;
export function auditLocalReceiptInventory({householdId,filenames,documents}={}){
 if(!Number.isSafeInteger(householdId)||householdId<=0||!Array.isArray(filenames)||!Array.isArray(documents))throw Error('Ungültige Speicherprüfung');
 const prefix=String(householdId)+'_';
 const existing=new Set(filenames.filter(n=>typeof n==='string'&&safe.test(n)&&n.startsWith(prefix)));
 const referenced=new Set();
 const invalidReferences=[];
 const foreignReferences=[];
 let hashedDocuments=0,unhashedDocuments=0;
 for(const d of documents){
  if(d?.household_id!==householdId)continue;
  const name=d.relative_path;
  if(typeof name!=='string'||!safe.test(name)){invalidReferences.push({id:d.id??null,path:name??null});continue}
  if(!name.startsWith(prefix)){foreignReferences.push({id:d.id??null,path:name});continue}
  referenced.add(name);
  if(typeof d.sha256==='string'&&/^[a-f0-9]{64}$/.test(d.sha256))hashedDocuments++;
  else unhashedDocuments++;
 }
 return Object.freeze({
  household_id:householdId,
  files_found:existing.size,
  referenced_files:referenced.size,
  hashed_documents:hashedDocuments,
  unhashed_documents:unhashedDocuments,
  unreferenced:Object.freeze([...existing].filter(n=>!referenced.has(n))),
  missing:Object.freeze([...referenced].filter(n=>!existing.has(n))),
  invalid_references:Object.freeze(invalidReferences.map(x=>Object.freeze(x))),
  foreign_references:Object.freeze(foreignReferences.map(x=>Object.freeze(x))),
  read_only:true
 });
}

// Phase 3: deterministic, read-only eligibility calculation.
// A filename alone is never evidence of age or permission to delete.
const SAFE=/^([1-9]\d*)_\d+_[a-z0-9]{6,40}\.(?:pdf|jpg|png)$/;
export const RETENTION_DAYS=30;
function parseRemovalTimestamp(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value))return NaN;
 const timestamp=Date.parse(value.replace(' ','T')+'Z');
 return Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,19).replace('T',' ')===value?timestamp:NaN;
}
export function evaluateLocalFileRetention({householdId,filenames,documents,retention,now}={}){
 if(!Number.isSafeInteger(householdId)||householdId<=0||!Array.isArray(filenames)||!Array.isArray(documents)||!Array.isArray(retention)||!Number.isFinite(now))throw Error('Ungültige Aufbewahrungsprüfung');
 const prefix=householdId+'_';
 // Fail closed: malformed document records cannot prove that a file is unused.
 const unknownReferences=documents.some(d=>!d||typeof d!=='object'||Array.isArray(d)||
  !Number.isSafeInteger(d.household_id)||d.household_id<=0||
  typeof d.relative_path!=='string'||!SAFE.test(d.relative_path)||
  !d.relative_path.startsWith(d.household_id+'_'));
 const references=new Set(documents.filter(d=>typeof d?.relative_path==='string').map(d=>d.relative_path));
 // Directory listings must contain unambiguous names before any candidate is shown.
 const fileCounts=new Map();
 for(const name of filenames){
  if(typeof name!=='string')continue;
  fileCounts.set(name,(fileCounts.get(name)||0)+1);
 }
 const invalidFileInventory=filenames.some(name=>typeof name!=='string');
 const files=new Set(filenames);
 // Count every row first: a later duplicate must invalidate the first candidate too.
 const counts=new Map();
 for(const item of retention){
  // A retention record from another household using the same path is a collision too.
  if(typeof item?.relative_path!=='string')continue;
  counts.set(item.relative_path,(counts.get(item.relative_path)||0)+1);
 }
 // Unknown retention rows may conceal a second record for the same file.
 const invalidRetentionInventory=retention.some(item=>!item||typeof item!=='object'||Array.isArray(item)||
  !Number.isSafeInteger(item.household_id)||item.household_id<=0||
  typeof item.relative_path!=='string'||!SAFE.test(item.relative_path)||
  !item.relative_path.startsWith(item.household_id+'_')||
  (item.household_id!==householdId&&!Number.isFinite(parseRemovalTimestamp(item.removed_at))));
 const eligible=[],waiting=[],blocked=[];
 for(const item of retention){
  if(item?.household_id!==householdId)continue;
  const path=item.relative_path;
  if(typeof path!=='string'||!SAFE.test(path)||!path.startsWith(prefix)){blocked.push({path:path??null,reason:'invalid_path'});continue}
  if(counts.get(path)!==1){blocked.push({path,reason:'duplicate_retention'});continue}
  if(invalidRetentionInventory){blocked.push({path,reason:'incomplete_retention'});continue}
  if(unknownReferences){blocked.push({path,reason:'incomplete_references'});continue}
  if(invalidFileInventory){blocked.push({path,reason:'incomplete_file_inventory'});continue}
  if(references.has(path)){blocked.push({path,reason:'referenced'});continue}
  if(fileCounts.get(path)>1){blocked.push({path,reason:'ambiguous_file_inventory'});continue}
  if(!files.has(path)){blocked.push({path,reason:'missing'});continue}
  const timestamp=parseRemovalTimestamp(item.removed_at);
  if(!Number.isFinite(timestamp)||new Date(timestamp).toISOString().slice(0,19).replace('T',' ')!==item.removed_at||timestamp>now){blocked.push({path,reason:'invalid_date'});continue}
  const age=now-timestamp;
  if(age>=RETENTION_DAYS*86400000)eligible.push(path);
  else waiting.push({path,days_remaining:Math.ceil((RETENTION_DAYS*86400000-age)/86400000)});
 }
 return Object.freeze({eligible:Object.freeze(eligible),waiting:Object.freeze(waiting.map(x=>Object.freeze(x))),blocked:Object.freeze(blocked.map(x=>Object.freeze(x))),read_only:true});
}

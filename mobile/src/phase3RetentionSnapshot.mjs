// Shared, deterministic guard for retained-document recovery.
const FIELDS=Object.freeze(['household_id','relative_path','removed_at','sha256','mime_type','document_name','document_type','entry_id']);
export function sameRetentionSnapshot(current,expected){
 if(!current||!expected||typeof current!=='object'||typeof expected!=='object')return false;
 return FIELDS.every(key=>Object.prototype.hasOwnProperty.call(current,key)&&Object.prototype.hasOwnProperty.call(expected,key)&&current[key]===expected[key]);
}


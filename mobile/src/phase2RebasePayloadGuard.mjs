// Phase 2: manual rebase may only refresh the optimistic-lock version and request ID.
// Never silently change the transaction fields or add unexpected payload metadata.
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const same=(a,b)=>{
 if(Object.is(a,b))return true;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 if(!object(a)||!object(b))return false;
 const keys=Object.keys(a),other=Object.keys(b);
 return keys.length===other.length&&keys.every(key=>Object.hasOwn(b,key)&&same(a[key],b[key]));
};
export function assertSameRebasedChange(previous,next){
 if(!object(previous)||!object(next)||!object(previous.changes)||!object(next.changes)||
    typeof previous.entry_id!=='string'||!previous.entry_id||next.entry_id!==previous.entry_id||
    !Number.isSafeInteger(next.changes.expected_version)||next.changes.expected_version<1)
  throw new Error('Neuvormerkung enthält ungültiges Buchungsziel oder Version');
 const allowed=new Set(['request_id','entry_id','changes']);
 if(Object.keys(previous).some(key=>!allowed.has(key))||Object.keys(next).some(key=>!allowed.has(key))||
    Object.keys(previous).length!==Object.keys(next).length)
  throw new Error('Neuvormerkung darf keine zusätzlichen Auftragsfelder enthalten');
 const strip=changes=>Object.fromEntries(Object.entries(changes).filter(([key])=>key!=='expected_version'));
 if(!same(strip(previous.changes),strip(next.changes)))
  throw new Error('Neuvormerkung darf Buchungsinhalt nicht unbemerkt verändern');
 return true;
}

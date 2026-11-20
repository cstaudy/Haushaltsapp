// Phase 2: manual rebase may only refresh the optimistic-lock version and request ID.
// It must not silently change the transaction fields the user originally queued.
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function assertSameRebasedChange(previous,next){
 if(!object(previous)||!object(next)||!object(previous.changes)||!object(next.changes)||
    typeof previous.entry_id!=='string'||!previous.entry_id||next.entry_id!==previous.entry_id||
    !Number.isSafeInteger(next.changes.expected_version)||next.changes.expected_version<1)
  throw new Error('Neuvormerkung enthält ungültiges Buchungsziel oder Version');
 const strip=changes=>Object.fromEntries(Object.entries(changes).filter(([key])=>key!=='expected_version').sort(([a],[b])=>a.localeCompare(b)));
 if(JSON.stringify(strip(previous.changes))!==JSON.stringify(strip(next.changes)))
  throw new Error('Neuvormerkung darf Buchungsinhalt nicht unbemerkt verändern');
 return true;
}

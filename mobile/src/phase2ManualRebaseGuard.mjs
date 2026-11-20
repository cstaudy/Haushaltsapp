// Phase 2: guard an explicit manual rebase against dependent queued changes.
// Pure validation only: no server writes and no queue mutations.
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const changesKind=k=>typeof k==='string'&&(k.endsWith('_update')||k.endsWith('_delete'));
export function assertSafeManualRebase(queue,requestId){
 if(!Array.isArray(queue)||typeof requestId!=='string'||!requestId)throw new Error('Offline-Warteschlange ungültig');
 const index=queue.findIndex(item=>item?.id===requestId);
 if(index<0)throw new Error('Offener Auftrag nicht mehr vorhanden');
 const current=queue[index];
 if(!changesKind(current.kind)||!isObject(current.payload)||typeof current.payload.entry_id!=='string'||!current.payload.entry_id)throw new Error('Nur Änderungen bestehender Buchungen können neu vorgemerkt werden');
 const key=item=>item.kind.startsWith('personal')?'personal:':'household:'+(item.household_id||'')+':';
 const scope=key(current),target=current.payload.entry_id;
 // Do not silently rebase a later change ahead of its predecessor.
 if(queue.slice(0,index).some(item=>changesKind(item.kind)&&isObject(item.payload)&&key(item)===scope&&item.payload.entry_id===target))throw new Error('Frühere Offline-Änderung derselben Buchung zuerst klären');
 // Do not allow a new rebase while a dependent later edit/delete remains queued.
 if(queue.slice(index+1).some(item=>changesKind(item.kind)&&isObject(item.payload)&&key(item)===scope&&item.payload.entry_id===target))throw new Error('Weitere Offline-Änderung derselben Buchung zuerst klären');
 return true;
}

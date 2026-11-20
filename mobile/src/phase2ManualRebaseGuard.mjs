// Phase 2: pure guard for an explicit manual rebase. No writes or queue mutations.
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const kinds=new Set(['personal','personal_update','personal_delete','household','household_update','household_delete']);
const changesKind=k=>k==='personal_update'||k==='personal_delete'||k==='household_update'||k==='household_delete';
export function assertSafeManualRebase(queue,requestId){
 if(!Array.isArray(queue)||typeof requestId!=='string'||!requestId)throw new Error('Offline-Warteschlange ungültig');
 // Fail closed if any row is corrupt or a request ID is duplicated. Do not
 // silently overlook a malformed dependency during an explicit queue edit.
 const seen=new Set();
 for(const item of queue){
  if(!isObject(item)||typeof item.id!=='string'||!item.id||seen.has(item.id)||!kinds.has(item.kind)||!isObject(item.payload)||typeof item.payload.request_id!=='string'||item.payload.request_id!==item.id||
    (item.kind.startsWith('household')?(typeof item.household_id!=='string'||!item.household_id):item.household_id!==null&&item.household_id!==undefined)||
    (changesKind(item.kind)&&(typeof item.payload.entry_id!=='string'||!item.payload.entry_id)))
   throw new Error('Offline-Warteschlange enthält ungültige oder doppelte Aufträge');
  seen.add(item.id);
 }
 const index=queue.findIndex(item=>item.id===requestId);
 if(index<0)throw new Error('Offener Auftrag nicht mehr vorhanden');
 const current=queue[index];
 if(!changesKind(current.kind))throw new Error('Nur Änderungen bestehender Buchungen können neu vorgemerkt werden');
 const key=item=>item.kind.startsWith('personal')?'personal:':'household:'+item.household_id+':';
 const scope=key(current),target=current.payload.entry_id;
 if(queue.slice(0,index).some(item=>changesKind(item.kind)&&key(item)===scope&&item.payload.entry_id===target))throw new Error('Frühere Offline-Änderung derselben Buchung zuerst klären');
 if(queue.slice(index+1).some(item=>changesKind(item.kind)&&key(item)===scope&&item.payload.entry_id===target))throw new Error('Weitere Offline-Änderung derselben Buchung zuerst klären');
 return true;
}

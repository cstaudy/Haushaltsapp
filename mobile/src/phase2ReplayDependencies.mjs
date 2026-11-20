// Phase 2: detect later mutations of the same server entry before receipt cleanup.
// Pure function: the caller decides how to persist conflicts and never auto-rebases.
const mutations=new Set(['personal_update','personal_delete','household_update','household_delete']);
export function dependentMutationIds(pending){
 if(!Array.isArray(pending))throw new Error('Offline-Warteschlange ungültig');
 const seen=new Set(),dependent=[];
 for(const item of pending){
  if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.kind!=='string')
   throw new Error('Offline-Warteschlange enthält ungültige Aufträge');
  if(!mutations.has(item.kind))continue;
  const entry=item.payload?.entry_id;
  if(typeof item.id!=='string'||!item.id||typeof entry!=='string'||!entry||
     (item.kind.startsWith('household')&&(typeof item.household_id!=='string'||!item.household_id)))
   throw new Error('Offline-Warteschlange enthält ungültige Änderungen');
  const scope=item.kind.startsWith('personal')?'personal:':'household:'+item.household_id+':';
  const key=scope+entry;
  if(seen.has(key))dependent.push(item.id);
  seen.add(key);
 }
 return dependent;
}

// Pure read-result gate. The caller owns generation invalidation on every switch.
// A -> B -> A is NOT safe with household IDs alone: the generation must also match.
export function isCurrentHouseholdRead(request,{generation,householdId}={}){
 return request!==null&&typeof request==='object'&&
  Number.isSafeInteger(request.generation)&&request.generation>=0&&
  request.generation===generation&&request.householdId===householdId&&
  householdId!==null&&householdId!==undefined;
}
export function applyHouseholdRead(request,current,commit,value){
 if(typeof commit!=='function'||!isCurrentHouseholdRead(request,current))return false;
 commit(value);
 return true;
}

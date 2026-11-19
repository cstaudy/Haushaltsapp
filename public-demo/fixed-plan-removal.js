/* Pure, testable removal of a fixed-cost plan. Historical transactions are preserved. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FixedPlanRemoval=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function remove(state,id){
 if(!Number.isSafeInteger(id)||id<=0||!Array.isArray(state?.fixed)||!Array.isArray(state?.entries))throw Error('Ungültige Fixkosten-Daten');
 if(!state.fixed.some(x=>x.id===id))throw Error('Fixkostenplan nicht vorhanden');
 const assignments=state.contractPaymentAssignments||{};
 return {...state,
  fixed:state.fixed.filter(x=>x.id!==id),
  entries:state.entries.map(x=>String(x.fixedId??'')===String(id)?{...x,fixedId:null}:x),
  contractPaymentAssignments:Object.fromEntries(Object.entries(assignments).filter(([,a])=>String(a?.fixedId??'')!==String(id)))
 };
}
return {remove};
});

// Phase 3 draft: pure monthly budget contract, no writes or remote API.
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const cents=v=>Number.isSafeInteger(v)&&v>=0;
const month=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const roles=new Set(['owner','admin','member']);
function permissions(households){
 if(!Array.isArray(households))throw new Error('Haushaltsrechte fehlen');
 const rights=new Map();
 for(const h of households){
  if(!plain(h)||!id(h.id)||!roles.has(h.role)||rights.has(h.id))throw new Error('Ungültige Haushaltsrechte');
  rights.set(h.id,h.role);
 }
 return rights;
}
export function validateMonthlyBudgets(snapshot,households){
 const rights=permissions(households);
 if(!plain(snapshot)||snapshot.schema_version!==1||!Array.isArray(snapshot.budgets))throw new Error('Unbekanntes Budgetformat');
 const ids=new Set(),uniques=new Set();
 for(const b of snapshot.budgets){
  if(!plain(b)||!id(b.id)||!id(b.household_id)||!id(b.category_id)||!month(b.period)||!cents(b.amount_cents)||!Number.isSafeInteger(b.version)||b.version<1)throw new Error('Ungültige Budgetwerte');
  if(!rights.has(b.household_id))throw new Error('Nicht autorisierter Haushalt');
  if(Object.keys(b).some(k=>!['id','household_id','category_id','period','amount_cents','version'].includes(k)))throw new Error('Unbekannte Budgetfelder');
  const key=JSON.stringify([b.household_id,b.category_id,b.period]);
  if(ids.has(b.id)||uniques.has(key))throw new Error('Doppeltes Budget');
  ids.add(b.id);uniques.add(key);
 }
 return snapshot;
}
export function planMonthlyBudgetUpdate(snapshot,households,request){
 validateMonthlyBudgets(snapshot,households);
 if(!plain(request)||!id(request.budget_id)||!id(request.request_id)||!Number.isSafeInteger(request.expected_version)||request.expected_version<1||!cents(request.amount_cents))throw new Error('Budgetauftrag unvollständig');
 if(Object.keys(request).some(k=>!['budget_id','request_id','expected_version','amount_cents'].includes(k)))throw new Error('Unerlaubte Budgetänderung');
 const b=snapshot.budgets.find(row=>row.id===request.budget_id);
 if(!b)throw new Error('Budget nicht freigegeben');
 const role=households.find(h=>h.id===b.household_id).role;
 if(!['owner','admin'].includes(role))throw new Error('Keine Berechtigung zur Budgetänderung');
 if(request.expected_version!==b.version)throw new Error('Budgetversion veraltet');
 return Object.freeze({mode:'budget-update-preview',budget_id:b.id,household_id:b.household_id,request_id:request.request_id,expected_version:b.version});
}
// All values are integer cents. No floating point division or silent rounding.
export function summarizeMonthlyBudget(snapshot,households,{budgetId,allocations}){
 validateMonthlyBudgets(snapshot,households);
 if(!id(budgetId)||!Array.isArray(allocations))throw new Error('Ungültige Budgetauswertung');
 const b=snapshot.budgets.find(row=>row.id===budgetId);
 if(!b)throw new Error('Budget nicht freigegeben');
 let spent=0;
 const seen=new Set();
 for(const a of allocations){
  if(!plain(a)||!id(a.id)||!id(a.household_id)||!id(a.category_id)||!month(a.period)||!cents(a.amount_cents))throw new Error('Ungültige Zuordnung');
  if(Object.keys(a).some(k=>!['id','household_id','category_id','period','amount_cents'].includes(k))||seen.has(a.id))throw new Error('Doppelte oder unbekannte Zuordnung');
  seen.add(a.id);
  if(a.household_id!==b.household_id)throw new Error('Fremde Haushaltszuordnung');
  if(a.category_id===b.category_id&&a.period===b.period){
   spent+=a.amount_cents;
   if(!Number.isSafeInteger(spent))throw new Error('Cent-Summe überschreitet sicheren Zahlenbereich');
  }
 }
 const remaining=b.amount_cents-spent;
 if(!Number.isSafeInteger(remaining))throw new Error('Restbudget überschreitet sicheren Zahlenbereich');
 return Object.freeze({mode:'budget-summary',budget_id:b.id,period:b.period,budget_cents:b.amount_cents,spent_cents:spent,remaining_cents:remaining,overspent:remaining<0});
}

// Technical prototype. No statutory or collective-agreement payroll rules.
function integer(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(name);
  return value;
}
function add(a,b) { return integer(a+b,'sum'); }
export function workedMinutes({startMinute,endMinute,breakMinutes=0}) {
  for (const [k,v] of Object.entries({startMinute,endMinute,breakMinutes})) integer(v,k);
  if(startMinute>=1440 || endMinute>=1440 || startMinute===endMinute) throw new RangeError('Ambiguous shift');
  const duration=(endMinute-startMinute+1440)%1440;
  if(breakMinutes>duration) throw new RangeError('Break exceeds shift');
  return duration-breakMinutes;
}
export function compareAmounts(expectedCents, reportedCents) {
  integer(expectedCents,'expectedCents'); integer(reportedCents,'reportedCents');
  return {expectedCents,reportedCents,differenceCents:expectedCents-reportedCents,status:expectedCents===reportedCents?'match':'review'};
}
export function summarizeMinutes(shifts) {
  return shifts.reduce((sum,shift)=>add(sum,workedMinutes(shift)),0);
}
// Explicitly approved planned income only; never a bank transaction.
export function plannedIncome({id,month,amountCents,approved}) {
  if(approved!==true) throw new Error('Explicit approval required');
  if(typeof id!=='string'||!id.trim()||typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new TypeError('Invalid reference');
  integer(amountCents,'amountCents');
  return {schemaVersion:1,source:'lohncheck',referenceId:id,month,amountCents,currency:'EUR',type:'planned_income'};
}

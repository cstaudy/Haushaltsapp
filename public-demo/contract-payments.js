/* Vertragssicht: nur bereits gespeicherte, explizit zugeordnete Buchungen. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./fixed-schedule.js'):root.FixedSchedule,typeof module==='object'&&module.exports?require('./contract-history.js'):root.ContractHistory);if(typeof module==='object'&&module.exports)module.exports=api;else root.ContractPayments=api;})(typeof globalThis!=='undefined'?globalThis:this,function(schedule,history){
'use strict';
function summary(plan,entries,month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Ungültiger Monat');
 const expected=schedule.expectedInMonth(history.effectivePlan(plan,month),month);
 const linked=entries.filter(e=>e&&e.type==='expense'&&String(e.fixedId||'')===String(plan.id)&&e.date?.slice(0,7)===month&&Number.isSafeInteger(e.amount)&&e.amount>=0);
 const paidCents=linked.reduce((sum,e)=>sum+e.amount,0);
 const status=!expected.known?'unknown-date':expected.amountCents===0?(linked.length?'unexpected-payment':'no-payment-due'):!linked.length?'unconfirmed':paidCents===expected.amountCents?'matched':'amount-differs';
 return {month,status,expectedCents:expected.known?expected.amountCents:null,paidCents,linkedCount:linked.length,readOnly:true};
}
function timeline(plan,entries,throughMonth,count=6){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(throughMonth)||!Number.isInteger(count)||count<1||count>24)throw Error('Ungültiger Zeitraum');
 const [y,m]=throughMonth.split('-').map(Number),end=y*12+m-1;
 return Array.from({length:count},(_,i)=>{const n=end-i;return summary(plan,entries,Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0'));});
}
return {summary,timeline};
});

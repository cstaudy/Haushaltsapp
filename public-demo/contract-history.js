/* Monatsgenaue private Vertragsbeträge: alte Monate bleiben unverändert. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ContractHistory=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const validMonth=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
function amountAt(plan,month){
 if(!validMonth(month))throw Error('Ungültiger Monat');
 const history=Array.isArray(plan?.amountHistory)?plan.amountHistory:[];
 const applicable=history.filter(x=>x&&validMonth(x.fromMonth)&&x.fromMonth<=month&&Number.isSafeInteger(x.amount)&&x.amount>0).sort((a,b)=>b.fromMonth.localeCompare(a.fromMonth));
 return applicable.length?applicable[0].amount:(Number.isSafeInteger(plan.baseAmount)?plan.baseAmount:plan.amount);
}
function addAmountChange(plan,fromMonth,newAmount){
 if(!validMonth(fromMonth)||!Number.isSafeInteger(newAmount)||newAmount<=0)throw Error('Ungültige Vertragsänderung');
 const history=Array.isArray(plan.amountHistory)?plan.amountHistory:[];
 if(history.some(x=>x.fromMonth===fromMonth))throw Error('Für diesen Monat ist bereits eine Änderung vorhanden');
 const first=history.filter(x=>validMonth(x.fromMonth)).sort((a,b)=>a.fromMonth.localeCompare(b.fromMonth))[0];
 if(first&&fromMonth<first.fromMonth)throw Error('Änderung vor dem ersten dokumentierten Monat nicht erlaubt');
 const original=Number.isSafeInteger(plan.baseAmount)&&plan.baseAmount>0?plan.baseAmount:plan.amount;
 const changes=[...history,{fromMonth,amount:newAmount}].sort((a,b)=>a.fromMonth.localeCompare(b.fromMonth));
 return {...plan,baseAmount:original,amountHistory:changes,amount:changes[changes.length-1].amount};
}
function effectivePlan(plan,month){return {...plan,amount:amountAt(plan,month)};}
return {validMonth,amountAt,addAmountChange,effectivePlan};
});

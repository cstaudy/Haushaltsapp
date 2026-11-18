/* Vertragsrhythmus: Monatsplanung ohne fiktive Buchungen. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FixedSchedule=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const rhythms={monthly:1,quarterly:3,yearly:12};
function frequency(f){return Object.hasOwn(rhythms,f)?f:'monthly';}
function monthlyShare(amountCents,f){if(!Number.isSafeInteger(amountCents)||amountCents<0)throw Error('Ungültiger Betrag');return Math.round(amountCents/rhythms[frequency(f)]);}
function nextDue(plan,fromMonth){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(fromMonth))throw Error('Ungültiger Monat');
 const freq=frequency(plan?.paymentFrequency),step=rhythms[freq],day=Number(plan?.dueDay);
 if(!Number.isInteger(day)||day<1||day>31)return null;
 const hasStart=typeof plan.startMonth==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(plan.startMonth);
 // Bei Quartals-/Jahresverträgen ist ohne Anker der Fälligkeitsmonat unbekannt.
 if(step>1&&!hasStart)return null;
 const start=hasStart?plan.startMonth:fromMonth;
 const [sy,sm]=start.split('-').map(Number),[fy,fm]=fromMonth.split('-').map(Number);
 const base=sy*12+sm-1,from=fy*12+fm-1;
 const offset=Math.max(0,Math.ceil((from-base)/step));
 const n=base+offset*step,y=Math.floor(n/12),m=n%12+1;
 const month=y+'-'+String(m).padStart(2,'0');
 if(plan.endMonth&&month>plan.endMonth)return null;
 const last=new Date(Date.UTC(y,m,0)).getUTCDate();
 return {date:month+'-'+String(Math.min(day,last)).padStart(2,'0'),estimated:true,frequency:freq};
}
function expectedInMonth(plan,month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Ungültiger Monat');
 if(!plan||!Number.isSafeInteger(plan.amount)||plan.amount<0)throw Error('Ungültiger Vertragsbetrag');
 if((plan.startMonth&&plan.startMonth>month)||(plan.endMonth&&plan.endMonth<month))return {amountCents:0,date:null,known:true};
 const due=nextDue(plan,month);
 if(!due)return {amountCents:0,date:null,known:false};
 return {amountCents:due.date.slice(0,7)===month?plan.amount:0,date:due.date,known:true};
}
return {frequency,monthlyShare,nextDue,expectedInMonth};
});

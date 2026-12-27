import {validMonth} from './calendar.mjs';
// User-defined gross-pay scenario, not an Austrian statutory or contractual rule engine.
function bounded(n,max,label){if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Ungültig: '+label);return n;}
export function validatePayScenario(p){
 if(!p||!['monthly','hourly'].includes(p.mode))throw Error('Vergütungsart auswählen');
 const mode=p.mode, monthlyCents=bounded(p.monthlyCents,9999999999,'Monatsgrundlohn'), hourlyCents=bounded(p.hourlyCents,9999999,'Stundensatz');
 const paidMinutes=bounded(p.paidMinutes,44640,'Vergütete Minuten'), extraMinutes=bounded(p.extraMinutes,44640,'Zusatzstunden'), nightMinutes=bounded(p.nightMinutes,44640,'Nachtstunden');
 const extraBps=bounded(p.extraBps,100000,'Überstundenzuschlag'), nightBps=bounded(p.nightBps,100000,'Nachtzuschlag');
 if(extraMinutes>paidMinutes||nightMinutes>paidMinutes)throw Error('Zusatz- und Nachtstunden müssen jeweils in den vergüteten Gesamtstunden enthalten sein');
 if(mode==='monthly'&&monthlyCents===0)throw Error('Monatsgrundlohn muss positiv sein');
 if(mode==='hourly'&&monthlyCents!==0)throw Error('Bei Stundenlohn keinen Monatsgrundlohn angeben');
 if((mode==='hourly'||extraMinutes>0||nightMinutes>0)&&hourlyCents===0)throw Error('Vertraglich festgelegten Stundensatz angeben');
 if(p.confirmed!==true)throw Error('Annahmen und Vergütungsregeln ausdrücklich bestätigen');
 return {mode,monthlyCents,hourlyCents,paidMinutes,extraMinutes,nightMinutes,extraBps,nightBps,confirmed:true};
}
// All amounts nonnegative. Round each component to cents, half up, using integer arithmetic.
function roundedRatio(n,d){return Number((n+d/2n)/d);}
export function grossScenario(input){
 const p=validatePayScenario(input),r=BigInt(p.hourlyCents),regular=p.paidMinutes-p.extraMinutes;
 const baseCents=p.mode==='monthly'?p.monthlyCents:roundedRatio(r*BigInt(regular),60n);
 const extraBaseCents=roundedRatio(r*BigInt(p.extraMinutes),60n);
 const extraPremiumCents=roundedRatio(r*BigInt(p.extraMinutes)*BigInt(p.extraBps),600000n);
 const nightPremiumCents=roundedRatio(r*BigInt(p.nightMinutes)*BigInt(p.nightBps),600000n);
 return {baseCents,extraBaseCents,extraPremiumCents,nightPremiumCents,grossCents:baseCents+extraBaseCents+extraPremiumCents+nightPremiumCents};
}
export function validatePayrollMap(map){if(!map||typeof map!=='object'||Array.isArray(map))throw Error('Ungültige Gehaltsplanung');const result={};for(const [month,p] of Object.entries(map)){if(!validMonth(month))throw Error('Ungültiger Gehaltsmonat');result[month]=validatePayScenario(p);}return result;}
export function percentToBps(s){if(typeof s!=='string'||!/^\d{1,4}([,.]\d{1,2})?$/.test(s.trim()))throw Error('Zuschlag als Prozentzahl mit höchstens zwei Nachkommastellen eingeben');const [a,b='']=s.trim().split(/[,.]/);return bounded(Number(a)*100+Number(b.padEnd(2,'0')),100000,'Zuschlag');}

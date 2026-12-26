import {netAt2026,netAt2026WithExemption} from './net-at.mjs';
export const AT2026_SPECIAL=Object.freeze({year:2026,annualSvCap:1386000,freeThreshold:261500,annualAllowance:62000,phaseInThreshold:249000,ordinaryMinutes:900,ordinaryCap:17000,sfnCap:40000});
function specialInt(n,min,max,label){if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(label+' außerhalb des unterstützten Bereichs');return n;}
function specialRound(n,d){return Math.floor((n+d/2)/d);}
// Two equal additional payments, separate months, full year, same employer, constant salary.
export function annualStandardAt2026({year,grossCents,region,standardCase,applyYearEndRelief=false}={}){
 if(year!==2026||standardCase!==true||typeof applyYearEndRelief!=='boolean')throw Error('Nur ausdrücklich bestätigter Standardfall 2026');
 specialInt(grossCents,55111,1250000,'Monatsbrutto');
 const regular=netAt2026({year,grossCents,region,standardCase});
 const rule=AT2026_SPECIAL, sixth=2*grossCents, bps=1412+regular.avBps;
 let remainingSv=rule.annualSvCap, allowance=rule.annualAllowance;
 const payments=[];
 for(let i=0;i<2;i++){
  const svBaseCents=Math.min(grossCents,remainingSv);remainingSv-=svBaseCents;
  const svCents=specialRound(svBaseCents*bps,10000), base=grossCents-svCents;
  const usedAllowance=Math.min(base,allowance);allowance-=usedAllowance;
  const taxCents=sixth<=rule.freeThreshold?0:specialRound((base-usedAllowance)*6,100);
  payments.push({grossCents,svBaseCents,svCents,taxCents,netCents:grossCents-svCents-taxCents,allowanceCents:usedAllowance});
 }
 const taxableBase=payments.reduce((n,p)=>n+p.grossCents-p.svCents,0);
 const totalTax=payments.reduce((n,p)=>n+p.taxCents,0);
 const phaseInTax=specialRound(Math.max(0,taxableBase-rule.phaseInThreshold)*30,100);
 const possibleReliefCents=Math.max(0,totalTax-phaseInTax);
 const appliedReliefCents=applyYearEndRelief?possibleReliefCents:0;
 return {year,regular,sixthCents:sixth,payments,specialSvBps:bps,possibleReliefCents,appliedReliefCents,annualGrossCents:grossCents*14,annualNetCents:regular.netCents*12+payments.reduce((n,p)=>n+p.netCents,0)+appliedReliefCents,ruleVersion:'AT-2026-special-1'};
}
// Only uniform ordinary overtime premium and independently confirmed SFN pool.
// Amounts already included in gross, no addition to gross; all gross remains SV liable.
export function premiumNetAt2026({year,grossCents,region,standardCase,ordinaryMinutes,baseHourlyCents,premiumHourlyCents,sfnCents,eligibilityConfirmed}={}){
 if(year!==2026||standardCase!==true||eligibilityConfirmed!==true)throw Error('Standardfall und Voraussetzungen ausdrücklich bestätigen');
 specialInt(grossCents,55111,10000000,'Brutto');specialInt(ordinaryMinutes,0,44640,'Überstundenminuten');specialInt(baseHourlyCents,0,100000,'Grundstundensatz');specialInt(premiumHourlyCents,0,100000,'Zuschlag je Stunde');specialInt(sfnCents,0,grossCents,'SFN-Betrag');
 if(ordinaryMinutes>0&&baseHourlyCents===0)throw Error('Grundstundensatz erforderlich');
 const ordinaryPaidCents=specialRound(ordinaryMinutes*premiumHourlyCents,60);
 if(ordinaryPaidCents+sfnCents>grossCents)throw Error('Zuschläge müssen im Gesamtbrutto enthalten sein');
 const minutes=Math.min(ordinaryMinutes,900);
 // Integer cents, conservatively round exemption down at the 50% ceiling.
 const ordinaryExemptCents=Math.min(17000,ordinaryPaidCents,Math.floor(minutes*Math.min(2*premiumHourlyCents,baseHourlyCents)/120));
 const sfnExemptCents=Math.min(40000,sfnCents),exemptCents=ordinaryExemptCents+sfnExemptCents;
 const result=netAt2026WithExemption({year,grossCents,region,standardCase},exemptCents);
 return {...result,ordinaryPaidCents,ordinaryExemptCents,sfnExemptCents,exemptCents,taxablePremiumCents:ordinaryPaidCents+sfnCents-exemptCents,ruleVersion:'AT-2026-premium-1'};
}

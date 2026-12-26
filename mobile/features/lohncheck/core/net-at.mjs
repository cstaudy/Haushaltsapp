// Austrian monthly payroll standard case, 2026 only. Not a tax assessment.
export const AT2026 = Object.freeze({year:2026, minGross:55111, svCap:693000, baseSvBps:1512, viennaExtraBps:25, avThresholds:Object.freeze([222500,242700,263000]), taxBands:Object.freeze([[1353900,0],[2199200,20],[3645800,30],[7036500,40],[10485900,48],[100000000,50],[Infinity,55]].map(Object.freeze)), annualExpenseCents:13200, annualCreditCents:49600});
export function netAt2026(input){return netAt2026WithExemption(input,0);}
// Internal shared calculation: all gross is SV liable; only verified exemption reduces tax base.
export function netAt2026WithExemption({year, grossCents, region, standardCase}={},exemptCents){
 const r=AT2026;
 if(year!==r.year)throw Error('Nur Abrechnungsjahr 2026 unterstützt');
 if(standardCase!==true)throw Error('Standardfall ausdrücklich bestätigen');
 if(!['vienna','other'].includes(region))throw Error('Beschäftigungsort auswählen');
 if(!Number.isSafeInteger(grossCents)||grossCents<r.minGross||grossCents>10000000)throw Error('Unterstützt: 551,11 bis 100.000,00 Euro brutto pro Monat');
 if(!Number.isSafeInteger(exemptCents)||exemptCents<0||exemptCents>grossCents)throw Error('Ungültiger Steuerfreibetrag');
 const avBps=grossCents<=r.avThresholds[0]?0:grossCents<=r.avThresholds[1]?100:grossCents<=r.avThresholds[2]?200:295;
 const svBps=r.baseSvBps+avBps+(region==='vienna'?r.viennaExtraBps:0);
 const svBaseCents=Math.min(grossCents,r.svCap);
 const svCents=Math.floor((svBaseCents*svBps+5000)/10000);
 const annualTaxableCents=Math.max(0,(grossCents-svCents-exemptCents)*12-r.annualExpenseCents);
 let previous=0,taxTimes100=0;
 for(const [limit,rate] of r.taxBands){taxTimes100+=Math.max(0,Math.min(annualTaxableCents,limit)-previous)*rate;if(annualTaxableCents<=limit)break;previous=limit;}
 // Round only final monthly withholding, half up. No annual-assessment-only credits.
 const taxCents=Math.floor((Math.max(0,taxTimes100-r.annualCreditCents*100)+600)/1200);
 return {year,region,grossCents,svBaseCents,svBps,avBps,svCents,taxCents,netCents:grossCents-svCents-taxCents,ruleVersion:'AT-2026-standard-1'};
}

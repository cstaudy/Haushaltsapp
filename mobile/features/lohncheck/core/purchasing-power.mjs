import {validMonth} from './calendar.mjs';
import {compareSalaryYears} from './salary-profile.mjs';
// Austria, national CPI (VPI 2020 = 100), published monthly index, in tenths.
// Frozen conservative snapshot: through 2026-09, not flash estimates or annual means.
export const CPI_SOURCE=Object.freeze({id:'at-vpi2020-2026-09-r1',base:'2020 = 100',through:'2026-09',from:'2021-01',checked:'2026-12-06',urls:Object.freeze(['https://statistik.tirol.gv.at/homepage/vpi/','https://www.oenb.at/isawebstat/stabfrage/createReport?report=6.4'])});
const index=Object.freeze(Object.fromEntries(Object.entries({
 2021:[1003,1008,1019,1018,1021,1026,1029,1030,1035,1041,1048,1054],
 2022:[1053,1066,1088,1091,1100,1115,1126,1126,1145,1156,1159,1161],
 2023:[1171,1182,1188,1196,1198,1204,1205,1209,1214,1218,1221,1226],
 2024:[1225,1231,1237,1238,1238,1240,1240,1237,1236,1240,1244,1251],
 2025:[1264,1271,1274,1276,1274,1281,1285,1288,1285,1290,1294,1298],
 2026:[1290,1300,1315,1320,1322,1322,1322,1329,1332]
}).flatMap(([y,values])=>values.map((v,i)=>[`${y}-${String(i+1).padStart(2,'0')}`,v]))));
export function cpiForMonth(month){if(!validMonth(month))throw Error('Ungültiger Monat');return index[month]??null;}
function validAmount(v){return Number.isSafeInteger(v)&&v>=0&&v<=9999999999;}
// All money returned in cents; calculate using unrounded ratios, round only displayed outputs.
export function purchasingPower(beforeMonth,afterMonth,beforeCents,afterCents,confirmed=false){
 if(!validMonth(beforeMonth)||!validMonth(afterMonth)||beforeMonth>=afterMonth)throw Error('Zwei Monate in aufsteigender Reihenfolge eingeben');
 if(!validAmount(beforeCents)||!validAmount(afterCents))throw Error('Gültige nichtnegative Beträge in Cent eingeben');
 if(confirmed!==true)throw Error('Vergleichbaren Vergütungsumfang bestätigen');
 const a=cpiForMonth(beforeMonth),b=cpiForMonth(afterMonth);
 if(a===null||b===null)return {available:false,reason:'Für mindestens einen Monat fehlt ein hinterlegter VPI',beforeIndex:a,afterIndex:b};
 const real=afterCents*a/b,required=beforeCents*b/a;
 return {available:true,source:CPI_SOURCE.id,beforeIndex:a,afterIndex:b,nominalDifferenceCents:afterCents-beforeCents,nominalPercent:beforeCents===0?null:(afterCents/beforeCents-1)*100,inflationPercent:(b/a-1)*100,realAfterCents:Math.round(real),realDifferenceCents:Math.round(real-beforeCents),realPercent:beforeCents===0?null:(real/beforeCents-1)*100,requiredAfterCents:Math.round(required)};
}
// Only matching archived months with BOTH amounts and BOTH CPI values contribute.
// Aggregate in common 2020-average purchasing power, not different monthly price bases.
export function realSalaryYears(history,earlier,later,field,confirmed=false){
 if(!['base','gross','net'].includes(field))throw Error('Ungültige Vergütungsart');
 if(confirmed!==true)throw Error('Vergleichbaren Vergütungsumfang bestätigen');
 const comparison=compareSalaryYears(history,earlier,later)[field];
 const rows=comparison.rows.map(r=>{
  const a=cpiForMonth(`${earlier}-${r.month}`),b=cpiForMonth(`${later}-${r.month}`);
  const paired=r.before!==null&&r.after!==null;
  if(!paired||a===null||b===null)return {month:r.month,status:paired?'missing-index':'missing-pay'};
  return {month:r.month,status:'comparable',before:r.before,after:r.after,realBefore:r.before*1000/a,realAfter:r.after*1000/b};
 });
 const used=rows.filter(r=>r.status==='comparable');
 const sum=k=>used.reduce((s,r)=>s+r[k],0);
 const a=sum('realBefore'),b=sum('realAfter'),na=sum('before'),nb=sum('after');
 return {source:CPI_SOURCE.id,field,pairedCount:used.length,missingIndexCount:rows.filter(r=>r.status==='missing-index').length,missingPayCount:rows.filter(r=>r.status==='missing-pay').length,nominalBeforeCents:used.length?na:null,nominalAfterCents:used.length?nb:null,realBeforeCents:used.length?Math.round(a):null,realAfterCents:used.length?Math.round(b):null,realDifferenceCents:used.length?Math.round(b-a):null,realPercent:a>0?(b/a-1)*100:null,rows:rows.map(r=>({month:r.month,status:r.status}))};
}

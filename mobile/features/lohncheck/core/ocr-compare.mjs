import {parseDocumentText,documentMonthHint} from './document.mjs';
const ids=Object.freeze(['base','extraBase','extraPremium','night','otherEarnings','gross','sv','tax','otherDeductions','net']);
const validMonth=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m)&&Number(m.slice(0,4))>=1900&&Number(m.slice(0,4))<=2199;
// Two readings of ONE document only. Agreement is not proof of correctness.
export function compareOcr({original,optimized,month,sameDocument}={}){
 if(sameDocument!==true||!validMonth(month))throw Error('Dasselbe Original und Zielmonat ausdrücklich bestätigen.');
 const inputs={original,optimized};
 const hints=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,documentMonthHint(v)]));
 const parsed=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,parseDocumentText(v)]));
 const monthBlocked=Object.values(hints).some(h=>h.status==='unclear'||(h.month!==null&&h.month!==month));
 const rows=ids.map(id=>{
  const a=parsed.original.candidates.find(c=>c.id===id)??null,b=parsed.optimized.candidates.find(c=>c.id===id)??null;
  const issues=Object.entries(parsed).flatMap(([source,p])=>p.issues.filter(c=>c.id===id).map(c=>({...c,source})));
  const status=issues.length?'ambiguous':a&&b?(a.cents===b.cents&&a.negative===b.negative?'agree':'conflict'):a||b?'single':'missing';
  return {id,status,original:a,optimized:b,issues};
 });
 const counts={agree:0,conflict:0,single:0,missing:0,ambiguous:0};for(const row of rows)counts[row.status]++;
 return {month,hints,monthBlocked,rows,counts,manualReviewRequired:true};
}
// Reparse the inputs; never trust a mutable comparison report as a selection source.
export function confirmOcr(input,selections,originalChecked){
 if(originalChecked!==true)throw Error('Originalbild und jede ausgewählte Position ausdrücklich prüfen.');
 const result=compareOcr(input);
 if(result.monthBlocked)throw Error('Abrechnungsmonat widersprüchlich oder unklar.');
 if(!Array.isArray(selections)||!selections.length)throw Error('Mindestens eine Position auswählen.');
 const seen=new Set(),values={};
 for(const item of selections){
  if(!item||!ids.includes(item.id)||seen.has(item.id)||!['original','optimized'].includes(item.source))throw Error('Ungültige oder doppelte Auswahl.');
  const row=result.rows.find(r=>r.id===item.id),candidate=row[item.source];
  if(row.status==='ambiguous'||!candidate||candidate.cents!==item.cents||candidate.negative!==item.negative)throw Error('Position mehrdeutig, fehlt oder Auswahl stimmt nicht mehr.');
  seen.add(item.id);values[item.id]=candidate.cents;
 }
 return values;
}

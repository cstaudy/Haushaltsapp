import {validateHistory,validateHistoryRecord} from './history.mjs';
import {REVIEW_FIELDS} from './review.mjs';

// A repeated signed arithmetic difference, not a confirmed common cause or wage claim.
export function repeatedReview(history,year){
 if(!Number.isInteger(year)||year<1900||year>2199)throw Error('Ungültiges Jahr');
 const records=validateHistory(history).records.filter(r=>Number(r.month.slice(0,4))===year);
 const bySource=new Map();
 for(const record of records){
  const {result}=validateHistoryRecord(record);
  if(!bySource.has(record.source))bySource.set(record.source,[]);
  bySource.get(record.source).push(result);
 }
 const patterns=[];
 for(const [id,label,kind] of REVIEW_FIELDS){
  for(const [source,months] of bySource){
   const rows=months.map(m=>({month:m.month,...m.rows.find(r=>r.id===id)}));
   const comparable=rows.filter(r=>r.differenceCents!==null);
   for(const direction of ['positive','negative']){
    const matching=comparable.filter(r=>direction==='positive'?r.differenceCents>0:r.differenceCents<0);
    if(matching.length<2)continue;
    let longestStreak=0,streak=0,previous=-2;
    for(const r of matching){const n=Number(r.month.slice(5));streak=n===previous+1?streak+1:1;longestStreak=Math.max(streak,longestStreak);previous=n;}
    patterns.push({id,label,kind,source,direction,count:matching.length,comparable:comparable.length,recorded:months.length,longestStreak,months:matching.map(({month,expectedCents,reportedCents,differenceCents})=>({month,expectedCents,reportedCents,differenceCents}))});
   }
  }
 }
 patterns.sort((a,b)=>b.count-a.count||b.longestStreak-a.longestStreak||a.id.localeCompare(b.id)||a.source.localeCompare(b.source)||a.direction.localeCompare(b.direction));
 return {year,recorded:records.length,missingMonths:12-records.length,patterns};
}

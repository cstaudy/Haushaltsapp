import {validMonth} from './calendar.mjs';
import {validateHistory,validateHistoryRecord} from './history.mjs';
// Read-only triage of confirmed, archived comparisons; not a new wage calculation.
export function monthAudit(history,month){
 if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat');
 const record=validateHistory(history).records.find(r=>r.month===month);
 if(!record)return {month,status:'not-recorded',source:null,reviewCount:0,missingCount:null,matchCount:0,arithmeticReviewCount:0,arithmeticMissingCount:null,arithmeticNotConfirmed:true,netDifferenceCents:null,reviewPositions:[]};
 const {result}=validateHistoryRecord(record);
 const arithmeticReviewCount=result.checks.filter(c=>c.status==='review').length;
 const arithmeticMissingCount=result.checks.filter(c=>c.status==='missing').length;
 const arithmeticNotConfirmed=!(record.completeExpected&&record.completeReported);
 const status=result.counts.review||arithmeticReviewCount?'review':result.counts.missing||arithmeticMissingCount||arithmeticNotConfirmed?'incomplete':'compared';
 return {month,status,source:result.source,reviewCount:result.counts.review,missingCount:result.counts.missing,matchCount:result.counts.match,arithmeticReviewCount,arithmeticMissingCount,arithmeticNotConfirmed,netDifferenceCents:result.rows.find(r=>r.id==='net').differenceCents,reviewPositions:result.rows.filter(r=>r.status==='review').map(r=>({id:r.id,label:r.label,differenceCents:r.differenceCents}))};
}

import {validMonth} from './calendar.mjs';
import {validateHistory,validateHistoryRecord} from './history.mjs';
import {compareForecast} from './forecast-archive.mjs';

// Read-only dashboard: do not sum overlapping positions or infer a wage claim.
export function reviewOverview({month,history,forecasts}={}){
 if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat');
 const clean=validateHistory(history),record=clean.records.find(r=>r.month===month);
 const forecast=compareForecast(forecasts,clean,month,false);
 if(!record)return {month,status:'not-recorded',source:null,positions:[],checks:[],missingCount:null,matchCount:null,scopeIncomplete:null,forecast};
 const {result}=validateHistoryRecord(record);
 const positions=result.rows.filter(r=>r.status==='review');
 const checks=result.checks.filter(r=>r.status==='review');
 const scopeIncomplete=!record.completeExpected||!record.completeReported||result.checks.some(r=>r.status==='missing');
 const status=positions.length||checks.length?'review':result.counts.missing||scopeIncomplete?'incomplete':'compared';
 return {month,status,source:record.source,positions,checks,missingCount:result.counts.missing,matchCount:result.counts.match,scopeIncomplete,forecast};
}

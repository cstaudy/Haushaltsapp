import {validMonth} from './calendar.mjs';
import {validDate} from './worklog.mjs';
import {grossForecast} from './forecast.mjs';
import {extendedGrossForecast} from './forecast-extra.mjs';
import {overtimeReference} from './shift-detail.mjs';
import {validateHistory} from './history.mjs';

// Snapshot of a confirmed, calculated partial gross scenario, not an entitlement.
// v1 freezes the rounding and the scope; do not silently change historical semantics.
function exact(x,keys){if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))throw Error('Ungültiger Prognosedatensatz');}
function integer(x,max){if(!Number.isSafeInteger(x)||x<0||x>max)throw Error('Ungültiger Prognosewert');return x;}
function part(x){exact(x,['count','workedMinutes','nightMinMinutes','nightMaxMinutes']);const p={count:integer(x.count,44640),workedMinutes:integer(x.workedMinutes,44640),nightMinMinutes:integer(x.nightMinMinutes,44640),nightMaxMinutes:integer(x.nightMaxMinutes,44640)};if(p.nightMinMinutes>p.nightMaxMinutes||p.nightMaxMinutes>p.workedMinutes||(!p.count&&p.workedMinutes))throw Error('Unplausible Prognosezeiten');return p;}
function overtimePart(x,workedMinutes,hourlyCents){exact(x,['minutes50','minutes100']);const counts={minutes50:integer(x.minutes50,44640),minutes100:integer(x.minutes100,44640)};const result=overtimeReference({confirmed:true,workedMinutes,hourlyCents,...counts});return {counts,totalCents:result.totalCents};}
export function validateForecastRecord(x){
 exact(x,['version','month','asOf','baseCents','rateMilliEuro','actual','planned','overtime']);
 if(x.version!==1||!validMonth(x.month)||!validDate(x.asOf)||!validMonth(x.asOf.slice(0,7))||x.asOf.slice(0,7)>x.month)throw Error('Ungültiger Prognosemonat oder Stichtag');
 const baseCents=integer(x.baseCents,9999999999),rateMilliEuro=integer(x.rateMilliEuro,9999999);if(!baseCents)throw Error('Grundlohn fehlt');
 const actual=part(x.actual),planned=part(x.planned);const [year,month]=x.month.split('-').map(Number);const maxMinutes=new Date(Date.UTC(year,month,0)).getUTCDate()*1440;
 if(actual.workedMinutes+planned.workedMinutes>maxMinutes|| (x.month===x.asOf.slice(0,7)&&!actual.count)|| (x.month>x.asOf.slice(0,7)&&actual.count))throw Error('Unplausible Ist-/Planzeiten');
 let overtime=null,overtimeCents=0;
 if(x.overtime!==null){exact(x.overtime,['hourlyCents','actual','planned']);const hourlyCents=integer(x.overtime.hourlyCents,10000000);if(!hourlyCents)throw Error('Überstundenstundensatz fehlt');const a=overtimePart(x.overtime.actual,actual.workedMinutes,hourlyCents),p=overtimePart(x.overtime.planned,planned.workedMinutes,hourlyCents);overtime={hourlyCents,actual:a.counts,planned:p.counts};overtimeCents=a.totalCents+p.totalCents;}
 const amount=n=>Number((BigInt(n)*BigInt(rateMilliEuro)+300n)/600n);
 return {record:{version:1,month:x.month,asOf:x.asOf,baseCents,rateMilliEuro,actual,planned,overtime},range:{minCents:baseCents+amount(actual.nightMinMinutes+planned.nightMinMinutes)+overtimeCents,maxCents:baseCents+amount(actual.nightMaxMinutes+planned.nightMaxMinutes)+overtimeCents}};
}
export function captureForecast(input,includeOvertime=false){
 if(typeof includeOvertime!=='boolean')throw Error('Prognoseumfang ungültig');
 const r=includeOvertime?extendedGrossForecast(input):grossForecast(input),range=includeOvertime?r.extendedGross:r.scenarioGross;
 if(!range)throw Error('Nicht berechenbare Prognose kann nicht gespeichert werden.');
 const pick=p=>({count:p.count,workedMinutes:p.workedMinutes??0,nightMinMinutes:p.nightMinMinutes??0,nightMaxMinutes:p.nightMaxMinutes??0});
 const x=validateForecastRecord({version:1,month:input.month,asOf:input.asOf,baseCents:input.baseCents,rateMilliEuro:input.rateMilliEuro,actual:pick(r.work.actual),planned:pick(r.work.planned),overtime:includeOvertime?{hourlyCents:input.hourlyCents,actual:input.actualOvertime,planned:input.plannedOvertime}:null});
 if(x.range.minCents!==range.minCents||x.range.maxCents!==range.maxCents)throw Error('Prognose nicht reproduzierbar');return x.record;
}
export function validateForecastArchive(records){if(!Array.isArray(records)||records.length>600)throw Error('Ungültiges Prognosearchiv');const clean=records.map(x=>validateForecastRecord(x).record);if(new Set(clean.map(x=>x.month)).size!==clean.length)throw Error('Doppelte Prognosemonate');return clean.sort((a,b)=>a.month.localeCompare(b.month));}
export function putForecast(records,record,history,replace=false){const all=validateForecastArchive(records),r=validateForecastRecord(record).record;if(validateHistory(history).records.some(x=>x.month===r.month))throw Error('Für diesen Monat ist bereits ein Lohnvergleich archiviert. Keine nachträgliche Prognose speichern.');if(all.some(x=>x.month===r.month)&&replace!==true)throw Error('Ersetzen ausdrücklich bestätigen');return validateForecastArchive([...all.filter(x=>x.month!==r.month),r]);}
export function removeForecast(records,month){if(!validMonth(month))throw Error('Ungültiger Monat');return validateForecastArchive(records).filter(x=>x.month!==month);}
// Even running gross can contain other compensation. Never claim underpayment.
export function compareForecast(records,history,month,comparable=false){if(!validMonth(month))throw Error('Ungültiger Monat');const r=validateForecastArchive(records).find(x=>x.month===month),h=validateHistory(history).records.find(x=>x.month===month);if(!r)return {status:'no-forecast',range:null,actualCents:null,differenceCents:null};const {range}=validateForecastRecord(r),actualCents=h?.reported.gross??null;const result={range,actualCents,differenceCents:null};if(actualCents===null)return {...result,status:'no-actual'};if(comparable!==true)return {...result,status:'unconfirmed'};if(actualCents<range.minCents)return {...result,status:'below',differenceCents:actualCents-range.minCents};if(actualCents>range.maxCents)return {...result,status:'above',differenceCents:actualCents-range.maxCents};return {...result,status:'within',differenceCents:0};}

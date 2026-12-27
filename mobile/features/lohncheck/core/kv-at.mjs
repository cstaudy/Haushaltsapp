import {validMonth} from './calendar.mjs';
import {validDate} from './worklog.mjs';
// Versioned reference data, not a determination of contractual entitlement.
const wageSource='https://www.wko.at/kollektivvertrag/lohnordnung-metallgewerbe-arbeiter-2026';
const contractSource='https://www.wko.at/kollektivvertrag/kollektivvertrag-eisen-metallverarbeitenden-gewerbe-2026';
export const KV_METAL_2026=Object.freeze({id:'at-metallgewerbe-arbeiter-2026-r1',name:'Eisen- und metallverarbeitendes Gewerbe – Arbeiter:innen',from:'2026-01',to:'2026-12',status:'quellenabgleich-fachabnahme-offen',wageSource,contractSource,checkedOn:'2026-12-06',groups:Object.freeze({T:416028,'1':380883,'2':339752,'3':294885,'4':275939,'5':262728,'6':257194,'7':257194}),ratesMilliEuro:Object.freeze({night:3348,second:1065,third:3348})});
// Historical standard rates; valid only for the published calendar year.
export const KV_METAL_2025=Object.freeze({...KV_METAL_2026,id:'at-metallgewerbe-arbeiter-2025-r1',from:'2025-01',to:'2025-12',wageSource:'https://www.wko.at/kollektivvertrag/lohnordnung-metallgewerbe-arbeiter-2025',contractSource:'https://www.wko.at/kollektivvertrag/kollektivvertrag-eisen-metallverarbeitenden-gewerbe-2025',checkedOn:'2026-12-07',groups:Object.freeze({T:407072,'1':372684,'2':332438,'3':288537,'4':269999,'5':257072,'6':251658,'7':251658}),ratesMilliEuro:Object.freeze({night:3131,second:1042,third:3131})});
// 2027 values are explicitly published, not extrapolated from 2026.
export const KV_METAL_2027=Object.freeze({...KV_METAL_2026,id:'at-metallgewerbe-arbeiter-2027-r1',from:'2027-01',to:'2027-12',wageSource:'https://www.wko.at/kollektivvertrag/lohnordnung-metallgewerbe-arbeiter-2027',groups:Object.freeze({T:424349,'1':388501,'2':346547,'3':300783,'4':281458,'5':267983,'6':262338,'7':262338}),ratesMilliEuro:Object.freeze({night:3566,second:1086,third:3566})});
const industryWages='https://www.wko.at/kollektivvertrag/lohnordnung-metalltechnische-industrie-arbeiter-2025-2026';
const industryContract='https://www.wko.at/kollektivvertrag/kollektivvertrag-metalltechnische-industrie-arbeiter-2025';
const industryRatesSource='https://kvinfo.at/kvinfo-releases/20261123-174410-7d6301d2/kvinfo.php?kv=SI-2123_de';
// Published standard table cells in cents. No inferred advancement or special reductions.
const industryTables=[{
 A:[256880,260844,264808],B:[256880,260873,264866,266862,268858,270854],C:[269859,274124,278389,280523,282657,284791],D:[294789,300151,305513,308196,310879,313562],E:[339621,345806,351991,355081,358171,361261],F:[380293,389331,398369,402889,407409,411929],G:[435445,449258,463071,469978,476885,483792],H:[476721,491843,506965,514523,522081,529639],I:[580436,598846,617256,626460,635664,644868],J:[637264,657497,677730,687845,697960,708075],K:[842477,869226,882598,895970,909342]
},{
 A:[262274,266238,270202],B:[262274,266267,270260,272256,274252,276248],C:[275526,279791,284056,286190,288324,290458],D:[300980,306342,311704,314387,317070,319753],E:[346753,352938,359123,362213,365303,368393],F:[388279,397317,406355,410875,415395,419915],G:[444589,458402,472215,479122,486029,492936],H:[486732,501854,516976,524534,532092,539650],I:[592625,611035,629445,638649,647853,657057],J:[650647,670880,691113,701228,711343,721458],K:[860169,886918,900290,913662,927034]
}];
const stageYears=[0,2,4,6,9,12];
function industryRule(index,from,to,rates){const groups={},groupNames={};for(const [group,values] of Object.entries(industryTables[index]))values.forEach((value,i)=>{const key=group+'-'+stageYears[i];groups[key]=value;groupNames[key]=group+' · '+(i===0?'Grundstufe':'nach '+stageYears[i]+' BG-Jahren');});return Object.freeze({id:'at-metallindustrie-arbeiter-'+from+'-r1',name:'Metalltechnische Industrie – Arbeiter:innen',from,to,status:'quellenabgleich-fachabnahme-offen',wageSource:industryWages,contractSource:industryContract,ratesSource:industryRatesSource,checkedOn:'2026-12-06',groups:Object.freeze(groups),groupNames:Object.freeze(groupNames),ratesMilliEuro:Object.freeze(rates)});}
export const KV_INDUSTRY_2025=industryRule(0,'2025-11','2026-10',{night:3508,second:1063,third:3508});
// Deliberately limited to already reviewed calendar year; do not extend silently into 2027.
export const KV_INDUSTRY_2026=industryRule(1,'2026-11','2026-12',{night:3754,second:1085,third:3754});
// NE standard table cells match the two FMTI tables, independently checked against the NE wage order.
// Keep distinct rule IDs and sources even where the amounts agree; no automatic contract substitution.
const neWages='https://www.wko.at/kollektivvertrag/lohnordnung-ne-metallindustrie-arbeiter-2025-2026';
const neContract='https://www.wko.at/ktn/kollektivvertrag/kollektivvertrag-ne-metallindustrie-arbeiter-2025.pdf';
function neRule(rule){return Object.freeze({...rule,id:'at-ne-metallindustrie-arbeiter-'+rule.from+'-r1',name:'Nichteisen-Metallindustrie – Arbeiter:innen',wageSource:neWages,contractSource:neContract,ratesSource:neContract+'#page=113',groups:Object.freeze({...rule.groups}),groupNames:Object.freeze({...rule.groupNames}),ratesMilliEuro:Object.freeze({...rule.ratesMilliEuro})});}
export const KV_NE_2025=neRule(KV_INDUSTRY_2025);
export const KV_NE_2026=neRule(KV_INDUSTRY_2026);
export const KV_CATALOG=Object.freeze([KV_METAL_2025,KV_METAL_2026,KV_METAL_2027,KV_INDUSTRY_2025,KV_INDUSTRY_2026,KV_NE_2025,KV_NE_2026]);
export function kvChoicesForMonth(month){if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat');return KV_CATALOG.filter(r=>r.from<=month&&month<=r.to);}

export const KV_GROUP_NAMES=Object.freeze({T:'Techniker',1:'Spitzenfacharbeiter',2:'Qualifizierter Facharbeiter',3:'Facharbeiter',4:'Besonders qualifizierter Arbeitnehmer',5:'Qualifizierter Arbeitnehmer',6:'Arbeitnehmer mit Zweckausbildung',7:'Arbeitnehmer ohne Zweckausbildung'});
export function kvGroupNames(rule){return rule.groupNames??KV_GROUP_NAMES;}
export const KV_POSITIONS=Object.freeze([['night','Nachtarbeit (22–6 Uhr, keine Überstunden)'],['second','Zweite Schicht (ohne Nachtarbeitszulage)'],['third','Dritte Schicht (ohne Nachtarbeitszulage)']].map(Object.freeze));
function kvInteger(n,max,label){if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Ungültig: '+label);return n;}
function kvNullable(n,max,label){return n===null?null:kvInteger(n,max,label);}
export function kvForMonth(id,month){if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat');const rule=kvChoicesForMonth(month).find(x=>x.id===id);if(!rule)throw Error('Kein hinterlegtes Regelwerk für diesen Vertrag und Monat.');return rule;}
// Milli-euro/hour x minutes / 600 = cents. Round each individual position once, half up.
export function kvAllowanceCents(minutes,rate){kvInteger(minutes,44640,'Minuten');kvInteger(rate,10000000,'Tausendstel-Euro je Stunde');return Number((BigInt(minutes)*BigInt(rate)+300n)/600n);}
function kvRow(id,label,reference,reported){return {id,label,referenceCents:reference,reportedCents:reported,differenceCents:reference===null||reported===null?null:reference-reported,status:reference===null||reported===null?'unknown':reported<reference?'below': 'at-or-above'};}
export function kvCompare(input){
 if(!input||typeof input!=='object')throw Error('Eingaben fehlen');const rule=kvForMonth(input.ruleId,input.month);
 if(input.confirmed!==true)throw Error('Vertrag, Geltungsbereich und Voraussetzungen ausdrücklich bestätigen.');
 if(input.standardFullMonth!==true)throw Error('Nur voller Monat in Vollzeit ohne Sonderfälle.');
 if(!Object.hasOwn(rule.groups,input.group))throw Error('Lohngruppe auswählen.');
 const total=kvNullable(input.eligibleWorkMinutes,44640,'Bestätigte Arbeitsminuten');
 if(!input.minutes||!input.reported)throw Error('Positionen fehlen');
 const minutes={},reported={};for(const [id] of KV_POSITIONS){minutes[id]=kvNullable(input.minutes[id],44640,id);reported[id]=kvNullable(input.reported[id],9999999999,id);}
 // Do not guess missing categories or assume that a scheduled shift qualifies for an allowance.
 const knownSum=Object.values(minutes).reduce((s,n)=>s+(n??0),0);
 if(knownSum>0&&total===null)throw Error('Für Zulagenstunden bestätigte Arbeitsminuten angeben.');
 if(total!==null&&knownSum>total)throw Error('Zulagenminuten dürfen sich nicht überschneiden oder die Arbeitszeit übersteigen.');
 if(knownSum>0&&input.disjointConfirmed!==true)throw Error('Überschneidungsfreie, zulagenberechtigte Minuten bestätigen.');
 const rows=[kvRow('base','Monatlicher Mindestgrundlohn',rule.groups[input.group],kvNullable(input.reported.base,9999999999,'Grundlohn'))];
 for(const [id,label] of KV_POSITIONS)rows.push(kvRow(id,label,minutes[id]===null?null:kvAllowanceCents(minutes[id],rule.ratesMilliEuro[id]),reported[id]));
 return {ruleId:rule.id,month:input.month,group:input.group,eligibleWorkMinutes:total,minutes,rows,wageSource:rule.wageSource,contractSource:rule.contractSource,ratesSource:rule.ratesSource??null,status:rule.status};
}
// An explicitly supplied date is a personal planning aid, not a calculated legal deadline.
export function kvDeadlineHint(deadline,asOf){if(!validDate(deadline)||!validDate(asOf))throw Error('Datum im Format JJJJ-MM-TT eingeben.');const days=(Date.parse(deadline+'T00:00:00Z')-Date.parse(asOf+'T00:00:00Z'))/86400000;return {deadline,asOf,days,status:days<0?'past':days===0?'today':days<=14?'soon':'future'};}
const kvMoney=n=>n===null?'unbekannt':(n/100).toFixed(2).replace('.',',')+' EUR';
export function kvReport(result){return ['LohnCheck – KV-Referenzvergleich (Testprototyp)',`Monat: ${result.month} | Regelversion: ${result.ruleId} | Gruppe: ${result.group}`,'Voller Monat in Vollzeit und Anwendbarkeit vom Nutzer bestätigt; positive Zulagenminuten nur nach Bestätigung überschneidungsfreier Zuordnung.','Kein Nachweis eines Anspruchs; keine vollständige Lohnabrechnung oder Rechtsprüfung.',...result.rows.map(r=>`${r.label}: Referenz ${kvMoney(r.referenceCents)} | Ist ${kvMoney(r.reportedCents)} | Differenz ${kvMoney(r.differenceCents)} | ${r.status==='unknown'?'nicht prüfbar':r.status==='below'?'unter Referenz – prüfen':'mindestens Referenz'}`),'Keine Addition der Abweichungen. Keine Überstunden-, Netto- oder Fristenberechnung.','Fachabnahme offen. Quellen:',result.wageSource,result.contractSource,...(result.ratesSource?[result.ratesSource]:[])].join('\n');}

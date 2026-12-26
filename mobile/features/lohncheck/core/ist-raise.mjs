import {KV_METAL_2025,KV_METAL_2026,KV_METAL_2027,KV_INDUSTRY_2025,KV_INDUSTRY_2026,kvGroupNames,KV_GROUP_NAMES} from './kv-at.mjs';
// Confirmed standard full-time time-wage transitions only.
const previous2025=KV_METAL_2025.groups;
export const IST_RAISE_RULES=Object.freeze([
 Object.freeze({id:'at-metallgewerbe-ist-2026-r1',name:'Metallgewerbe',month:'2026-01',oldMonth:'2025-12',oldGroups:previous2025,newGroups:KV_METAL_2026.groups,rateBasisPoints:180,capCents:8500,oldSource:'https://www.wko.at/kollektivvertrag/lohnordnung-metallgewerbe-arbeiter-2025',newSource:KV_METAL_2026.wageSource,contractSource:KV_METAL_2026.contractSource}),
 Object.freeze({id:'at-metallgewerbe-ist-2027-r1',name:'Metallgewerbe',month:'2027-01',oldMonth:'2026-12',oldGroups:KV_METAL_2026.groups,newGroups:KV_METAL_2027.groups,rateBasisPoints:180,capCents:null,oldSource:KV_METAL_2026.wageSource,newSource:KV_METAL_2027.wageSource,contractSource:KV_METAL_2027.contractSource}),
 Object.freeze({id:'at-metallindustrie-ist-2026-11-r1',name:'Metalltechnische Industrie',month:'2026-11',oldMonth:'2026-10',oldGroups:KV_INDUSTRY_2025.groups,newGroups:KV_INDUSTRY_2026.groups,groupNames:kvGroupNames(KV_INDUSTRY_2026),rateBasisPoints:190,capCents:null,allTimeWages:true,oldSource:KV_INDUSTRY_2025.wageSource,newSource:KV_INDUSTRY_2026.wageSource,contractSource:'https://www.wko.at/oe/kollektivvertrag/kollektivvertrag-metalltechnischeindustrie-arbeiter-2025.pdf#page=154'})
]);
function raiseAmount(n,label,nullable=false){if(nullable&&n===null)return null;if(!Number.isSafeInteger(n)||n<0||n>9999999999)throw Error('Ungültig: '+label);return n;}
export function istRaiseGroupNames(rule){return rule.groupNames??KV_GROUP_NAMES;}
export function istRaiseReference(input){
 if(!input||typeof input!=='object')throw Error('Eingaben fehlen.');
 const rule=IST_RAISE_RULES.find(r=>r.id===input.ruleId&&r.month===input.month);
 if(!rule)throw Error('Nur Jänner 2026/2027 im Metallgewerbe oder November 2026 in der metalltechnischen Industrie unterstützt.');
 if(input.confirmed!==true)throw Error('Vertrag und Standardfall ausdrücklich bestätigen.');
 if(typeof input.group!=='string'||!Object.hasOwn(rule.oldGroups,input.group))throw Error('Unveränderte Lohngruppe auswählen.');
 const old=raiseAmount(input.oldCents,'bisheriger Monatsgrundlohn'),reported=raiseAmount(input.reportedCents,'neuer Monatsgrundlohn',true);
 const oldMinimum=rule.oldGroups[input.group],newMinimum=rule.newGroups[input.group];
 if(old<oldMinimum)throw Error('Bisheriger Grundlohn liegt unter der alten Mindestlohnreferenz. Gesonderte Prüfung erforderlich.');
 const percentageIncrease=(rule.allTimeWages||old>oldMinimum)?Number((BigInt(old)*BigInt(rule.rateBasisPoints)+5000n)/10000n):0;
 const istIncrease=rule.capCents===null?percentageIncrease:Math.min(percentageIncrease,rule.capCents);
 const minimumTopUp=Math.max(0,newMinimum-old-istIncrease),reference=old+istIncrease+minimumTopUp;
 return {name:rule.name,ruleId:rule.id,month:rule.month,oldMonth:rule.oldMonth,group:input.group,oldCents:old,oldMinimumCents:oldMinimum,newMinimumCents:newMinimum,percentageIncreaseCents:percentageIncrease,istIncreaseCents:istIncrease,minimumTopUpCents:minimumTopUp,referenceCents:reference,reportedCents:reported,differenceCents:reported===null?null:reference-reported,status:reported===null?'unknown':reported<reference?'below':'at-or-above',capCents:rule.capCents,oldSource:rule.oldSource,newSource:rule.newSource,contractSource:rule.contractSource};
}
const raiseMoney=n=>n===null?'unbekannt':(n/100).toFixed(2).replace('.',',')+' EUR';
export function istRaiseReport(r){return ['LohnCheck – IST-Lohn-Referenz (Testprototyp)',`${r.oldMonth} → ${r.month} | ${r.name} | ${r.ruleId} | Gruppe ${r.group}`,'Bestätigter Standardfall: Zeitlohn, Vollzeit, voller Monat, Beschäftigung über den Stichtag, gleicher Vertrag und gleiche Einstufung, keine Sondervereinbarung.',`Alter Mindestlohn: ${raiseMoney(r.oldMinimumCents)}`,`Alter Grundlohn: ${raiseMoney(r.oldCents)}`,`IST-Erhöhung vor Deckel: ${raiseMoney(r.percentageIncreaseCents)}`,`IST-Erhöhung nach Deckel: ${raiseMoney(r.istIncreaseCents)} (Deckel: ${r.capCents===null?'keiner':raiseMoney(r.capCents)})`,`Neuer Mindestlohn: ${raiseMoney(r.newMinimumCents)}`,`Zusätzliche Mindestlohnanhebung: ${raiseMoney(r.minimumTopUpCents)}`,`Neuer Grundlohn-Referenzwert: ${raiseMoney(r.referenceCents)}`,`Abgerechneter Grundlohn: ${raiseMoney(r.reportedCents)}`,`Differenz Referenz minus Ist: ${raiseMoney(r.differenceCents)} – ${r.status==='unknown'?'nicht prüfbar':r.status==='below'?'prüfen':'mindestens Referenz'}`,'Keine bestätigte Lohnforderung. Keine Addition mit Mindestlohnprüfung. Nur jeweiliger Stichtagsmonat, keine Freizeitoption, Teilzeit, Akkord, Prämien, Sondervereinbarungen, Vorrückung oder späteren Änderungen. Fachabnahme offen.',r.oldSource,r.newSource,r.contractSource].join('\n');}

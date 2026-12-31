import {validMonth} from './calendar.mjs';
import {KV_CATALOG,KV_METAL_2025,KV_METAL_2026,KV_METAL_2027,KV_INDUSTRY_2025,KV_INDUSTRY_2026,KV_NE_2025,KV_NE_2026,kvGroupNames} from './kv-at.mjs';
// Stable family identifiers are explicitly mapped, never inferred from identical rates.
export const KV_FAMILIES=Object.freeze([
 Object.freeze({id:'metallgewerbe',name:KV_METAL_2026.name,rules:Object.freeze([KV_METAL_2025.id,KV_METAL_2026.id,KV_METAL_2027.id])}),
 Object.freeze({id:'metallindustrie',name:KV_INDUSTRY_2025.name,rules:Object.freeze([KV_INDUSTRY_2025.id,KV_INDUSTRY_2026.id])}),
 Object.freeze({id:'ne-metallindustrie',name:KV_NE_2025.name,rules:Object.freeze([KV_NE_2025.id,KV_NE_2026.id])})
]);
function familyOf(id){return KV_FAMILIES.find(f=>f.id===id);}
function rulesOf(f){return KV_CATALOG.filter(r=>f.rules.includes(r.id));}
export function kvProfileGroups(family){const f=familyOf(family);if(!f)throw Error('Unbekannter Kollektivvertrag');return Object.fromEntries(rulesOf(f).flatMap(r=>Object.entries(kvGroupNames(r))));}
export function validateKvProfiles(records){
 if(!Array.isArray(records)||records.length>600)throw Error('Ungültige KV-Profile');
 const clean=records.map(r=>{
  const keys=['from','to','family','group'];
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==keys.length||keys.some(k=>!Object.hasOwn(r,k))||!validMonth(r.from)||!validMonth(r.to)||r.from>r.to||typeof r.family!=='string'||typeof r.group!=='string'||!familyOf(r.family)||!Object.hasOwn(kvProfileGroups(r.family),r.group))throw Error('Ungültiger KV-Profilzeitraum, Vertrag oder Gruppe');
  return {from:r.from,to:r.to,family:r.family,group:r.group};
 }).sort((a,b)=>a.from.localeCompare(b.from));
 if(clean.some((r,i)=>i>0&&clean[i-1].to>=r.from))throw Error('KV-Profilzeiträume überschneiden sich');return clean;
}
export function putKvProfile(records,record,confirmed=false){if(confirmed!==true)throw Error('Vertrag, Gruppe, Vorrückungsstufe und Zeitraum bestätigen');return validateKvProfiles([...validateKvProfiles(records),record]);}
export function removeKvProfile(records,from){if(!validMonth(from))throw Error('Ungültiger Monat');return validateKvProfiles(records).filter(r=>r.from!==from);}
export function resolveKvProfile(records,month){
 if(!validMonth(month))throw Error('Ungültiger Monat');
 const profile=validateKvProfiles(records).find(r=>r.from<=month&&month<=r.to)??null;
 if(!profile)return {status:'no-profile',profile:null,reference:null};
 const rules=rulesOf(familyOf(profile.family)).filter(r=>r.from<=month&&month<=r.to);
 if(rules.length!==1)return {status:'no-rule',profile,reference:null};
 const rule=rules[0];if(!Object.hasOwn(rule.groups,profile.group))return {status:'no-group',profile,reference:null};
 return {status:'reference',profile,reference:{ruleId:rule.id,name:rule.name,group:profile.group,groupLabel:kvGroupNames(rule)[profile.group],minimumCents:rule.groups[profile.group],ratesMilliEuro:{...rule.ratesMilliEuro},from:rule.from,to:rule.to,wageSource:rule.wageSource,contractSource:rule.contractSource,ratesSource:rule.ratesSource??null,status:rule.status}};
}
// Show actual covered periods, never imply that the entire contract is implemented.
export function kvCoverage(month){
 if(!validMonth(month))throw Error('Ungültiger Monat');
 return KV_FAMILIES.map(f=>({id:f.id,name:f.name,periods:rulesOf(f).map(r=>({id:r.id,from:r.from,to:r.to,checkedOn:r.checkedOn,wageSource:r.wageSource})),available:rulesOf(f).some(r=>r.from<=month&&month<=r.to)}));
}

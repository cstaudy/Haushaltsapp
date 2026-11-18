/* Privacy-first household projection. No storage, network, or implicit sharing. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HouseholdSharing=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function projectSharedContracts(contracts,ownerId){
 if(!Array.isArray(contracts)||typeof ownerId!=='string'||!ownerId.trim())throw Error('Private Vertragsliste und Eigentümer erforderlich');
 const shared=[],issues=[],seen=new Set(),counts=new Map();
 const normalizedOwner=ownerId.trim();
 // Mehrfach verwendete IDs vollständig ausschließen, unabhängig von der Reihenfolge.
 contracts.forEach(contract=>{
  // Auch nicht freigegebene Verträge zählen: sonst wäre die Herkunft
  // einer freigegebenen ID bei einer privaten Dublette nicht eindeutig.
  if(!contract)return;
  const id=typeof contract.id==='string'||Number.isSafeInteger(contract.id)?String(contract.id).trim():'';
  if(id)counts.set(id,(counts.get(id)||0)+1);
 });
 contracts.forEach((contract,index)=>{
  if(!contract||contract.shareWithHousehold!==true)return;
  // Nur explizite, nichtleere Kennungen akzeptieren; keine Objekte oder
  // implizit umgewandelten privaten Metadaten als Haushaltsreferenz verwenden.
  const id=typeof contract.id==='string'||Number.isSafeInteger(contract.id)?String(contract.id).trim():'';
  const cents=contract.monthlyCents;
  const householdCents=contract.householdCents;
  const start=contract.effectiveMonth;
  if(!id||seen.has(id)||counts.get(id)>1){issues.push({index,reason:'Vertrags-ID fehlt oder ist doppelt'});return;}
  seen.add(id);
  if(!Number.isSafeInteger(cents)||cents<0||!Number.isSafeInteger(householdCents)||householdCents<0||householdCents>cents){
   issues.push({index,reason:'Monatsbetrag oder Haushaltsanteil ungültig'});return;
  }
  if(typeof start!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(start)){
   issues.push({index,reason:'Gültigkeitsmonat fehlt oder ist ungültig'});return;
  }
  // Private metadata and bank transactions must never be copied into the household.
  shared.push({sourceOwnerId:normalizedOwner,sourceContractId:id,effectiveMonth:start,monthlyCents:householdCents});
 });
 return {shared,issues,readOnly:true};
}
return {projectSharedContracts};
});

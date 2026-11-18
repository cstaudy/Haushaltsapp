'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {projectSharedContracts}=require('../public-demo/household-sharing.js');
test('Private Verträge bleiben ohne explizite Freigabe unsichtbar',()=>{
 const r=projectSharedContracts([{id:'privat',monthlyCents:4500,householdCents:4500,effectiveMonth:'2026-11',description:'Geheime Zahlung'}],'max');
 assert.deepEqual(r.shared,[]);assert.equal(r.readOnly,true);
});
test('Freigegebener Anteil erscheint ohne private Metadaten',()=>{
 const r=projectSharedContracts([{id:'internet',shareWithHousehold:true,monthlyCents:6000,householdCents:3000,effectiveMonth:'2026-12',description:'Privater Vertrag',iban:'AT123'}],'max');
 assert.deepEqual(r.shared,[{sourceOwnerId:'max',sourceContractId:'internet',effectiveMonth:'2026-12',monthlyCents:3000}]);
 assert.doesNotMatch(JSON.stringify(r.shared),/Privater Vertrag|AT123/);
});
test('Vertragsänderung aktualisiert abgeleitete Haushaltsansicht ohne Kopie',()=>{
 const contracts=[{id:'internet',shareWithHousehold:true,monthlyCents:5000,householdCents:5000,effectiveMonth:'2026-11'}];
 const before=projectSharedContracts(contracts,'max');
 contracts[0]={...contracts[0],monthlyCents:6000,householdCents:6000,effectiveMonth:'2026-12'};
 const after=projectSharedContracts(contracts,'max');
 assert.equal(before.shared[0].monthlyCents,5000);assert.equal(after.shared[0].monthlyCents,6000);
 assert.equal(after.shared.length,1);
});
test('Ungültige Anteile und doppelte Vertrags-IDs werden nicht summiert',()=>{
 const r=projectSharedContracts([{id:'a',shareWithHousehold:true,monthlyCents:1000,householdCents:1200,effectiveMonth:'2026-11'},{id:'a',shareWithHousehold:true,monthlyCents:1000,householdCents:1000,effectiveMonth:'2026-11'}],'laura');
 assert.equal(r.shared.length,0);assert.equal(r.issues.length,2);
});

test('Objekt-IDs dürfen nicht als private Vertragsreferenz geteilt werden',()=>{
 const r=projectSharedContracts([{id:{secret:'private'},shareWithHousehold:true,monthlyCents:1000,householdCents:500,effectiveMonth:'2026-11'}],'person-a');
 assert.equal(r.shared.length,0);
 assert.equal(r.issues.length,1);
 assert.doesNotMatch(JSON.stringify(r),/private/);
});
test('Eigentümer-ID wird ohne Leerzeichen als Haushaltsreferenz geführt',()=>{
 const r=projectSharedContracts([{id:'internet',shareWithHousehold:true,monthlyCents:1000,householdCents:500,effectiveMonth:'2026-11'}],' person-a ');
 assert.equal(r.shared[0].sourceOwnerId,'person-a');
});

test('Zwei gültige Verträge mit derselben ID werden beide ausgeschlossen',()=>{
 const r=projectSharedContracts([
  {id:'gleich',shareWithHousehold:true,monthlyCents:1000,householdCents:500,effectiveMonth:'2026-11'},
  {id:'gleich',shareWithHousehold:true,monthlyCents:2000,householdCents:800,effectiveMonth:'2026-11'}
 ],'person-a');
 assert.equal(r.shared.length,0);
 assert.equal(r.issues.length,2);
});

test('Private Dublette blockiert Freigabe derselben Vertrags-ID',()=>{
 const privatePlan={id:'doppelt',monthlyCents:9000,householdCents:9000,effectiveMonth:'2026-11',description:'Privat'};
 const sharedPlan={id:'doppelt',shareWithHousehold:true,monthlyCents:1000,householdCents:500,effectiveMonth:'2026-11'};
 for(const contracts of [[privatePlan,sharedPlan],[sharedPlan,privatePlan]]){
  const r=projectSharedContracts(contracts,'person-a');
  assert.deepEqual(r.shared,[]);
  assert.equal(r.issues.length,1);
 }
});
test('Eindeutige Freigabe neben anderem privaten Vertrag bleibt sichtbar',()=>{
 const r=projectSharedContracts([
  {id:'privat',monthlyCents:1000},
  {id:'freigabe',shareWithHousehold:true,monthlyCents:2000,householdCents:700,effectiveMonth:'2026-11'}
 ],'person-a');
 assert.deepEqual(r.shared.map(x=>x.sourceContractId),['freigabe']);
 assert.equal(r.issues.length,0);
});

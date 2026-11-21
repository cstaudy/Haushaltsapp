import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const app=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../App.js'),'utf8');
const start=app.indexOf('async function refresh(){');
const end=app.indexOf('useEffect(()=>{if(ready)refresh()',start);
const refresh=app.slice(start,end);
const guarded=['Report','Comparison','Detail','Accounts','Costs','Loans','SavingsGoals','SavingsHistory','StoredDocuments','ReceiptExpenses','BookingJournal','AccountBookingLinks','AccountTransfers','BalanceAdjustments','JointPlan','MyJointAmount','PartnerJointAmount','ModuleChoices'];
test('refresh uses a generation-checked setter for every household data surface',()=>{
 assert.ok(start>=0&&end>start);
 assert.match(refresh,/const reportGeneration=\+\+reportGenerationRef\.current/);
 assert.match(refresh,/const updateIfCurrent=\(setter,value\)=>\{if\(reportGeneration===reportGenerationRef\.current\)setter\(value\)\}/);
 for(const name of guarded){
  assert.match(refresh,new RegExp('updateIfCurrent\\(set'+name+'\\,'));
  assert.doesNotMatch(refresh,new RegExp('(?<!updateIfCurrent\\()set'+name+'\\('));
 }
});
test('household switching invalidates pending refresh before changing selection',()=>{
 assert.match(app,/reportGenerationRef\.current\+\+;\s*setReport\(null\);\s*setHousehold\(next\)/);
});
test('old failed requests cannot show a misleading alert',()=>{
 assert.match(refresh,/catch\(e\)\{if\(reportGeneration===reportGenerationRef\.current\)Alert\.alert\('Auswertung',e\.message\)\}/);
});

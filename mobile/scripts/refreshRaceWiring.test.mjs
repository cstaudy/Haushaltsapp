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
 assert.match(app,/reportGenerationRef\.current\+\+;[\s\S]*?setReport\(null\);[\s\S]*?setHousehold\(next\)/);
});
test('old failed requests cannot show a misleading alert',()=>{
 assert.match(refresh,/catch\(e\)\{if\(reportGeneration===reportGenerationRef\.current\)Alert\.alert\('Auswertung',e\.message\)\}/);
});

test('household switch clears prior financial surfaces before selecting the next household',()=>{
 const start=app.indexOf('function changeHousehold(next)');
 const end=app.indexOf('function navigate(next)',start);
 const change=app.slice(start,end);
 const reset={Report:'null',Comparison:'null',Detail:"'standard'",Accounts:'[]',Costs:'[]',Loans:'[]',SavingsGoals:'[]',SavingsHistory:'[]',StoredDocuments:'[]',ReceiptExpenses:'[]',BookingJournal:'[]',AccountBookingLinks:'[]',AccountTransfers:'[]',BalanceAdjustments:'[]',JointPlan:'null',MyJointAmount:"''",PartnerJointAmount:"''",ModuleChoices:'{}',VoiceQueryMetric:'null',SharedDraft:'null',DocumentPreview:'null'};
 assert.ok(start>=0&&end>start);
 for(const [name,value] of Object.entries(reset)){
  const statement='set'+name+'('+value+');';
  assert.ok(change.includes(statement),'missing reset: '+statement);
  assert.ok(change.indexOf(statement)<change.indexOf('setHousehold(next)'),'reset must precede switch: '+statement);
 }
});

test('household switch discards selected IDs, unfinished drafts and opens neutral overview',()=>{
 const start=app.indexOf('function changeHousehold(next)');
 const end=app.indexOf('function navigate(next)',start);
 const change=app.slice(start,end);
 const reset=["resetEntryOperation();","resetTransferOperation();","setEntryAccount('none');","setEntryReceipt(null);","setMerchant(null);","setSearch('');","setAmount('');","setDescription('');","setEntryDate(date());","setTransferFrom('none');","setTransferTo('none');","setTransferAmount('');","setTransferNote('');","setSavingsSelected(null);","setSavingsSource('manual');","setSavingsDeposit('');","setDocumentEntry('none');","setPickedDocument(null);","setEditingAccount(null);","setEditingCost(null);","setEditingLoan(null);","setPage('overview');"];
 assert.ok(start>=0&&end>start);
 for(const statement of reset){
  assert.ok(change.includes(statement),'missing reset: '+statement);
  assert.ok(change.indexOf(statement)<change.indexOf('setHousehold(next)'),'reset after household switch: '+statement);
 }
});

test('household switch is blocked during an active booking or transfer write',()=>{
 const start=app.indexOf('function changeHousehold(next)');
 const end=app.indexOf('function navigate(next)',start);
 const change=app.slice(start,end);
 assert.match(change,/if\(next===household\)return/);
 assert.match(change,/if\(entrySavingRef\.current\|\|transferSavingRef\.current\|\|documentImportBusyRef\.current\|\|otherFinancialWritesRef\.current>0\)\{/);
 assert.match(change,/Ein Finanzvorgang wird noch gespeichert/);
 assert.ok(change.indexOf('if(entrySavingRef.current||transferSavingRef.current||documentImportBusyRef.current||otherFinancialWritesRef.current>0)')<change.indexOf('resetEntryOperation()'));
 assert.ok(change.indexOf('if(entrySavingRef.current||transferSavingRef.current||documentImportBusyRef.current||otherFinancialWritesRef.current>0)')<change.indexOf('setHousehold(next)'));
});

test('additional account, cost, budget and savings writes block household switching',()=>{
 assert.match(app,/const otherFinancialWritesRef=useRef\(0\)/);
 for(const name of ['saveBudget','saveAccount','saveCost','saveSavingsGoal','saveSavingsDeposit']){
  const start=app.indexOf('async function '+name+'()');
  const next=app.indexOf('\n',start);
  const body=app.slice(start,next);
  assert.ok(start>=0&&next>start,name+' missing');
  assert.match(body,/otherFinancialWritesRef\.current\+\+;try\{/);
  assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
 }
});

test('loan and joint planning writes and document imports block household switching',()=>{
 const start=app.indexOf('function changeHousehold(next)');
 const end=app.indexOf('function navigate(next)',start);
 const change=app.slice(start,end);
 assert.match(change,/documentImportBusyRef\.current/);
 for(const name of ['saveLoan','saveJointAmounts','saveJointCategory']){
  const start=app.indexOf('async function '+name+'()');
  const end=app.indexOf('\n',start);
  const body=app.slice(start,end);
  assert.ok(start>=0&&end>start,name+' missing');
  assert.match(body,/otherFinancialWritesRef\.current\+\+;try\{/);
  assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
 }
 assert.match(app,/async function importDocument\(\)\{[\s\S]*?documentImportBusyRef\.current=true/);
 assert.match(app,/finally\{documentImportBusyRef\.current=false\}/);
});

test('confirmed financial reversals hold household switch lock until refresh finishes',()=>{
 const callbacks=['confirmVoidBooking','confirmReverseTransfer','confirmSavingsReversal'];
 for(const name of callbacks){
  const start=app.indexOf('function '+name+'(');
  const end=app.indexOf('\n',start);
  const body=app.slice(start,end);
  assert.ok(start>=0&&end>start,name+' missing');
  assert.match(body,/onPress:async\(\)=>\{if\(reportGenerationRef\.current!==selectionGeneration\)\{[\s\S]*?\}otherFinancialWritesRef\.current\+\+;try\{/);
  assert.match(body,/await refresh\(\)/);
  assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
 }
 assert.match(app,/if\(entrySavingRef\.current\|\|transferSavingRef\.current\|\|documentImportBusyRef\.current\|\|otherFinancialWritesRef\.current>0\)/);
});

test('reversal confirmations opened before household change cannot act on a new household',()=>{
 for(const name of ['confirmVoidBooking','confirmReverseTransfer','confirmSavingsReversal']){
  const start=app.indexOf('function '+name+'(');
  const end=app.indexOf('\n',start);
  const body=app.slice(start,end);
  assert.ok(start>=0&&end>start,name+' missing');
  assert.match(body,/const selectedHousehold=household;const selectionGeneration=reportGenerationRef\.current;/);
  assert.match(body,/onPress:async\(\)=>\{if\(reportGenerationRef\.current!==selectionGeneration\)\{/);
  assert.ok(body.indexOf('reportGenerationRef.current!==selectionGeneration')<body.indexOf('otherFinancialWritesRef.current++'));
  assert.match(body,/Bitte den Vorgang im aktuellen Haushalt erneut auswählen/);
  assert.match(body,/\(selectedHousehold,/);
 }
});

test('document removal dialog binds the original household and rejects stale confirmation',()=>{
 const start=app.indexOf('async function removeLocalDocument(item,selectedHousehold,selectionGeneration)');
 const end=app.indexOf('function confirmDocumentRemoval(item)',start);
 const body=app.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.match(body,/reportGenerationRef\.current!==selectionGeneration/);
 assert.match(body,/otherFinancialWritesRef\.current\+\+/);
 assert.match(body,/deleteLocalDocument\(selectedHousehold,item\.id\)/);
 assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
 assert.match(app,/function confirmDocumentRemoval\(item\)\{const selectedHousehold=household;const selectionGeneration=reportGenerationRef\.current;/);
 assert.match(app,/removeLocalDocument\(item,selectedHousehold,selectionGeneration\)/);
});
test('document restore dialog rejects stale selection and holds switch lock',()=>{
 const start=app.indexOf('async function showRemovedDocuments()');
 const end=app.indexOf('async function inspectLocalStorage()',start);
 const body=app.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.match(body,/const selectionGeneration=reportGenerationRef\.current/);
 assert.match(body,/const restore=async item=>\{\s*if\(reportGenerationRef\.current!==selectionGeneration\)/);
 assert.match(body,/otherFinancialWritesRef\.current\+\+/);
 assert.match(body,/restoreLocalDocument\(selectedHousehold,item\.relative_path,item,digest\)/);
 assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
});

test('camera, photo and document picker results from a previous household are discarded',()=>{
 for(const [name,setter] of [['chooseDocument','setPickedDocument'],['chooseEntryReceipt','setEntryReceipt']]){
  const start=app.indexOf('async function '+name+'(');
  const end=app.indexOf('\n',start);
  const body=app.slice(start,end);
  assert.ok(start>=0&&end>start,name+' missing');
  assert.match(body,/const selectionGeneration=reportGenerationRef\.current;try\{/);
  assert.ok(body.indexOf('if(reportGenerationRef.current!==selectionGeneration)return;')<body.indexOf(setter+'('));
  assert.match(body,/catch\(e\)\{if\(reportGenerationRef\.current!==selectionGeneration\)return;Alert\.alert\(/);
 }
});

test('demo activation reports success only if household switching was accepted',()=>{
 const demoStart=app.indexOf('async function startDemo()');
 const switchStart=app.indexOf('function changeHousehold(next)',demoStart);
 const switchEnd=app.indexOf('function navigate(next)',switchStart);
 const demo=app.slice(demoStart,switchStart);
 const change=app.slice(switchStart,switchEnd);
 assert.match(demo,/if\(!changeHousehold\(demoId\)\)return;/);
 assert.ok(demo.indexOf('if(!changeHousehold(demoId))return;')<demo.indexOf("Alert.alert('Demo bereit'"));
 assert.match(change,/if\(next===household\)return true;/);
 assert.match(change,/Ein Finanzvorgang wird noch gespeichert[\s\S]*?return false;/);
 assert.match(change,/setHousehold\(next\);\s*return true;/);
});

test('joint budget removal and household preferences hold the switch lock',()=>{
 for(const name of ['removeJointCategory','toggleModule','changeDetail']){
  const start=app.indexOf('async function '+name+'(');
  const end=app.indexOf('\n',start);
  const body=app.slice(start,end);
  assert.ok(start>=0&&end>start,name+' missing');
  assert.match(body,/otherFinancialWritesRef\.current\+\+;try\{/);
  assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
 }
});

test('category create and rename hold the switch lock through category reload',()=>{
 for(const name of ['saveCategory','saveCategoryRename']){
  const start=app.indexOf('async function '+name+'()');
  const end=app.indexOf('\n',start);
  const body=app.slice(start,end);
  assert.ok(start>=0&&end>start,name+' missing');
  assert.match(body,/otherFinancialWritesRef\.current\+\+;try\{/);
  assert.match(body,/finally\{otherFinancialWritesRef\.current--\}/);
  assert.ok(body.indexOf('otherFinancialWritesRef.current++')<body.indexOf('await '),name+' lock too late');
  assert.ok(body.indexOf('await listCategories()')<body.indexOf('finally{otherFinancialWritesRef.current--}'),name+' lock released before categories reload');
 }
});

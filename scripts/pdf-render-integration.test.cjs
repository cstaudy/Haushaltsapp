'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
test('Render blueprint installs PDF.js before validating and publishing',()=>{
 const blueprint=fs.readFileSync(path.join(root,'render.yaml'),'utf8');
 assert.match(blueprint,/buildCommand: npm install --ignore-scripts --no-audit --no-fund --no-package-lock && node scripts\/check-render-build\.cjs/);
 const build=fs.readFileSync(path.join(root,'scripts/check-render-build.cjs'),'utf8');
 assert.match(build,/pdfjs-dist/);assert.match(build,/pdf\.worker\.mjs/);
});
test('Offline shell includes local PDF.js module and worker',()=>{
 const worker=fs.readFileSync(path.join(root,'public-demo/service-worker.js'),'utf8');
 for(const name of ['pdf-browser-extract.mjs','vendor/pdf.mjs','vendor/pdf.worker.mjs'])assert.ok(worker.includes(name),name+' not cached');
});
test('PDF file handler does not persist or upload PDF bytes',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 const start=html.indexOf("if(e.target?.id!=='starter-statements')return;");
 assert.ok(start>0);
 const end=html.indexOf('\nrender();',start);
 const handler=html.slice(start,end);
 assert.match(handler,/bytes\.fill\(0\)/);
 assert.match(handler,/extractPdfText\(bytes\)/);
 assert.doesNotMatch(handler,/fetch\(|XMLHttpRequest|localStorage\.setItem|save\(/);
});

test('Multiple PDFs are grouped together before reporting monthly totals and duplicates',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 const start=html.indexOf("if(e.target?.id!=='starter-statements')return;");
 const end=html.indexOf('\nrender();',start);
 const handler=html.slice(start,end);
 assert.match(handler,/const prepared=\[\],pdfParsed=\[\],csvParsed=\[\],messages=\[\]/);
 assert.match(handler,/pdfParsed\.push\(parsed\)/);
 assert.match(handler,/StatementPeriods\.groupStatements\(pdfParsed\)/);
 assert.doesNotMatch(handler,/StatementPeriods\.groupStatements\(\[parsed\]\)/);
 assert.match(handler,/mehrdeutige, doppelte oder ungültige Zeilen ausgeschlossen/);
});

test('Mixed CSV and PDF selection warns about cross-format duplicates',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/CSV und PDF werden gemeinsam auf identische Buchungen geprüft/);
 assert.match(html,/Einzelne CSV- und PDF-Zwischensummen bitte nicht addieren/);
});

test('Mixed import uses one cross-format grouping and keeps CSV bytes ephemeral',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/StatementPeriods\.groupStatements\(\[\.\.\.pdfParsed,\.\.\.csvParsed\]\)/);
 assert.match(html,/csvParsed\.push\(ThreeMonthPreview\.parseFile\(file\)\)/);
 assert.match(html,/const incomplete=unreadablePdfCount>0\|\|csvParsed\.length!==prepared\.length\|\|pdfUnclear>0\|\|csvUnclear>0\|\|combined\.issues\.length>0/);
 assert.match(html,/finally\{clearPrepared\(\);\}/);
});

test('Mixed CSV/PDF view suppresses competing totals and unsafe recurring suggestions',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/CSV-Zwischenstand · nicht addieren/);
 assert.match(html,/pdfParsed\.length\?'':result\.months\.map/);
 assert.match(html,/if\(!pdfParsed\.length&&selectedAccount&&result\.rejected\.length===0/);
});

test('Mixed CSV/PDF summary is marked incomplete for parser warnings and excluded rows',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/const pdfUnclear=pdfParsed\.reduce/);
 assert.match(html,/const csvUnclear=csvParsed\.reduce/);
 assert.match(html,/Unklare, ausgeschlossene oder nicht lesbare Zeilen/);
 assert.match(html,/Originalauszüge prüfen/);
});

test('Unreadable PDF in a mixed selection cannot silently produce a complete CSV summary',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/let unreadablePdfCount=0/);
 assert.match(html,/catch\(err\)\{unreadablePdfCount\+\+/);
 assert.match(html,/PDF-Datei\(en\) konnten nicht ausgewertet werden/);
 assert.match(html,/unreadablePdfCount>0\|\|csvParsed\.length/);
});

test('Mixed import does not claim hidden CSV standalone totals are shown',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.doesNotMatch(html,/CSV-Einzelsummen unten/);
 assert.match(html,/CSV- und PDF-Zwischensummen dürfen nicht zur gemeinsamen Monatsübersicht addiert werden/);
});

test('Receipt capture offers understandable iPhone camera and manual fallback',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/Foto aus Mediathek oder Dateien auswählen/);
 assert.match(html,/Beleg mit iPhone-Kamera fotografieren/);
 assert.match(html,/ohne verfügbare Texterkennung den Betrag manuell eingeben/);
 assert.match(html,/id="scan-camera"[^>]*capture="environment"/);
});

test('Uncertain receipt total requires explicit review before saving',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/name="uncertainAmountVerified" value="yes" required/);
 assert.match(html,/scanDraft\.uncertain&&fd\.get\('uncertainAmountVerified'\)!=='yes'/);
 assert.match(html,/Der erkannte Betrag ist unsicher/);
});

test('Receipt totals: realistic examples distinguish safe and ambiguous sums',()=>{
 const vm=require('node:vm');
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 const begin=html.indexOf('const extractReceipt=text=>');
 const end=html.indexOf(";\ndocument.addEventListener('click'",begin);
 assert.ok(begin>=0&&end>begin,'receipt extractor source found');
 const source=html.slice(begin,end+1);
 const parseMoney=value=>{
  const normalized=String(value).replace(/\s/g,'').replace(/\.(?=\d{3},)/g,'').replace(',','.');
  if(!/^\d+(?:\.\d{2})$/.test(normalized))return null;
  return Math.round(Number(normalized)*100);
 };
 const sandbox={parseMoney,suggestReceiptCategory:()=>({category:'Lebensmittel',reason:'Test',uncertain:false}),data:{categories:['Lebensmittel']}};
 const extract=vm.runInNewContext(source+'\nextractReceipt',sandbox,{timeout:1000});
 const cases=[
  {name:'single supermarket total',text:'TESTMARKT\nMilch 2,50\nBrot 1,80\nGESAMT 4,30\nMwSt 0,39',amount:430,uncertain:false},
  {name:'card payment is not a second total',text:'TESTMARKT\nSUMME 14,20\nKARTENZAHLUNG 14,20',amount:1420,uncertain:false},
  {name:'competing totals',text:'TESTMARKT\nGESAMT 14,20\nZU ZAHLEN 12,20',uncertain:true},
  {name:'no labelled total',text:'TESTMARKT\nBrot 2,50\nMilch 1,20',uncertain:true},
  {name:'change not used as total',text:'TESTMARKT\nSUMME 7,80\nGEGEBEN 10,00\nWECHSELGELD 2,20',amount:780,uncertain:false},
  {name:'no valid amount',text:'TESTMARKT\nVielen Dank',none:true}
 ];
 for(const item of cases){
  const result=extract(item.text);
  if(item.none){assert.equal(result,null,item.name);continue}
  assert.ok(result,item.name);
  if(item.amount!==undefined)assert.equal(result.amount,item.amount,item.name);
  assert.equal(result.uncertain,item.uncertain,item.name);
 }
});

test('Dashboard distinguishes actual monthly saldo from unpaid fixed-cost reserve',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 assert.match(html,/openFixed=summary\.fixedOpen,afterOpenFixed=remaining-openFixed/);
 assert.match(html,/Was bleibt übrig\?/);
 assert.match(html,/Kein Kontostand und keine Garantie/);
 assert.match(html,/Noch offene Fixkostenplanung/);
});

// Test the actual monthly calculation from the PWA, not a duplicate formula.
test('Monthly remainder: paid fixed costs, refunds, missing income and negative months',()=>{
 const vm=require('node:vm');
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 const start=html.indexOf('const monthSummary=month=>');
 const end=html.indexOf(';\nconst householdIncomePreview=',start);
 assert.ok(start>=0&&end>start,'monthSummary source found');
 const source=html.slice(start,end+1);
 const month='2026-11';
 const cases=[
  {name:'partly paid rent is not deducted twice',entries:[{type:'income',amount:250000,date:'2026-11-01'},{type:'expense',amount:40000,date:'2026-11-03',fixedId:1},{type:'expense',amount:20000,date:'2026-11-04'}],fixed:[{id:1,amount:70000}],expected:160000},
  {name:'fully paid rent is not deducted twice',entries:[{type:'income',amount:200000,date:'2026-11-01'},{type:'expense',amount:70000,date:'2026-11-03',fixedId:1}],fixed:[{id:1,amount:70000}],expected:130000},
  {name:'overpaid fixed cost does not create negative reserve',entries:[{type:'income',amount:200000,date:'2026-11-01'},{type:'expense',amount:75000,date:'2026-11-03',fixedId:1}],fixed:[{id:1,amount:70000}],expected:125000},
  {name:'no income yields negative remainder',entries:[{type:'expense',amount:20000,date:'2026-11-03'}],fixed:[{id:1,amount:70000}],expected:-90000},
  {name:'refund recorded as income increases actual saldo',entries:[{type:'income',amount:150000,date:'2026-11-01'},{type:'expense',amount:30000,date:'2026-11-03'},{type:'income',amount:5000,date:'2026-11-04'}],fixed:[{id:1,amount:70000}],expected:55000},
  {name:'different month entries excluded',entries:[{type:'income',amount:200000,date:'2026-10-01'},{type:'income',amount:100000,date:'2026-11-01'}],fixed:[{id:1,amount:70000}],expected:30000}
 ];
 for(const item of cases){
  const data={entries:item.entries,fixed:item.fixed,plannedIncome:{},variableBudgets:{}};
  const entriesInMonth=m=>data.entries.filter(x=>x.date?.slice(0,7)===m);
  const activeFixed=()=>data.fixed;
  const fixedMonthlyAmount=x=>x.amount;
  const fixedActual=(id,m)=>entriesInMonth(m).filter(x=>x.type==='expense'&&Number(x.fixedId)===Number(id)).reduce((n,x)=>n+x.amount,0);
  const sandbox={data,entriesInMonth,activeFixed,fixedMonthlyAmount,fixedActual,variableBudgetTotal:()=>0};
  const summary=vm.runInNewContext(source+'\nmonthSummary',sandbox,{timeout:1000})(month);
  assert.equal(summary.income-summary.expenses-summary.fixedOpen,item.expected,item.name);
 }
});

test('Remainder card appears before secondary dashboard detail',()=>{
 const html=fs.readFileSync(path.join(root,'public-demo/index.html'),'utf8');
 const dashboard=html.slice(html.indexOf('const dashboardOverview='),html.indexOf("let tab='home'"));
 assert.ok(dashboard.indexOf('Was bleibt übrig?')>=0);
 assert.ok(dashboard.indexOf('Was bleibt übrig?')<dashboard.indexOf('Fixkosten</h2>'),'monthly remainder must be visible before detailed breakdown');
});

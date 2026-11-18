'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Offline-Demo enthält alle lokal benötigten Importskripte im Service-Worker-Cache',()=>{
 const root=path.join(__dirname,'..','public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 for(const name of ['csv-preview.js','statement-periods.js','three-month-preview.js']){
  assert.ok(html.includes('<script src="./'+name+'"></script>'),name+' fehlt im HTML');
  assert.ok(sw.includes("'./"+name+"'"),name+' fehlt im Offline-Cache');
  assert.ok(fs.existsSync(path.join(root,name)),name+' fehlt auf der Festplatte');
 }
});

test('Manuell kopierter PDF-Text ist als Offline-Modul eingebunden',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 const sw=fs.readFileSync(path.join(__dirname,'../public-demo/service-worker.js'),'utf8');
 assert.match(html,/src="\.\/pdf-statement-text\.js"/);
 assert.match(html,/id="starter-pdf-check"/);
 assert.match(sw,/pdf-statement-text\.js/);
});

test('PDF-Textvorschau ist sowohl beim leeren Start als auch mit Demodaten sichtbar',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 const matches=html.match(/id="starter-pdf-check"/g)||[];
 assert.equal(matches.length,2);
 assert.match(html,/PDF-Dateien werden noch nicht automatisch ausgelesen/);
});

test('Datenqualität zeigt gezählte und ausgeschlossene Buchungen statt undefiniertem Feld',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.doesNotMatch(html,/quality\.accepted/);
 assert.match(html,/quality\.counted\+' gezählte Buchungen/);
 assert.match(html,/quality\.excluded\+' ausgeschlossene Buchungen/);
});

test('Manueller PDF-Text kann in beiden Startansichten vollständig gelöscht werden',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.equal((html.match(/id="starter-pdf-clear"/g)||[]).length,2);
 assert.match(html,/if\(input\)input\.value='';/);
 assert.match(html,/\+\+starterPreviewRequest;/);
 assert.match(html,/Manuell kopierter Text und Vorschau gelöscht/);
});

test('Manuell kopierter PDF-Text wird auch bei Parserfehlern nach Prüfung geleert',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/finally\{input\.value='';\}/);
 assert.match(html,/Weitere '\+\(result\.issues\.length-15\)\+' Prüfhinweise nicht angezeigt/);
 assert.match(html,/Number\.isInteger\(i\.line\)/);
});

test('PDF-Textvorschau zeigt Monatszeitraum und nicht auswertbare Texte',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/m\.month\+' · '\+m\.from\+' bis '\+m\.to/);
 assert.match(html,/quality\.unreadable\+' nicht auswertbare Texte/);
});

test('CSV-Rohbytes nach Vorschau und bei veralteter Auswahl überschreiben',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/const clearPrepared=\(\)=>prepared\.forEach\(item=>item\.bytes\.fill\(0\)\)/);
 assert.match(html,/finally\{clearPrepared\(\);\}/);
 assert.match(html,/if\(request!==starterPreviewRequest\|\|!output\.isConnected\)\{clearPrepared\(\);return;\}/);
});

test('PDF- und unbekannte Dateien werden nach Signaturprüfung sofort aus dem Speicherpuffer gelöscht',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/if\(pdf\)\{bytes\.fill\(0\);messages\.push/);
 assert.ok(html.includes("if(!/\\.csv$/i.test(file.name)){bytes.fill(0);messages.push"));
 assert.match(html,/if\(request!==starterPreviewRequest\|\|!output\.isConnected\)\{bytes\.fill\(0\);clearPrepared\(\);return;\}/);
});

test('Fixkostenvorschläge bleiben lokal, offline und ohne automatische Übernahme',()=>{
 const root=path.join(__dirname,'..','public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.match(html,/src="\.\/recurring-suggestions\.js"/);
 assert.match(html,/RecurringSuggestions\.detect\(observed\)/);
 assert.match(html,/keine automatische Bestätigung/);
 assert.match(sw,/recurring-suggestions\.js/);
 assert.match(sw,/const CACHE = 'haushaltsplaner-public-demo-v10'/);
});

test('Wiederkehrende Abbuchungen können nur nach ausdrücklicher privater Freigabe gespeichert werden',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/data-recurring-action/);
 assert.match(html,/dataset\.recurringAction==='reject'/);
 assert.match(html,/if\(!confirm\('Privaten Fixkostenplan/);
 assert.match(html,/scope:'private',sourceAccountId:selected/);
 assert.match(html,/data\.fixed\.push\(plan\)/);
 assert.match(html,/if\(!save\(\)\)\{data\.fixed\.pop\(\);return;\}/);
 assert.match(html,/recurringReview=\[\];\s*reconciliationReview=\[\];\s*const output=document\.getElementById\('starter-statement-result'\)/);
});

test('Fixkostenprüfmaske zeigt Termin, Monatsrhythmus und bleibt privat',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/data-recurring-form/);
 assert.match(html,/Vermuteter Abbuchungstag/);
 assert.match(html,/Zahlungsrhythmus: monatlich/);
 assert.match(html,/paymentFrequency:'monthly'/);
 assert.match(html,/sourceAccountId:selected,dueDay/);
 assert.match(html,/form\.addEventListener\('submit'/);
 assert.match(html,/Keine Buchungen importieren, keine gemeinsame Freigabe/);
});

test('Vertragsrhythmus und Fälligkeit sind in Bearbeitung und Offline-Cache eingebunden',()=>{
 const root=path.join(__dirname,'../public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.match(html,/src="\.\/fixed-schedule\.js"/);
 assert.match(sw,/fixed-schedule\.js/);
 assert.match(html,/name="paymentFrequency"/);
 assert.match(html,/name="dueDay"/);
 assert.match(html,/FixedSchedule\.nextDue\(x,month\)/);
 assert.match(html,/fixedMonthlyAmount\(x,month\)/);
});

test('Fixkostenansicht trennt Rücklage, erwartete Abbuchung und Ist',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/Monatlicher Planungsanteil \/ Rücklage/);
 assert.match(html,/Erwartete Abbuchungen laut Vertrag/);
 assert.match(html,/Bereits zugeordnete echte Zahlungen/);
 assert.match(html,/FixedSchedule\.expectedInMonth\(ContractHistory\.effectivePlan\(x,month\),month\)/);
 assert.match(html,/Abbuchungsprognose ist unvollständig/);
});

test('CSV-Vertragsabgleich ist lokal und nur als Prüfhinweis eingebunden',()=>{
 const root=path.join(__dirname,'../public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.match(html,/src="\.\/statement-reconciliation\.js"/);
 assert.match(sw,/statement-reconciliation\.js/);
 assert.match(html,/StatementReconciliation\.reconcile\(data\.fixed\.map\(x=>ContractHistory\.effectivePlan\(x,month\)\),observed,selectedAccount,month\)/);
 assert.match(html,/Nicht gefunden bedeutet nicht, dass die Zahlung ausgeblieben ist/);
});

test('CSV-Vertragsabweichungen verlangen manuelle Entscheidung und Freigabe',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/data-reconcile-action/);
 assert.match(html,/data-reconcile-form/);
 assert.match(html,/Einmalige Abweichung – Vertrag unverändert lassen/);
 assert.match(html,/Neuen Vertragsbetrag übernehmen/);
 assert.match(html,/Vertraglichen Fälligkeitstag korrigieren/);
 assert.match(html,/plan\.scope!=='private'/);
 assert.match(html,/if\(!save\(\)\)\{plan\.amount=previous\.amount;plan\.dueDay=previous\.dueDay;plan\.baseAmount=previous\.baseAmount;plan\.amountHistory=previous\.amountHistory;return;\}/);
 assert.match(html,/CSV-Auszug und echte Buchungen bleiben unverändert/);
});

test('Vertrags-Preisverlauf ist in Vorschau und Offline-Shell eingebunden',()=>{
 const root=path.join(__dirname,'../public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.match(html,/src="\.\/contract-history\.js"/);
 assert.match(sw,/contract-history\.js/);
 assert.match(html,/ContractHistory\.amountAt\(x,month\)/);
 assert.match(html,/ContractHistory\.addAmountChange\(plan,fromMonth,amount\)/);
 assert.match(html,/Preisverlauf:/);
});

test('Fixkosten-Vertragsdetails zeigen Historie, Termin und echte Zuordnungen',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/const contractDetail=x=>/);
 assert.match(html,/id="contract-detail"/);
 assert.match(html,/Nächster erwarteter Termin/);
 assert.match(html,/Zugeordnete Buchungen/);
 assert.match(html,/Number\(e\.fixedId\)===Number\(x\.id\)/);
 assert.match(html,/btn\('contract-detail',x\.id,'Details'\)/);
 assert.match(html,/if\(act==='close-contract-detail'\)/);
});

test('Vertragsdetails enthalten den sechs- oder zwölfmonatigen Soll-Ist-Verlauf',()=>{
 const root=path.join(__dirname,'../public-demo');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.match(html,/src="\.\/contract-payments\.js"/);
 assert.match(sw,/contract-payments\.js/);
 assert.match(html,/ContractPayments\.timeline\(x,data\.entries,month,contractHistoryMonths,data\.contractPaymentAssignments\|\|\{\}\)/);
 assert.match(html,/id="contract-history-months"/);
 assert.match(html,/Ungeklärt“ bedeutet nicht, dass eine Zahlung ausgeblieben ist/);
});

test('Mehrdeutige Vertragszahlung ist nur manuell und widerrufbar zuordenbar',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/data-action="assign-contract-month"/);
 assert.match(html,/data-action="clear-contract-month"/);
 assert.match(html,/ContractPayments\.candidates\(plan,data\.entries,month/);
 assert.match(html,/contractPaymentAssignments/);
 assert.match(html,/Der Buchungstag und der Kontostand bleiben unverändert/);
});

test('Offene Vertragsprüfungen sind gesammelt in der Fixkostenübersicht sichtbar',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/const contractOpenReviews=month=>/);
 assert.match(html,/ContractPayments\.summary\(plan,data\.entries,month,data\.contractPaymentAssignments\|\|\{\}\)/);
 assert.match(html,/id="contract-open-reviews"/);
 assert.match(html,/contractReviewPanel\(month\)/);
 assert.match(html,/Keine zugeordnete Zahlung · ungeklärt/);
 assert.match(html,/btn\('contract-detail',plan\.id,'Prüfen'\)/);
});

test('Vertragsprüfliste bietet Filter und widerrufbares Zurückstellen',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/id="contract-review-filter"/);
 assert.match(html,/data-action="toggle-contract-deferred"/);
 assert.match(html,/deferredContractReviews/);
 assert.match(html,/Später prüfen/);
 assert.match(html,/Wieder aktivieren/);
 assert.match(html,/contractReviewFilter==='deferred'/);
});

test('Veraltete Vertragszuordnungen erscheinen mit Bereinigungsaktion',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
 assert.match(html,/ContractPayments\.assignmentIssues\(data\.fixed,data\.entries,data\.contractPaymentAssignments\|\|\{\}\)/);
 assert.match(html,/id="contract-assignment-issues"/);
 assert.match(html,/data-action="discard-stale-contract-assignment"/);
 assert.match(html,/contractAssignmentIssuePanel\(\)/);
});

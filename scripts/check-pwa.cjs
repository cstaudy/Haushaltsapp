'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..', 'docs/browser-test');
const platformPlan=fs.readFileSync(path.resolve(__dirname,'..','docs','PLATTFORMTESTS-IOS-ANDROID.md'),'utf8');
for(const term of ['iPhone Safari','iPhone PWA','Android Chrome','Android PWA','TextDetector','HEIC','PDF','Offline'])assert.ok(platformPlan.includes(term),'Platform test matrix missing: '+term);
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const manifest = JSON.parse(read('manifest.webmanifest'));
const sw = read('service-worker.js');
const icon = read('icon.svg');
const pilotLogin = read('pilot-login.html');
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.start_url.startsWith('./'));
assert.ok(manifest.scope.startsWith('./'));
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length);
for (const iconEntry of manifest.icons) {
  assert.ok(fs.existsSync(path.resolve(root, iconEntry.src)), 'Missing manifest icon');
}
assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
assert.match(html, /apple-mobile-web-app-capable/);
assert.match(html, /serviceWorker\.register\('\.\/service-worker\.js'\)/);
assert.match(html, /location\.protocol === 'https:'/);
assert.match(html, /keine Synchronisierung/i);
assert.match(html, /id="export-demo"/);
assert.match(html, /id="reset-demo"/);
assert.match(html, /data=defaults\(\);editing=null/);
assert.match(html, /haushaltsapp-demo-backup/);
assert.match(html, /nicht verschlüsselt/);
assert.match(sw, /caches\.open\(CACHE\)/);
assert.match(sw, /event\.request\.method !== 'GET'/);
assert.match(html, /href="\.\/pilot-login\.html"/);
assert.match(pilotLogin, /id="login-form"/);
assert.match(pilotLogin, /id="create-household"/);
assert.match(pilotLogin, /id="new-entry"/);
assert.match(pilotLogin, /expected_version:item\.version/);
assert.match(pilotLogin, /method:'PATCH'/);
assert.match(pilotLogin, /pendingEdit\.request_id/);
assert.match(pilotLogin, /edit\.textContent='Bearbeiten'/);
assert.match(pilotLogin, /item\.author_id===currentUserId/);
assert.match(pilotLogin, /pendingDelete\.request_id/);
assert.match(pilotLogin, /Testbuchung gespeichert, aber Liste nicht aktualisiert/);
assert.match(pilotLogin, /Testbuchung geändert, aber Liste nicht aktualisiert/);
assert.match(pilotLogin, /Testbuchung gelöscht, aber Liste nicht aktualisiert/);
assert.match(pilotLogin, /\/delete/);
assert.match(pilotLogin, /id="entry-scope"/);
assert.match(pilotLogin, /value="private">Privat/);
assert.match(pilotLogin, /value="shared">Gemeinsam/);
assert.match(pilotLogin, /crypto\.randomUUID\(\)/);
assert.match(pilotLogin, /request_id:pendingEntry\.request_id/);
assert.match(pilotLogin, /id="private-entries"/);
assert.match(pilotLogin, /id="shared-entries"/);
assert.match(pilotLogin, /\/personal-entries/);
assert.match(pilotLogin, /private_shared_funds/);
assert.match(pilotLogin, /id="invite-partner"/);
assert.match(pilotLogin, /\/households\/\x27\+encodeURIComponent\(id\)\+\x27\/invitations/);
assert.match(pilotLogin, /method:\x27email\x27/);
assert.match(pilotLogin, /\/auth\/login/);
assert.match(pilotLogin, /\/auth\/logout/);
assert.match(pilotLogin, /\/invitations\/inbox/);
assert.match(pilotLogin, /\/invitations\/accept-by-id/);
assert.match(pilotLogin, /sessionToken=null/);
assert.match(pilotLogin, /response\.status===401/);
assert.match(pilotLogin, /pendingEntry=null/);
assert.match(pilotLogin, /addEventListener\('pagehide',clearSession\)/);
assert.match(pilotLogin, /event\.persisted/);
assert.doesNotMatch(pilotLogin, /localStorage|sessionStorage/);
assert.match(icon, /<svg\s/);
const publicDemoRoot=path.resolve(__dirname, '..', 'public-demo');
const publicRead=file=>fs.readFileSync(path.join(publicDemoRoot,file),'utf8');
const publicHtml=publicRead('index.html');
const ocrTestHtml=publicRead('ocr-test.html');
assert.match(ocrTestHtml,/id="receipt"/);
assert.match(ocrTestHtml,/new TextDetector\(\)\.detect\(bitmap\)/);
assert.match(ocrTestHtml,/typeof TextDetector==='undefined'/);
assert.match(ocrTestHtml,/checks\.every\(Boolean\)/);
assert.match(ocrTestHtml,/TESTMARKT/);
assert.match(ocrTestHtml,/12\.11\.2026/);
assert.match(ocrTestHtml,/24,90/);
for(const [,code] of ocrTestHtml.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(code,{filename:'ocr-test.html'});

const publicWorker=publicRead('service-worker.js');
const publicManifest=JSON.parse(publicRead('manifest.webmanifest'));
assert.equal(publicManifest.display,'standalone');
assert.match(publicHtml,/erfundene oder anonymisierte Dokumente/);
assert.match(publicHtml,/data-tab="home"[^>]*>.*Übersicht/);
assert.match(publicHtml,/data-tab="entries"[^>]*>.*Finanzen/);
assert.match(publicHtml,/data-tab="more"[^>]*>.*Mehr/);
assert.doesNotMatch(publicHtml,/data-tab="accounts"|data-tab="fixed"|data-tab="categories"/);
assert.match(publicHtml,/id="scan-file"/);
assert.match(publicHtml,/const accountMovement=id=>/);
assert.match(publicHtml,/const exactEntryDuplicate=/);
assert.match(publicHtml,/const clearReceiptMatches=entryId=>/);
assert.match(publicHtml,/id="import-demo"/);
assert.match(publicHtml,/id="restore-previous"/);
assert.match(publicHtml,/const RECEIPT_DB=/);
assert.match(publicHtml,/const receiptImage=\(id,mode,file\)=>/);
assert.match(publicHtml,/const receiptImageKeys=\(\)=>/);
assert.match(publicHtml,/id="cleanup-receipts"/);
assert.match(publicHtml,/id="show-receipt-archive"/);
assert.match(publicHtml,/data-tab="receipts"/);
assert.match(publicHtml,/data-action="quick-entry" class="nav-add" aria-label="Neue Buchung"/);
assert.match(publicHtml,/const dashboardOverview=month=>/);
assert.match(publicHtml,/Finanzen, die zu dir passen/);
assert.match(publicHtml,/if\(tab==='entries'&&!editing\)/);
assert.match(publicHtml,/dashboard-donut/);
assert.match(publicHtml,/const budgetInsights=Object.entries/);
assert.match(publicHtml,/Sparpotenzial · Budgetvergleich/);
assert.match(publicHtml,/const savingsGoalsPanel=\(\)=>/);
assert.match(publicHtml,/id="savings-goal-form"/);
assert.match(publicHtml,/class="dashboard-goal-update"/);
assert.match(publicHtml,/e\.target\.matches\('\.dashboard-goal-update'\)/);
assert.match(publicHtml,/Sparziel speichern/);
assert.match(publicHtml,/Zielname<input name="label"/);
assert.match(publicHtml,/Zielbetrag \(€\)<input name="target"/);
assert.match(publicHtml,/targetCents:target,savedCents:saved/);
assert.match(publicHtml,/remove-savings-goal/);
assert.match(publicHtml,/savingsGoalsPanel\(\)/);
assert.match(publicHtml,/Finanzen, die zu dir passen/);
assert.match(publicHtml,/dashboard-month-picker/);
assert.match(publicHtml,/@media\(max-width:390px\)\{\.dashboard-columns\{grid-template-columns:minmax\(0,1fr\)\}/);
assert.match(publicHtml,/@media\(max-width:340px\)\{\.dashboard-top\{grid-template-columns:minmax\(0,1fr\)\}/);
assert.match(publicWorker,/haushaltsplaner-public-demo-v15/);
assert.match(publicHtml,/const householdIncomePreview=month=>/);
assert.match(publicHtml,/Einnahmen nach Kontoinhaber/);
assert.match(publicHtml,/Nicht zugeordnet/);
assert.match(publicHtml,/householdIncomePreview\(month\)/);
assert.match(publicHtml,/Noch im Budget:/);
assert.match(publicHtml,/Über Budget:/);
assert.match(publicHtml,/<h2>Variable Ausgaben<\/h2>/);
assert.match(publicHtml,/id="planned-income"/);
assert.match(publicHtml,/Monatsplan/);
assert.match(publicHtml,/Beleggalerie/);
assert.match(publicHtml,/data-gallery-image/);
assert.match(publicHtml,/const populateGallery=async/);
assert.match(publicHtml,/clearGallery\(\)/);
assert.match(publicHtml,/if\(act==='edit-archived-receipt'\)/);
assert.match(publicHtml,/archive.push\(\{id,label:entry.label,date:entry.date\|\|'',importedAt:entry.receiptImportedAt\|\|null\}\)/);


assert.match(publicHtml,/data-action="detach-receipt"/);
assert.match(publicHtml,/if\(act==='delete-archived-receipt'\)/);
assert.match(publicHtml,/readReceiptArchive\(\)\]\.map/);

assert.match(publicHtml,/id="export-with-photos"/);
assert.match(publicHtml,/const dataUrlAsBlob=url=>/);
assert.match(publicHtml,/version:3,exportedAt:/);
assert.match(publicHtml,/photos.push\(\{entryId:entry.id,image:/);
assert.match(publicHtml,/payload.version===3/);
assert.match(publicHtml,/priorPhotos\.push\(\{id:p.id,blob:old\}\)/);
assert.match(publicHtml,/priorPhotos\.reverse\(\)/);

assert.match(publicHtml,/protectedIds=new Set/);
assert.match(publicHtml,/orphaned=keys.filter/);

assert.match(publicHtml,/const newEntryId=\(\)=>/);
assert.match(publicHtml,/data-action="remove-receipt-photo"/);
assert.match(publicHtml,/if\(act==='remove-receipt-photo'\)/);

assert.match(publicHtml,/name="keepPhoto"/);
assert.match(publicHtml,/data-action="view-receipt"/);
assert.match(publicHtml,/await receiptImage\(id,'delete'\)/);

assert.match(publicHtml,/const PREVIOUS_KEY=KEY\+'-previous'/);
assert.match(publicHtml,/localStorage.setItem\(PREVIOUS_KEY,previous\)/);
assert.match(publicHtml,/validBackupData\(old\)/);

assert.match(publicHtml,/const validBackupData=d=>/);
assert.match(publicHtml,/payload.format!=='haushaltsapp-demo-backup'/);
assert.match(publicHtml,/!\[1,2,3\]\.includes\(payload.version\)/);
assert.match(publicHtml,/localStorage.setItem\(KEY,JSON.stringify\(restored\)\)/);

assert.match(publicHtml,/data-action="delete-item"/);
assert.match(publicHtml,/if\(act==='delete-item'\)/);
assert.match(publicHtml,/x.fixedId=null/);
assert.match(publicHtml,/x.accountId=null/);
assert.match(publicHtml,/clearReceiptMatches\(id\)/);

assert.match(publicHtml,/const fixedChoices=selected=>/);
assert.match(publicHtml,/const fixedActual=\(fixedId,month\)=>/);
assert.match(publicHtml,/name="fixedId"/);
assert.match(publicHtml,/Fixkosten · Rücklage und Abbuchungen/);
assert.match(publicHtml,/const entriesInMonth=month=>/);
assert.match(publicHtml,/id="finance-month"/);
const plannedExpenseFormula=publicHtml.match(/const plannedExpenseTotal=summary=>([^;]+);/);
assert.ok(plannedExpenseFormula,'Monthly plan expense formula must exist');
const plannedExpenseTotalForTest=new Function('summary','return '+plannedExpenseFormula[1]);
assert.equal(plannedExpenseTotalForTest({plannedExpenses:120000,variablePlanned:30000}),150000,'Fixed plus variable plans are counted exactly once');
assert.equal(plannedExpenseTotalForTest({plannedExpenses:0,variablePlanned:0}),0,'An empty month has zero planned outgoings');
assert.equal(plannedExpenseTotalForTest({plannedExpenses:120000,variablePlanned:0}),120000,'Without variable budgets the previous fixed-cost plan remains unchanged');
assert.equal(plannedExpenseTotalForTest({plannedExpenses:0,variablePlanned:30000}),30000,'A month with only variable budgets still has planned expenses');
assert.equal(200000-plannedExpenseTotalForTest({plannedExpenses:120000,variablePlanned:30000}),50000,'The monthly planned surplus subtracts all planned costs');
assert.match(publicHtml,/const monthSummary=month=>[^\n]+variablePlanned:variableBudgetTotal\(month\)/,'Variable budgets must come from the selected month');
assert.match(publicHtml,/Überschuss · Ist<\/small><strong>'\+eur\(income-expenses\)/,'Actual surplus must continue to use only booked income and expenses');
assert.equal(200000-plannedExpenseTotalForTest({plannedExpenses:120000,variablePlanned:30000}),50000,'Plan surplus reflects variable budgets');
assert.match(publicHtml,/Ausgaben · Plan/);
assert.match(publicHtml,/Überschuss · Plan/);
assert.match(publicHtml,/remaining=summary\.plannedIncome-plannedExpenseTotal\(summary\)/);
assert.match(publicHtml,/id="fixed-month"/);
assert.match(publicHtml,/Ohne Datum · nicht in Monatssummen/);
assert.match(publicHtml,/Variable Budgets: Mehr → Kategorien/);
assert.match(publicHtml,/statement-documents\.js/);
assert.match(publicHtml,/StatementDocuments\.view\(statementDocs\)/);
assert.match(publicHtml,/finance-plan-grid/);
assert.match(publicHtml,/finance-plan-breakdown/);

assert.match(publicHtml,/source:'receipt',photoStored,receiptImportedAt:photoStored\?new Date\(\)\.toISOString\(\):null,\.\.\.\(fixedId\?/);
assert.match(publicHtml,/Fixkostenpläne können nur Ausgaben zugeordnet werden/);
assert.match(publicHtml,/d.getMonth\(\)\+1/);

assert.match(publicHtml,/fixedId:fd.get\('fixedId'\)/);

assert.match(publicHtml,/name=\"date\"/);
assert.match(publicHtml,/exactEntryDuplicate\(item,id\|\|null\)/);

assert.match(publicHtml,/const projectedBalance=account=>account\.balance\+accountMovement\(account\.id\)/);
assert.match(publicHtml,/Von welchem Konto abziehen/);
assert.doesNotMatch(publicHtml,/data-tab="reconcile"/);
assert.match(publicHtml,/open-reconcile/);
assert.match(publicHtml,/back-finances/);
assert.match(publicHtml,/if\(tab!=='reconcile'&&tab!=='receipts'&&tab!=='home'\)html\+=/);

assert.match(publicHtml,/const demoBankTransactions=/);
assert.match(publicHtml,/const compactEntry=x=>/);
assert.match(publicHtml,/Ausgaben nach Kategorien/);
assert.match(publicHtml,/categoryTotals=data.categories.map/);
assert.match(publicHtml,/if\(act==='go-finances'\|\|act==='go-private'\)/);

assert.match(publicHtml,/const reconciliationCandidates=bank=>/);
assert.match(publicHtml,/const reconciliationView=\(\)=>/);
assert.match(publicHtml,/if\(act==='link-bank'\)/);
assert.match(publicHtml,/if\(act==='unlink-bank'\)/);
assert.match(publicHtml,/Zuordnung verbindet Bankzeile und Beleg/);

assert.match(publicHtml,/source:'receipt'/);
assert.match(publicHtml,/🧾 Beleg/);
assert.match(publicHtml,/const possibleAccountDuplicate=Boolean\(accountId&&date/);
assert.match(publicHtml,/String\(x.accountId\)===accountId/);
assert.match(publicHtml,/if\(!duplicate&&possibleAccountDuplicate&&!confirm/);

assert.match(publicHtml,/accountChoices\(''\)/);
assert.match(publicHtml,/accountId:Number\(accountId\)/);
assert.match(publicHtml,/Kontostand berücksichtigen/);
assert.match(publicHtml,/Konto unbekannt/);

assert.match(publicHtml,/data-action="ocr-tesseract"/);
assert.match(publicHtml,/tesseract\.js@5\.1\.1\/dist\/tesseract\.min\.js/);
assert.match(publicHtml,/createWorker\('deu',1/);
assert.match(publicHtml,/worker\.recognize\(file\)/);
assert.match(publicHtml,/worker\.terminate\(\)/);
assert.match(publicHtml,/ocrButton\.disabled=false/);
assert.match(publicHtml,/scanSelectedFile=null/);
assert.match(publicHtml,/request!==scanRequest\|\|!scanOpen/);

assert.match(publicHtml,/data-action="camera"/);
assert.match(publicHtml,/data-action="sample-receipt"/);
assert.match(publicHtml,/Fiktiver Beispielbeleg geladen/);
assert.match(publicHtml,/data-action="close-scan"/);
assert.match(publicHtml,/scanOpen=false/);
assert.match(publicHtml,/scanOpen=true/);
assert.match(publicHtml,/id="scan-camera"[^>]*capture="environment"/);
assert.match(publicHtml,/getElementById\('scan-camera'\)/);
assert.match(publicHtml,/e\.target\.id==='scan-file'\|\|e\.target\.id==='scan-camera'/);
assert.doesNotMatch(publicHtml,/setAttribute\('capture','environment'\)/);
assert.match(publicHtml,/scanDraft=extractReceipt\(scanText\)/);
assert.match(publicHtml,/accept="image\/\*,application\/pdf"/);
assert.match(publicHtml,/extractReceipt/);
assert.match(publicHtml,/request!==scanRequest\|\|!scanOpen/);
assert.match(publicHtml,/const file=e\.target\.files\?\.\[0\];e\.target\.value='';if\(!file\)return;const request=\+\+scanRequest/,'Canceling file picker preserves the current receipt and in-flight OCR');
assert.match(publicHtml,/!file\.type&&\/\\\.pdf\$\//,'PDF extension fallback for empty MIME type');
assert.match(publicHtml,/!file\.type&&\/\\\.\(\?:jpe\?g\|png\|webp\|heic\|heif\|gif\|bmp\)/,'Image extension fallback for empty MIME type');
assert.match(publicHtml,/addEventListener\('input',e=>\{if\(e\.target\.id!=='scan-text'\)return;scanRequest\+\+;/);
assert.match(publicHtml,/scanDraft=null;document\.getElementById\('scan-review'\)\?\.remove\(\)/);
assert.match(publicHtml,/Belegtext geändert/);
assert.match(publicHtml,/if\(nav\)\{scanRequest\+\+;/);
assert.match(publicHtml,/if\(sec\)\{scanRequest\+\+;/);
assert.match(publicHtml,/if\(act==='quick-entry'\)\{scanRequest\+\+;/);
assert.match(publicHtml,/if\(request!==scanRequest\|\|!scanOpen\)\{release\(\);return\}/);
assert.match(publicHtml,/typeof createImageBitmap==='function'/);
assert.match(publicHtml,/scanDraft=null;scanText='';const oldReview/);
assert.match(publicHtml,/oldReview\.remove\(\)/);
assert.match(publicHtml,/file\.size===0/);
assert.match(publicHtml,/file\.size>12\*1024\*1024/);
assert.match(publicHtml,/release=\(\)=>source\.close\?\.\(\)/);
assert.match(publicHtml,/URL\.createObjectURL\(file\)/);
assert.match(publicHtml,/URL\.revokeObjectURL\(url\)/);
assert.match(publicHtml,/const clearScanPreview=\(\)=>\{/);
assert.match(publicHtml,/getElementById\('scan-image-preview'\)\?\.remove\(\)/);
assert.match(publicHtml,/preview\.id='scan-image-preview'/);
assert.equal((publicHtml.match(/data-action="remove-scan-image"/g)||[]).length,2,'Remove image button in both preview render paths');
assert.match(publicHtml,/if\(act==='remove-scan-image'\)\{scanRequest\+\+;clearScanPreview\(\)/);
assert.match(publicHtml,/Bereits eingegebener Belegtext bleibt erhalten/);
assert.match(publicHtml,/Dieses Bildformat kann hier nicht angezeigt werden/);
assert.match(publicHtml,/scanPreviewUrl='',scanPreviewError=false/);
assert.match(publicHtml,/scanPreviewError=false;scanSelectedFile=null;if\(scanPreviewUrl\)/);
assert.match(publicHtml,/scanPreviewError\?'Dieses Bildformat kann hier nicht angezeigt werden/);
assert.match(publicHtml,/const image=document\.querySelector\('#scan-image-preview img'\)/);
assert.ok(!publicHtml.includes('onerror="this.alt='),'No inline image error handler');
assert.match(publicHtml,/scanPreviewError=true;image\.alt='Bildvorschau nicht verfügbar/);
assert.equal((publicHtml.match(/<p class="muted" role="status">/g)||[]).length>=2,true,'Preview errors announced in both render paths');
assert.match(publicHtml,/if\(!scanOpen\|\|scanPreviewError\)return;scanPreviewError=true/);
assert.match(publicHtml,/Bitte ein JPEG- oder PNG-Bild wählen/);
assert.match(publicHtml,/if\(!scanOpen\)clearScanPreview\(\)/);
assert.match(publicHtml,/scanPreviewUrl=URL\.createObjectURL\(file\)/);
assert.match(publicHtml,/const supportedImageTypes=\['image\/jpeg','image\/png','image\/webp','image\/heic','image\/heif','image\/gif','image\/bmp'\]/);
assert.match(publicHtml,/supportedImageTypes\.includes\(file\.type\.toLowerCase\(\)\)/);
assert.match(publicHtml,/SVG-Dateien sind nicht erlaubt/);
assert.match(publicHtml,/async function receiptImageSignature\(file\)/);
assert.match(publicHtml,/file\.slice\(0,32\)\.arrayBuffer\(\)/);
assert.match(publicHtml,/signature=await receiptImageSignature\(file\)/);
assert.match(publicHtml,/if\(request!==scanRequest\|\|!scanOpen\)return;if\(!signature\)/);
assert.match(publicHtml,/Kein unterstütztes Bild erkannt/);
assert.match(publicHtml,/expectedType&&expectedType!==signature/);
assert.match(publicHtml,/Bildinhalt und gemeldeter Dateityp stimmen nicht überein/);
assert.match(publicHtml,/'image\/heic':'heif','image\/heif':'heif'/);
assert.ok(!publicHtml.includes("file.type.startsWith('image/')"),'Do not accept arbitrary image MIME types');
assert.match(publicHtml,/clearScanPreview\(\);const fileName=/);
assert.match(publicHtml,/Lokale Bildvorschau/);
assert.match(publicHtml,/Ausgewähltes Belegfoto zur manuellen Prüfung/);
assert.match(publicHtml,/new Image\(\)/);
assert.match(publicHtml,/finally\{release\(\)\}/);
assert.match(publicHtml,/validCalendarDate\(date\)/);
assert.match(publicHtml,/kartenzahlung\|barzahlung/);
assert.match(publicHtml,/precedingIsTotal/);
assert.match(publicHtml,/precedingIsNegative/);
assert.match(publicHtml,/id="scan-review"/);
assert.match(publicHtml,/Geprüfte Buchung speichern/);
assert.match(publicHtml,/name="date" type="date"/);
assert.match(publicHtml,/if\(e\.target\.id==='scan-review'\)/);
assert.match(publicHtml,/id="capture-mode"/);
assert.match(publicHtml,/value="manual"/);
assert.match(publicHtml,/value="assisted"/);
assert.match(publicHtml,/value="automatic"/);
assert.match(publicHtml,/Mögliche doppelte Buchung/);
assert.match(publicHtml,/typeof TextDetector==='undefined'/);
assert.ok(publicHtml.includes('id="scan-capability" role="status"'));
assert.match(publicHtml,/Die bisherige Browser-Texterkennung fehlt/);
assert.match(publicHtml,/Dieser Browser bietet TextDetector/);
assert.match(publicHtml,/PDF-Text wird derzeit nicht automatisch erkannt/);
assert.doesNotMatch(publicHtml,/pilot-login\.html|\/auth\/login|Bearer /);
assert.doesNotMatch(publicWorker,/pilot-login\.html/);
assert.match(publicWorker,/key.startsWith\('haushaltsplaner-public-demo-'\)/);
assert.match(publicHtml,/src="\.\/csv-preview\.js"/);
assert.match(publicHtml,/HaushaltsCsvImport\.view\(data\s*,\s*candidate\s*=>/);
const csvPreviewSource=publicRead('csv-preview.js');
assert.match(csvPreviewSource,/function summarizeMonths\(/);
assert.match(csvPreviewSource,/function assessMonthlyCoverage\(/);
assert.match(csvPreviewSource,/duplicateCount=excludedRows\.filter/);
assert.match(csvPreviewSource,/Umbuchungsverdacht/);
assert.match(csvPreviewSource,/function assessUnallocatedCsvRows\(/);
assert.match(csvPreviewSource,/CSV-Zeilen mit besonderem Prüfstatus/);
assert.match(csvPreviewSource,/Gründe unklarer Zeilen/);
assert.match(csvPreviewSource,/Datenqualität · je Bankmonat/);
assert.match(csvPreviewSource,/transferIncome,transferExpenses/);
assert.match(csvPreviewSource,/Umbuchungen offen/);
assert.match(csvPreviewSource,/function summarizeExpenseCategories\(/);
assert.match(csvPreviewSource,/function reconcileExpenseMonths\(/);
assert.match(csvPreviewSource,/function summarizeCategoryTrends\(/);
assert.match(csvPreviewSource,/Kategorienvergleich · drei Bankmonate/);
assert.match(csvPreviewSource,/Spannweite:/);
assert.match(csvPreviewSource,/Median /);
assert.match(csvPreviewSource,/trends\.unassignedMonths\.map/);
assert.match(csvPreviewSource,/unassignedCount\+\+/);
assert.match(csvPreviewSource,/trends\.unassignedRowCount/);
assert.match(csvPreviewSource,/unklare CSV-Zeile\(n\) ohne gültiges Datum, die nicht sicher einem Monat zugeordnet werden können/);
assert.match(csvPreviewSource,/if \(unallocated\.undated\) trends\.incomplete=true/);
assert.match(csvPreviewSource,/Abgleich · Haushaltsausgaben je Monat/);
assert.match(csvPreviewSource,/function detectIrregularRecurringExpenses\(/);
assert.match(csvPreviewSource,/function isLikelyVariableMerchant\(/);
assert.match(csvPreviewSource,/Unregelmäßige Wiederholungen · nur Prüfhinweise/);
assert.match(csvPreviewSource,/function suggestExpenseCategory\(/);
assert.match(csvPreviewSource,/Variable Ausgaben · Kategorienvorschläge/);
assert.match(csvPreviewSource,/Mögliche Umbuchungen/);
assert.match(csvPreviewSource,/Nicht zugeordnet/);
assert.match(csvPreviewSource,/data-csv-category-row/);
assert.match(csvPreviewSource,/data-csv-category-page/);
assert.match(csvPreviewSource,/data-csv-category-filter="toggle"/);
assert.match(csvPreviewSource,/Nur nicht zugeordnete zeigen/);
assert.match(csvPreviewSource,/state\.categoryUnassignedOnly=!state\.categoryUnassignedOnly/);
assert.match(csvPreviewSource,/visibleCategoryRows\.slice/);
assert.match(csvPreviewSource,/visibleUnassignedAmount=visibleCategoryRows\.reduce/);
assert.match(csvPreviewSource,/Offener Betrag:/);
assert.match(csvPreviewSource,/Alle zuordenbaren Ausgaben haben eine Kategorie/);
assert.match(csvPreviewSource,/Händler-Vorschlag\/Vorschläge sind noch ungeprüft/);
assert.match(csvPreviewSource,/Es gibt keine offenen Händler-Vorschläge/);
assert.match(csvPreviewSource,/Die Vollständigkeit der Bankdatei ist damit nicht bestätigt/);
assert.match(csvPreviewSource,/manualCategoryCount=assignableRows\.filter/);
assert.match(csvPreviewSource,/suggestedCategoryCount=assignableRows\.filter/);
assert.match(csvPreviewSource,/mit ungeprüftem Vorschlag/);
assert.match(csvPreviewSource,/state\.categoryUnassignedOnly && !visibleCategoryRows\.length/);
assert.match(csvPreviewSource,/visibleCategoryRows\.slice\(state\.categoryPage\*100/);
assert.match(csvPreviewSource,/state\.categoryPage = 0/);
assert.match(csvPreviewSource,/state\.categoryOverrides\[number\] = el\.value/);
assert.match(csvPreviewSource,/state\.categoryOverrides = \{\}/);
assert.match(csvPreviewSource,/summarizeExpenseCategories\(state\.table, state\.data, state, state\.categoryOverrides\)/);
const csvHelper=require('../public-demo/csv-preview.js');
const categoryFixture={accounts:[{id:1}],categories:['Lebensmittel','Haustiere'],entries:[],fixed:[],transfers:[]};
const categoryTable={headers:['Datum','Text','Betrag'],rows:[['02.11.2026','SPAR','-20,00'],['03.11.2026','Unbekannter Händler','-15,00']]};
const categoryConfig={mapping:{date:0,label:1,amount:2},mode:'amount',accountId:1,month:'2026-11'};
const transferFixture={accounts:[{id:1},{id:2}],categories:[],entries:[],fixed:[],
 transfers:[{date:'2026-11-03',amount:50000,fromId:1,toId:2}]};
const transferTable={headers:['Datum','Text','Betrag'],rows:[
 ['03.11.2026','Übertrag Sparen','-500,00'],
 ['04.11.2026','Einkauf','-20,00'],
 ['05.11.2026','Lohn','+2000,00']
]};
const recurringTransferFixture={...transferFixture,transfers:[
 {date:'2026-09-05',amount:50000,fromId:1,toId:2},
 {date:'2026-10-05',amount:50000,fromId:1,toId:2},
 {date:'2026-11-05',amount:50000,fromId:1,toId:2}
]};
const recurringTransferTable={headers:['Datum','Text','Betrag'],rows:[
 ['05.09.2026','Monatlicher Sparübertrag','-500,00'],
 ['05.10.2026','Monatlicher Sparübertrag','-500,00'],
 ['05.11.2026','Monatlicher Sparübertrag','-500,00']
]};
assert.equal(csvHelper.detectRecurringExpenses(recurringTransferTable,recurringTransferFixture,
 {mapping:{date:0,label:1,amount:2},mode:'amount',accountId:1,month:'2026-11'}).length,0,
 'Recurring internal transfers must never become fixed-cost suggestions');
const transferMonth=csvHelper.summarizeMonths(transferTable,transferFixture,
 {mapping:{date:0,label:1,amount:2},mode:'amount',accountId:1,month:'2026-11'})
 .find(x=>x.month==='2026-11');
assert.equal(transferMonth.income,200000);
assert.equal(transferMonth.expenses,2000);
assert.equal(transferMonth.transferExpenses,50000);
assert.equal(transferMonth.transferCount,1);
assert.equal(transferMonth.balance,198000);
const categoryDefault=csvHelper.summarizeExpenseCategories(categoryTable,categoryFixture,categoryConfig);
assert.equal(categoryDefault.find(x=>x.month==='2026-11').categories.Lebensmittel,2000);
assert.equal(categoryDefault.find(x=>x.month==='2026-11').unassigned,1500);
const categoryCorrected=csvHelper.summarizeExpenseCategories(categoryTable,categoryFixture,categoryConfig,{1:'Haustiere',2:'Lebensmittel'});
assert.equal(categoryCorrected.find(x=>x.month==='2026-11').categories.Haustiere,2000);
assert.equal(categoryCorrected.find(x=>x.month==='2026-11').categories.Lebensmittel,1500);
const irregularTable={headers:['Datum','Text','Betrag'],rows:[
 ['05.09.2026','Strom Abschlag','-45,00'],
 ['05.10.2026','Strom Abschlag','-47,00'],
 ['05.11.2026','Strom Abschlag','-49,00'],
 ['10.10.2026','Verein Beitrag','-20,00'],
 ['10.11.2026','Verein Beitrag','-20,00']
]};
const irregularConfig={...categoryConfig,month:'2026-11'};
const irregularHints=csvHelper.detectIrregularRecurringExpenses(irregularTable,categoryFixture,irregularConfig);
assert.equal(irregularHints.length,2,'Variable amounts and two-month patterns are review hints');
assert.ok(irregularHints.every(x=>x.createPerformed===false && x.status==='Manuell prüfen'));
assert.equal(csvHelper.detectRecurringExpenses(irregularTable,categoryFixture,irregularConfig).length,0);

const skippedMonthTable={headers:['Datum','Text','Betrag'],rows:[
 ['05.09.2026','Abo Lücke','-10,00'],
 ['05.11.2026','Abo Lücke','-10,00'],
 ['08.09.2026','Miete Lücke','-800,00'],
 ['08.10.2026','Miete Lücke','-800,00'],
 ['08.11.2026','Miete Lücke','-800,00']
]};
assert.equal(csvHelper.detectIrregularRecurringExpenses(skippedMonthTable,categoryFixture,irregularConfig).length,0,
  'Missing October must not create a monthly irregular hint');
const weekendTable={headers:['Datum','Text','Betrag'],rows:[
 ['17.08.2026','Monatsabo Wochenende','-12,00'],
 ['15.09.2026','Monatsabo Wochenende','-12,00'],
 ['15.10.2026','Monatsabo Wochenende','-12,00']
]};
assert.equal(csvHelper.detectRecurringExpenses(weekendTable,categoryFixture,
 {...irregularConfig,month:'2026-10'}).length,1,'Saturday August 15 shifted to Monday August 17');
const unrelatedDayTable={headers:['Datum','Text','Betrag'],rows:[
 ['17.08.2026','Abo Sprung','-12,00'],
 ['12.09.2026','Abo Sprung','-12,00'],
 ['15.10.2026','Abo Sprung','-12,00']
]};
assert.equal(csvHelper.detectRecurringExpenses(unrelatedDayTable,categoryFixture,
 {...irregularConfig,month:'2026-10'}).length,0,'Unexplained day jumps are not recurring fixed costs');
assert.equal(csvHelper.detectRecurringExpenses(skippedMonthTable,categoryFixture,irregularConfig).length,1,
  'Three consecutive months remain a strict recurring candidate');

const groceryRepeat={headers:['Datum','Text','Betrag'],rows:[
 ['05.09.2026','SPAR LINZ','-30,00'],
 ['05.10.2026','SPAR LINZ','-30,00'],
 ['05.11.2026','SPAR LINZ','-30,00']
]};
assert.equal(csvHelper.isLikelyVariableMerchant('SPAR LINZ'),true);
assert.equal(csvHelper.detectRecurringExpenses(groceryRepeat,categoryFixture,irregularConfig).length,0,
  'Repeated supermarket shopping must not be suggested as fixed costs');
assert.equal(csvHelper.detectIrregularRecurringExpenses(groceryRepeat,categoryFixture,irregularConfig).length,0,
  'Repeated supermarket shopping must not be labeled a recurring-payment hint');
assert.equal(csvHelper.summarizeExpenseCategories(groceryRepeat,categoryFixture,irregularConfig)
 .find(x=>x.month==='2026-11').categories.Lebensmittel,3000);
const outlierTrend=csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{Freizeit:5000}},
 {month:'2026-10',categories:{Freizeit:6000}},
 {month:'2026-11',categories:{Freizeit:40000}}
],[{month:'2026-09',ready:true},{month:'2026-10',ready:true},{month:'2026-11',ready:true}]);
assert.equal(outlierTrend.rows[0].median,6000);
assert.equal(outlierTrend.rows[0].average,17000);
const evenTrend=csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{Freizeit:100}},
 {month:'2026-10',categories:{Freizeit:200}}
],[{month:'2026-09',ready:true},{month:'2026-10',ready:true}]);
assert.equal(evenTrend.rows[0].median,150);
const qualityBreakdown=csvHelper.assessMonthlyCoverage([{
 month:'2026-11',reviewed:2,excluded:3,transferCount:1,duplicateCount:2,unclearCount:1
}])[0];
assert.equal(qualityBreakdown.unresolved,4);
assert.equal(qualityBreakdown.duplicateCount,2);
assert.equal(qualityBreakdown.unclearCount,1);
assert.equal(qualityBreakdown.transferCount,1);
assert.equal(qualityBreakdown.ready,false);
const orphanRows=csvHelper.assessUnallocatedCsvRows({items:[
 {status:'Unklar',date:''},{status:'Außerhalb Zeitraum',date:'2026-01-01'},
 {status:'Vor Startsaldo',date:'2026-09-01'},{status:'Neu',date:'2026-11-01'}
]});
assert.deepEqual(orphanRows,{unclarified:1,undated:1,datedUnclear:0,reasonCounts:[{reason:'Grund nicht angegeben',count:1}],outside:1,beforeOpening:1,hasUnclarified:true});
const datedOrphanRows=csvHelper.assessUnallocatedCsvRows({items:[
 {status:'Unklar',date:'2026-11-12'},{status:'Unklar',date:''}
]});
assert.equal(datedOrphanRows.undated,1);
assert.equal(datedOrphanRows.datedUnclear,1);
const groupedOrphans=csvHelper.assessUnallocatedCsvRows({items:[
 {status:'Unklar',date:'',reason:'Ungültiges Datum'},
 {status:'Unklar',date:'',reason:'Ungültiges Datum'},
 {status:'Unklar',date:'2026-11-02',reason:'Ungültiger Betrag'}
]});
assert.deepEqual(groupedOrphans.reasonCounts,[
 {reason:'Ungültiges Datum',count:2},{reason:'Ungültiger Betrag',count:1}
]);
const unusualReasons=csvHelper.assessUnallocatedCsvRows({items:[
 {status:'Unklar',date:'',reason:'__proto__'},
 {status:'Unklar',date:'',reason:'constructor'},
 {status:'Unklar',date:'',reason:'__proto__'}
]});
assert.deepEqual(unusualReasons.reasonCounts,[
 {reason:'__proto__',count:2},{reason:'constructor',count:1}
]);
assert.equal(csvHelper.assessUnallocatedCsvRows({items:[]}).hasUnclarified,false);
const coverage=csvHelper.assessMonthlyCoverage([
 {month:'2026-09',reviewed:0,transferCount:0,excluded:0},
 {month:'2026-10',reviewed:2,transferCount:1,excluded:1},
 {month:'2026-11',reviewed:3,transferCount:0,excluded:0}
]);
assert.equal(coverage[0].status,'Keine CSV-Umsätze');
assert.equal(coverage[0].ready,false);
assert.equal(coverage[1].unresolved,2);
assert.equal(coverage[1].ready,false);
assert.equal(coverage[2].ready,true);
const trend=csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{Lebensmittel:1000}},
 {month:'2026-10',categories:{Lebensmittel:2000,Haustiere:300}},
 {month:'2026-11',categories:{Lebensmittel:3000}}
],[{empty:false,ready:true},{empty:false,ready:true},{empty:false,ready:true}]);
assert.equal(trend.incomplete,false);
assert.deepEqual(trend.incompleteMonths,[]);
assert.deepEqual(trend.rows.find(x=>x.category==='Lebensmittel').amounts,[1000,2000,3000]);
assert.equal(trend.rows.find(x=>x.category==='Lebensmittel').average,2000);
assert.equal(trend.rows.find(x=>x.category==='Lebensmittel').minimum,1000);
assert.equal(trend.rows.find(x=>x.category==='Lebensmittel').maximum,3000);
assert.equal(trend.rows.find(x=>x.category==='Lebensmittel').range,2000);
assert.equal(trend.rows.find(x=>x.category==='Lebensmittel').median,2000);
assert.equal(trend.rows.find(x=>x.category==='Haustiere').median,0);
assert.equal(trend.rows.find(x=>x.category==='Haustiere').minimum,0);
assert.equal(trend.rows.find(x=>x.category==='Haustiere').maximum,300);
assert.equal(trend.rows.find(x=>x.category==='Haustiere').average,100);
const incompleteCategoryTrend=csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{Lebensmittel:1000},unassigned:400,fixedCandidates:500},
 {month:'2026-10',categories:{},unassigned:100,fixedCandidates:0}
],[{empty:false,ready:true},{empty:false,ready:true}]);
assert.equal(incompleteCategoryTrend.unassignedTotal,500);
assert.equal(incompleteCategoryTrend.unassignedRowCount,0);
assert.deepEqual(incompleteCategoryTrend.unassignedMonths,[{month:'2026-09',amount:400,count:0},{month:'2026-10',amount:100,count:0}]);
assert.equal(incompleteCategoryTrend.fixedCandidateTotal,500);
const countedTrend=csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{},unassigned:800,unassignedCount:3},
 {month:'2026-10',categories:{},unassigned:200,unassignedCount:1}
],[{month:'2026-09',ready:true},{month:'2026-10',ready:true}]);
assert.equal(countedTrend.unassignedRowCount,4);
assert.deepEqual(countedTrend.unassignedMonths,[
 {month:'2026-09',amount:800,count:3},{month:'2026-10',amount:200,count:1}
]);
assert.equal(csvHelper.summarizeCategoryTrends([],[]).rows.length,0);

assert.equal(csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{}},{month:'2026-10',categories:{}},{month:'2026-11',categories:{}}
],[{empty:true,ready:false},{empty:false,ready:true},{empty:false,ready:true}]).incomplete,true);
assert.deepEqual(csvHelper.summarizeCategoryTrends([
 {month:'2026-09',categories:{}},{month:'2026-10',categories:{}},{month:'2026-11',categories:{}}
],[{month:'2026-09',empty:true,ready:false},{month:'2026-10',empty:false,ready:true},{month:'2026-11',empty:false,ready:true}]).incompleteMonths,['2026-09']);
const reconcileMonthly=csvHelper.summarizeMonths(categoryTable,categoryFixture,categoryConfig);
const reconcileCategories=csvHelper.summarizeExpenseCategories(categoryTable,categoryFixture,categoryConfig,{1:'Haustiere'});
const reconciliation=csvHelper.reconcileExpenseMonths(reconcileMonthly,reconcileCategories);
assert.ok(reconciliation.every(x=>x.matched && x.difference===0));
assert.equal(reconciliation.find(x=>x.month==='2026-11').expenses,3500);
const inconsistent=csvHelper.reconcileExpenseMonths([{month:'2026-11',expenses:3500}],
 [{month:'2026-11',categories:{Haustiere:2000},unassigned:0,fixedCandidates:0}]);
assert.equal(inconsistent[0].matched,false);
assert.equal(inconsistent[0].difference,1500);
const categoryCleared=csvHelper.summarizeExpenseCategories(categoryTable,categoryFixture,categoryConfig,{1:''});
assert.equal(categoryCleared.find(x=>x.month==='2026-11').unassigned,3500);

assert.match(csvPreviewSource,/Monatsauswertung · getrennte Bankmonate/);
assert.match(csvPreviewSource,/reviewed:eligible\.length,transferCount:transferRows\.length,transferIncome,transferExpenses,\s*excluded:excludedRows\.length,duplicateCount,unclearCount/);
assert.match(csvPreviewSource,/summarizeMonths, assessMonthlyCoverage, assessUnallocatedCsvRows, suggestExpenseCategory, summarizeExpenseCategories, summarizeCategoryTrends, reconcileExpenseMonths, isLikelyVariableMerchant, detectRecurringExpenses/);
assert.match(publicHtml,/data-action="copy-next-budget"/);
assert.match(publicHtml,/data-action="copy-next-income"/);
assert.match(publicHtml,/data-action="copy-next-plan"/);
assert.match(publicHtml,/if\(act==='copy-next-plan'\)/);
assert.match(publicHtml,/data-action="confirm-next-plan"/);
assert.match(publicHtml,/id="plan-copy-count"/);
assert.match(publicHtml,/value="6"/);
assert.match(publicHtml,/planPreviewCount=e\.target\.value==='6'\?6/);
assert.match(publicHtml,/const planCopyTargets=/);

const planHelperMatch=publicHtml.match(/const planCopyTargets=([^\n]+);\nconst contractOpenReviews=/);
assert.ok(planHelperMatch,'Plan-copy calculation must remain extractable for behavioral tests');
const nextMonthForTest=month=>{const [year,m]=month.split('-').map(Number);return (year+(m===12?1:0))+'-'+String(m===12?1:m+1).padStart(2,'0')};
const planFixture={
  categories:['Lebensmittel','Haustiere'],
  plannedIncome:{'2026-12':320000,'2027-01':0},
  variableBudgets:{'2026-12':{Lebensmittel:40000,Haustiere:10000},'2027-01':{Lebensmittel:45000},'2027-03':{Haustiere:0}}
};
const planCopyForTest=new Function('data','nextMonth','return ('+planHelperMatch[1]+')')(planFixture,nextMonthForTest);
const planResult=planCopyForTest('2026-12',3);
assert.deepEqual(planResult.targets.map(t=>t.month),['2027-01','2027-02','2027-03'],'December rollover and three distinct targets');
assert.deepEqual(planResult.targets.map(t=>t.copyIncome),[false,true,true],'Explicit zero income is a protected existing target');
assert.deepEqual(planResult.targets.map(t=>t.missing),[['Haustiere'],['Lebensmittel','Haustiere'],['Lebensmittel']],'Each target independently preserves existing category values, including zero');
assert.deepEqual(planResult.targets[0].preserved,['Lebensmittel']);
const sixMonthResult=planCopyForTest('2026-12',6);
assert.deepEqual(sixMonthResult.targets.map(t=>t.month),['2027-01','2027-02','2027-03','2027-04','2027-05','2027-06']);
assert.equal(sixMonthResult.targets[5].copyIncome,true);
assert.deepEqual(sixMonthResult.targets[5].missing,['Lebensmittel','Haustiere']);

assert.match(publicHtml,/for\(const t of plan\.targets\)/);
assert.match(publicHtml,/data-action="cancel-next-plan"/);
assert.match(publicHtml,/if\(act==='confirm-next-plan'\)/);
assert.match(publicHtml,/if\(act==='cancel-next-plan'\)/);
assert.match(publicHtml,/Wird übernommen/);
assert.match(publicHtml,/Bleibt unverändert/);



assert.match(publicHtml,/if\(act==='copy-next-income'\)/);
assert.match(publicHtml,/Object\.hasOwn\(data\.plannedIncome\|\|\{\},targetMonth\)/);
assert.match(publicHtml,/if\(act==='copy-next-budget'\)/);
assert.match(publicHtml,/Object\.hasOwn\(target,category\)/);
assert.match(publicWorker,/csv-preview\.js/);
assert.ok(fs.existsSync(path.join(publicDemoRoot,'csv-preview.js')));
for(const file of ['index.html','manifest.webmanifest','icon.svg','service-worker.js'])assert.ok(fs.existsSync(path.join(publicDemoRoot,file)));
for (const [name,source] of [['offline demo',html],['public demo',publicHtml],['pilot login',pilotLogin]]) {
  const scripts=[...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length>0,name+' must contain inline scripts');
  for (const [,code] of scripts) new vm.Script(code,{filename:name+'.js'});
}
for (const [name,source] of [['offline worker',sw],['public worker',publicWorker]])new vm.Script(source,{filename:name+'.js'});
// Behavioral regression tests: execute the real public-demo parser with fictional receipts.
const parserStart=publicHtml.indexOf('const suggestReceiptCategory=text=>');
const parserEnd=publicHtml.indexOf("\ndocument.addEventListener('click'",parserStart);
const moneyStart=publicHtml.indexOf('const parseMoney=v=>');
const moneyEnd=publicHtml.indexOf('\n',moneyStart);
assert.ok(parserStart>0&&parserEnd>parserStart&&moneyStart>0,'Receipt parser source found');
const parserContext=vm.createContext({data:{categories:['Lebensmittel','Mobilität','Gesundheit','Haustiere','Haushalt & Drogerie','Wohnen','Kleidung']},Date});
vm.runInContext(publicHtml.slice(moneyStart,moneyEnd)+'\n'+publicHtml.slice(parserStart,parserEnd)+'\nthis.testReceipt=extractReceipt;',parserContext);
const receipt=parserContext.testReceipt;
const dateStart=publicHtml.indexOf('const validCalendarDate=date=>');
const dateEnd=publicHtml.indexOf('\n',dateStart);
assert.ok(dateStart>0&&dateEnd>dateStart);
vm.runInContext(publicHtml.slice(dateStart,dateEnd)+'\nthis.testCalendarDate=validCalendarDate;',parserContext);
for(const [value,expected] of [['2024-02-29',true],['2026-02-29',false],['2026-04-31',false],['2026-11-17',true],['2026-13-01',false]])assert.equal(parserContext.testCalendarDate(value),expected,value);

const categoryCases=[
 ['Tierarztpraxis Fellfreund\nRechnungsbetrag 86,40','Haustiere',false],
 ['Veterinär Klinik\nGesamt 52,10','Haustiere',false],
 ['Fressnapf Tierbedarf\nGesamt 18,20','Haustiere',false],
 ['SPAR Lebensmittel\nGesamt 5,77','Lebensmittel',false],
 ['BILLA\nGesamt 14,99','Lebensmittel',false],
 ['Apotheke am Markt\nGesamt 8,90','Gesundheit',false],
 ['Tierarztpraxis und SPAR\nGesamt 11,00','Lebensmittel',true],
 ['Unbekanntes Geschäft\nGesamt 3,20','Lebensmittel',true]
];
for(const [input,category,uncertain] of categoryCases){const result=receipt(input);assert.equal(result?.category,category,input+' category');assert.equal(result?.categoryUncertain,uncertain,input+' category uncertainty');assert.ok(result?.categoryReason,input+' category explanation')}
const cases=[
  {name:'total before card payment',input:'BILLA\n12.11.2026\nNetto 20,75\nMwSt 4,15\nGesamt 24,90\nKartenzahlung 24,90',amount:2490,date:'2026-11-12'},
  {name:'sum beats cash tendered',input:'SPAR\nEndsumme 9,80\nGegeben 20,00\nRückgeld 10,20',amount:980},
  {name:'tax line is not total',input:'APOTHEKE\nMwSt 3,00\nZu zahlen 18,00',amount:1800},
  {name:'invalid calendar date ignored',input:'Markt\n31.02.2026\nGesamt 8,40',amount:840,date:''},
  {name:'leap day recognized',input:'Markt\n29.02.2024\nTotal 6,20',amount:620,date:'2024-02-29'},
  {name:'negative-only lines ignored',input:'NETTO 15,00\nMWST 3,00',amount:null},
  {name:'no monetary value',input:'Ein Beleg ohne Beträge',amount:null},
  {name:'grouped euro thousands',input:'Beispielmarkt\nGesamt 1.234,56 EUR',amount:123456,uncertain:false},
  {name:'grouped space thousands',input:'Beispielmarkt\nGesamt 1 234,56 EUR',amount:123456,uncertain:false},
  {name:'date must not be an amount',input:'Markt\n12.11.2026',amount:null},
  {name:'date inside line is not price',input:'Markt\nDatum 12.11.2026',amount:null},
  {name:'date and total on same line',input:'Markt\nDatum 12.11.2026 Gesamt 7,80',amount:780,date:'2026-11-12',uncertain:false},
  {name:'date and item price on same line',input:'Markt\n12.11.2026 Brot 2,40',amount:240,uncertain:true},
  {name:'two totals on same line are ambiguous',input:'Markt\nGesamt 19,90 Rabattierter Gesamtpreis 17,90',amount:1990,uncertain:true,reason:'einer Zeile'},
  {name:'same total repeated on line is unambiguous',input:'Markt\nGesamt 19,90 EUR / 19,90 EUR',amount:1990,uncertain:false},
  {name:'seven-digit ungrouped amount not truncated',input:'Markt\nGesamt 1234567,89',amount:null},
  {name:'long identifier not interpreted as total',input:'Markt\nGesamt Belegnummer 123456789,00',amount:null},
  {name:'properly grouped million amount beyond demo limit',input:'Markt\nGesamt 1.234.567,89',amount:null},
  {name:'invoice total',input:'Musterrechnung\nNetto 90,00\nMwSt 18,00\nRechnungsbetrag 108,00 EUR',amount:10800,uncertain:false},
  {name:'invoice total on next line',input:'Musterrechnung\nFälliger Betrag:\n1.234,56 EUR\nMwSt 205,76',amount:123456,uncertain:false},
  {name:'payment due wording',input:'Musterrechnung\nZu bezahlen 24,80 EUR\nNetto 20,67',amount:2480,uncertain:false},
  {name:'total on next line',input:'Markt\nGesamt:\n24,90 EUR\nKartenzahlung\n24,90',amount:2490,uncertain:false},
  {name:'tax on next line is excluded',input:'Markt\nMwSt:\n3,00\nGesamt:\n18,00',amount:1800,uncertain:false},
  {name:'negative multiline only',input:'Markt\nMwSt:\n3,00\nGegeben:\n20,00',amount:null},
  {name:'ambiguous totals flagged',input:'Markt\nGesamt 12,00\nGesamt 15,00',amount:1500,uncertain:true,reason:'Summen'},
  {name:'only prices flagged',input:'Markt\nBrot 2,50\nMilch 3,20',amount:320,uncertain:true,reason:'Keine eindeutig'},
  {name:'clear total not flagged',input:'Markt\nBrot 2,50\nGesamt 2,50',amount:250,uncertain:false}
];
for(const test of cases){
  const result=receipt(test.input);
  assert.equal(result?.amount??null,test.amount,test.name);
  if(test.date!==undefined)assert.equal(result?.date,test.date,test.name+' date');
  if(result)assert.equal(result.scope,'private',test.name+' privacy');
  if(test.uncertain!==undefined){assert.equal(result?.uncertain,test.uncertain,test.name+' uncertainty');assert.equal(Boolean(result?.uncertaintyReason),test.uncertain,test.name+' reason presence');}
  if(test.reason)assert.match(result.uncertaintyReason,new RegExp(test.reason),test.name+' reason');
}
// Verhaltensprüfungen mit fiktiven Bytefolgen, keine Geräte- oder Decoder-Tests.
const signatureStart=publicHtml.indexOf('async function receiptImageSignature(file)');
const signatureEnd=publicHtml.indexOf("let tab='home'",signatureStart);
assert.ok(signatureStart>=0&&signatureEnd>signatureStart,'Image signature function found');
const signatureContext=vm.createContext({Uint8Array});
vm.runInContext(publicHtml.slice(signatureStart,signatureEnd)+';this.checkSignature=receiptImageSignature;',signatureContext);
const signatureCases=[
 ['jpeg',[0xff,0xd8,0xff,0x00],'jpeg'],
 ['png',[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a],'png'],
 ['webp',Array.from(Buffer.from('RIFF0000WEBP')),'webp'],
 ['gif87',Array.from(Buffer.from('GIF87a')),'gif'],
 ['gif89',Array.from(Buffer.from('GIF89a')),'gif'],
 ['bmp',Array.from(Buffer.from('BM')),'bmp'],
 ['heic',Array.from(Buffer.from('0000ftypheic')),'heif'],
 ['heix',Array.from(Buffer.from('0000ftypheix')),'heif'],
 ['mif1',Array.from(Buffer.from('0000ftypmif1')),'heif'],
 ['svg',Array.from(Buffer.from('<svg xmlns=')),null],
 ['renamed text',Array.from(Buffer.from('Hello, I am not a JPEG')),null],
 ['empty',[],null],
 ['truncated png',[0x89,0x50,0x4e],null]
];
async function testImageSignatures(){
 for(const [name,bytes,expected] of signatureCases){
  const file={slice:()=>({arrayBuffer:async()=>Uint8Array.from(bytes).buffer})};
  assert.equal(await signatureContext.checkSignature(file),expected,'Image signature: '+name);
 }
}
testImageSignatures().then(()=>console.log('PWA shell and image signature checks passed (not a device or security test).')).catch(error=>{console.error(error);process.exitCode=1});


assert.match(publicHtml,/archive=readReceiptArchive\(\)/);
assert.match(publicHtml,/data,archive,photos/);

assert.match(publicHtml,/const monthSummary=month=>/);
assert.match(publicHtml,/Finanzen, die zu dir passen/);
assert.match(publicHtml,/Finanzen, die zu dir passen/);
assert.match(publicHtml,/Finanzen, die zu dir passen/);

assert.match(publicHtml,/const accountOwner=a=>/);
assert.match(publicHtml,/name="owner"/);
assert.match(publicHtml,/Finanzen, die zu dir passen/);
assert.match(publicHtml,/accountOwner\(x\)/);

assert.match(publicHtml,/id="transfer-form"/);
assert.match(publicHtml,/if\(act==='delete-transfer'\)/);
assert.match(publicHtml,/data\.transfers\|\|\[\]/);
assert.match(publicHtml,/t\.fromId!==t\.toId/);
assert.match(publicHtml,/Interne Umbuchung erfassen/);

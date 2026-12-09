'use strict';const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const s=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');test('Finance hub and entry points are wired',()=>{for(const name of ['finance-income','go-fixed','finance-everyday','finance-accounts'])assert.ok(s.includes('data-action="'+name+'"'));assert.match(s,/if\(act==='finance-accounts'\)/);assert.match(s,/if\(tab==='entries'&&!editing\)/);});test('Start guide opens finance area',()=>{assert.match(s,/Dein Monatsüberblick/);assert.match(s,/data-action="go-private"/);});
test('Private and shared booking views are filters, not separate account balances',()=>{assert.match(s,/entry-scope-filter/);assert.match(s,/entryScopeFilter==='shared'\?x\.scope==='shared'/);assert.match(s,/Der Filter betrifft nur die Buchungsliste/);assert.match(s,/Noch keine Verbindung zu einer zweiten Person/);});
test('CSV preview and bank reconciliation are grouped under receipts',()=>{const start=s.indexOf("if(tab==='receipts'){const archived="),end=s.indexOf("if(tab==='more')",start);assert.ok(start>=0&&end>start);const receipts=s.slice(start,end);assert.match(receipts,/csvStatementPanel\(\)/);assert.match(receipts,/Bank & Belege abgleichen/);const accounts=s.slice(s.indexOf("if(page==='accounts')"),s.indexOf("if(page==='entries')"));assert.doesNotMatch(accounts,/HaushaltsCsvImport\.view/);});

test('Profile and sharing navigation does not claim live login or sync',()=>{assert.match(s,/data-section="identity"/);assert.match(s,/if\(page==='identity'\)/);assert.match(s,/keine Anmeldung und keine Synchronisierung/);assert.match(s,/bestehenden lokalen Buchungen werden nicht automatisch hochgeladen/);});

test('Opening More exposes its subsection chooser after leaving Finances',()=>{
 assert.match(s,/const currentSection=\(\)=>tab==='more'\?\(section==='categories'\?'categories':section==='fixed'\?'fixed':section==='identity'\?'identity':section==='accounts'\?'accounts':'more'\): 'entries';/);
 assert.match(s,/const nav=e\.target\.closest\?\.\('\[data-tab="more"\]'\);/);
 assert.match(s,/data-section="fixed"/);
 assert.match(s,/data-section="categories"/);
});

test('Home presents two distinct concise finance areas and shared tab shows only shared entries',()=>{
 assert.match(s,/data-action="go-private"/);
 assert.match(s,/renderBase=render/);
 assert.match(s,/savingsGoalsPanel\(\)/);
 assert.match(s,/data-tab="shared"/);
 assert.match(s,/if\(tab==='shared'\)/);
 assert.match(s,/entriesInMonth\(selectedMonth\)\.filter\(x=>x\.scope==='shared'\)/);
 assert.match(s,/data-tab="shared"><span class="nav-symbol"/);
 assert.match(s,/data-tab="receipts">Belege & Dokumente/);
 assert.match(s,/Private Buchungen bleiben privat/);
});

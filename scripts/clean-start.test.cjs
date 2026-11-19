'use strict';const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const s=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');test('Start screen is a guide, not a duplicate dashboard',()=>{const start=s.slice(s.indexOf('function render(){'),s.indexOf("if(tab==='receipts'){",s.indexOf('function render(){')));assert.match(start,/if\(tab==='home'\)/);assert.match(start,/Finanzen, die zu dir passen/);assert.doesNotMatch(start,/dashboardOverview\(selectedMonth\)/);assert.doesNotMatch(start,/Nach Fixkosten eingeplantes Geld/);});test('Guide links to actual app tabs',()=>{assert.match(s,/data-tab="receipts"/);assert.match(s,/data-action="go-private"/);});
test('Empty start is explicit and document capture has clear shortcuts',()=>{
 assert.match(s,/id="reset-demo">Buchungen auf null setzen/);
 assert.match(s,/localStorage\.removeItem\(PREVIOUS_KEY\)/);
 assert.match(s,/localStorage\.setItem\(KEY,JSON\.stringify\(data\)\)/);
 assert.match(s,/data-action="open-bank-doc"/);
 assert.match(s,/data-action="scan">▣ Beleg fotografieren/);
 assert.match(s,/if\(act==='open-bank-doc'\)/);
 assert.match(s,/Hinweise zur Testversion/);
});

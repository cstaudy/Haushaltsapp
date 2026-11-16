// Ausführen: node --test mobile/tests/moneyRules.test.cjs (vom Repo-Stamm)
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/moneyRules.js'),'utf8');
const modulePromise=import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('Geldeingang reduziert Minus, dann Guthaben',async()=>{
 const {checkedBalanceChange:change}=await modulePromise;
 assert.equal(change(-20000,10000,'in'),-10000);
 assert.equal(change(-10000,15000,'in'),5000);
 assert.equal(change(5000,3000,'out'),2000);
});
test('Ausgang erhöht Minus rechnerisch korrekt',async()=>{
 const {checkedBalanceChange:change}=await modulePromise;
 assert.equal(change(-20000,5000,'out'),-25000);
});
test('Beträge müssen positive sichere Cent-Ganzzahlen sein',async()=>{
 const {checkedBalanceChange:change}=await modulePromise;
 for(const n of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>change(100,n,'in'));
 assert.throws(()=>change(Number.MAX_SAFE_INTEGER,1,'in'));
 assert.throws(()=>change(100,1,'other'));
});
test('Sparübertrag vermindert Quellkonto genau einmal',async()=>{
 const {previewSavingsTransfer:transfer}=await modulePromise;
 assert.equal(transfer(20000,5000),15000);
 assert.equal(transfer(-20000,5000),-25000);
});

test('Kontobuchungen und Stornierungen stellen den exakten Centbetrag wieder her',async()=>{
 const {bookingBalanceAfter,reversedBookingBalance}=await modulePromise;
 for(const [balance,amount,kind,expected] of [[50000,4000,'expense',46000],[-25000,10000,'income',-15000],[-15000,3000,'expense',-18000]]){
  assert.equal(bookingBalanceAfter(balance,amount,kind),expected);
  assert.equal(reversedBookingBalance(expected,amount,kind),balance);
 }
});

test('Umbuchung erhält die Summe beider Konten und ist umkehrbar',async()=>{
 const {previewAccountTransfer,checkedBalanceChange}=await modulePromise;
 for(const [from,to,amount] of [[10000,20000,3000],[-20000,5000,4000],[0,-9000,1000]]){
  const next=previewAccountTransfer(from,to,amount);
  assert.equal(next.from+next.to,from+to);
  assert.equal(checkedBalanceChange(next.from,amount,'in'),from);
  assert.equal(checkedBalanceChange(next.to,amount,'out'),to);
 }
});


test('Umbuchung erlaubt zwei einzeln gültige Salden auch bei großer Gesamtsumme',async()=>{
 const {previewAccountTransfer}=await modulePromise;
 const high=Number.MAX_SAFE_INTEGER-100;
 assert.deepEqual(previewAccountTransfer(high,high,50),{from:high-50,to:high+50});
});

test('Umbuchung verwirft Überlauf auf jedem beteiligten Konto',async()=>{
 const {previewAccountTransfer}=await modulePromise;
 assert.throws(()=>previewAccountTransfer(100,Number.MAX_SAFE_INTEGER,1));
 assert.throws(()=>previewAccountTransfer(-Number.MAX_SAFE_INTEGER,100,1));
});

test('Buchung und Storno sind für viele Beträge exakt umkehrbar',async()=>{
 const {bookingBalanceAfter,reversedBookingBalance}=await modulePromise;
 for(const balance of [-99999999,-1,0,1,99999999]){
  for(const amount of [1,99,100,101,999999]){
   for(const kind of ['income','expense']){
    const changed=bookingBalanceAfter(balance,amount,kind);
    assert.equal(reversedBookingBalance(changed,amount,kind),balance);
   }
  }
 }
});

import {compareBankPaymentToPayroll} from './bank-statement.mjs';

const MAX_RECORDS=36;
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const monthPattern=/^\d{4}-(0[1-9]|1[0-2])$/;
const validDate=value=>datePattern.test(value)&&Number.isFinite(Date.parse(`${value}T00:00:00Z`))&&new Date(`${value}T00:00:00Z`).toISOString().slice(0,10)===value;
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
const keyOf=({payrollMonth,paymentDate,paymentCents})=>`bank-${payrollMonth}-${paymentDate}-${paymentCents}`;

export const emptyBankReconciliationHistory=()=>({version:1,records:[]});

export function validateBankReconciliationHistory(value){
 if(!exact(value,['version','records'])||value.version!==1||!Array.isArray(value.records)||value.records.length>MAX_RECORDS)throw new Error('Bankabgleich-Verlauf ungültig.');
 const seen=new Set();
 const records=value.records.map(record=>{
  const keys=['version','id','payrollMonth','paymentDate','paymentCents','reportedNetCents','differenceCents','exactMatch','possibleDuplicate','description','checkedOn'];
  if(!exact(record,keys)||record.version!==1||!monthPattern.test(record.payrollMonth)||!validDate(record.paymentDate)||!validDate(record.checkedOn)||!Number.isSafeInteger(record.paymentCents)||record.paymentCents<=0||!Number.isSafeInteger(record.reportedNetCents)||record.reportedNetCents<=0||record.differenceCents!==record.paymentCents-record.reportedNetCents||record.exactMatch!==(record.differenceCents===0)||typeof record.possibleDuplicate!=='boolean'||typeof record.description!=='string'||record.description.length>120||/[\u0000-\u001f\u007f]/.test(record.description)||record.id!==keyOf(record))throw new Error('Bankabgleich-Eintrag ungültig.');
  if(seen.has(record.id))throw new Error('Doppelter Bankabgleich im Verlauf.');
  seen.add(record.id);
  return Object.freeze({...record});
 });
 return Object.freeze({version:1,records:Object.freeze(records.sort((a,b)=>b.paymentDate.localeCompare(a.paymentDate)||b.payrollMonth.localeCompare(a.payrollMonth)))});
}

export function addBankReconciliation(history,{transaction,payrollMonth,reportedNetCents,confirmed=false,checkedOn=new Date().toISOString().slice(0,10)}={}){
 const current=validateBankReconciliationHistory(history);
 const comparison=compareBankPaymentToPayroll({transaction,payrollMonth,reportedNetCents,confirmed});
 if(!validDate(checkedOn))throw new Error('Prüfdatum ungültig.');
 const description=String(transaction.description||'').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,120);
 const fields={payrollMonth,paymentDate:comparison.paymentDate,paymentCents:comparison.paymentCents,description};
 const id=keyOf(fields);
 if(current.records.some(record=>record.id===id))throw new Error('Dieser Bankabgleich ist bereits gespeichert.');
 const record=Object.freeze({version:1,id,...fields,reportedNetCents:comparison.reportedNetCents,differenceCents:comparison.differenceCents,exactMatch:comparison.exactMatch,possibleDuplicate:comparison.possibleDuplicate,checkedOn});
 return validateBankReconciliationHistory({version:1,records:[record,...current.records].slice(0,MAX_RECORDS)});
}

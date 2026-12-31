import {validMonth} from './calendar.mjs';

export function payrollIncomeDraft({month,amountCents,confirmed,bookedOn,source='confirmed-payroll-review'}={}){
 if(!validMonth(month)||confirmed!==true)throw Error('Zuerst einen bestätigten Monatsvergleich auswählen');
 if(!Number.isSafeInteger(amountCents)||amountCents<=0||amountCents>9999999999)throw Error('Netto-Istbetrag fehlt oder ist ungültig');
 if(typeof bookedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(bookedOn)||new Date(`${bookedOn}T00:00:00.000Z`).toISOString().slice(0,10)!==bookedOn)throw Error('Buchungsdatum ungültig');
 if(!['confirmed-payroll-review','confirmed-bank-statement'].includes(source))throw Error('Unbekannte Einnahmequelle');
 return Object.freeze({type:'income',financeScope:'private',amountCents,date:bookedOn,month,description:`${source==='confirmed-bank-statement'?'Bankeingang laut Kontoauszug':'Nettoeinkommen laut LohnCheck'} · ${month}`,source});
}

import {validMonth} from './calendar.mjs';

export function privateIncomeDraft({month,reportedNetCents,confirmed}){
 if(confirmed!==true)throw Error('Netto erst nach ausdrücklicher Bestätigung übernehmen.');
 if(!validMonth(month))throw Error('Abrechnungsmonat ungültig.');
 if(!Number.isSafeInteger(reportedNetCents)||reportedNetCents<1||reportedNetCents>9999999999)throw Error('Kein gültiger positiver Nettobetrag vorhanden.');
 return Object.freeze({entryType:'income',amountCents:reportedNetCents,description:`Netto aus LohnCheck · ${month}`,entryScope:'private',financeScope:'private',month});
}

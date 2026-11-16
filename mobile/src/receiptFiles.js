// Datei-Validierung und Aufräumen ohne Einfluss auf Finanzbuchungen.
export const MAX_RECEIPT_BYTES=15*1024*1024;
export function receiptExtension(mime){
 const map={'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png'};
 if(!Object.prototype.hasOwnProperty.call(map,mime))throw Error('Nur PDF, JPG und PNG erlaubt');
 return map[mime];
}
export function validateReceiptSize(size){
 if(!Number.isSafeInteger(size)||size<=0||size>MAX_RECEIPT_BYTES)throw Error('Beleg ist leer, zu groß (maximal 15 MB) oder die Dateigröße ist unbekannt');
 return size;
}
export function receiptLocalName(householdId,stamp,token,mime){
 if(!Number.isSafeInteger(Number(householdId))||Number(householdId)<=0||!Number.isSafeInteger(stamp)||!/^[a-z0-9]{6,40}$/.test(token))throw Error('Ungültiger Dateiname');
 return String(householdId)+'_'+stamp+'_'+token+receiptExtension(mime);
}
export function safeReceiptName(name){
 return typeof name==='string'&&/^\d+_\d+_[a-z0-9]{6,40}\.(pdf|jpg|png)$/.test(name);
}
export function orphanReceiptNames(existingNames,referencedNames){
 const refs=new Set(referencedNames);
 return existingNames.filter(n=>safeReceiptName(n)&&!refs.has(n));
}

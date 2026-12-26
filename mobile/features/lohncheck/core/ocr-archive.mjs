import {reviewConfirmedOcr} from './ocr-review.mjs';
import {historyRecordFromReview,historyPut,validateHistory} from './history.mjs';
export const emptyOcrArchive=()=>({version:1,records:[]});
export function archiveConfirmedOcr(history,args,reviewed,confirmed,replace=false){
 if(confirmed!==true)throw Error('Archivierung ausdrücklich bestätigen.');
 const record=historyRecordFromReview(reviewConfirmedOcr(args));
 if(!reviewed||JSON.stringify(record)!==JSON.stringify(historyRecordFromReview(reviewed)))throw Error('Monatsprüfung hat sich geändert. Erneut prüfen.');
 return historyPut(history,record,replace);
}
export function encodeOcrArchive(history,confirmed){
 if(confirmed!==true)throw Error('Unverschlüsselten Archivexport ausdrücklich bestätigen.');
 return JSON.stringify(validateHistory(history),null,2)+'\n';
}
export function decodeOcrArchive(text){
 if(typeof text!=='string'||text.length>1000000)throw Error('Archiv fehlt oder ist zu groß.');
 return validateHistory(JSON.parse(text));
}

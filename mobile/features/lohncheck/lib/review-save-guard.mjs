import {historyPut,historyRecordFromReview} from '../core/history.mjs';
// A delayed confirmation is valid only for the exact displayed comparison and state.
export function prepareReviewSave({data,result,month,replace=false,isActive,currentData,currentResult}){
 if(typeof isActive!=='function'||isActive()!==true||typeof currentData!=='function'||currentData()!==data||typeof currentResult!=='function'||currentResult()!==result||!result||result.month!==month)throw Error('Prüfung, Archivstand oder Tresor geändert. Erneut prüfen.');
 const next={...data,history:historyPut(data.history,historyRecordFromReview(result),replace)};
 if(isActive()!==true||currentData()!==data||currentResult()!==result)throw Error('Prüfung geändert. Erneut prüfen.');
 return next;
}

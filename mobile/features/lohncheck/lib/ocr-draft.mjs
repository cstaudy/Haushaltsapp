import {nativeOcrComparison} from './ocr-review-bridge.mjs';
import {confirmOcr} from '../core/ocr-compare.mjs';
export const newOcrDraft=(month,original='')=>({month,original,optimized:'',sameDocument:false,comparison:null,selections:[],checked:false});
const invalidate=d=>({...d,comparison:null,selections:[],checked:false});
export function editOcrDraft(d,source,text){if(!['original','optimized'].includes(source)||typeof text!=='string'||text.length>200000)throw Error('Ungültiger OCR-Text (maximal 200.000 Zeichen).');return invalidate({...d,[source]:text,sameDocument:false});}
// Invalid pasted input must not leave the previous text or confirmation usable.
export function tryEditOcrDraft(d,source,text){
 try{return {draft:editOcrDraft(d,source,text),error:''};}
 catch(e){return {draft:invalidate({...d,...(['original','optimized'].includes(source)?{[source]:''}:{}),sameDocument:false}),error:e.message};}
}
export function identifyOcrDraft(d,confirmed){return invalidate({...d,sameDocument:confirmed===true});}
const input=d=>({month:d.month,original:d.original,optimized:d.optimized,sameDocument:d.sameDocument});
export function analyzeOcrDraft(d,active){if(!d.original.trim()||!d.optimized.trim())throw Error('Beide Textfassungen eingeben.');return {...invalidate(d),comparison:nativeOcrComparison(input(d),active)};}
export function pickOcrDraft(d,id,source){const row=d.comparison?.rows.find(r=>r.id===id);if(!row||d.comparison.monthBlocked||row.status==='ambiguous'||!['original','optimized','skip'].includes(source))throw Error('Position nicht auswählbar.');const selections=d.selections.filter(s=>s.id!==id);if(source!=='skip'){const c=row[source];if(!c)throw Error('Quelle fehlt.');selections.push({id,source,cents:c.cents,negative:c.negative});}return {...d,selections,checked:false};}
export function checkOcrDraft(d,checked){return {...d,checked:checked===true&&!!d.comparison&&!d.comparison.monthBlocked&&d.selections.length>0};}
export function applyOcrDraft(d,month,active){if(typeof active!=='function'||active()!==true||d.month!==month||!d.comparison)throw Error('Tresor oder Monat geändert. Neu prüfen.');const values=confirmOcr(input(d),d.selections,d.checked);if(active()!==true)throw Error('Tresor gesperrt.');return Object.fromEntries(Object.entries(values).map(([id,cents])=>[id,(cents/100).toFixed(2)]));}

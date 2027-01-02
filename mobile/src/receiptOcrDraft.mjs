// Conservative offline OCR text -> editable draft. Never books, uploads or writes files.
// OCR must be provided by a separate explicitly authorized on-device adapter.
const amountPattern=/(?<!\d)(?:(?:\d{1,3}(?:[ .]\d{3})+)|\d+)(?:[,.]\d{1,2})(?:\s*(?:€|EUR|EURO|â‚¬))?(?!\d)/giu;
const wholeAmountPattern=/(?<![\d.,])(?:\d{1,3}(?:[ .]\d{3})+|\d+)(?![\d.,])/g;
const datePattern=/(?<!\d)(?:(\d{4})[-/.](\d{2})[-/.](\d{2})|(\d{2})[.\/-](\d{2})[.\/-](\d{2,4}))(?!\d)/g;
const dateInLine=/(?<!\d)(?:(?:\d{4})[-/.]\d{2}[-/.]\d{2}|\d{2}[.\/-]\d{2}[.\/-]\d{2,4})(?!\d)/;
const strongTotalLabel=/\b(?:zu\s+zahlen|zahlbetrag|zahl\s*betrag|endbetrag|gesamt(?:betrag|summe)?|summe|total|rechnungsbetrag|betrag)\b/i;
const ignoredAmountLabel=/\b(?:zwischen(?:summe)?|subtotal|sub\s*total|rabatt|discount|pfand|mehrwertsteuer|mwst|ust|vat|steuer|zahlung|bezahlt|gegeben|r[üu]ckgeld|wechselgeld|bar|karte|kartenzahlung|ec|visa|mastercard)\b/i;
const genericMerchant=/^(?:kassenbon|rechnung|beleg|bon|datum|date|tel(?:efon)?|www?\.|www\.|ust\.?-?id|uid|filiale|kundennummer|bedienung|pos|terminal)$/i;
const iso=(y,m,d)=>String(y)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
function dateOf(d,m,y){const dt=new Date(Date.UTC(y,m-1,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?iso(y,m,d):null}
function parseDateMatch(match){if(match[1])return dateOf(Number(match[3]),Number(match[2]),Number(match[1]));const year=Number(match[6].length===2?'20'+match[6]:match[6]);return dateOf(Number(match[4]),Number(match[5]),year)}
function normalizeAmountText(value){return String(value||'').replace(/[€]|EUR|EURO|â‚¬/giu,'').replace(/\s/g,'')}
function centsOf(value){let raw=normalizeAmountText(value);if(!raw)return null;if(/^\d{1,3}(?:[. ]\d{3})+$/.test(raw)){const cents=Number(raw.replace(/[. ]/g,''))*100;return Number.isSafeInteger(cents)&&cents>0&&cents<=999999999?cents:null}const comma=raw.lastIndexOf(','),dot=raw.lastIndexOf('.');const decimal=Math.max(comma,dot);if(decimal>=0){const decimals=raw.slice(decimal+1);if(!/^\d{1,2}$/.test(decimals))return null;const whole=raw.slice(0,decimal).replace(/[. ,]/g,'');if(!/^\d+$/.test(whole))return null;const cents=Number(whole)*100+Number(decimals.padEnd(2,'0'));return Number.isSafeInteger(cents)&&cents>0&&cents<=999999999?cents:null}const whole=raw.replace(/[. ,]/g,'');if(!/^\d+$/.test(whole))return null;const cents=Number(whole)*100;return Number.isSafeInteger(cents)&&cents>0&&cents<=999999999?cents:null}
function withoutDateTokens(line){return String(line).replace(new RegExp(dateInLine.source,'g'),' ')}
function amountsIn(line){return [...withoutDateTokens(line).matchAll(amountPattern)].map(match=>({value:centsOf(match[0]),text:match[0]})).filter(item=>item.value!==null)}
function wholeAmountsIn(line){return [...withoutDateTokens(line).matchAll(wholeAmountPattern)].map(match=>({value:centsOf(match[0]),text:match[0]})).filter(item=>item.value!==null)}
function normalizedLines(text){return text.split(/\r?\n/).map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean)}
function findDates(text,lines){const matches=[...String(text).matchAll(datePattern)];return matches.map(match=>{const line=lines.find(item=>item.includes(match[0]))||'';return {date:parseDateMatch(match),line,label:/\b(?:datum|date|kaufdatum|belegdatum)\b/i.test(line)}})}
function merchantOf(lines){const candidate=lines.find(line=>line.length>=2&&line.length<=100&&/[\p{L}]/u.test(line)&&!genericMerchant.test(line)&&!dateInLine.test(line)&&amountsIn(line).length===0&&!/^(?:artikel|pos|nr|menge|preis|summe|gesamt|total|zwischensumme|mehrwertsteuer|mwst|ust|rabatt|pfand|zahlung|gegeben|r[üu]ckgeld|wechselgeld)\b/i.test(line));if(!candidate)return null;return /^lid[!|1i]$/i.test(candidate.trim())?'Lidl':candidate}
function frozenReject(reason,extra={}){return Object.freeze({ok:false,reason,requiresConfirmation:true,...extra})}
export function prepareReceiptOcrDraft(text,{householdId,source='photo'}={}){
 const reject=(reason,extra)=>frozenReject(reason,extra);
 if(!Number.isSafeInteger(householdId)||householdId<=0)return reject('invalid_household');
 if(source!=='photo'&&source!=='file')return reject('invalid_source');
 if(typeof text!=='string'||!text.trim()||text.length>12000)return reject('invalid_ocr_text');
 const lines=normalizedLines(text);if(lines.length>120)return reject('too_many_lines');
 const dateRows=findDates(text,lines);const validDates=dateRows.filter(row=>row.date).map(row=>row.date);const distinctDates=[...new Set(validDates)];
 let bookedOn=null,dateReason=null;
 if(dateRows.length===0)dateReason='missing_date';
 else if(dateRows.some(row=>!row.date)||distinctDates.length!==1)dateReason='ambiguous_date';
 else bookedOn=distinctDates[0];
 const totalRows=[];
 for(const line of lines){if(ignoredAmountLabel.test(line)||!strongTotalLabel.test(line))continue;const amounts=amountsIn(line);for(const amount of amounts.length?amounts:wholeAmountsIn(line))totalRows.push({amount:amount.value,line})}
 const totalValues=[...new Set(totalRows.map(row=>row.amount))];let amountCents=null,amountReason=null;
 if(totalRows.length===0)amountReason='ambiguous_total';
 else if(totalValues.length!==1)amountReason='ambiguous_total';
 else amountCents=totalValues[0];
 const merchant=merchantOf(lines);const missingFields=[];if(!merchant)missingFields.push('merchant');if(!bookedOn)missingFields.push('date');if(amountCents===null)missingFields.push('amount');
 const warnings=[];if(amountReason)warnings.push(amountReason==='ambiguous_total'?'Endbetrag nicht eindeutig erkannt. Andere Beträge wurden nicht übernommen.':'Endbetrag fehlt. Bitte manuell ergänzen.');if(dateReason)warnings.push(dateReason==='ambiguous_date'?'Datum nicht eindeutig erkannt. Bitte manuell prüfen.':'Datum fehlt. Bitte manuell ergänzen.');if(!merchant)warnings.push('Händler nicht sicher erkannt. Bitte manuell ergänzen.');
 if(!merchant&&bookedOn===null&&amountCents===null)return reject('no_recognized_fields',{missingFields,warnings});
 return Object.freeze({ok:true,kind:'receipt_ocr_draft',householdId,source,merchant,bookedOn,amountCents,reason:amountReason||dateReason||null,missingFields,warnings,requiresConfirmation:true,readOnly:true});
}
export function guardReceiptOcrDraftTotalConfidence(draft,confidence,{minimum=90}={}){
 if(!draft||draft.ok!==true||draft.kind!=='receipt_ocr_draft'||!Number.isFinite(minimum)||minimum<0||minimum>100)return draft;
 if(!Number.isFinite(confidence)||confidence>=minimum||draft.amountCents===null)return Object.freeze({...draft,ocrTotalConfidence:Number.isFinite(confidence)?Math.round(confidence):null});
 const missingFields=[...new Set([...(draft.missingFields||[]),'amount'])];
 const warnings=[...(draft.warnings||[]),'Endbetrag unsicher erkannt. Bitte den Betrag manuell eingeben.'];
 return Object.freeze({...draft,amountCents:null,reason:'low_confidence_total',missingFields:Object.freeze(missingFields),warnings:Object.freeze(warnings),ocrTotalConfidence:Math.round(confidence)});
}
export function shouldPreferReceiptOcrRetry(original,originalConfidence,retry,retryConfidence){
 if(original?.ok!==true||retry?.ok!==true||!Number.isSafeInteger(original.amountCents)||original.amountCents!==retry.amountCents)return false;
 if(!Number.isFinite(originalConfidence)||!Number.isFinite(retryConfidence)||retryConfidence<90||retryConfidence<originalConfidence+5)return false;
 return (retry.missingFields?.length||0)<=(original.missingFields?.length||0);
}
export function suppressReceiptOcrDraftAmount(draft,warning='Endbetrag bitte manuell prüfen.'){
 if(!draft||draft.ok!==true||draft.kind!=='receipt_ocr_draft')return draft;
 return Object.freeze({...draft,amountCents:null,reason:'conflicting_total',missingFields:Object.freeze([...new Set([...(draft.missingFields||[]),'amount'])]),warnings:Object.freeze([...new Set([...(draft.warnings||[]),String(warning)])]),ocrTotalConfidence:null});
}
export function selectCorroboratedReceiptCropTotal(candidates,conflictingAmounts=[]){
 const trusted=(Array.isArray(candidates)?candidates:[]).filter(item=>Number.isSafeInteger(item?.amountCents)&&item.amountCents>0&&Number.isFinite(item.confidence)&&item.confidence>=90);
 const groups=new Map();
 for(const item of trusted){const group=groups.get(item.amountCents)||[];group.push(item.confidence);groups.set(item.amountCents,group)}
 const corroborated=[...groups.entries()].filter(([,confidence])=>confidence.length>=2);
 if(corroborated.length!==1)return null;
 const [amountCents,confidence]=corroborated[0];
 if((Array.isArray(conflictingAmounts)?conflictingAmounts:[]).some(value=>Number.isSafeInteger(value)&&value>0&&value!==amountCents))return null;
 return Object.freeze({amountCents,confidence:Math.min(...confidence)});
}
export function confirmReceiptOcrDraft(draft,{confirmed=false,currentHouseholdId}={}){
 const deny=reason=>Object.freeze({ok:false,reason});
 if(confirmed!==true)return deny('confirmation_required');
 if(!draft||draft.ok!==true||draft.kind!=='receipt_ocr_draft'||draft.readOnly!==true||draft.requiresConfirmation!==true)return deny('invalid_draft');
 if(currentHouseholdId!==draft.householdId)return deny('household_changed');
 if(draft.merchant!==null&&(typeof draft.merchant!=='string'||draft.merchant.trim().length<2||draft.merchant.trim().length>100))return deny('invalid_draft');
 if(draft.amountCents!==null&&(!Number.isSafeInteger(draft.amountCents)||draft.amountCents<=0||draft.amountCents>999999999))return deny('invalid_draft');
 if(draft.bookedOn!==null){if(typeof draft.bookedOn!=='string'||!/^(20\d{2})-(\d{2})-(\d{2})$/.test(draft.bookedOn))return deny('invalid_draft');const [y,m,d]=draft.bookedOn.split('-').map(Number);if(dateOf(d,m,y)!==draft.bookedOn)return deny('invalid_draft')}
 if(draft.merchant===null&&draft.amountCents===null&&draft.bookedOn===null)return deny('invalid_draft');
 return Object.freeze({ok:true,kind:'confirmed_receipt_proposal',householdId:draft.householdId,merchant:draft.merchant?.trim()||null,bookedOn:draft.bookedOn||null,amountCents:draft.amountCents??null,missingFields:draft.missingFields||[],warnings:draft.warnings||[],writePerformed:false});
}

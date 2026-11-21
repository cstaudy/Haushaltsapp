// Conservative offline OCR text -> editable draft. Never books, uploads or writes files.
// OCR must be provided by a separate explicitly authorized on-device adapter.
const money=/\b(\d{1,6})[,.](\d{2})\s*(?:€|eur(?:o)?)?\b/gi;
const datePattern=/\b(\d{2})[.\/-](\d{2})[.\/-](20\d{2})\b/g;
const totalLabel=/\b(?:gesamt(?:betrag)?|summe|total|zu\s+zahlen|endbetrag)\b/i;
const iso=(y,m,d)=>String(y)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
function dateOf(d,m,y){
 const dt=new Date(Date.UTC(y,m-1,d));
 return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?iso(y,m,d):null;
}
function centsOf(s){
 const match=[...s.matchAll(money)];
 if(match.length!==1)return null;
 const cents=Number(match[0][1])*100+Number(match[0][2]);
 return Number.isSafeInteger(cents)&&cents>0&&cents<=999999999?cents:null;
}
export function prepareReceiptOcrDraft(text,{householdId,source='photo'}={}){
 const reject=reason=>Object.freeze({ok:false,reason,requiresConfirmation:true});
 if(!Number.isSafeInteger(householdId)||householdId<=0)return reject('invalid_household');
 if(source!=='photo'&&source!=='file')return reject('invalid_source');
 if(typeof text!=='string'||!text.trim()||text.length>12000)return reject('invalid_ocr_text');
 const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.length>120)return reject('too_many_lines');
 const candidates=[];
 for(const line of lines){
  if(totalLabel.test(line)){
   const amount=centsOf(line);
   if(amount!==null)candidates.push(amount);
  }
 }
 const distinct=[...new Set(candidates)];
 if(distinct.length!==1||candidates.length!==1)return reject('ambiguous_total');
 const foundDates=[...text.matchAll(datePattern)].map(x=>dateOf(Number(x[1]),Number(x[2]),Number(x[3])));
 if(foundDates.length!==1||!foundDates[0])return reject('ambiguous_date');
 const merchant=lines.find(line=>/^[\p{L}][\p{L}\p{N} .&'-]{1,79}$/u.test(line)&&!totalLabel.test(line)&&!/\\b\\d{2}[.\\/-]\\d{2}[.\\/-]20\\d{2}\\b/.test(line))??null;
 if(!merchant)return reject('missing_merchant');
 return Object.freeze({ok:true,kind:'receipt_ocr_draft',householdId,source,merchant,bookedOn:foundDates[0],amountCents:distinct[0],requiresConfirmation:true,readOnly:true});
}
export function confirmReceiptOcrDraft(draft,{confirmed=false,currentHouseholdId}={}){
 const deny=reason=>Object.freeze({ok:false,reason});
 if(confirmed!==true)return deny('confirmation_required');
 if(!draft||draft.ok!==true||draft.kind!=='receipt_ocr_draft'||draft.readOnly!==true||draft.requiresConfirmation!==true)return deny('invalid_draft');
 if(currentHouseholdId!==draft.householdId)return deny('household_changed');
 if(typeof draft.merchant!=='string'||draft.merchant.length<2||draft.merchant.length>80||!Number.isSafeInteger(draft.amountCents)||draft.amountCents<=0)return deny('invalid_draft');
 if(typeof draft.bookedOn!=='string'||!/^(20\d{2})-(\d{2})-(\d{2})$/.test(draft.bookedOn))return deny('invalid_draft');
 const [y,m,d]=draft.bookedOn.split('-').map(Number);
 if(dateOf(d,m,y)!==draft.bookedOn)return deny('invalid_draft');
 return Object.freeze({ok:true,kind:'confirmed_receipt_proposal',householdId:draft.householdId,merchant:draft.merchant,bookedOn:draft.bookedOn,amountCents:draft.amountCents,writePerformed:false});
}

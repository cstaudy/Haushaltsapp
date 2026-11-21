// Pure validation for a user-confirmed voice booking draft.
// No database writes, network calls, microphone permissions or side effects.
import {validBookingDate} from './bookingDate.mjs';
export function validateVoiceBookingDraft(draft){
 if(!draft||typeof draft!=='object'||draft.kind!=='booking_draft')
  return {ok:false,reason:'not_booking_draft'};
 if(draft.needsConfirmation!==true)return {ok:false,reason:'confirmation_required'};
 if(draft.type!=='income'&&draft.type!=='expense')
  return {ok:false,reason:'invalid_type'};
 if(!Number.isSafeInteger(draft.amountCents)||draft.amountCents<=0||draft.amountCents>999999999)
  return {ok:false,reason:'invalid_amount'};
 if(!validBookingDate(draft.bookedOn))
  return {ok:false,reason:'invalid_date'};
 if(draft.category!==null&&(typeof draft.category!=='string'||draft.category.length>80))
  return {ok:false,reason:'invalid_category'};
 return {ok:true,booking:{type:draft.type,amountCents:draft.amountCents,bookedOn:draft.bookedOn,category:draft.category}};
}
export function prepareConfirmedVoiceBooking(draft,{confirmed=false}={}){
 if(confirmed!==true)return {ok:false,reason:'confirmation_required'};
 return validateVoiceBookingDraft(draft);
}

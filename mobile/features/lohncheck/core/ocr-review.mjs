import {confirmOcr} from './ocr-compare.mjs';
import {reviewPayroll} from './review.mjs';
// Never merge old reported values. Recheck the selection against the current OCR texts.
export function reviewConfirmedOcr({input,selections,originalChecked,month,expected,comparable,completeExpected=false,completeReported=false}={}){
 if(!input||month!==input.month||comparable!==true)throw Error('Gleichen Monat und Vergleichbarkeit ausdrücklich bestätigen.');
 const reported=confirmOcr(input,selections,originalChecked);
 return reviewPayroll({month,expected,reported,confirmed:true,source:'manual',completeExpected,completeReported});
}

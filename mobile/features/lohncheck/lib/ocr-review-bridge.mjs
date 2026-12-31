import {compareOcr} from '../core/ocr-compare.mjs';
import {reviewConfirmedOcr} from '../core/ocr-review.mjs';
import {archiveConfirmedOcr} from '../core/ocr-archive.mjs';
// Native caller binds isActive to its unlocked session generation and foreground state.
function assertActive(isActive){if(typeof isActive!=='function'||isActive()!==true)throw Error('Tresor gesperrt oder Sitzung geändert.');}
export function nativeOcrComparison(input,isActive){assertActive(isActive);const result=compareOcr(input);assertActive(isActive);return result;}
export function nativeOcrReview(args,isActive){assertActive(isActive);const result=reviewConfirmedOcr(args);assertActive(isActive);return result;}
// Returns a validated history only; native SQLCipher caller owns the actual transaction.
export function nativeOcrArchive(history,args,reviewed,confirmed,replace,isActive){assertActive(isActive);const next=archiveConfirmedOcr(history,args,reviewed,confirmed,replace);assertActive(isActive);return next;}

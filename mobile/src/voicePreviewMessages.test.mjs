import test from 'node:test';
import assert from 'node:assert/strict';
import {voicePreviewErrorMessage} from './voicePreviewMessages.mjs';

test('money ambiguity gives actionable German guidance',()=>{
 assert.match(voicePreviewErrorMessage('ambiguous_amount'),/nur einen Betrag/);
 assert.match(voicePreviewErrorMessage('unsupported_amount_format'),/Nachkommastellen/);
 assert.match(voicePreviewErrorMessage('negative_amount'),/Negative Beträge/);
});
test('queries and invalid dates have distinct guidance',()=>{
 assert.match(voicePreviewErrorMessage('ambiguous_query_metric'),/Einnahmen oder Ausgaben/);
 assert.match(voicePreviewErrorMessage('missing_period'),/Monat/);
 assert.match(voicePreviewErrorMessage('invalid_date'),/JJJJ-MM-TT/);
});
test('unexpected reason is safely translated without exposing internals',()=>{
 assert.match(voicePreviewErrorMessage('not_yet_supported'),/nicht eindeutig erkannt/);
 assert.match(voicePreviewErrorMessage(undefined),/nicht eindeutig erkannt/);
});

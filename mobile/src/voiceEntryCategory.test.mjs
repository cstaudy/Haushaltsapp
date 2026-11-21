import test from 'node:test';
import assert from 'node:assert/strict';
import {matchVoiceEntryCategory} from './voiceEntryCategory.mjs';
const categories=[{id:1,name:'Lebensmittel'},{id:2,name:'Wohnen'}];
test('matches case insensitive existing category',()=>assert.deepEqual(matchVoiceEntryCategory(categories,' lebensmittel '),{categoryId:1,warning:null}));
test('missing category prompts manual selection',()=>{const r=matchVoiceEntryCategory(categories,'Tierarzt');assert.equal(r.categoryId,null);assert.match(r.warning,/Tierarzt/);});
test('empty spoken category stays unselected without warning',()=>assert.deepEqual(matchVoiceEntryCategory(categories,null),{categoryId:null,warning:null}));
test('duplicate names are ambiguous',()=>{const r=matchVoiceEntryCategory([{id:1,name:'Essen'},{id:2,name:'essen'}],'Essen');assert.equal(r.categoryId,null);assert.match(r.warning,/nicht eindeutig/);});
test('invalid category identifiers are not accepted',()=>assert.equal(matchVoiceEntryCategory([{id:0,name:'Essen'}],'Essen').categoryId,null));

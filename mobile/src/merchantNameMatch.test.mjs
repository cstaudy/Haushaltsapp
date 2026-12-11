import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMerchantMatchKey, resolveMerchantNameMatch } from './merchantNameMatch.mjs';

const merchants = [
  { id: 4, name: 'dm-drogerie markt', country: 'AT' },
  { id: 8, name: 'Müller', country: 'AT' },
];

test('normalizes OCR punctuation, whitespace, case and German accents', () => {
  assert.equal(normalizeMerchantMatchKey(' DM  drogerie—markt '), 'dmdrogeriemarkt');
  assert.equal(normalizeMerchantMatchKey('MUELLER'), normalizeMerchantMatchKey('Müller'));
  assert.equal(resolveMerchantNameMatch('DM drogerie markt', merchants), merchants[0]);
  assert.equal(resolveMerchantNameMatch('MUELLER', merchants), merchants[1]);
});

test('prefers an exact stored spelling when normalized alternatives collide', () => {
  const candidates = [
    { id: 1, name: 'A-B', country: 'AT' },
    { id: 2, name: 'A B', country: 'AT' },
  ];
  assert.equal(resolveMerchantNameMatch('A B', candidates), candidates[1]);
  assert.equal(resolveMerchantNameMatch('AB', candidates), null);
});

test('does not make fuzzy or ambiguous merchant links', () => {
  assert.equal(resolveMerchantNameMatch('SPAR Filiale 12', [{ id: 3, name: 'SPAR', country: 'AT' }]), null);
  const ambiguous = [
    { id: 3, name: 'MARKT', country: 'AT' },
    { id: 4, name: 'MARKT-', country: 'AT' },
  ];
  assert.equal(resolveMerchantNameMatch('MARKT', ambiguous), ambiguous[0]);
  assert.equal(resolveMerchantNameMatch('MARKT.', ambiguous), null);
});

test('rejects unusable input and invalid merchant rows', () => {
  assert.equal(resolveMerchantNameMatch('', merchants), null);
  assert.equal(resolveMerchantNameMatch('A', merchants), null);
  assert.equal(resolveMerchantNameMatch('dm drogerie markt', [{ id: 0, name: 'dm-drogerie markt' }]), null);
  assert.equal(resolveMerchantNameMatch('dm drogerie markt', null), null);
});

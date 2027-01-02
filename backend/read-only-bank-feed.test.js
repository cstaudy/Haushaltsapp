'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeReadOnlyBankFeed } = require('./read-only-bank-feed');

const base = () => ({
  provider: 'enable_banking',
  ownerUserId: 'synthetic-user-1',
  connectionId: 'synthetic-connection-1',
  requestedScopes: ['accounts', 'balances', 'transactions'],
  consentExpiresAt: '2027-07-05T12:00:00Z',
  linkedAccounts: [{ id: 'synthetic-account-1', name: 'Privatkonto', currency: 'EUR', iban: 'AT00SYNTHETIC' }],
  transactions: [
    { accountId: 'synthetic-account-1', id: 'salary-january', bookedOn: '2027-01-02', amountCents: 245000, currency: 'EUR', description: 'SYNTHETISCHES GEHALT' },
    { accountId: 'synthetic-account-1', id: 'rent-january', bookedOn: '2027-01-03', amountCents: -92000, currency: 'EUR', description: 'SYNTHETISCHE MIETE' },
  ],
});

test('normalizes read-only bank feed into owner-scoped, review-only proposals', () => {
  const result = normalizeReadOnlyBankFeed(base());
  assert.equal(result.ownerUserId, 'synthetic-user-1');
  assert.equal(result.accounts.length, 1);
  assert.equal(result.transactions[0].direction, 'income');
  assert.equal(result.transactions[0].amountCents, 245000);
  assert.equal(result.transactions[1].direction, 'expense');
  assert.equal(result.transactions[1].amountCents, 92000);
  assert.ok(result.transactions.every(item => item.reviewStatus === 'pending'));
  assert.ok(result.transactions.every(item => !Object.hasOwn(item, 'booked')));
});

test('does not expose provider account or connection identifiers or an IBAN', () => {
  const result = normalizeReadOnlyBankFeed(base());
  const output = JSON.stringify(result);
  assert.equal(output.includes('synthetic-account-1'), false);
  assert.equal(output.includes('synthetic-connection-1'), false);
  assert.equal(output.includes('AT00SYNTHETIC'), false);
  assert.match(result.accounts[0].accountRef, /^[a-f0-9]{64}$/);
});

test('marks repeated provider transaction IDs and keeps deterministic import keys', () => {
  const input = base();
  input.transactions.push({ ...input.transactions[0] });
  const first = normalizeReadOnlyBankFeed(input);
  const second = normalizeReadOnlyBankFeed(input);
  assert.equal(first.transactions[2].possibleDuplicate, true);
  assert.equal(first.transactions[0].possibleDuplicate, false);
  assert.equal(first.transactions[0].importKey, second.transactions[0].importKey);
});

test('rejects payment capabilities and unknown scopes', () => {
  for (const scope of ['payments', 'payment_initiation', 'transfers', 'unknown']) {
    const input = base();
    input.requestedScopes = ['accounts', scope];
    assert.throws(() => normalizeReadOnlyBankFeed(input), /Nur Konto-, Saldo- und Umsatzleserechte/);
  }
});

test('rejects cross-user account references, malformed transactions and invalid consent dates', () => {
  const badAccount = base();
  badAccount.transactions[0].accountId = 'different-account';
  assert.throws(() => normalizeReadOnlyBankFeed(badAccount), /Umsatzdaten ungültig/);
  const badAmount = base();
  badAmount.transactions[0].amountCents = 0;
  assert.throws(() => normalizeReadOnlyBankFeed(badAmount), /Umsatzdaten ungültig/);
  const badConsent = base();
  badConsent.consentExpiresAt = 'not-a-date';
  assert.throws(() => normalizeReadOnlyBankFeed(badConsent), /Ablauf der Bankzustimmung ungültig/);
  const badOwner = base();
  badOwner.ownerUserId = 'person other';
  assert.throws(() => normalizeReadOnlyBankFeed(badOwner), /Eigentümer/);
});

test('rejects an expired bank consent before returning any account data', () => {
  const input = base();
  input.consentExpiresAt = '2027-01-05T11:59:59Z';
  assert.throws(() => normalizeReadOnlyBankFeed(input, new Date('2027-01-05T12:00:00Z')), /Bankzustimmung ist abgelaufen/);
});

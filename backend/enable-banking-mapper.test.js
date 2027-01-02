'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { mapEnableBankingFeed } = require('./enable-banking-mapper');

const session = () => ({
  session_id: '123e4567-e89b-42d3-a456-426614174002',
  access: { balances: true, transactions: true, valid_until: '2027-02-04T12:00:00Z' },
  accounts: [{ uid: '123e4567-e89b-42d3-a456-426614174001', currency: 'EUR', account_id: { iban: 'DE00SYNTHETIC' } }],
});

const tx = (overrides = {}) => ({
  entry_reference: 'bank-ref-1',
  account_id: '123e4567-e89b-42d3-a456-426614174001',
  status: 'BOOK',
  booking_date: '2027-01-03',
  transaction_amount: { currency: 'EUR', amount: '2.345' },
  credit_debit_indicator: 'CRDT',
  debtor: { name: 'SYNTHETISCHER ARBEITGEBER' },
  remittance_information: ['Gehalt Jänner'],
  ...overrides,
});

test('maps booked salary and expense transactions to review drafts and omits IBAN', () => {
  const result = mapEnableBankingFeed({
    ownerUserId: 'synthetic-user-1',
    session: session(),
    now: new Date('2027-01-05T12:00:00Z'),
    transactionPages: [{ transactions: [
      tx({ transaction_amount: { currency: 'EUR', amount: '2450.00' } }),
      tx({ entry_reference: 'bank-ref-2', transaction_amount: { currency: 'EUR', amount: '42.10' }, credit_debit_indicator: 'DBIT', creditor: { name: 'SYNTHETISCHE MIETE' }, debtor: undefined, remittance_information: ['Wohnung'] }),
    ] }],
  });
  assert.equal(result.feed.transactions.length, 2);
  assert.equal(result.feed.transactions[0].amountCents, 245000);
  assert.equal(result.feed.transactions[0].direction, 'income');
  assert.equal(result.feed.transactions[1].amountCents, 4210);
  assert.equal(result.feed.transactions[1].direction, 'expense');
  assert.equal(result.issues.length, 0);
  assert.ok(result.feed.transactions.every(item => item.reviewStatus === 'pending'));
  const output = JSON.stringify(result);
  assert.equal(output.includes('DE00SYNTHETIC'), false);
  assert.equal(output.includes('Berliner Sparkasse · Konto 1'), true);
});

test('uses booking date, ignores pending rows and reports invalid booked rows without guessing', () => {
  const result = mapEnableBankingFeed({
    ownerUserId: 'synthetic-user-1', session: session(), now: new Date('2027-01-05T12:00:00Z'),
    transactionPages: [{ transactions: [
      tx({ status: 'PDNG' }),
      tx({ booking_date: undefined, value_date: '2027-01-02', transaction_amount: { currency: 'EUR', amount: '12.30' } }),
      tx({ entry_reference: 'missing-date', booking_date: 'not-a-date', value_date: undefined }),
    ] }],
  });
  assert.equal(result.ignoredNonBooked, 1);
  assert.equal(result.feed.transactions.length, 1);
  assert.equal(result.feed.transactions[0].bookedOn, '2027-01-02');
  assert.equal(result.issues.length, 1);
});

test('rejects payment-only sessions, non-euro accounts and expired consent', () => {
  const paymentOnly = session();
  paymentOnly.access.transactions = false;
  assert.throws(() => mapEnableBankingFeed({ ownerUserId: 'synthetic-user-1', session: paymentOnly, transactionPages: [] }), /Lesefreigabe/);
  const foreignCurrency = session();
  foreignCurrency.accounts[0].currency = 'USD';
  assert.throws(() => mapEnableBankingFeed({ ownerUserId: 'synthetic-user-1', session: foreignCurrency, transactionPages: [] }), /Währung nicht unterstützt/);
  assert.throws(() => mapEnableBankingFeed({ ownerUserId: 'synthetic-user-1', session: session(), transactionPages: [], now: new Date('2027-03-01T00:00:00Z') }), /abgelaufen/);
});

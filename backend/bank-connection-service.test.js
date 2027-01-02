'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { createSqliteBankConnectionStore, createBankConnectionService } = require('./bank-connection-service');

const owner = '123e4567-e89b-42d3-a456-426614174010';
const other = '123e4567-e89b-42d3-a456-426614174011';
const sessionId = '123e4567-e89b-42d3-a456-426614174012';
const accountId = '123e4567-e89b-42d3-a456-426614174013';
const connectedId = '123e4567-e89b-42d3-a456-426614174014';
const fixedNow = Date.parse('2027-01-05T12:00:00Z');

function fixture(providerOverrides = {}) {
  const db = new DatabaseSync(':memory:');
  const store = createSqliteBankConnectionStore(db, crypto.randomBytes(32));
  const calls = [];
  const provider = {
    startAuthorization: async input => { calls.push(['start', input]); return { url: 'https://auth.enablebanking.com/ais/start?sessionid=synthetic' }; },
    authorizeSession: async code => {
      calls.push(['authorize', code]);
      return {
        session_id: sessionId,
        access: { balances: true, transactions: true, valid_until: '2027-02-04T12:00:00Z' },
        accounts: [{ uid: accountId, currency: 'EUR', account_id: { iban: 'DE00PRIVATE-SYNTHETIC' } }],
      };
    },
    getSession: async id => { calls.push(['session', id]); return { status: 'AUTHORIZED' }; },
    getTransactions: async id => {
      calls.push(['transactions', id]);
      return { transactions: [{
        entry_reference: 'synthetic-salary-1', status: 'BOOK', booking_date: '2027-01-03',
        transaction_amount: { currency: 'EUR', amount: '2450.00' }, credit_debit_indicator: 'CRDT',
        account_id: id, debtor: { name: 'SYNTHETISCHER ARBEITGEBER' }, remittance_information: ['Gehalt Jänner'],
      }] };
    },
    closeSession: async id => { calls.push(['close', id]); return { message: 'OK' }; },
    ...providerOverrides,
  };
  let uuidIndex = 0;
  const uuids = [
    '123e4567-e89b-42d3-a456-426614174015',
    connectedId,
  ];
  const service = createBankConnectionService({ provider, store, now: () => fixedNow, uuid: () => uuids[uuidIndex++] });
  return { db, store, service, provider, calls };
}

test('stores provider session identifiers encrypted and restricts reads to the owner', () => {
  const { db, store } = fixture();
  store.saveConnection({
    id: connectedId, ownerUserId: owner, consentExpiresAt: '2027-02-04T12:00:00Z', createdAt: '2027-01-05T12:00:00.000Z',
    payload: { session: { session_id: sessionId, accounts: [{ uid: accountId }] } },
  });
  const raw = db.prepare('SELECT encrypted_payload FROM bank_connections WHERE id=?').get(connectedId).encrypted_payload;
  assert.equal(raw.includes(sessionId), false);
  assert.equal(raw.includes(accountId), false);
  assert.equal(store.getConnection(connectedId, owner).payload.session.session_id, sessionId);
  assert.equal(store.getConnection(connectedId, other), null);
  assert.equal(store.listConnections(other).length, 0);
});

test('starts and consumes a one-time user-bound state before accepting a synthetic consent', async () => {
  const { service, calls } = fixture();
  const start = await service.start(owner);
  assert.equal(start.url.startsWith('https://auth.enablebanking.com/'), true);
  const state = calls[0][1].state;
  const finish = await service.finish({ state, code: 'synthetic-code' });
  assert.equal(finish.connectionId, connectedId);
  await assert.rejects(service.finish({ state, code: 'synthetic-code' }), /abgelaufen oder bereits verwendet/);
  assert.equal(service.list(owner).length, 1);
  assert.equal(service.list(other).length, 0);
});

test('returns booked income only as a review draft and keeps it owner scoped', async () => {
  const { service, calls } = fixture();
  const start = await service.start(owner);
  const state = calls[0][1].state;
  const { connectionId } = await service.finish({ state, code: 'synthetic-code' });
  const result = await service.review(owner, connectionId, { dateFrom: '2027-01-01', dateTo: '2027-01-31' });
  assert.equal(result.feed.transactions.length, 1);
  assert.equal(result.feed.transactions[0].direction, 'income');
  assert.equal(result.feed.transactions[0].amountCents, 245000);
  assert.equal(result.feed.transactions[0].reviewStatus, 'pending');
  assert.equal(JSON.stringify(result).includes('DE00PRIVATE-SYNTHETIC'), false);
  await assert.rejects(service.review(other, connectionId, { dateFrom: '2027-01-01', dateTo: '2027-01-31' }), /nicht gefunden/);
});

test('disconnect asks provider to close the read-only session before removing the user link', async () => {
  const { service, calls } = fixture();
  const start = await service.start(owner);
  const { connectionId } = await service.finish({ state: calls[0][1].state, code: 'synthetic-code' });
  await assert.rejects(service.disconnect(owner, connectionId), /ausdrücklicher Bestätigung/);
  assert.equal(await service.disconnect(other, connectionId, { confirmed: true }), false);
  assert.equal(calls.some(call => call[0] === 'close'), false);
  assert.equal(await service.disconnect(owner, connectionId, { confirmed: true }), true);
  assert.deepEqual(calls.at(-1), ['close', sessionId]);
  assert.equal(service.list(owner).length, 0);
});

test('rejects invalid date ranges and incomplete provider grants before storing a connection', async () => {
  const { service, calls } = fixture({
    authorizeSession: async () => ({ session_id: sessionId, access: { balances: false, transactions: true, valid_until: '2027-02-04T12:00:00Z' }, accounts: [{ uid: accountId, currency: 'EUR' }] }),
  });
  const start = await service.start(owner);
  await assert.rejects(service.finish({ state: calls[0][1].state, code: 'synthetic-code' }), /Nur-Lesen-Sitzung/);
  assert.equal(service.list(owner).length, 0);
  await assert.rejects(service.review(owner, connectedId, { dateFrom: '2027-02-30', dateTo: '2027-03-01' }), /zeitraum/i);
});

test('rejects a provider session that adds payment capability to read access', async () => {
  const { service, calls } = fixture({
    authorizeSession: async () => ({
      session_id: sessionId,
      access: { balances: true, transactions: true, payments: true, valid_until: '2027-02-04T12:00:00Z' },
      accounts: [{ uid: accountId, currency: 'EUR' }],
    }),
  });
  await service.start(owner);
  await assert.rejects(
    service.finish({ state: calls[0][1].state, code: 'synthetic-code' }),
    /Nur-Lesen-Sitzung/,
  );
  assert.equal(service.list(owner).length, 0);
});

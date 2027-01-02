'use strict';

const crypto = require('node:crypto');

const ALLOWED_SCOPES = new Set(['accounts', 'balances', 'transactions']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const IDENTIFIER = /^[A-Za-z0-9._:-]{1,200}$/;
const CURRENCY = /^[A-Z]{3}$/;

function hash(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function validDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 1900 && year <= 2199
    && date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function validInstant(value) {
  return typeof value === 'string' && ISO_INSTANT.test(value) && Number.isFinite(Date.parse(value));
}

function normalizeReadOnlyBankFeed(input, now = new Date()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Bankdaten ungültig.');
  const { provider, ownerUserId, connectionId, requestedScopes, linkedAccounts, transactions, consentExpiresAt } = input;
  if (provider !== 'enable_banking') throw new Error('Nicht unterstützter Bankanbieter.');
  if (typeof ownerUserId !== 'string' || !IDENTIFIER.test(ownerUserId)) throw new Error('Bankverbindung benötigt einen gültigen Eigentümer.');
  if (typeof connectionId !== 'string' || !IDENTIFIER.test(connectionId)) throw new Error('Bankverbindung ungültig.');
  if (!Array.isArray(requestedScopes) || requestedScopes.length < 1 || requestedScopes.length > 3
    || new Set(requestedScopes).size !== requestedScopes.length
    || requestedScopes.some(scope => !ALLOWED_SCOPES.has(scope))) {
    throw new Error('Nur Konto-, Saldo- und Umsatzleserechte sind zulässig.');
  }
  if (!validInstant(consentExpiresAt) || !(now instanceof Date) || !Number.isFinite(now.getTime())) throw new Error('Ablauf der Bankzustimmung ungültig.');
  if (Date.parse(consentExpiresAt) <= now.getTime()) throw new Error('Bankzustimmung ist abgelaufen.');
  if (!Array.isArray(linkedAccounts) || linkedAccounts.length < 1 || linkedAccounts.length > 20) throw new Error('Kontenliste ungültig.');
  if (!Array.isArray(transactions) || transactions.length > 5000) throw new Error('Umsatzliste ungültig.');

  const accountRefs = new Map();
  const accounts = linkedAccounts.map(account => {
    if (!account || typeof account !== 'object' || Array.isArray(account)
      || typeof account.id !== 'string' || !IDENTIFIER.test(account.id)
      || typeof account.name !== 'string' || account.name.trim().length < 1 || account.name.length > 120
      || typeof account.currency !== 'string' || !CURRENCY.test(account.currency)) {
      throw new Error('Kontodaten ungültig.');
    }
    if (accountRefs.has(account.id)) throw new Error('Doppeltes Konto in der Bankantwort.');
    const accountRef = hash(`${ownerUserId}\0${provider}\0${account.id}`);
    accountRefs.set(account.id, accountRef);
    return Object.freeze({ accountRef, name: account.name.trim(), currency: account.currency });
  });

  const seen = new Set();
  const normalizedTransactions = transactions.map(transaction => {
    if (!transaction || typeof transaction !== 'object' || Array.isArray(transaction)
      || typeof transaction.accountId !== 'string' || !accountRefs.has(transaction.accountId)
      || typeof transaction.id !== 'string' || !IDENTIFIER.test(transaction.id)
      || !validDate(transaction.bookedOn)
      || !Number.isSafeInteger(transaction.amountCents) || transaction.amountCents === 0
      || typeof transaction.currency !== 'string' || !CURRENCY.test(transaction.currency)
      || typeof transaction.description !== 'string' || transaction.description.trim().length < 1
      || transaction.description.length > 240 || /[\u0000-\u001f\u007f]/.test(transaction.description)) {
      throw new Error('Umsatzdaten ungültig.');
    }
    const accountRef = accountRefs.get(transaction.accountId);
    const importKey = hash(`${provider}\0${accountRef}\0${transaction.id}`);
    const possibleDuplicate = seen.has(importKey);
    seen.add(importKey);
    return Object.freeze({
      importKey,
      accountRef,
      bookedOn: transaction.bookedOn,
      amountCents: Math.abs(transaction.amountCents),
      direction: transaction.amountCents > 0 ? 'income' : 'expense',
      currency: transaction.currency,
      description: transaction.description.normalize('NFC').trim(),
      possibleDuplicate,
      reviewStatus: 'pending',
    });
  });

  return Object.freeze({
    provider,
    ownerUserId,
    connectionRef: hash(`${ownerUserId}\0${provider}\0${connectionId}`),
    consentExpiresAt,
    scopes: Object.freeze([...requestedScopes]),
    accounts: Object.freeze(accounts),
    transactions: Object.freeze(normalizedTransactions),
  });
}

module.exports = { normalizeReadOnlyBankFeed };

'use strict';

const crypto = require('node:crypto');
const { normalizeReadOnlyBankFeed } = require('./read-only-bank-feed');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID = /^[A-Za-z0-9._:-]{1,200}$/;

function amountToCents(value) {
  if (typeof value !== 'string' || !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function validDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

function safeId(value, fallbackSeed) {
  return typeof value === 'string' && SAFE_ID.test(value)
    ? value
    : crypto.createHash('sha256').update(fallbackSeed).digest('hex');
}

function transactionDescription(transaction) {
  const remittance = Array.isArray(transaction.remittance_information)
    ? transaction.remittance_information.filter(item => typeof item === 'string').join(' ')
    : '';
  const party = transaction.credit_debit_indicator === 'CRDT' ? transaction.debtor?.name : transaction.creditor?.name;
  return `${party || ''} ${remittance}`.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
}

function mapEnableBankingFeed({ ownerUserId, session, transactionPages, now = new Date() } = {}) {
  if (!session || typeof session !== 'object' || Array.isArray(session)
    || typeof session.session_id !== 'string' || !UUID.test(session.session_id)
    || !session.access || session.access.balances !== true || session.access.transactions !== true
    || !Array.isArray(session.accounts) || session.accounts.length < 1 || session.accounts.length > 20
    || !Array.isArray(transactionPages) || transactionPages.length > 100) {
    throw new Error('Enable-Banking-Sitzung ungültig oder ohne vollständige Lesefreigabe.');
  }
  const accountIds = new Set();
  const linkedAccounts = session.accounts.map((account, index) => {
    if (!account || typeof account !== 'object' || typeof account.uid !== 'string' || !SAFE_ID.test(account.uid)
      || accountIds.has(account.uid) || account.currency !== 'EUR') {
      throw new Error('Enable-Banking-Konto ungültig oder Währung nicht unterstützt.');
    }
    accountIds.add(account.uid);
    return { id: account.uid, name: `Berliner Sparkasse · Konto ${index + 1}`, currency: 'EUR' };
  });

  const issues = [];
  const transactions = [];
  let ignoredNonBooked = 0;
  let index = 0;
  for (const page of transactionPages) {
    if (!page || typeof page !== 'object' || !Array.isArray(page.transactions)) throw new Error('Enable-Banking-Umsatzseite ungültig.');
    for (const item of page.transactions) {
      index += 1;
      if (index > 5000) throw new Error('Bankantwort überschreitet die Umsatzgrenze.');
      if (!item || typeof item !== 'object') { issues.push({ item: index, reason: 'Umsatzdaten fehlen.' }); continue; }
      if (item.status !== 'BOOK') { ignoredNonBooked += 1; continue; }
      const date = validDate(item.booking_date) ? item.booking_date : validDate(item.value_date) ? item.value_date : null;
      const cents = item.transaction_amount?.currency === 'EUR' ? amountToCents(item.transaction_amount.amount) : null;
      const direction = item.credit_debit_indicator;
      const description = transactionDescription(item);
      if (!session.accounts.some(account => account.uid === item.account_id) || !date || !cents
        || !['CRDT', 'DBIT'].includes(direction) || !description) {
        issues.push({ item: index, reason: 'Gebuchte Umsatzzeile ist unvollständig oder nicht eindeutig.' });
        continue;
      }
      const id = safeId(item.entry_reference, `${item.account_id}\0${date}\0${direction}\0${cents}\0${description}`);
      transactions.push({
        accountId: item.account_id,
        id,
        bookedOn: date,
        amountCents: direction === 'CRDT' ? cents : -cents,
        currency: 'EUR',
        description,
      });
    }
  }

  const feed = normalizeReadOnlyBankFeed({
    provider: 'enable_banking',
    ownerUserId,
    connectionId: session.session_id,
    requestedScopes: ['accounts', 'balances', 'transactions'],
    consentExpiresAt: session.access.valid_until,
    linkedAccounts,
    transactions,
  }, now);
  return Object.freeze({ feed, issues: Object.freeze(issues.map(Object.freeze)), ignoredNonBooked });
}

module.exports = { mapEnableBankingFeed };

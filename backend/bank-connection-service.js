'use strict';

const crypto = require('node:crypto');
const { mapEnableBankingFeed } = require('./enable-banking-mapper');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HASH = /^[a-f0-9]{64}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

function encryptJson(value, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return { iv: iv.toString('base64url'), tag: cipher.getAuthTag().toString('base64url'), ciphertext: ciphertext.toString('base64url') };
}

function decryptJson(encrypted, key) {
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(encrypted.iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(encrypted.tag, 'base64url'));
    const plaintext = Buffer.concat([decipher.update(Buffer.from(encrypted.ciphertext, 'base64url')), decipher.final()]).toString('utf8');
    return JSON.parse(plaintext);
  } catch {
    throw new Error('Gesicherte Bankverbindung kann nicht geöffnet werden.');
  }
}

function createSqliteBankConnectionStore(db, encryptionKey) {
  if (!db || typeof db.exec !== 'function' || typeof db.prepare !== 'function') throw new Error('Bankverbindungs-Speicher ungültig.');
  if (!Buffer.isBuffer(encryptionKey) || encryptionKey.length !== 32) throw new Error('Bankverbindungs-Verschlüsselungsschlüssel benötigt 32 Byte.');
  db.exec(`CREATE TABLE IF NOT EXISTS bank_connection_pending (
    state_hash TEXT PRIMARY KEY CHECK(length(state_hash)=64),
    owner_user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS bank_connections (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL,
    provider TEXT NOT NULL CHECK(provider='enable_banking'),
    consent_expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    encrypted_payload TEXT NOT NULL,
    encrypted_iv TEXT NOT NULL,
    encrypted_tag TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_bank_connections_owner ON bank_connections(owner_user_id, created_at);`);

  const addPending = db.prepare('INSERT INTO bank_connection_pending(state_hash,owner_user_id,expires_at) VALUES(?,?,?)');
  const getPending = db.prepare('SELECT owner_user_id,expires_at FROM bank_connection_pending WHERE state_hash=?');
  const removePending = db.prepare('DELETE FROM bank_connection_pending WHERE state_hash=?');
  const insertConnection = db.prepare('INSERT INTO bank_connections(id,owner_user_id,provider,consent_expires_at,created_at,encrypted_payload,encrypted_iv,encrypted_tag) VALUES(?,?,?,?,?,?,?,?)');
  const selectConnection = db.prepare('SELECT id,owner_user_id,provider,consent_expires_at,created_at,encrypted_payload,encrypted_iv,encrypted_tag FROM bank_connections WHERE id=? AND owner_user_id=?');
  const selectConnections = db.prepare('SELECT id,provider,consent_expires_at,created_at FROM bank_connections WHERE owner_user_id=? ORDER BY created_at DESC,id');
  const removeConnection = db.prepare('DELETE FROM bank_connections WHERE id=? AND owner_user_id=?');

  return Object.freeze({
    addPending(stateHash, ownerUserId, expiresAt) {
      if (!HASH.test(stateHash) || typeof ownerUserId !== 'string' || !UUID.test(ownerUserId) || !Number.isSafeInteger(expiresAt)) throw new Error('Bankfreigabe-Status ungültig.');
      addPending.run(stateHash, ownerUserId, expiresAt);
    },
    consumePending(stateHash, now) {
      if (!HASH.test(stateHash) || !Number.isSafeInteger(now)) return null;
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = getPending.get(stateHash);
        if (!row) { db.exec('COMMIT'); return null; }
        removePending.run(stateHash);
        db.exec('COMMIT');
        if (row.expires_at <= now) return null;
        return Object.freeze({ ownerUserId: row.owner_user_id, expiresAt: row.expires_at });
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    saveConnection({ id, ownerUserId, consentExpiresAt, createdAt, payload }) {
      if (!UUID.test(id) || !UUID.test(ownerUserId) || typeof consentExpiresAt !== 'string' || typeof createdAt !== 'string' || !payload || typeof payload !== 'object') throw new Error('Bankverbindung ungültig.');
      const encrypted = encryptJson(payload, encryptionKey);
      insertConnection.run(id, ownerUserId, 'enable_banking', consentExpiresAt, createdAt, encrypted.ciphertext, encrypted.iv, encrypted.tag);
    },
    getConnection(id, ownerUserId) {
      if (!UUID.test(id) || !UUID.test(ownerUserId)) return null;
      const row = selectConnection.get(id, ownerUserId);
      if (!row) return null;
      const payload = decryptJson({ ciphertext: row.encrypted_payload, iv: row.encrypted_iv, tag: row.encrypted_tag }, encryptionKey);
      return Object.freeze({ id: row.id, ownerUserId: row.owner_user_id, provider: row.provider, consentExpiresAt: row.consent_expires_at, createdAt: row.created_at, payload });
    },
    listConnections(ownerUserId) {
      if (!UUID.test(ownerUserId)) throw new Error('Nutzer ungültig.');
      return Object.freeze(selectConnections.all(ownerUserId).map(row => Object.freeze({ id: row.id, provider: row.provider, consentExpiresAt: row.consent_expires_at, createdAt: row.created_at })));
    },
    removeConnection(id, ownerUserId) {
      if (!UUID.test(id) || !UUID.test(ownerUserId)) return false;
      return removeConnection.run(id, ownerUserId).changes === 1;
    },
  });
}

function createBankConnectionService({ provider, store, now = Date.now, uuid = crypto.randomUUID, bankName = 'Berliner Sparkasse' } = {}) {
  if (!provider || !store || typeof now !== 'function' || typeof uuid !== 'function') throw new Error('Bankverbindungsdienst ungültig.');

  async function start(ownerUserId) {
    if (typeof ownerUserId !== 'string' || !UUID.test(ownerUserId)) throw new Error('Nutzer ungültig.');
    const state = uuid();
    if (!UUID.test(state)) throw new Error('Autorisierungsstatus ungültig.');
    const created = now();
    const validUntil = new Date(created + 30 * 24 * 60 * 60 * 1000).toISOString();
    const stateHash = crypto.createHash('sha256').update(state).digest('hex');
    store.addPending(stateHash, ownerUserId, created + 10 * 60 * 1000);
    try {
      const authorization = await provider.startAuthorization({ bankName, country: 'DE', state, validUntil });
      return Object.freeze({ url: authorization.url });
    } catch (error) {
      store.consumePending(stateHash, Number.MAX_SAFE_INTEGER);
      throw error;
    }
  }

  async function finish({ code, state } = {}) {
    if (typeof state !== 'string' || !UUID.test(state) || typeof code !== 'string' || code.length < 1 || code.length > 4096) throw new Error('Bankfreigabe unvollständig.');
    const stateHash = crypto.createHash('sha256').update(state).digest('hex');
    const pending = store.consumePending(stateHash, now());
    if (!pending) throw new Error('Bankfreigabe abgelaufen oder bereits verwendet.');
    const session = await provider.authorizeSession(code);
    const accessKeys = session?.access && typeof session.access === 'object' && !Array.isArray(session.access)
      ? Object.keys(session.access)
      : [];
    if (!session || typeof session !== 'object' || !UUID.test(session.session_id)
      || !session.access || typeof session.access !== 'object' || Array.isArray(session.access)
      || session.access?.balances !== true || session.access?.transactions !== true
      || accessKeys.some(key => !['balances', 'transactions', 'valid_until'].includes(key))
      || !Array.isArray(session.accounts) || session.accounts.length < 1 || session.accounts.length > 20) {
      throw new Error('Bankanbieter hat keine passende Nur-Lesen-Sitzung bestätigt.');
    }
    const accounts = session.accounts.map(account => {
      if (typeof account?.uid !== 'string' || !/^[A-Za-z0-9._:-]{1,200}$/.test(account.uid) || account.currency !== 'EUR') throw new Error('Bankkonto oder Währung wird nicht unterstützt.');
      return { uid: account.uid, currency: account.currency };
    });
    const consentExpiresAt = session.access.valid_until;
    const expiry = Date.parse(consentExpiresAt);
    if (!Number.isFinite(expiry) || expiry <= now() || expiry > now() + 90 * 24 * 60 * 60 * 1000) throw new Error('Bankzustimmung ist abgelaufen oder hat eine ungültige Laufzeit.');
    const id = uuid();
    store.saveConnection({
      id,
      ownerUserId: pending.ownerUserId,
      consentExpiresAt,
      createdAt: new Date(now()).toISOString(),
      payload: { session: { session_id: session.session_id, access: { balances: true, transactions: true, valid_until: consentExpiresAt }, accounts } },
    });
    return Object.freeze({ connectionId: id });
  }

  function list(ownerUserId) {
    return store.listConnections(ownerUserId);
  }

  async function review(ownerUserId, connectionId, { dateFrom, dateTo } = {}) {
    if (!validDate(dateFrom) || !validDate(dateTo) || dateTo < dateFrom) throw new Error('Umsatzzeitraum ungültig.');
    const connection = store.getConnection(connectionId, ownerUserId);
    if (!connection) throw new Error('Bankverbindung nicht gefunden.');
    if (Date.parse(connection.consentExpiresAt) <= now()) throw new Error('Bankzustimmung ist abgelaufen. Bitte erneut verbinden.');
    const status = await provider.getSession(connection.payload.session.session_id);
    if (status?.status !== 'AUTHORIZED') throw new Error('Bankzugriff ist widerrufen oder nicht mehr aktiv. Bitte Verbindung prüfen.');
    const pages = [];
    for (const account of connection.payload.session.accounts) {
      let continuationKey;
      const seen = new Set();
      do {
        const page = await provider.getTransactions(account.uid, { dateFrom, dateTo, ...(continuationKey ? { continuationKey } : {}) });
        if (!page || !Array.isArray(page.transactions)) throw new Error('Umsatzantwort der Bank ist ungültig.');
        pages.push({ transactions: page.transactions.map(transaction => ({ ...transaction, account_id: transaction.account_id || account.uid })) });
        continuationKey = page.continuation_key || undefined;
        if (continuationKey && (seen.has(continuationKey) || seen.size >= 100)) throw new Error('Bankumsätze konnten nicht vollständig geladen werden.');
        if (continuationKey) seen.add(continuationKey);
      } while (continuationKey);
    }
    return mapEnableBankingFeed({ ownerUserId, session: connection.payload.session, transactionPages: pages, now: new Date(now()) });
  }

  async function disconnect(ownerUserId, connectionId, { confirmed = false } = {}) {
    if (confirmed !== true) throw new Error('Bankverbindung erst nach ausdrücklicher Bestätigung trennen.');
    const connection = store.getConnection(connectionId, ownerUserId);
    if (!connection) return false;
    await provider.closeSession(connection.payload.session.session_id);
    return store.removeConnection(connectionId, ownerUserId);
  }

  return Object.freeze({ start, finish, list, review, disconnect });
}

module.exports = { createSqliteBankConnectionStore, createBankConnectionService };

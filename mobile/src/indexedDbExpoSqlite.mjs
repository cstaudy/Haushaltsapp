/*
 * Small Expo SQLite async-API bridge for the isolated IndexedDB SQLite store.
 * It deliberately accepts the storage adapter and engine from its caller so
 * the application can exercise the exact async contract with a synthetic
 * database before enabling any real-device migration.
 */
import { readExpoSqliteOpfsDatabase } from './expoSqliteOpfsReader.mjs';

async function sha256Hex(value) {
  if (typeof crypto?.subtle?.digest !== 'function') throw new Error('Web Crypto SHA-256 is required to verify the SQLite migration');
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...digest].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

/*
 * A completed Expo-OPFS handoff can be trusted without reopening OPFS only
 * while the current IndexedDB image and the exact immutable source backup
 * both match their recorded SHA-256 digests. This is intentionally false for
 * fresh databases and incomplete/corrupt handoffs.
 */
export async function hasVerifiedIndexedDbMigration(destinationAdapter) {
  if (!destinationAdapter || typeof destinationAdapter.inspect !== 'function' || typeof destinationAdapter.exportDatabaseBytes !== 'function' || typeof destinationAdapter.getMigrationBackup !== 'function') throw new TypeError('A migration-capable IndexedDB SQLite adapter is required');
  const current = await destinationAdapter.inspect();
  if (!current || !/^[a-f0-9]{64}$/.test(current.sourceDigest || '') || !/^[a-f0-9]{64}$/.test(current.digest || '')) return false;
  const [databaseBytes, backup] = await Promise.all([destinationAdapter.exportDatabaseBytes(), destinationAdapter.getMigrationBackup()]);
  if (!databaseBytes?.byteLength || !backup?.bytes?.byteLength || backup.sourceDigest !== current.sourceDigest) return false;
  if (current.byteLength !== databaseBytes.byteLength) return false;
  const [databaseDigest, sourceDigest] = await Promise.all([sha256Hex(databaseBytes), sha256Hex(backup.bytes)]);
  return databaseDigest === current.digest && sourceDigest === current.sourceDigest;
}

function bindValues(values) {
  if (values.length === 0) return undefined;
  if (values.length === 1 && (Array.isArray(values[0]) || (values[0] && typeof values[0] === 'object'))) return values[0];
  return values;
}

function withStatement(database, sql, values, callback) {
  const statement = database.prepare(sql);
  try {
    const params = bindValues(values);
    if (params !== undefined) statement.bind(params);
    return callback(statement);
  } finally {
    statement.free();
  }
}

function firstRow(database, sql, values) {
  return withStatement(database, sql, values, statement => statement.step() ? statement.getAsObject() : null);
}

function allRows(database, sql, values) {
  return withStatement(database, sql, values, statement => {
    const rows = [];
    while (statement.step()) rows.push(statement.getAsObject());
    return rows;
  });
}

export function createExpoSqliteAsyncFacade({ adapter, databasePath }) {
  if (!adapter || typeof adapter.read !== 'function' || typeof adapter.transaction !== 'function') throw new TypeError('An IndexedDB SQLite adapter is required');
  if (typeof databasePath !== 'string' || !databasePath) throw new TypeError('A database path is required');
  let transactionDatabase = null;
  let closed = false;

  const assertOpen = () => { if (closed) throw new Error('Database connection is closed'); };
  const read = async work => {
    assertOpen();
    if (transactionDatabase) return work(transactionDatabase);
    return adapter.read(work);
  };
  const write = async work => {
    assertOpen();
    if (transactionDatabase) return work(transactionDatabase);
    const committed = await adapter.transaction(work);
    return committed?.result;
  };

  const facade = {
    databasePath,
    options: Object.freeze({ useNewConnection: false }),
    async execAsync(source) {
      if (typeof source !== 'string') throw new TypeError('SQL source must be a string');
      return write(database => { database.exec(source); });
    },
    async runAsync(source, ...values) {
      return write(database => withStatement(database, source, values, statement => {
        while (statement.step()) { /* drain RETURNING rows like Expo's executeAsync */ }
        const changes = database.getRowsModified();
        const lastInsertRowId = firstRow(database, 'SELECT last_insert_rowid() AS lastInsertRowId', [])?.lastInsertRowId ?? 0;
        return { lastInsertRowId, changes };
      }));
    },
    async getFirstAsync(source, ...values) { return read(database => firstRow(database, source, values)); },
    async getAllAsync(source, ...values) { return read(database => allRows(database, source, values)); },
    async withTransactionAsync(task) {
      if (typeof task !== 'function') throw new TypeError('Transaction callback is required');
      assertOpen();
      if (transactionDatabase) return task();
      const committed=await adapter.transaction(async database => {
        transactionDatabase = database;
        try { return await task(); } finally { transactionDatabase = null; }
      });
      return committed?.result;
    },
    async withExclusiveTransactionAsync(task) {
      if (typeof task !== 'function') throw new TypeError('Transaction callback is required');
      return facade.withTransactionAsync(() => task(facade));
    },
    async isInTransactionAsync() { return transactionDatabase !== null; },
    async serializeAsync() { return read(database => database.export()); },
    async closeAsync() { closed = true; },
  };
  return Object.freeze(facade);
}

/*
 * One-way, non-destructive handoff for a previously opened Expo SQLite database.
 * The source remains open and untouched; the destination refuses overwrite,
 * verifies the source digest, checks SQLite/FK integrity, and stores the exact
 * source image as a recovery backup in the same IndexedDB commit.
 */
export async function migrateExpoSqliteToIndexedDb(sourceDatabase, destinationAdapter, { targetUserVersion, migrate, validate } = {}) {
  if (!sourceDatabase || typeof sourceDatabase.serializeAsync !== 'function') throw new TypeError('An Expo SQLite connection with serializeAsync is required');
  if (!destinationAdapter || typeof destinationAdapter.importDatabaseBytes !== 'function' || typeof destinationAdapter.inspect !== 'function' || typeof destinationAdapter.getMigrationBackup !== 'function') throw new TypeError('A migration-capable IndexedDB SQLite adapter is required');
  if (typeof sourceDatabase.isInTransactionAsync === 'function' && await sourceDatabase.isInTransactionAsync()) throw new Error('Cannot migrate SQLite while a transaction is active');
  const sourceValue = await sourceDatabase.serializeAsync();
  const sourceBytes = sourceValue instanceof Uint8Array ? sourceValue.slice() : sourceValue instanceof ArrayBuffer ? new Uint8Array(sourceValue.slice(0)) : ArrayBuffer.isView(sourceValue) ? new Uint8Array(sourceValue.buffer.slice(sourceValue.byteOffset, sourceValue.byteOffset + sourceValue.byteLength)) : null;
  if (!sourceBytes?.byteLength) throw new Error('Expo SQLite returned an empty or unsupported database image');
  if (!Number.isSafeInteger(targetUserVersion)) {
    const versionRow = await sourceDatabase.getFirstAsync('PRAGMA user_version');
    targetUserVersion = Number(versionRow?.user_version ?? 0);
  }
  if (!Number.isSafeInteger(targetUserVersion) || targetUserVersion < 0) throw new TypeError('Target SQLite schema version is invalid');
  const sourceDigestBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', sourceBytes));
  const sourceDigest = [...sourceDigestBytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const existing = await destinationAdapter.inspect();
  if (existing) {
    const backup = await destinationAdapter.getMigrationBackup();
    const backupDigest = backup?.bytes ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', backup.bytes))].map(byte => byte.toString(16).padStart(2, '0')).join('') : null;
    if (existing.sourceDigest === sourceDigest && backup?.sourceDigest === sourceDigest && backup.bytes.byteLength === sourceBytes.byteLength && backupDigest === sourceDigest) return Object.freeze({ ...existing, sourceDigest, alreadyImported: true });
    throw new Error('Refusing to overwrite an existing IndexedDB SQLite database');
  }
  const result = await destinationAdapter.importDatabaseBytes(sourceBytes, {
    expectedDigest: sourceDigest,
    targetUserVersion,
    migrate,
    validate: async database => {
      const integrity = database.exec('PRAGMA integrity_check')[0]?.values?.[0]?.[0];
      if (integrity !== 'ok') throw new Error('SQLite integrity check failed during database handoff');
      const foreignKeyViolations = database.exec('PRAGMA foreign_key_check').reduce((count, result) => count + result.values.length, 0);
      if (foreignKeyViolations) throw new Error(`SQLite handoff has ${foreignKeyViolations} foreign-key violation(s)`);
      if (typeof validate === 'function') await validate(database);
    },
  });
  return Object.freeze({ ...result, alreadyImported: false });
}

/*
 * One-way handoff for a verified SQLite image read directly from OPFS. This
 * path exists for WebKit builds where Expo's synchronous OPFS VFS cannot open
 * the old database. The source bytes are never modified or removed; the
 * IndexedDB adapter commits the destination and an exact source backup in one
 * IndexedDB transaction.
 */
export async function migrateSqliteBytesToIndexedDb(sourceValue, destinationAdapter, { targetUserVersion, migrate, validate } = {}) {
  if (!destinationAdapter || typeof destinationAdapter.importDatabaseBytes !== 'function' || typeof destinationAdapter.inspect !== 'function' || typeof destinationAdapter.getMigrationBackup !== 'function') throw new TypeError('A migration-capable IndexedDB SQLite adapter is required');
  const sourceBytes = sourceValue instanceof Uint8Array ? sourceValue.slice() : sourceValue instanceof ArrayBuffer ? new Uint8Array(sourceValue.slice(0)) : ArrayBuffer.isView(sourceValue) ? new Uint8Array(sourceValue.buffer.slice(sourceValue.byteOffset, sourceValue.byteOffset + sourceValue.byteLength)) : null;
  if (!sourceBytes?.byteLength) throw new Error('SQLite returned an empty or unsupported database image');
  if (!Number.isSafeInteger(targetUserVersion) || targetUserVersion < 0) throw new TypeError('A target SQLite user_version is required');
  if (typeof crypto?.subtle?.digest !== 'function') throw new Error('Web Crypto SHA-256 is required for SQLite migration');
  const sourceDigestBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', sourceBytes));
  const sourceDigest = [...sourceDigestBytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const existing = await destinationAdapter.inspect();
  if (existing) {
    const backup = await destinationAdapter.getMigrationBackup();
    const backupDigest = backup?.bytes ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', backup.bytes))].map(byte => byte.toString(16).padStart(2, '0')).join('') : null;
    if (existing.sourceDigest === sourceDigest && backup?.sourceDigest === sourceDigest && backup.bytes.byteLength === sourceBytes.byteLength && backupDigest === sourceDigest) return Object.freeze({ ...existing, sourceDigest, alreadyImported: true });
    throw new Error('Refusing to overwrite an existing IndexedDB SQLite database');
  }
  const result = await destinationAdapter.importDatabaseBytes(sourceBytes, {
    expectedDigest: sourceDigest,
    targetUserVersion,
    migrate,
    validate: async database => {
      const integrity = database.exec('PRAGMA integrity_check')[0]?.values?.[0]?.[0];
      if (integrity !== 'ok') throw new Error('SQLite integrity check failed during database handoff');
      const foreignKeyViolations = database.exec('PRAGMA foreign_key_check').reduce((count, row) => count + row.values.length, 0);
      if (foreignKeyViolations) throw new Error(`SQLite handoff has ${foreignKeyViolations} foreign-key violation(s)`);
      if (typeof validate === 'function') await validate(database);
    },
  });
  return Object.freeze({ ...result, sourceDigest, alreadyImported: false });
}

export async function migrateExpoSqliteOpfsToIndexedDb(directoryHandle, databasePath, destinationAdapter, { SQL, sourceLockHeld = false, targetUserVersion, migrate, validate } = {}) {
  if (typeof SQL?.Database !== 'function') throw new TypeError('An initialized SQLite engine is required to verify the OPFS source version');
  const sourceBytes = await readExpoSqliteOpfsDatabase(directoryHandle, databasePath, { sourceLockHeld });
  const source = new SQL.Database(sourceBytes);
  let sourceUserVersion;
  try { sourceUserVersion = Number(source.exec('PRAGMA user_version')[0]?.values?.[0]?.[0] ?? 0); }
  finally { source.close(); }
  if (!Number.isSafeInteger(sourceUserVersion) || sourceUserVersion < 0) throw new Error('Expo SQLite OPFS database has an invalid user_version');
  return migrateSqliteBytesToIndexedDb(sourceBytes, destinationAdapter, {
    targetUserVersion: targetUserVersion ?? sourceUserVersion,
    migrate,
    validate,
  });
}

export async function openIndexedDbExpoSqlite(databasePath, { SQL, createAdapter, ...options } = {}) {
  if (typeof SQL !== 'object' || typeof SQL.Database !== 'function') throw new TypeError('An initialized SQLite engine is required');
  if (typeof createAdapter !== 'function') throw new TypeError('IndexedDB adapter factory is required');
  const adapter = createAdapter({ name: databasePath, SQL, storagePrefix: 'haushaltsapp-safari-v1-', ...options });
  return createExpoSqliteAsyncFacade({ adapter, databasePath });
}

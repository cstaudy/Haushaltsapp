/*
 * Isolated SQLite snapshot adapter for browser persistence experiments.
 * This is not wired into the app's Expo SQLite connection.
 *
 * SQLite transactions run in a private sql.js database. After a successful
 * transaction, the complete SQLite image and its metadata are committed to
 * IndexedDB atomically. Web Locks serialize tabs; each transaction reloads the
 * latest committed image while holding the lock, so concurrent tabs cannot
 * overwrite each other's changes.
 */

const STORE = 'records';
const SNAPSHOT_KEY = 'snapshot';
const MIGRATION_BACKUP_KEY = 'migration-backup';
const MAX_DATABASE_BYTES = 64 * 1024 * 1024;

function safeName(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9._-]{1,80}$/.test(value)) {
    throw new TypeError('Invalid IndexedDB SQLite adapter name');
  }
  return value;
}

function asBytes(value) {
  if (value instanceof Uint8Array) return value.slice();
  if (value instanceof ArrayBuffer) return new Uint8Array(value.slice(0));
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
  }
  throw new TypeError('SQLite image must be an ArrayBuffer or byte array');
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });
}

function transactionResult(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
    transaction.onerror = () => reject(transaction.error || new Error('IndexedDB transaction failed'));
  });
}

function openStore(indexedDB, databaseName) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error || new Error('Could not open IndexedDB'));
    request.onblocked = () => reject(new Error('IndexedDB upgrade is blocked by another tab'));
  });
}

async function sha256(bytes, cryptoObject) {
  const digest = await cryptoObject.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function integrityCheck(database) {
  const rows = database.exec('PRAGMA integrity_check');
  const result = rows[0]?.values?.[0]?.[0];
  if (result !== 'ok') throw new Error(`SQLite integrity_check failed: ${String(result)}`);
}

function userVersion(database) {
  return Number(database.exec('PRAGMA user_version')[0]?.values?.[0]?.[0] ?? 0);
}

function setUserVersion(database, version) {
  if (!Number.isSafeInteger(version) || version < 0 || version > 2147483647) {
    throw new TypeError('SQLite user_version must be a non-negative 32-bit integer');
  }
  database.run(`PRAGMA user_version = ${version}`);
}

export function createIndexedDbSqliteAdapter({
  name,
  SQL,
  indexedDB: indexedDBObject = globalThis.indexedDB,
  locks = globalThis.navigator?.locks,
  crypto: cryptoObject = globalThis.crypto,
  maxDatabaseBytes = MAX_DATABASE_BYTES,
  storagePrefix = 'haushaltsapp-sqlite-prototype-',
}) {
  const databaseName = safeName(name);
  if (typeof SQL?.Database !== 'function') throw new TypeError('A sql.js SQLite engine is required');
  if (!indexedDBObject?.open) throw new Error('IndexedDB is unavailable');
  if (typeof locks?.request !== 'function') throw new Error('Web Locks are required for safe multi-tab access');
  if (typeof cryptoObject?.subtle?.digest !== 'function') throw new Error('Web Crypto SHA-256 is required');
  if (!Number.isSafeInteger(maxDatabaseBytes) || maxDatabaseBytes < 1024) throw new TypeError('Invalid SQLite image size limit');
  if (typeof storagePrefix !== 'string' || !/^[a-zA-Z0-9._-]{1,80}$/.test(storagePrefix)) throw new TypeError('Invalid IndexedDB SQLite adapter prefix');

  const storageName = `${storagePrefix}${databaseName}`;
  const lockName = `${globalThis.location?.origin || 'isolated'}:haushaltsapp-sqlite:${databaseName}`;

  async function underLock(work) {
    return locks.request(lockName, { mode: 'exclusive' }, work);
  }

  async function getSnapshot() {
    const database = await openStore(indexedDBObject, storageName);
    try {
      const transaction = database.transaction(STORE, 'readonly');
      const result = await requestResult(transaction.objectStore(STORE).get(SNAPSHOT_KEY));
      await transactionResult(transaction);
      return result || null;
    } finally {
      database.close();
    }
  }

  async function putSnapshot(snapshot, expectedGeneration, migrationBackup) {
    const database = await openStore(indexedDBObject, storageName);
    try {
      const transaction = database.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      let conflict = false;
      const currentRequest = store.get(SNAPSHOT_KEY);
      currentRequest.onsuccess = () => {
        const current = currentRequest.result || null;
        const actualGeneration = current?.generation ?? 0;
        if (actualGeneration !== expectedGeneration) {
          conflict = true;
          transaction.abort();
          return;
        }
        store.put(snapshot, SNAPSHOT_KEY);
        if (migrationBackup) store.put(migrationBackup, MIGRATION_BACKUP_KEY);
      };
      try {
        await transactionResult(transaction);
      } catch (error) {
        if (conflict) throw new Error('SQLite snapshot generation changed while committing');
        throw error;
      }
    } finally {
      database.close();
    }
  }

  async function openSqlite(snapshot) {
    const bytes = snapshot ? asBytes(snapshot.bytes) : undefined;
    if (snapshot) {
      if (snapshot.format !== 'haushaltsapp-sqlite-indexeddb-snapshot-v1') throw new Error('Unsupported SQLite snapshot format');
      if (snapshot.byteLength !== bytes.byteLength || await sha256(bytes, cryptoObject) !== snapshot.digest) {
        throw new Error('SQLite snapshot checksum verification failed');
      }
    }
    const database = new SQL.Database(bytes);
    return database;
  }

  return Object.freeze({
    async transaction(work) {
      if (typeof work !== 'function') throw new TypeError('Transaction callback is required');
      return underLock(async () => {
        const current = await getSnapshot();
        const database = await openSqlite(current);
        try {
          database.run('PRAGMA foreign_keys=ON');
          database.run('BEGIN IMMEDIATE');
          let result;
          try {
            result = await work(database);
            integrityCheck(database);
            database.run('COMMIT');
          } catch (error) {
            try { database.run('ROLLBACK'); } catch { /* transaction may already have rolled back */ }
            throw error;
          }
          const bytes = database.export();
          if (bytes.byteLength > maxDatabaseBytes) throw new Error('SQLite image exceeds the configured size limit');
          const digest = await sha256(bytes, cryptoObject);
          const generation = (current?.generation ?? 0) + 1;
          const record = {
            format: 'haushaltsapp-sqlite-indexeddb-snapshot-v1',
            generation,
            userVersion: userVersion(database),
            digest,
            byteLength: bytes.byteLength,
            bytes,
            // Keep the one-time handoff proof attached to every later snapshot.
            // The immutable migration backup is stored separately and survives
            // normal transactions, so Safari can verify the handoff on restart.
            sourceDigest: current?.sourceDigest || null,
            updatedAt: new Date().toISOString(),
          };
          await putSnapshot(record, current?.generation ?? 0, null);
          return { result, generation, digest };
        } finally {
          database.close();
        }
      });
    },

    async read(work) {
      if (typeof work !== 'function') throw new TypeError('Read callback is required');
      return underLock(async () => {
        const current = await getSnapshot();
        const database = await openSqlite(current);
        try {
          if (current) database.run('PRAGMA query_only = ON');
          integrityCheck(database);
          return await work(database);
        } finally {
          database.close();
        }
      });
    },

    async importDatabaseBytes(sourceValue, { expectedDigest, targetUserVersion, migrate, validate } = {}) {
      const sourceBytes = asBytes(sourceValue);
      if (sourceBytes.byteLength === 0 || sourceBytes.byteLength > maxDatabaseBytes) throw new Error('SQLite source image has an invalid size');
      if (!Number.isSafeInteger(targetUserVersion) || targetUserVersion < 0) throw new TypeError('A target SQLite user_version is required');
      return underLock(async () => {
        const current = await getSnapshot();
        if (current) throw new Error('Refusing to overwrite an existing IndexedDB SQLite snapshot');
        const sourceDigest = await sha256(sourceBytes, cryptoObject);
        if (expectedDigest && sourceDigest.toLowerCase() !== String(expectedDigest).toLowerCase()) throw new Error('SQLite source digest does not match');
        const database = new SQL.Database(sourceBytes);
        try {
          integrityCheck(database);
          const sourceUserVersion = userVersion(database);
          if (sourceUserVersion > targetUserVersion) throw new Error('SQLite source schema is newer than the target schema');
          database.run('BEGIN IMMEDIATE');
          try {
            if (sourceUserVersion < targetUserVersion) {
              if (typeof migrate !== 'function') throw new Error('A migration callback is required for an older SQLite schema');
              await migrate(database, sourceUserVersion, targetUserVersion);
              setUserVersion(database, targetUserVersion);
            }
            if (typeof validate === 'function') await validate(database);
            integrityCheck(database);
            database.run('COMMIT');
          } catch (error) {
            try { database.run('ROLLBACK'); } catch { /* transaction may already have rolled back */ }
            throw error;
          }
          const bytes = database.export();
          if (bytes.byteLength > maxDatabaseBytes) throw new Error('Migrated SQLite image exceeds the configured size limit');
          const digest = await sha256(bytes, cryptoObject);
          const record = {
            format: 'haushaltsapp-sqlite-indexeddb-snapshot-v1',
            generation: 1,
            userVersion: userVersion(database),
            digest,
            byteLength: bytes.byteLength,
            bytes,
            sourceDigest,
            updatedAt: new Date().toISOString(),
          };
          const backup = {
            format: 'haushaltsapp-sqlite-migration-backup-v1',
            sourceDigest,
            sourceUserVersion,
            targetDigest: digest,
            bytes: sourceBytes,
            createdAt: new Date().toISOString(),
          };
          await putSnapshot(record, 0, backup);
          return { generation: 1, sourceDigest, digest, sourceUserVersion, userVersion: record.userVersion };
        } finally {
          database.close();
        }
      });
    },

    async inspect() {
      return underLock(async () => {
        const snapshot = await getSnapshot();
        if (!snapshot) return null;
        return Object.freeze({
          generation: snapshot.generation,
          userVersion: snapshot.userVersion,
          digest: snapshot.digest,
          sourceDigest: snapshot.sourceDigest || null,
          byteLength: snapshot.byteLength,
          updatedAt: snapshot.updatedAt,
        });
      });
    },

    async exportDatabaseBytes() {
      return underLock(async () => {
        const snapshot = await getSnapshot();
        return snapshot ? asBytes(snapshot.bytes) : null;
      });
    },

    async getMigrationBackup() {
      return underLock(async () => {
        const database = await openStore(indexedDBObject, storageName);
        try {
          const transaction = database.transaction(STORE, 'readonly');
          const result = await requestResult(transaction.objectStore(STORE).get(MIGRATION_BACKUP_KEY));
          await transactionResult(transaction);
          if (!result) return null;
          return { ...result, bytes: asBytes(result.bytes) };
        } finally {
          database.close();
        }
      });
    },
  });
}

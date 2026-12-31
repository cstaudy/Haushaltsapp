import initSqlJs from 'sql.js';
import { createIndexedDbSqliteAdapter } from './indexedDbSqliteAdapter.mjs';
import { hasVerifiedIndexedDbMigration, migrateExpoSqliteToIndexedDb, migrateSqliteBytesToIndexedDb, openIndexedDbExpoSqlite } from './indexedDbExpoSqlite.mjs';
import { readExpoSqliteOpfsDatabase } from './expoSqliteOpfsReader.mjs';
import { openLockedExpoSqliteOpfsSnapshot } from './expoSqliteOpfsLock.web.mjs';

let enginePromise;

async function getEngine() {
  if (!enginePromise) {
    enginePromise = initSqlJs({
      locateFile: filename => {
        const configured = globalThis.__HAUSHALTSAPP_SQLJS_WASM_URL__;
        if (typeof configured === 'string' && configured) return configured;
        return new URL(`assets/sqljs/${filename}`, globalThis.location.href).href;
      },
    }).catch(error => { enginePromise = undefined; throw error; });
  }
  return enginePromise;
}

export async function openSafariIndexedDbSqlite(databasePath, { testOnly = false } = {}) {
  const SQL = await getEngine();
  const adapter = createIndexedDbSqliteAdapter({ name: databasePath, SQL, storagePrefix: 'haushaltsapp-safari-v1-' });
  if (!testOnly) {
    if (await hasVerifiedIndexedDbMigration(adapter)) {
      return openIndexedDbExpoSqlite(databasePath, { SQL, createAdapter: () => adapter });
    }
    let snapshot;
    try {
      snapshot = await openLockedExpoSqliteOpfsSnapshot();
      if (snapshot.directoryExists) {
        const directory = {
          async *values() {
            for (const file of snapshot.files) yield { kind: 'file', name: file.name, getFile: async () => new Blob([file.bytes]) };
          },
        };
        const sourceBytes = await readExpoSqliteOpfsDatabase(directory, databasePath, { sourceLockHeld: true });
        const source = new SQL.Database(sourceBytes);
        let targetUserVersion;
        try { targetUserVersion = Number(source.exec('PRAGMA user_version')[0]?.values?.[0]?.[0] ?? 0); }
        finally { source.close(); }
        await migrateSqliteBytesToIndexedDb(sourceBytes, adapter, { targetUserVersion });
      }
    } catch (error) {
      throw new Error(`Der bisherige lokale SQLite-Speicher konnte nicht sicher geprüft oder gesperrt werden (${error?.message || 'unbekannter Fehler'}). Bestehende Daten wurden nicht verändert.`);
    } finally {
      await snapshot?.release();
    }
  }
  return openIndexedDbExpoSqlite(databasePath, { SQL, createAdapter: () => adapter });
}

let sqliteWorkerCapabilityPromise;
export function shouldUseSafariIndexedDbSqlite() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (!sqliteWorkerCapabilityPromise) {
    sqliteWorkerCapabilityPromise = new Promise(resolve => {
      let worker;
      let objectUrl;
      let finished = false;
      const finish = supported => {
        if (finished) return;
        finished = true;
        if (worker) worker.terminate();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        resolve(!supported);
      };
      try {
        const source = 'postMessage(typeof FileSystemFileHandle !== "undefined" && typeof FileSystemFileHandle.prototype.createSyncAccessHandle === "function")';
        objectUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        worker = new Worker(objectUrl);
        worker.onmessage = event => finish(event.data === true);
        worker.onerror = () => finish(false);
        setTimeout(() => finish(false), 2000);
      } catch {
        finish(false);
      }
    });
  }
  return sqliteWorkerCapabilityPromise;
}

export async function preserveExpoSqliteInSafariIndexedDb(sourceDatabase, databasePath, options = {}) {
  const SQL = await getEngine();
  const adapter = createIndexedDbSqliteAdapter({ name: databasePath, SQL, storagePrefix: 'haushaltsapp-safari-v1-' });
  return migrateExpoSqliteToIndexedDb(sourceDatabase, adapter, options);
}

export async function preserveExpoSqliteOpfsInSafariIndexedDb(directoryHandle, databasePath, { sourceLockHeld = false, ...options } = {}) {
  const SQL = await getEngine();
  const adapter = createIndexedDbSqliteAdapter({ name: databasePath, SQL, storagePrefix: 'haushaltsapp-safari-v1-' });
  return migrateExpoSqliteOpfsToIndexedDb(directoryHandle, databasePath, adapter, { ...options, sourceLockHeld, SQL });
}

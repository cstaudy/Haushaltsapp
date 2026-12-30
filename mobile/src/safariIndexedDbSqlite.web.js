import initSqlJs from 'sql.js';
import { createIndexedDbSqliteAdapter } from './indexedDbSqliteAdapter.mjs';
import { migrateExpoSqliteOpfsToIndexedDb, migrateExpoSqliteToIndexedDb, migrateSqliteBytesToIndexedDb, openIndexedDbExpoSqlite } from './indexedDbExpoSqlite.mjs';
import { readExpoSqliteOpfsDatabase } from './expoSqliteOpfsReader.mjs';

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
    let opfsDirectory = null;
    if (typeof navigator.storage?.getDirectory !== 'function') throw new Error('Dauerhafter lokaler SQLite-Speicher ist in diesem Browser nicht verfügbar. Bestehende Daten wurden nicht verändert.');
    try {
      const root = await navigator.storage.getDirectory();
      opfsDirectory = await root.getDirectoryHandle('expo-sqlite');
    } catch (error) {
      if (error?.name !== 'NotFoundError') throw new Error('Der bisherige lokale SQLite-Speicher konnte nicht sicher geprüft werden. Bestehende Daten wurden nicht verändert.');
    }
    if (opfsDirectory) {
      let sourceBytes = null;
      try {
        sourceBytes = await readExpoSqliteOpfsDatabase(opfsDirectory, databasePath, { sourceClosed: true });
      } catch (error) {
        if (!/Expected exactly one Expo SQLite database file, found 0/.test(error?.message || '')) {
          throw new Error(`Bestehende SQLite-Daten konnten nicht sicher übernommen werden (${error?.message || 'unbekannter Fehler'}). Die Quelldaten bleiben erhalten.`);
        }
      }
      if (sourceBytes) {
        const source = new SQL.Database(sourceBytes);
        let targetUserVersion;
        try { targetUserVersion = Number(source.exec('PRAGMA user_version')[0]?.values?.[0]?.[0] ?? 0); }
        finally { source.close(); }
        await migrateSqliteBytesToIndexedDb(sourceBytes, adapter, { targetUserVersion });
      }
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

export async function preserveExpoSqliteOpfsInSafariIndexedDb(directoryHandle, databasePath, { sourceClosed = false, ...options } = {}) {
  const SQL = await getEngine();
  const adapter = createIndexedDbSqliteAdapter({ name: databasePath, SQL, storagePrefix: 'haushaltsapp-safari-v1-' });
  return migrateExpoSqliteOpfsToIndexedDb(directoryHandle, databasePath, adapter, { ...options, sourceClosed, SQL });
}

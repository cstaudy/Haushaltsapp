import initSqlJs from 'sql.js';
import { createIndexedDbSqliteAdapter } from './indexedDbSqliteAdapter.mjs';
import { migrateExpoSqliteOpfsToIndexedDb, migrateExpoSqliteToIndexedDb, openIndexedDbExpoSqlite } from './indexedDbExpoSqlite.mjs';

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

export async function openSafariIndexedDbSqlite(databasePath) {
  const SQL = await getEngine();
  return openIndexedDbExpoSqlite(databasePath, { SQL, createAdapter: createIndexedDbSqliteAdapter });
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

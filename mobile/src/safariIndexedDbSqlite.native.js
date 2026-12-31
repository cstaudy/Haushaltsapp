const unavailable = () => Promise.reject(new Error('The IndexedDB SQLite adapter is available only in the isolated web test build'));

export const openSafariIndexedDbSqlite = unavailable;
export const shouldUseSafariIndexedDbSqlite = () => false;
export const preserveExpoSqliteInSafariIndexedDb = unavailable;
export const preserveExpoSqliteOpfsInSafariIndexedDb = unavailable;

const DB_NAME = 'haushaltsapp-web-documents-v1';
const STORE_NAME = 'documents';

function assertWeb() {
  if (typeof indexedDB === 'undefined') throw new Error('Der lokale Browser-Dateispeicher ist nicht verfügbar.');
}

function openDb() {
  assertWeb();
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'relativePath' });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error || new Error('Lokaler Browser-Dateispeicher konnte nicht geöffnet werden.'));
    request.onblocked = () => reject(new Error('Ein anderer App-Tab blockiert die lokale Dateidatenbank. Bitte den anderen Tab schließen oder neu laden.'));
  });
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Lokaler Dateivorgang fehlgeschlagen.'));
  });
}

function webKey(relativePath) {
  if (typeof relativePath !== 'string' || !/^[0-9]+_[0-9]+_[a-z0-9]+\.(?:pdf|jpg|png)$/.test(relativePath)) throw new Error('Ungültiger lokaler Dateipfad.');
  return relativePath;
}

export const webDocumentUri = relativePath => `web-document:${webKey(relativePath)}`;

export async function putWebDocument(relativePath, file) {
  const key = webKey(relativePath);
  if (!(file instanceof Blob) || !file.size || file.size > 15 * 1024 * 1024) throw new Error('Leere, ungültige oder zu große lokale Datei.');
  const db = await openDb();
  try {
    // WebKit can reject structured cloning of File/Blob values in IndexedDB.
    // Store bytes instead; old records with a `blob` field remain readable below.
    const data = await file.arrayBuffer();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ relativePath: key, mimeType: file.type || 'application/octet-stream', size: file.size, data });
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = event => {
        const cause = tx.error || event.target?.error;
        reject(cause || new Error('Lokale Datei konnte nicht gespeichert werden.'));
      };
      tx.onabort = event => {
        const cause = tx.error || event.target?.error;
        reject(cause || new Error('Lokaler Dateitransaktionsabbruch.'));
      };
    });
  } finally { db.close(); }
  return webDocumentUri(key);
}

export async function getWebDocument(relativePath) {
  const db = await openDb();
  try {
    const record = await requestResult(db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(webKey(relativePath)));
    if (!record) return null;
    if (record.blob instanceof Blob) return record.blob;
    if (record.data instanceof ArrayBuffer) return new Blob([record.data], { type: record.mimeType || 'application/octet-stream' });
    return null;
  }
  finally { db.close(); }
}

export async function getWebDocumentInfo(relativePath) {
  const db = await openDb();
  try { return await requestResult(db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(webKey(relativePath))); }
  finally { db.close(); }
}

export async function deleteWebDocument(relativePath) {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(webKey(relativePath));
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error || new Error('Lokale Datei konnte nicht entfernt werden.')); tx.onabort = () => reject(tx.error || new Error('Lokaler Dateitransaktionsabbruch.')); });
  } finally { db.close(); }
}

export async function listWebDocumentNames() {
  const db = await openDb();
  try { return await requestResult(db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAllKeys()); }
  finally { db.close(); }
}

export async function createWebDocumentUrl(relativePath) {
  const blob = await getWebDocument(relativePath);
  if (!blob) throw new Error('Lokale Datei ist nicht mehr vorhanden.');
  return URL.createObjectURL(blob);
}

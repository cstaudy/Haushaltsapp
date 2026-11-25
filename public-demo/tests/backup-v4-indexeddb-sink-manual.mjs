'use strict';

const PREFIX = 'haushaltsapp-phase1-idb-sink-edge-v1-';
const isTestDbName = value => typeof value === 'string' && /^haushaltsapp-phase1-idb-sink-edge-v1-[A-Za-z0-9_-]+$/.test(value);
const dbName = (() => {
  const fromUrl = new URL(location.href).searchParams.get('db');
  const saved = sessionStorage.getItem(PREFIX + 'db');
  const candidate = fromUrl || saved;
  if (isTestDbName(candidate)) { sessionStorage.setItem(PREFIX + 'db', candidate); return candidate; }
  const value = PREFIX + Date.now().toString(36) + '-' + crypto.randomUUID().replaceAll('-', '').slice(0, 16);
  sessionStorage.setItem(PREFIX + 'db', value);
  return value;
})();
const sessionKey = PREFIX + 'pending-session';
const ids = new Set();
const browserText = navigator.userAgentData?.brands?.map(x => `${x.brand} ${x.version}`).join(', ') || navigator.userAgent;
const idbAvailable = typeof indexedDB !== 'undefined';
const locksAvailable = typeof navigator.locks?.request === 'function';
const cryptoCodec = window.BackupV4Crypto.create({ crypto });
const chunkCodec = window.BackupV4Chunks.create({ containerCrypto: cryptoCodec, crypto });
const factory = window.BackupV4IndexedDbEncryptedChunkSink;

document.querySelector('#browser').textContent = browserText;
document.querySelector('#idb').textContent = idbAvailable ? 'available' : 'missing';
document.querySelector('#locks').textContent = locksAvailable ? 'available' : 'missing';
document.querySelector('#db').textContent = dbName;

function newId(prefix) {
  let id;
  do id = `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`; while (ids.has(id));
  ids.add(id);
  return id;
}

function clone(value) { return structuredClone(value); }
function bytesEqual(a, b) { return a.length === b.length && a.every((x, i) => x === b[i]); }
function expectError(promise, pattern) {
  return Promise.resolve(promise).then(
    () => { throw new Error(`Expected rejection matching ${pattern}`); },
    error => { if (!pattern.test(String(error?.message || error))) throw new Error(`Unexpected error: ${error?.message || error}`); }
  );
}
function addResult(name, status, detail, simulation = false) {
  const row = document.createElement('tr');
  row.innerHTML = `<td>${name}${simulation ? ' <span class="sim">(Simulation)</span>' : ''}</td><td class="${status}">${status}</td><td></td>`;
  row.lastElementChild.textContent = detail;
  document.querySelector('#results').append(row);
}
function clearResults() { document.querySelector('#results').replaceChildren(); }
async function runCase(name, fn, { requiresBrowser = true, simulation = false } = {}) {
  if (requiresBrowser && (!idbAvailable || !locksAvailable)) {
    addResult(name, 'NOT_RUN', 'IndexedDB oder Web Locks fehlen in diesem Browser.');
    return;
  }
  try { const detail = await fn(); addResult(name, 'PASS', detail || 'Erwartung erfüllt.', simulation); }
  catch (error) { addResult(name, 'FAIL', error?.message || String(error), simulation); }
}
function makeSink(name = dbName, locks = navigator.locks) {
  return factory.create({ indexedDB, locks, chunkCodec, containerCrypto: cryptoCodec, crypto, dbName: name });
}
async function fixture(containerId = newId('container')) {
  const parts = [new Uint8Array([11, 22, 33, 44]), new Uint8Array([55, 66, 77, 88, 99]), new Uint8Array([101, 102, 103])];
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const manifest = await chunkCodec.manifest({ chunks: parts, source: 'browser', containerId });
  const encrypted = [];
  for await (const item of chunkCodec.encryptChunks({ key, manifest, chunks: parts })) encrypted.push(item);
  return { parts, key, manifest, encrypted };
}
async function begin(f, id = newId('session')) {
  const sink = makeSink();
  const handle = await sink.begin({ sessionId: id, manifest: f.manifest, key: f.key });
  return { ...f, sink, handle, id };
}
async function readAll(reader) {
  const values = [];
  for await (const value of reader.reader) values.push(value);
  return values;
}
async function cleanupHandle(handle) {
  try { await handle.abort(); } catch (_) {}
  try { await handle.cleanup(); } catch (_) {}
}

async function successfulExport() {
  const f = await fixture(), x = await begin(f);
  for (const item of f.encrypted) await x.handle.write(item);
  const result = await x.handle.complete();
  if (result.status !== 'complete') throw new Error('Session wurde nicht complete');
  return 'Mehrere synthetische Chunks wurden atomar complete gesetzt.';
}
async function resultBeforeComplete() {
  const x = await begin(await fixture());
  try { await expectError(x.handle.result(), /noch nicht freigegeben/); return 'pending liefert keinen Reader.'; }
  finally { await cleanupHandle(x.handle); }
}
async function readerAfterComplete() {
  const f = await fixture(), x = await begin(f);
  for (const item of f.encrypted) await x.handle.write(item);
  await x.handle.complete();
  const reader = await x.handle.result(), values = await readAll(reader);
  if (values.length !== f.encrypted.length) throw new Error('Reader-Anzahl stimmt nicht');
  if (values[0].aad.chunk.index !== 0 || values[2].aad.chunk.index !== 2) throw new Error('Reader-Reihenfolge stimmt nicht');
  return 'Async-Reader liefert Chunks einzeln und in Indexreihenfolge.';
}
async function authenticatedManifest() {
  const f = await fixture(), x = await begin(f);
  for (const item of f.encrypted) await x.handle.write(item);
  await x.handle.complete();
  const values = await readAll(await x.handle.result()), manifestHash = await chunkCodec.manifestHash(f.manifest);
  for (let i = 0; i < values.length; i++) {
    if (values[i].aad.manifest_hash !== manifestHash) throw new Error('Manifestbindung fehlt');
    const plaintext = await cryptoCodec.decrypt({ key: f.key, container: values[i] });
    if (!bytesEqual(plaintext, f.parts[i])) throw new Error(`Plaintext von Chunk ${i} stimmt nicht`);
  }
  return 'AES-GCM, AAD, Manifest-Hash und synthetische Bytes stimmen überein.';
}
async function duplicateAndNonce() {
  const f = await fixture(), x = await begin(f);
  await x.handle.write(f.encrypted[0]);
  await expectError(x.handle.write(f.encrypted[0]), /doppelt|bereits gespeichert/);
  const nonceCollision = clone(f.encrypted[1]);
  nonceCollision.nonce = f.encrypted[0].nonce;
  await expectError(x.handle.write(nonceCollision), /authentifiziert|Nonce|Chunk/);
  await cleanupHandle(x.handle);
  return 'Doppelter Index und manipulierte Nonce wurden abgewiesen.';
}
async function ensureNotPublished(x) {
  if (await x.handle.status() !== 'pending') throw new Error('Fehlerfall veränderte unerwartet den Pending-Status');
  await expectError(x.handle.complete(), /unvollständig|Unerwartete|fehlt/);
  if (await x.handle.status() !== 'aborted') throw new Error('Fehlerfall wurde nicht abgebrochen');
  await expectError(x.handle.result(), /noch nicht freigegeben/);
}
async function tamperedCipher() {
  const f = await fixture(), x = await begin(f), cipher = clone(f.encrypted[0]);
  cipher.ciphertext = (cipher.ciphertext[0] === 'A' ? 'B' : 'A') + cipher.ciphertext.slice(1);
  await expectError(x.handle.write(cipher), /AES-Chunk|authentifiziert|entschlüsselt/);
  await ensureNotPublished(x);
  return 'Manipulierter Ciphertext wurde vor Speicherung und Freigabe abgewiesen.';
}
async function wrongContainerBinding() {
  const f = await fixture(), x = await begin(f), binding = clone(f.encrypted[0]);
  binding.aad.export_id = 'other-container';
  await expectError(x.handle.write(binding), /Chunkmanifestbindung ungültig/);
  await ensureNotPublished(x);
  return 'Falsche Containerbindung wurde mit dem spezifischen Sinkfehler abgewiesen.';
}
async function wrongManifestBinding() {
  const f = await fixture(), x = await begin(f), binding = clone(f.encrypted[0]);
  binding.aad.manifest_hash = '0'.repeat(64);
  await expectError(x.handle.write(binding), /Chunkmanifestbindung ungültig/);
  await ensureNotPublished(x);
  return 'Falsche Manifestbindung wurde mit dem spezifischen Sinkfehler abgewiesen.';
}
async function abortIncomplete() {
  const f = await fixture(), x = await begin(f);
  await x.handle.write(f.encrypted[0]);
  await x.handle.abort();
  await expectError(x.handle.result(), /noch nicht freigegeben/);
  if (await x.handle.status() !== 'aborted') throw new Error('Session ist nicht aborted');
  await x.handle.cleanup();
  return 'Aborted-Session veröffentlichte keinen Reader.';
}
async function cleanupOwnSession() {
  const a = await begin(await fixture()), b = await begin(await fixture());
  await a.handle.abort(); await a.handle.cleanup();
  if (await b.handle.status() !== 'pending') throw new Error('Fremde Session wurde verändert');
  await b.handle.abort(); await b.handle.cleanup();
  return 'Cleanup entfernte nur die eigene synthetische Session.';
}
async function separateSessions() {
  const a = await begin(await fixture()), b = await begin(await fixture());
  for (const item of a.encrypted) await a.handle.write(item);
  for (const item of b.encrypted) await b.handle.write(item);
  await a.handle.complete(); await b.handle.complete();
  if ((await readAll(await a.handle.result())).length !== 3 || (await readAll(await b.handle.result())).length !== 3) throw new Error('Sessions vermischt');
  return 'Zwei vollständige Sessions blieben getrennt.';
}
async function prepareReloadPending() {
  const f = await fixture(), x = await begin(f);
  await x.handle.write(f.encrypted[0]);
  sessionStorage.setItem(sessionKey, JSON.stringify({ dbName, sessionId: x.id }));
  document.querySelector('#notice').textContent = `Pending-Session ${x.id} vorbereitet; Seite wird jetzt neu geladen.`;
  const target = new URL(location.href);
  target.searchParams.set('db', dbName);
  target.searchParams.set('pending', x.id);
  location.assign(target.href);
}
async function checkReloadPending() {
  const url = new URL(location.href), marker = sessionStorage.getItem(sessionKey);
  const urlDb = url.searchParams.get('db'), urlSession = url.searchParams.get('pending');
  if (!marker && (!urlDb || !urlSession)) return false;
  sessionStorage.removeItem(sessionKey);
  const saved = marker ? JSON.parse(marker) : {};
  const markerDb = urlDb || saved.dbName, sessionId = urlSession || saved.sessionId;
  if (markerDb !== dbName || !isTestDbName(markerDb) || typeof sessionId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(sessionId)) { addResult('Reload pending session', 'FAIL', 'Testdatenbankbindung ungültig.'); return true; }
  url.searchParams.delete('pending'); history.replaceState(null, '', url.href);
  await runCase('Reload: pending bleibt unveröffentlicht', async () => {
    const sink = makeSink(markerDb), status = await sink.status({ sessionId });
    if (status !== 'pending') throw new Error(`Erwartet pending, erhalten ${status}`);
    return 'Nach Reload bleibt die alte Session pending; kein gültiger Reader wurde erzeugt.';
  });
  return true;
}
async function missingLocksSimulation() {
  try { factory.create({ indexedDB, locks: null, chunkCodec, containerCrypto: cryptoCodec, crypto, dbName }); }
  catch (error) { if (!/Web Locks/.test(error.message)) throw error; return 'Fehlende Web-Locks-API wird fail-closed abgewiesen.'; }
  throw new Error('Sink wurde trotz fehlender Web-Locks-API erzeugt');
}
async function runAll() {
  clearResults();
  await runCase('Erfolgreiche Session mit mehreren Chunks', successfulExport);
  await runCase('result() vor complete()', resultBeforeComplete);
  await runCase('Async-Reader nach complete()', readerAfterComplete);
  await runCase('AES-GCM- und Manifestprüfung', authenticatedManifest);
  await runCase('Doppelte Indizes und Nonce-Kollision', duplicateAndNonce);
  await runCase('Manipulierter Ciphertext', tamperedCipher);
  await runCase('Falsche Containerbindung', wrongContainerBinding);
  await runCase('Falsche Manifestbindung', wrongManifestBinding);
  await runCase('Abbruch einer unvollständigen Session', abortIncomplete);
  await runCase('Cleanup nur der eigenen Session', cleanupOwnSession);
  await runCase('Zwei getrennte Sessions', separateSessions);
  await runCase('Fehlende Web-Locks (Simulation)', missingLocksSimulation, { requiresBrowser: false, simulation: true });
  addResult('Quota-/Transaktionsfehler (Simulation)', 'NOT_RUN', 'Keine künstliche Fehler-API im Browser-Sink; Quota-Simulation ist nur im Node-Test abgedeckt.', true);
}
async function deleteTestDatabase() {
  if (!isTestDbName(dbName)) throw new Error('Löschen außerhalb des Testpräfixes verweigert');
  await new Promise((resolve, reject) => { const request = indexedDB.deleteDatabase(dbName); request.onsuccess = () => resolve(); request.onblocked = () => reject(Error('Testdatenbank ist noch geöffnet; kein Löschen ausgeführt')); request.onerror = () => reject(request.error || Error('Testdatenbank konnte nicht gelöscht werden')); });
  sessionStorage.removeItem(PREFIX + 'db'); sessionStorage.removeItem(sessionKey);
  const clean = new URL(location.href); clean.searchParams.delete('db'); clean.searchParams.delete('pending'); history.replaceState(null, '', clean.href);
  document.querySelector('#notice').textContent = 'Nur die synthetische Testdatenbank wurde zur Löschung freigegeben. Seite neu laden für eine neue ID.';
}
document.querySelector('#run').addEventListener('click', runAll);
document.querySelector('#reloadPending').addEventListener('click', prepareReloadPending);
document.querySelector('#deleteDb').addEventListener('click', () => deleteTestDatabase().catch(error => addResult('Testdatenbank löschen', 'FAIL', error.message)));
checkReloadPending().catch(error => addResult('Reload pending session', 'FAIL', error.message));

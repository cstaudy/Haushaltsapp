import { createBrowserSha256Provider } from '../backup-v4-browser-sha256.mjs';

const results = document.querySelector('#results');
const summary = document.querySelector('#summary');
const webCrypto = globalThis.crypto;
const states = [];
document.querySelector('#browser').textContent = navigator.userAgent;

const addResult = (name, status, detail) => {
  const item = document.createElement('li');
  item.className = status;
  item.dataset.status = status;
  item.textContent = `${name}: ${status} (${detail})`;
  results.append(item);
  states.push(status);
  summary.textContent = `PASS=${states.filter(x => x === 'PASS').length}, FAIL=${states.filter(x => x === 'FAIL').length}, NOT_RUN=${states.filter(x => x === 'NOT_RUN').length}`;
};

const run = async (name, operation) => {
  try {
    const detail = await operation();
    if (typeof detail !== 'string' || detail.length === 0) throw Error('Test lieferte keinen konkreten Nachweis');
    addResult(name, 'PASS', detail);
  } catch (error) {
    addResult(name, 'FAIL', error instanceof Error ? error.message : String(error));
  }
};

const expectReject = async (operation, expectedMessage) => {
  let caught;
  try { await operation(); } catch (error) { caught = error; }
  if (!caught) throw Error('Erwartete Ablehnung blieb aus');
  const message = caught instanceof Error ? caught.message : String(caught);
  if (!expectedMessage.test(message)) throw Error(`Unerwarteter Ablehnungsgrund: ${message}`);
  return `kontrolliert abgewiesen: ${message}`;
};

const bytes = (size, seed) => {
  const value = new Uint8Array(size);
  for (let index = 0; index < size; index += 1) value[index] = (index * 17 + seed) % 251;
  return value;
};

const sameBytes = (left, right) => {
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  return a.byteLength === b.byteLength && a.every((value, index) => value === b[index]);
};

const makeFixture = ({ photoBlob, documentFile, missingDocument = false } = {}) => {
  const photoBytes = bytes(96, 3);
  const documentBytes = new TextEncoder().encode('synthetic statement 2026-11');
  const photo = photoBlob || new Blob([photoBytes], { type: 'image/png' });
  const file = documentFile || new Blob([documentBytes], { type: 'text/plain' });
  const documentRecord = {
    id: 'doc_1', name: 'statement.txt', size: file.size, month: '2026-11',
    createdAt: '2026-11-23T10:00:00.000Z'
  };
  if (!missingDocument) documentRecord.file = file;
  return {
    photoBytes, documentBytes, photo, file, documentRecord,
    adapters: {
      household: { snapshot: async () => ({
        current: JSON.stringify({ entries: [{ id: 1, amount: 123 }]}),
        previous: JSON.stringify({ entries: [] }), archive: '[]'
      }) },
      photo: { snapshot: async () => [{ id: 1, blob: photo }] },
      statement: { snapshot: async () => [documentRecord] }
    }
  };
};

const makeRuntime = () => {
  if (!webCrypto?.subtle) throw Error('WebCrypto ist in dieser Browserseite nicht verfügbar');
  const hashProvider = createBrowserSha256Provider({ chunkSize: 64 * 1024 });
  const manifest = BackupV4BinaryManifest.create({ crypto: webCrypto, hashProvider, hashMode: 'incremental', requireDocumentMetadata: true });
  const containerCrypto = BackupV4Crypto.create({ crypto: webCrypto });
  const chunks = BackupV4Chunks.create({ containerCrypto, crypto: webCrypto });
  const serializer = BackupV4PayloadStreamSerializer.create({ hashProvider, chunkSize: 64 * 1024 });
  const adapter = BackupV4AsyncChunkAdapter.create({ chunkCodec: chunks, chunkSize: chunks.MAX_CHUNK });
  return { manifest, chunks, serializer, adapter };
};

let runtime;
const getRuntime = () => { runtime ||= makeRuntime(); return runtime; };
const newKey = () => webCrypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

const exportFixture = async (fixture = makeFixture()) => {
  const modules = getRuntime();
  const key = await newKey();
  const container = await BackupV4BrowserExport.exportEncryptedBrowser({
    key, adapters: fixture.adapters, manifest: modules.manifest, crypto: webCrypto, chunks: modules.chunks,
    streaming: { serializer: modules.serializer, adapter: modules.adapter }
  });
  return { fixture, key, container, modules };
};

const verifyFixture = async ({ fixture, key, container, modules }) => {
  const verified = await BackupV4BrowserExport.verifyEncryptedBrowser({
    key, container, chunks: modules.chunks, manifest: modules.manifest, crypto: webCrypto
  });
  if (!verified.verified || verified.photos.length !== 1 || verified.documents.length !== 1) throw Error('Verifikation unvollständig');
  if (!sameBytes(await verified.photos[0].blob.arrayBuffer(), fixture.photoBytes)) throw Error('Fotobytes abweichend');
  if (!sameBytes(await verified.documents[0].file.arrayBuffer(), fixture.documentBytes)) throw Error('Dokumentbytes abweichend');
  if (verified.documents[0].name !== fixture.documentRecord.name || verified.documents[0].month !== fixture.documentRecord.month) throw Error('Dokumentmetadaten abweichend');
  return verified;
};

const clone = value => JSON.parse(JSON.stringify(value));
const changedCiphertext = value => (value[0] === 'A' ? 'B' : 'A') + value.slice(1);

const sequenceSource = sequence => {
  let reads = 0;
  return {
    type: 'image/png', size: 1,
    arrayBuffer: async () => { throw Error('vollständiger Quellenpuffer verboten'); },
    slice: () => {
      const value = sequence[Math.min(reads++, sequence.length - 1)];
      return new Blob([value], { type: 'image/png' });
    }
  };
};

const readErrorSource = () => ({
  type: 'image/png', size: 1, arrayBuffer: async () => { throw Error('synthetischer Quellenfehler'); },
  slice: () => ({ arrayBuffer: async () => { throw Error('synthetischer Browserlesefehler'); } })
});

await run('Erfolgreicher Export und bestehende Verifikation', async () => {
  const result = await exportFixture();
  await verifyFixture(result);
  if (result.container.production_ready !== false) throw Error('Produktionsfreigabe wurde unerwartet gesetzt');
  return 'synthetische Fotos, Dokumentbytes und Metadaten verifiziert';
});

await run('Fehlender Hash-Provider', async () => expectReject(
  () => Promise.resolve().then(() => BackupV4BinaryManifest.create({ crypto: webCrypto, hashMode: 'incremental' })),
  /Provider fehlt|Provider erforderlich/
));

await run('Falscher Hash-Provider', async () => expectReject(
  () => Promise.resolve().then(() => BackupV4BinaryManifest.create({
    crypto: webCrypto, hashMode: 'incremental', hashProvider: { algorithm: 'SHA-1', chunkSize: 64, create() {} }
  })),
  /Provider fehlt|ungültig/
));

await run('Geänderte Bytes bei gleicher Größe', async () => {
  const source = sequenceSource([Uint8Array.of(65), Uint8Array.of(65), Uint8Array.of(66)]);
  return expectReject(() => exportFixture(makeFixture({ photoBlob: source })), /Manifest|Bin.rdatei/);
});

await run('Geänderte Dateigröße', async () => {
  const source = sequenceSource([Uint8Array.of(65), Uint8Array.of(65), Uint8Array.of(65, 66)]);
  return expectReject(() => exportFixture(makeFixture({ photoBlob: source })), /Bin.rgr..e während Serialisierung/);
});

await run('Fehlende Dokumentquelle', async () => expectReject(
  () => exportFixture(makeFixture({ missingDocument: true })), /Dokumentdatei fehlt/
));

await run('Lesefehler', async () => expectReject(
  () => exportFixture(makeFixture({ photoBlob: readErrorSource() })), /Bin.rlesung fehlgeschlagen/
));

await run('Abbruchsignal im bestehenden Async-Chunk-Vertrag', async () => {
  const modules = getRuntime();
  const controller = new AbortController();
  controller.abort();
  const key = await newKey();
  return expectReject(() => modules.adapter.encryptTwoPass({
    key, source: 'browser', containerId: 'browser_v4_test', signal: controller.signal,
    sourceFactory: async function* () { yield Uint8Array.of(1); }
  }), /Chunkserialisierung abgebrochen/);
});

await run('Manipulierter Ciphertext', async () => {
  const result = await exportFixture();
  const tampered = clone(result.container);
  tampered.chunk_container.chunks[0].ciphertext = changedCiphertext(tampered.chunk_container.chunks[0].ciphertext);
  return expectReject(() => verifyFixture({ ...result, container: tampered }), /Backup konnte nicht authentifiziert/);
});

await run('Falsche Containerbindung', async () => {
  const result = await exportFixture();
  const tampered = clone(result.container);
  tampered.chunk_container.manifest.container_id = 'other_container';
  return expectReject(() => verifyFixture({ ...result, container: tampered }), /Chunkmanifestbindung/);
});

addResult('Android-/iOS-Gerätetest', 'NOT_RUN', 'keine native Laufzeit in diesem Harness');

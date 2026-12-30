const HEADER_SIZE = 4096;
const HEADER_PATH_BYTES = 512;
const HEADER_FLAGS_OFFSET = HEADER_PATH_BYTES;
const HEADER_CORPUS_SIZE = HEADER_PATH_BYTES + 4;
const HEADER_DIGEST_OFFSET = HEADER_CORPUS_SIZE;
const SQLITE_OPEN_MAIN_DB = 0x00000100;
const SQLITE_OPEN_MAIN_JOURNAL = 0x00000800;
const SQLITE_OPEN_SUPER_JOURNAL = 0x00004000;
const SQLITE_OPEN_WAL = 0x00080000;
const PERSISTENT_FLAGS = SQLITE_OPEN_MAIN_DB | SQLITE_OPEN_MAIN_JOURNAL | SQLITE_OPEN_SUPER_JOURNAL | SQLITE_OPEN_WAL;
const SQLITE_SIGNATURE = new TextEncoder().encode('SQLite format 3\0');

function digest(corpus) {
  if (!corpus[0]) return [0xfecc5f80, 0xaccec037];
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (const value of corpus) {
    h1 = Math.imul(h1 ^ value, 2654435761);
    h2 = Math.imul(h2 ^ value, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return [h1 >>> 0, h2 >>> 0];
}

function parseHeader(bytes, name) {
  if (bytes.length < HEADER_SIZE) throw new Error(`Expo SQLite OPFS file is shorter than its metadata header: ${name}`);
  const corpus = bytes.subarray(0, HEADER_CORPUS_SIZE);
  const view = new DataView(corpus.buffer, corpus.byteOffset, corpus.byteLength);
  const flags = view.getUint32(HEADER_FLAGS_OFFSET);
  const pathEnd = corpus.subarray(0, HEADER_PATH_BYTES).indexOf(0);
  if (pathEnd < 0) throw new Error(`Expo SQLite OPFS path header is not terminated: ${name}`);
  const path = new TextDecoder('utf-8', { fatal: true }).decode(corpus.subarray(0, pathEnd));
  const expected = digest(corpus);
  const actualView = new DataView(bytes.buffer, bytes.byteOffset + HEADER_DIGEST_OFFSET, 8);
  const actual = [actualView.getUint32(0, true), actualView.getUint32(4, true)];
  if (actual[0] !== expected[0] || actual[1] !== expected[1]) throw new Error(`Expo SQLite OPFS metadata checksum mismatch: ${name}`);
  return { path, flags };
}

/**
 * Read one Expo SQLite OPFS database while the caller holds read locks on every
 * source file without changing the source.
 * This intentionally rejects active rollback/WAL sidecars; callers must never
 * migrate a main file while SQLite recovery data could still contain commits.
 * sourceLockHeld is true only after a dedicated worker acquired exclusive sync
 * access handles for every file in the Expo SQLite directory. The caller only
 * reads through those handles and performs no OPFS write operation.
 */
export async function readExpoSqliteOpfsDatabase(directoryHandle, databasePath, { sourceLockHeld = false } = {}) {
  if (!directoryHandle || typeof directoryHandle.values !== 'function') throw new TypeError('An Expo SQLite OPFS directory handle is required');
  if (typeof databasePath !== 'string' || !databasePath) throw new TypeError('A database path is required');
  if (sourceLockHeld !== true) throw new Error('Refusing to read Expo SQLite OPFS without read locks on the source files');
  const matches = [];
  for await (const handle of directoryHandle.values()) {
    if (handle.kind !== 'file' || typeof handle.getFile !== 'function') continue;
    const file = await handle.getFile();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const metadata = parseHeader(bytes, handle.name || 'unnamed');
    if (metadata.path === databasePath) matches.push({ bytes, metadata, name: handle.name });
    else if (metadata.path.startsWith(`${databasePath}-`) && (metadata.flags & PERSISTENT_FLAGS)) {
      throw new Error('Expo SQLite database has a journal or WAL sidecar; refusing an incomplete export');
    }
  }
  if (matches.length !== 1) throw new Error(`Expected exactly one Expo SQLite database file, found ${matches.length}`);
  const [{ bytes, metadata }] = matches;
  if ((metadata.flags & SQLITE_OPEN_MAIN_DB) === 0) throw new Error('Expo SQLite OPFS file is not marked as a main database');
  const sqliteBytes = bytes.subarray(HEADER_SIZE);
  if (sqliteBytes.length < SQLITE_SIGNATURE.length || !SQLITE_SIGNATURE.every((byte, index) => sqliteBytes[index] === byte)) {
    throw new Error('Expo SQLite OPFS payload has no valid SQLite database signature');
  }
  return sqliteBytes.slice();
}

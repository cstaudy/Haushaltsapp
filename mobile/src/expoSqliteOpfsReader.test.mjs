import test from 'node:test';
import assert from 'node:assert/strict';
import { readExpoSqliteOpfsDatabase } from './expoSqliteOpfsReader.mjs';

function hash(corpus) {
  if (!corpus[0]) return [0xfecc5f80, 0xaccec037];
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (const value of corpus) { h1 = Math.imul(h1 ^ value, 2654435761); h2 = Math.imul(h2 ^ value, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return [h1 >>> 0, h2 >>> 0];
}
function opfsFile(path, flags, payload = new Uint8Array([...new TextEncoder().encode('SQLite format 3\0'), 1, 2])) {
  const bytes = new Uint8Array(4096 + payload.length);
  const header = bytes.subarray(0, 516);
  header.set(new TextEncoder().encode(path));
  new DataView(header.buffer).setUint32(512, flags);
  const sum = hash(header);
  const view = new DataView(bytes.buffer);
  view.setUint32(516, sum[0], true); view.setUint32(520, sum[1], true);
  bytes.set(payload, 4096);
  return bytes;
}
function directory(items) {
  return { async *values() { for (const [name, bytes] of items) yield { kind: 'file', name, async getFile() { return { async arrayBuffer() { return bytes.slice().buffer; } }; } }; } };
}

test('reads the verified SQLite payload without changing a closed OPFS source', async () => {
  const source = opfsFile('haushaltsplaner.db', 0x100);
  const result = await readExpoSqliteOpfsDatabase(directory([['main', source]]), 'haushaltsplaner.db', { sourceLockHeld: true });
  assert.deepEqual([...result], [...source.subarray(4096)]);
  assert.equal(new TextDecoder().decode(source.subarray(4096, 4125)), 'SQLite format 3\0\u0001\u0002');
});

test('fails closed for missing, duplicate, corrupt and wrong-type files', async () => {
  await assert.rejects(readExpoSqliteOpfsDatabase(directory([]), 'haushaltsplaner.db', { sourceLockHeld: true }), /found 0/);
  const good = opfsFile('haushaltsplaner.db', 0x100);
  await assert.rejects(readExpoSqliteOpfsDatabase(directory([['a', good], ['b', good]]), 'haushaltsplaner.db', { sourceLockHeld: true }), /found 2/);
  const corrupt = good.slice(); corrupt[517] ^= 0x01;
  await assert.rejects(readExpoSqliteOpfsDatabase(directory([['a', corrupt]]), 'haushaltsplaner.db', { sourceLockHeld: true }), /checksum mismatch/);
  await assert.rejects(readExpoSqliteOpfsDatabase(directory([['a', opfsFile('haushaltsplaner.db', 0x800)]]), 'haushaltsplaner.db', { sourceLockHeld: true }), /not marked as a main database/);
});

test('refuses active SQLite journal and WAL sidecars', async () => {
  const main = opfsFile('haushaltsplaner.db', 0x100);
  for (const [path, flag] of [['haushaltsplaner.db-journal', 0x800], ['haushaltsplaner.db-wal', 0x80000]]) {
    await assert.rejects(readExpoSqliteOpfsDatabase(directory([['main', main], ['sidecar', opfsFile(path, flag)]]), 'haushaltsplaner.db', { sourceLockHeld: true }), /journal or WAL sidecar/);
  }
});

test('requires a file lock before reading the OPFS source', async () => {
  await assert.rejects(readExpoSqliteOpfsDatabase(directory([]), 'haushaltsplaner.db'), /without read locks on the source files/);
});

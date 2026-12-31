const SNAPSHOT_WORKER_SOURCE = `
let openHandles = [];
onmessage = async event => {
  if (event.data?.type === 'release') {
    for (const handle of openHandles) { try { handle.close(); } catch {} }
    openHandles = [];
    postMessage({ type: 'released' });
    return;
  }
  if (event.data?.type !== 'snapshot') return;
  const acquired = [];
  try {
    const root = await navigator.storage.getDirectory();
    let directory;
    try { directory = await root.getDirectoryHandle(event.data.directoryName); }
    catch (error) {
      if (error?.name === 'NotFoundError') { postMessage({ type: 'snapshot', ok: true, directoryExists: false, files: [] }); return; }
      throw error;
    }
    for await (const entry of directory.values()) {
      if (entry.kind !== 'file') continue;
      // The default read-write mode is exclusive across workers/tabs. We only
      // call read/getSize here and make no write or truncate call.
      const access = await entry.createSyncAccessHandle();
      acquired.push({ name: entry.name, access });
    }
    const files = acquired.map(({ name, access }) => {
      const size = access.getSize();
      if (!Number.isSafeInteger(size) || size < 0) throw new Error('OPFS file size is invalid');
      const bytes = new Uint8Array(size);
      let offset = 0;
      while (offset < size) {
        const count = access.read(bytes.subarray(offset), { at: offset });
        if (!Number.isSafeInteger(count) || count <= 0) throw new Error('OPFS file snapshot was incomplete');
        offset += count;
      }
      return { name, bytes: bytes.buffer };
    });
    openHandles = acquired.map(item => item.access);
    postMessage({ type: 'snapshot', ok: true, directoryExists: true, files }, files.map(file => file.bytes));
  } catch (error) {
    for (const item of acquired) { try { item.access.close(); } catch {} }
    openHandles = [];
    postMessage({ type: 'snapshot', ok: false, errorName: error?.name || 'Error', errorMessage: error?.message || 'OPFS snapshot failed' });
  }
};
`;

export function openLockedExpoSqliteOpfsSnapshot({ directoryName = 'expo-sqlite', timeoutMs = 15000 } = {}) {
  if (typeof Worker !== 'function' || typeof Blob !== 'function' || typeof URL?.createObjectURL !== 'function') {
    return Promise.reject(new Error('A dedicated worker is required to lock the Expo SQLite OPFS source'));
  }
  return new Promise((resolve, reject) => {
    let worker;
    let objectUrl;
    let finished = false;
    let timeout;
    const cleanup = () => {
      clearTimeout(timeout);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      worker?.terminate();
    };
    const fail = error => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(error);
    };
    try {
      objectUrl = URL.createObjectURL(new Blob([SNAPSHOT_WORKER_SOURCE], { type: 'text/javascript' }));
      worker = new Worker(objectUrl);
      worker.onmessage = event => {
        const message = event.data;
        if (message?.type !== 'snapshot') {
          if (message?.type === 'released' && finished) cleanup();
          return;
        }
        if (!message.ok) {
          fail(new Error(`${message.errorName}: ${message.errorMessage}`));
          return;
        }
        if (finished) return;
        finished = true;
        if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
        resolve({
          directoryExists: message.directoryExists === true,
          files: (message.files || []).map(file => ({ name: file.name, bytes: new Uint8Array(file.bytes) })),
          release: () => new Promise(done => {
            if (!worker) { done(); return; }
            const releaseTimeout = setTimeout(() => { cleanup(); done(); }, 3000);
            worker.onmessage = releaseEvent => {
              if (releaseEvent.data?.type !== 'released') return;
              clearTimeout(releaseTimeout);
              cleanup();
              done();
            };
            worker.postMessage({ type: 'release' });
          }),
        });
      };
      worker.onerror = event => fail(new Error(`OPFS locking worker failed: ${event.message || 'unknown error'}`));
      timeout = setTimeout(() => fail(new Error('Timed out while acquiring the Expo SQLite OPFS lock')), timeoutMs);
      worker.postMessage({ type: 'snapshot', directoryName });
    } catch (error) {
      fail(error);
    }
  });
}

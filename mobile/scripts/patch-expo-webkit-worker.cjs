'use strict';

const fs = require('node:fs');
const path = require('node:path');

const originalBlock = `  if (typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated) {
    try {
      const content = makeWorkerContent(workerUrl);
      workerUrl = URL.createObjectURL(new Blob([content], { type: 'text/javascript' }));
      return new Worker(workerUrl, workerOpts);
    } finally {
      URL.revokeObjectURL(workerUrl);
    }
  } else {
    return new Worker(workerUrl, workerOpts);
  }
`;

const patchedBlock = `  if (typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated) {
    const content = makeWorkerContent(workerUrl);
    const blobUrl = URL.createObjectURL(new Blob([content], { type: 'text/javascript' }));
    let worker;
    try {
      worker = new Worker(blobUrl, workerOpts);
    } catch (error) {
      URL.revokeObjectURL(blobUrl);
      throw error;
    }
    const releaseBlobUrl = () => URL.revokeObjectURL(blobUrl);
    worker.addEventListener('message', releaseBlobUrl, { once: true });
    worker.addEventListener('error', releaseBlobUrl, { once: true });
    return worker;
  } else {
    return new Worker(workerUrl, workerOpts);
  }
`;

function patchExpoWorkerSource(source) {
  const lineEnding = source.includes('\r\n') ? '\r\n' : '\n';
  const normalized = source.replace(/\r\n/g, '\n');
  if (normalized.includes('const releaseBlobUrl = () => URL.revokeObjectURL(blobUrl);')) return source;
  if (!normalized.includes(originalBlock)) {
    throw new Error('Expo asyncRequire worker source changed; refusing to apply an unverified patch.');
  }
  const patched = normalized.replace(originalBlock, patchedBlock);
  return lineEnding === '\n' ? patched : patched.replace(/\n/g, lineEnding);
}

function applyPatch() {
  const target = path.resolve(__dirname, '../node_modules/expo/src/async-require/asyncRequireModule.ts');
  const source = fs.readFileSync(target, 'utf8');
  const patched = patchExpoWorkerSource(source);
  if (patched !== source) fs.writeFileSync(target, patched, 'utf8');
}

if (require.main === module) applyPatch();
module.exports = { applyPatch, patchExpoWorkerSource };

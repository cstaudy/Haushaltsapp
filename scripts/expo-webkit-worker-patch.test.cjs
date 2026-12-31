'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { patchExpoWorkerSource } = require('../mobile/scripts/patch-expo-webkit-worker.cjs');

const original = `  if (typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated) {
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

test('Expo WebKit worker blob remains available until the worker responds', () => {
  const patched = patchExpoWorkerSource(original);
  assert.match(patched, /new Worker\(blobUrl, workerOpts\)/);
  assert.match(patched, /worker\.addEventListener\('message', releaseBlobUrl, \{ once: true \}\)/);
  assert.match(patched, /worker\.addEventListener\('error', releaseBlobUrl, \{ once: true \}\)/);
  assert.doesNotMatch(patched, /finally\s*\{\s*URL\.revokeObjectURL\(workerUrl\)/);
  assert.equal(patchExpoWorkerSource(patched), patched, 'patch must be idempotent');
});

test('Expo patch fails closed when upstream worker source changes', () => {
  assert.throws(() => patchExpoWorkerSource('function unstable_createWorker() {}'), /source changed/);
});

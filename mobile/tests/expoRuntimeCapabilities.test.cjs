const test = require('node:test');
const assert = require('node:assert/strict');
const { nativeTestCapabilities, isExpoGoRuntime } = require('../src/expoRuntimeCapabilities.mjs');

test('Expo Go is identified without treating standalone or development builds as Expo Go', () => {
  assert.equal(isExpoGoRuntime('expo'), true);
  assert.equal(isExpoGoRuntime(null), false);
  assert.equal(isExpoGoRuntime('standalone'), false);
});

test('Expo Go keeps native database testing available and disables only custom native features', () => {
  assert.deepEqual(nativeTestCapabilities('expo'), {
    receiptOcr: false,
    localSpeech: false,
    nativeDatabase: true,
    reason: 'custom_native_modules_unavailable_in_expo_go',
  });
  assert.deepEqual(nativeTestCapabilities(null), {
    receiptOcr: true,
    localSpeech: true,
    nativeDatabase: true,
    reason: null,
  });
});

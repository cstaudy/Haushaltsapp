'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const store = read('android-test-signing-store.ps1');
const initialize = read('initialize-android-new-test-signing.ps1');
const restore = read('restore-android-new-test-signing.ps1');
const build = read('build-android-new-test-release.ps1');
const verifier = read('verify-android-release-apk.cjs');

test('separate Android test signing store uses protected local persistence', () => {
  assert.match(store, /app\.haushalt\.planer\.test2/);
  assert.match(store, /haushaltsapp-new-test/);
  assert.match(store, /LocalApplicationData/);
  assert.match(store, /CryptProtectData/);
  assert.match(store, /CryptUnprotectData/);
  assert.match(store, /CredWriteW/);
  assert.match(store, /CredReadW/);
  assert.match(store, /Windows Credential Manager/);
  assert.match(store, /Windows DPAPI CurrentUser/);
  assert.match(store, /HAUSHALTSAPP_NEW_TEST_SIGNING_HOME/);
  assert.doesNotMatch(store, /Write-Output\s+\$password/);
  assert.doesNotMatch(store, /ConvertTo-Json[\s\S]{0,300}\$password/);
  assert.match(initialize, /Initialize-AndroidTestSigningStore/);
  assert.match(restore, /Restore-AndroidTestSigningStoreFromBackup/);
});

test('separate Android release wrapper keeps credentials process-bound and versions monotonic', () => {
  assert.match(build, /app\.haushalt\.planer\.test2/);
  assert.match(build, /Get-AndroidTestSigningPassword/);
  assert.match(build, /HAUSHALTSAPP_TEST_KEYSTORE_PATH/);
  assert.match(build, /HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD/);
  assert.match(build, /HAUSHALTSAPP_TEST_KEY_PASSWORD/);
  assert.match(build, /HAUSHALTSAPP_TEST_KEY_ALIAS/);
  assert.match(build, /lastVersionCode/);
  assert.match(build, /kein Upgrade/);
  assert.match(build, /app:assembleRelease/);
  assert.match(build, /verify-android-release-apk\.cjs/);
  assert.match(build, /ResetCmakeCache/);
  assert.doesNotMatch(build, /-P(?:storePassword|keyPassword|storepass|keypass)/i);
  assert.doesNotMatch(build, /Write-Output[^(\r\n]*password/i);
  assert.doesNotMatch(build, /Write-Output[^(\r\n]*\$password/i);
});

test('public APK verifier supports the separate package without weakening historical verification', () => {
  assert.match(verifier, /HAUSHALTSAPP_EXPECTED_PACKAGE/);
  assert.match(verifier, /HAUSHALTSAPP_EXPECTED_CERTIFICATE_SHA256/);
  assert.match(verifier, /expectedPackage/);
  assert.match(verifier, /keyAlgorithm !== 'RSA' \|\| keyBits !== 3072/);
  assert.match(verifier, /Verified using v2 scheme/);
  assert.match(verifier, /Number of signers: 1/);
  assert.doesNotMatch(verifier, /KEYSTORE_PASSWORD|KEY_PASSWORD|storepass|keypass/i);
});

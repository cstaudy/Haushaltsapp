const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const fixtureSource = fs.readFileSync(path.join(root, 'scripts', 'mobile-cloud-ui-fixture.cjs'), 'utf8');
const appSource = fs.readFileSync(path.join(root, 'mobile', 'App.js'), 'utf8');
const panelSource = fs.readFileSync(path.join(root, 'mobile', 'src', 'CloudBackupPanel.js'), 'utf8');

test('synthetic recovery handoff is loopback-fixture and development-build only', () => {
  assert.match(fixtureSource, /const syntheticRecoveryKey = randomBytes\(32\)\.toString\('base64url'\)/);
  assert.match(fixtureSource, /url\.pathname === '\/test\/recovery-key'/);
  assert.match(appSource, /typeof __DEV__\s*!==\s*'undefined'\s*&&\s*__DEV__/);
  assert.match(appSource, /process\.env\.EXPO_PUBLIC_MOBILE_CLOUD_UI_TEST\s*===\s*'1'/);
  assert.match(appSource, /cloudTestRecoveryKeySetter/);
  assert.match(appSource, /\/test\/login/);
  assert.match(appSource, /X-Haushaltsapp-Cloud-Test/);
  assert.match(appSource, /testLoginProvider=\{cloudTestLoginProvider\}/);
  assert.match(panelSource, /testHandoffEnabled = enabled && typeof __DEV__ !== 'undefined' && __DEV__/);
  assert.match(panelSource, /typeof testRecoveryKeySetter === 'function'/);
});

test('synthetic recovery key is not printed or exposed by the fixture ready line', () => {
  assert.doesNotMatch(fixtureSource, /console\.(log|error)\([^\n]*syntheticRecoveryKey/);
  assert.doesNotMatch(fixtureSource, /process\.stdout\.write\([^\n]*syntheticRecoveryKey/);
});

test('synthetic receipt and document fixture is development-build and test-flag gated', () => {
  assert.match(appSource, /cloudTestFixtureSeeder/);
  assert.match(appSource, /cloudUiTestEnabled/);
  assert.match(appSource, /createSecureCloudFileSystem/);
  assert.match(appSource, /saveExpenseWithReceipt/);
  assert.match(appSource, /addLocalDocument/);
  assert.match(appSource, /cloudtestreceipt/);
  assert.match(appSource, /cloudtestdocpdf/);
  assert.match(panelSource, /testFixtureEnabled = enabled && typeof __DEV__ !== 'undefined' && __DEV__/);
  assert.match(panelSource, /Synthetische Beleg- und Dokumentdaten vorbereiten/);
  assert.match(panelSource, /onRestoreCompleted/);
});

test('mobile fixture returns newest complete backup first like the persistent backend', () => {
  assert.match(fixtureSource, /filter\(item => item\.state === 'complete'\)\.sort\(\(a, b\) => String\(b\.completedAt/);
});

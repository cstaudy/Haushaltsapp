'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const buildGradle = fs.readFileSync(
  path.join(__dirname, '../mobile/android/app/build.gradle'),
  'utf8',
);
const appConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../mobile/app.json'), 'utf8'));
const nativeRunner = fs.readFileSync(path.join(__dirname, 'run-two-avd-native-ui.cjs'), 'utf8');

test('Android debug configuration does not require protected release credentials', () => {
  assert.match(buildGradle, /def releaseTaskRequested = gradle\.startParameter\.taskNames\.any/);
  assert.match(buildGradle, /if \(releaseTaskRequested\) \{\s*testRelease \{/);
  assert.match(buildGradle, /Protected local test signing variables are required for a release task/);
  assert.match(buildGradle, /debug \{\s*signingConfig signingConfigs\.debug\s*\}/);
  assert.match(buildGradle, /release \{\s*if \(releaseTaskRequested\) \{\s*signingConfig signingConfigs\.testRelease/);
});

test('Android test package is consistent across Expo config, Gradle and native UI runner', () => {
  assert.equal(appConfig.expo.android.package, 'app.haushalt.planer.test');
  assert.match(buildGradle, /applicationId 'app\.haushalt\.planer\.test'/);
  assert.match(nativeRunner, /process\.env\.NATIVE_UI_PACKAGE \|\| 'app\.haushalt\.planer\.test'/);
  assert.match(nativeRunner, /process\.env\.NATIVE_UI_ACTIVITY \|\| 'app\.haushalt\.planer\.MainActivity'/);
  assert.match(nativeRunner, /\$\{packageName\}\/\$\{activityName\}/);
});

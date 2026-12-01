'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const buildGradle = fs.readFileSync(
  path.join(__dirname, '../mobile/android/app/build.gradle'),
  'utf8',
);

test('Android debug configuration does not require protected release credentials', () => {
  assert.match(buildGradle, /def releaseTaskRequested = gradle\.startParameter\.taskNames\.any/);
  assert.match(buildGradle, /if \(releaseTaskRequested\) \{\s*testRelease \{/);
  assert.match(buildGradle, /Protected local test signing variables are required for a release task/);
  assert.match(buildGradle, /debug \{\s*signingConfig signingConfigs\.debug\s*\}/);
  assert.match(buildGradle, /release \{\s*if \(releaseTaskRequested\) \{\s*signingConfig signingConfigs\.testRelease/);
});

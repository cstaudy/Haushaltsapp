'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

test('mobile cloud UI test access is explicitly branch, development, loopback and header gated', () => {
  assert.match(source, /CLOUD_BACKUP_TEST_LOGIN_ENABLED==='1'/);
  assert.match(source, /MOBILE_CLOUD_UI_TEST==='1'/);
  assert.match(source, /CLOUD_STORAGE_BRANCH==='dev-cloud-storage'/);
  assert.match(source, /CLOUD_STORAGE_BRANCH_ID==='br-quiet-base-bgggo9zw'/);
  assert.match(source, /NEON_PROJECT_ID==='green-rice-05247782'/);
  assert.match(source, /NODE_ENV!=='production'/);
  assert.match(source, /loopbackHosts\.has\(bindHost\)/);
  assert.match(source, /x-haushaltsapp-cloud-test.*==='1'/);
});

test('mobile cloud UI test endpoints never receive database or object-storage credentials', () => {
  assert.match(source, /\/test\/login.*issueSyntheticCloudUiSession/);
  assert.match(source, /p==='\/test\/recovery-key'/);
  assert.match(source, /syntheticCloudUiRecoveryKey/);
  assert.doesNotMatch(source, /\/test\/(?:login|recovery-key)[^\n]*AWS_/);
  assert.doesNotMatch(source, /\/test\/(?:login|recovery-key)[^\n]*DATABASE_URL/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOUD_BACKUP_CAPABILITIES, isCloudBackupEnabled } from './cloudBackupConfig.mjs';

test('mobile cloud backup remains disabled unless explicitly enabled', () => {
  assert.equal(isCloudBackupEnabled({ production: false }), false);
  assert.equal(isCloudBackupEnabled({ production: true }), false);
  assert.deepEqual(CLOUD_BACKUP_CAPABILITIES, [
    'create-now', 'last-successful', 'list', 'progress', 'interrupted-retry',
    'schedule', 'wifi-only', 'usage', 'download-encrypted', 'recovery-key-setup', 'recovery-key-verify', 'restore-preview-confirm'
  ]);
});

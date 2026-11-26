const enabledValue = process.env.EXPO_PUBLIC_CLOUD_BACKUP_FEATURE_ENABLED;

export const CLOUD_BACKUP_FEATURE_ENABLED = enabledValue === '1';

export function isCloudBackupEnabled({ production = false } = {}) {
  return CLOUD_BACKUP_FEATURE_ENABLED && !production;
}

export function requireCloudBackupEnabled(options) {
  if (!isCloudBackupEnabled(options)) {
    const error = new Error('Cloud-Backup ist auf diesem Build deaktiviert');
    error.status = 503;
    throw error;
  }
  return true;
}

export const CLOUD_BACKUP_CAPABILITIES = Object.freeze([
  'create-now',
  'last-successful',
  'list',
  'progress',
  'interrupted-retry',
  'schedule',
  'wifi-only',
  'usage',
  'download-encrypted',
  'recovery-key-setup',
  'recovery-key-verify',
  'restore-preview-confirm'
]);

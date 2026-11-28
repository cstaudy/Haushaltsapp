const RECEIPT_NAME = /^\d+_\d+_[a-z0-9]{6,40}\.(pdf|jpg|png)$/;
const SAFE_HOUSEHOLD = /^[1-9]\d*$/;

function requireHousehold(value) {
  const normalized = String(value);
  if (!SAFE_HOUSEHOLD.test(normalized)) throw new Error('Haushalt fÃ¼r Dateibridge ungÃ¼ltig');
  return normalized;
}

function requireRoot(value) {
  if (typeof value !== 'string' || !value.startsWith('file://') || !value.endsWith('/')) throw new Error('Privater App-Dateipfad fehlt');
  return value;
}

function fileNameFor(uri, root, household) {
  if (typeof uri !== 'string' || !uri.startsWith(root)) throw new Error('Dateizugriff auÃŸerhalb des Belegverzeichnisses');
  const relative = uri.slice(root.length);
  if (relative.includes('/') || relative.includes('\\') || relative.includes('..') || !RECEIPT_NAME.test(relative) || !relative.startsWith(`${household}_`)) throw new Error('Unsicherer Dokumentpfad');
  return relative;
}

/**
 * Expo's native file-permission service canonicalizes private app paths before
 * granting access, rejecting traversal and symlink escapes. This wrapper
 * narrows that capability to generated household receipt names and never
 * accepts caller-provided roots or arbitrary URIs.
 */
export function createSecureCloudFileSystem({ fileSystem, householdId } = {}) {
  if (!fileSystem || typeof fileSystem.getInfoAsync !== 'function' || typeof fileSystem.readAsStringAsync !== 'function' || typeof fileSystem.writeAsStringAsync !== 'function' || typeof fileSystem.makeDirectoryAsync !== 'function') throw new Error('Expo-Dateibridge fehlt');
  const household = requireHousehold(householdId);
  const receiptsRoot = requireRoot(`${fileSystem.documentDirectory || ''}receipts/`);
  const guard = uri => fileNameFor(uri, receiptsRoot, household);
  const assertCanonicalTarget = async uri => {
    guard(uri);
    const info = await fileSystem.getInfoAsync(uri, { size: true });
    if (info?.isSymlink === true) throw new Error('Symlink im Belegverzeichnis');
    return info;
  };
  return Object.freeze({
    receiptsRoot,
    symlinkSafeRead: true,
    securityAttestation: 'expo-private-canonical-root-v1',
    async getInfoAsync(uri, options) {
      guard(uri);
      const info = await fileSystem.getInfoAsync(uri, options);
      if (info?.isSymlink === true) throw new Error('Symlink im Belegverzeichnis');
      return info;
    },
    async readAsStringAsync(uri, options) { await assertCanonicalTarget(uri); return fileSystem.readAsStringAsync(uri, options); },
    async makeDirectoryAsync(uri, options) {
      if (uri !== receiptsRoot) throw new Error('Nur das private Belegverzeichnis darf erstellt werden');
      return fileSystem.makeDirectoryAsync(uri, options);
    },
    async writeAsStringAsync(uri, contents, options) { await assertCanonicalTarget(uri); return fileSystem.writeAsStringAsync(uri, contents, options); },
    async deleteAsync(uri, options) { guard(uri); if (typeof fileSystem.deleteAsync !== 'function') throw new Error('Sicheres Loeschen lokaler Dokumente ist nicht verfuegbar'); return fileSystem.deleteAsync(uri, options); },
  });
}

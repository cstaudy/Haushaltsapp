import {emptyState, isEmptyState, normalizeState} from './lib/store.mjs';
import {createVaultWriter} from './lib/vault-writer.mjs';
import {createPrivateDocumentVault} from './lib/private-document-vault.mjs';

const FORMAT = 'haushaltsapp-lohncheck-private-v1';
const ITERATIONS = 600_000;
const hex = bytes => Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
const unhex = value => {
  if (typeof value !== 'string' || value.length % 2 || !/^[a-f0-9]+$/i.test(value)) throw Error('Tresor beschädigt');
  return Uint8Array.from(value.match(/../g), pair => Number.parseInt(pair, 16));
};
const wipe = value => { if (value instanceof Uint8Array) value.fill(0); };

function validateOwner(ownerKey) {
  if (typeof ownerKey !== 'string' || !ownerKey.trim() || ownerKey.length > 200 || /[\u0000-\u001f\u007f]/.test(ownerKey)) {
    throw Error('LohnCheck kann diesem Benutzer nicht sicher zugeordnet werden.');
  }
  return ownerKey;
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128 || !password.trim() || /[\u0000-\u001f\u007f]/.test(password)) {
    throw Error('Passphrase: 12–128 Zeichen, ohne Steuerzeichen');
  }
  return new TextEncoder().encode(password);
}

function sealPayload(ownerKey, state, key, cryptoProvider) {
  const clear = new TextEncoder().encode(JSON.stringify({format: FORMAT, ownerKey, state}));
  return cryptoProvider.encrypt(key, clear).then(sealed => {
    wipe(clear);
    return hex(sealed);
  }, error => {
    wipe(clear);
    throw error;
  });
}

async function openPayload(ownerKey, sealedHex, key, cryptoProvider) {
  let clear;
  try {
    clear = await cryptoProvider.decrypt(key, unhex(sealedHex));
    const payload = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(clear));
    if (!payload || payload.format !== FORMAT || payload.ownerKey !== ownerKey || !Object.hasOwn(payload, 'state')) throw Error('Tresor beschädigt');
    return normalizeState(payload.state);
  } catch {
    throw Error('Passphrase falsch oder LohnCheck-Tresor beschädigt.');
  } finally {
    wipe(clear);
  }
}

// Store only AES-GCM ciphertext in a private table of the existing local database.
// The table is deliberately outside household snapshots and shared sync payloads.
export async function openIntegratedLohnCheckStoreCore(db, ownerValue, password, cryptoProvider) {
  const ownerKey = validateOwner(ownerValue);
  const passwordBytes = validatePassword(password);
  let key;
  try {
    await db.execAsync(`CREATE TABLE IF NOT EXISTS lohncheck_private_vault (
      owner_user_key TEXT PRIMARY KEY NOT NULL,
      revision INTEGER NOT NULL CHECK(revision >= 0),
      salt_hex TEXT NOT NULL,
      sealed_hex TEXT NOT NULL
    )`);

    let row = await db.getFirstAsync('SELECT revision, salt_hex, sealed_hex FROM lohncheck_private_vault WHERE owner_user_key=?', ownerKey);
    if (!row) {
      const salt = await cryptoProvider.random(16);
      if (!(salt instanceof Uint8Array) || salt.length !== 16) throw Error('Zufallsquelle nicht verfügbar.');
      key = await cryptoProvider.derive(passwordBytes, salt, ITERATIONS);
      if (!(key instanceof Uint8Array) || key.length !== 32) throw Error('Schlüsselableitung fehlgeschlagen.');
      const sealedHex = await sealPayload(ownerKey, emptyState(), key, cryptoProvider);
      await db.runAsync('INSERT OR IGNORE INTO lohncheck_private_vault(owner_user_key,revision,salt_hex,sealed_hex) VALUES(?,0,?,?)', ownerKey, hex(salt), sealedHex);
      row = await db.getFirstAsync('SELECT revision, salt_hex, sealed_hex FROM lohncheck_private_vault WHERE owner_user_key=?', ownerKey);
      if (!row) throw Error('LohnCheck-Tresor konnte nicht angelegt werden.');
    }

    if (!Number.isSafeInteger(row.revision) || row.revision < 0) throw Error('Tresorrevision ungültig.');
    const salt = unhex(row.salt_hex);
    if (salt.length !== 16) throw Error('Tresor beschädigt.');
    if (key) wipe(key);
    key = await cryptoProvider.derive(passwordBytes, salt, ITERATIONS);
    if (!(key instanceof Uint8Array) || key.length !== 32) throw Error('Schlüsselableitung fehlgeschlagen.');
    const state = await openPayload(ownerKey, row.sealed_hex, key, cryptoProvider);
    const liveKey = key;
    const documents = await createPrivateDocumentVault({db, ownerKey, key: liveKey, cryptoProvider});
    key = null;

    return Object.assign(createVaultWriter({
      initialState: state,
      initialRevision: row.revision,
      normalize: normalizeState,
      isEmpty: isEmptyState,
      update: async (payload, expectedRevision) => {
        const sealedHex = await sealPayload(ownerKey, JSON.parse(payload), liveKey, cryptoProvider);
        return db.runAsync(
          'UPDATE lohncheck_private_vault SET sealed_hex=?,revision=revision+1 WHERE owner_user_key=? AND revision=?',
          sealedHex, ownerKey, expectedRevision
        );
      },
      close: async () => { try { await documents.close(); } finally { wipe(liveKey); } }
    }), {
      archiveDocument: documents.archive,
      listDocuments: documents.list,
      readDocument: documents.read
    });
  } catch (error) {
    wipe(key);
    throw error;
  } finally {
    wipe(passwordBytes);
  }
}

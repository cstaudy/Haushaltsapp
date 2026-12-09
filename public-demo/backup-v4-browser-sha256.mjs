import { sha256 } from './vendor/noble-hashes-2.4.0/sha2.js';

const MAX_CHUNK = 8 * 1024 * 1024;

export function createBrowserSha256Provider({ chunkSize = 64 * 1024 } = {}) {
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1 || chunkSize > MAX_CHUNK) throw Error('Ungueltige SHA-256-Chunkgroesse');
  return Object.freeze({
    algorithm: 'SHA-256',
    implementation: '@noble/hashes@2.4.0',
    chunkSize,
    create() {
      const state = sha256.create();
      let finished = false;
      return Object.freeze({
        update(bytes) {
          if (finished || !(bytes instanceof Uint8Array)) throw Error('Ungueltiges SHA-256-Update');
          state.update(bytes);
        },
        digest() {
          if (finished) throw Error('SHA-256-Digest bereits abgeschlossen');
          finished = true;
          return state.digest();
        }
      });
    }
  });
}

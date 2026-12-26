import {nativeCrypto} from './lib/native-crypto.mjs';
import {openIntegratedLohnCheckStoreCore} from './integrated-store-core.mjs';

export const openIntegratedLohnCheckStore = (db, ownerKey, password) => openIntegratedLohnCheckStoreCore(db, ownerKey, password, nativeCrypto);

import * as Crypto from 'expo-crypto';
import {pbkdf2Async} from '@noble/hashes/pbkdf2.js';
import {sha256} from '@noble/hashes/sha2.js';
export const nativeCrypto={
 random:n=>Crypto.getRandomBytesAsync(n),
 digest:bytes=>sha256(bytes),
 derive:(password,salt,c)=>pbkdf2Async(sha256,password,salt,{c,dkLen:32}),
 async encrypt(key,clear){const k=await Crypto.AESEncryptionKey.import(key);const data=await Crypto.aesEncryptAsync(clear,k);const iv=await data.iv(),tag=await data.tag();if(iv.length!==12||tag.length!==16)throw Error('Unerwartetes AES-GCM-Format');return await data.combined();},
 async decrypt(key,sealed){const k=await Crypto.AESEncryptionKey.import(key);return await Crypto.aesDecryptAsync(Crypto.AESSealedData.fromCombined(sealed),k);}
};

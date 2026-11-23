'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const crypto=require('../public-demo/backup-v4-crypto.js').create({crypto:webcrypto});
const key=()=>webcrypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const args=()=>({source:'browser',exportId:'export_test_1',manifestHash:'a'.repeat(64),plaintext:new TextEncoder().encode('{"synthetic":true}')});
test('AES-256-GCM encrypts and decrypts with authenticated metadata',async()=>{const k=await key(),c=await crypto.encrypt({...args(),key:k});assert.equal(c.algorithm,'AES-256-GCM');assert.equal(c.key_mode,'external-key');assert.deepEqual(await crypto.decrypt({key:k,container:c}),args().plaintext);assert.equal(c.kdf.name,'argon2id')});
test('each encryption receives a fresh nonce',async()=>{const k=await key(),a=await crypto.encrypt({...args(),key:k}),b=await crypto.encrypt({...args(),key:k});assert.notEqual(a.nonce,b.nonce)});
test('wrong key and modified ciphertext are rejected',async()=>{const k=await key(),other=await key(),c=await crypto.encrypt({...args(),key:k});await assert.rejects(crypto.decrypt({key:other,container:c}),/authentifiziert/);const t={...c,ciphertext:(c.ciphertext[0]==='A'?'B':'A')+c.ciphertext.slice(1)};await assert.rejects(crypto.decrypt({key:k,container:t}),/authentifiziert/) });
test('modified AAD and container metadata are rejected',async()=>{const k=await key(),c=await crypto.encrypt({...args(),key:k});await assert.rejects(crypto.decrypt({key:k,container:{...c,aad:{...c.aad,source:'mobile'}}}),/authentifiziert|AAD/);await assert.rejects(crypto.decrypt({key:k,container:{...c,container_version:2}}),/Container/) });
test('invalid source, manifest and oversized plaintext are rejected',async()=>{const k=await key();await assert.rejects(crypto.encrypt({...args(),key:k,source:'unknown'}),/Metadaten/);await assert.rejects(crypto.encrypt({...args(),key:k,manifestHash:'bad'}),/Metadaten/);await assert.rejects(crypto.encrypt({...args(),key:k,plaintext:new Uint8Array(crypto.MAX_PLAINTEXT+1)}),/zu groß/) });
test('password derivation remains blocked without verified Argon2id',()=>assert.throws(()=>require('../public-demo/backup-v4-crypto.js').derivePasswordKey('synthetic'),/BLOCKED/));
test('component has no storage or logging side effects',()=>{const source=require('fs').readFileSync(require.resolve('../public-demo/backup-v4-crypto.js'),'utf8');assert.doesNotMatch(source,/localStorage|indexedDB|SQLite|console\./i)});


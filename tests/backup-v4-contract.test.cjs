'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const c=require('../public-demo/backup-v4-contract.js');
const base=()=>c.create({exportedAt:'2026-11-23T10:00:00.000Z',household:{current:'{"entries":[]}'},photos:[{id:1,sha256:'a'.repeat(64)}],documents:[{id:'doc_1',sha256:'b'.repeat(64)}],outbox:[{requestId:'req_1',owner:'u1',householdId:'h1'}],conflicts:[]});
test('complete v4 contract is accepted',()=>assert.equal(c.validate(base()),true));
test('unknown version and missing stores fail closed',()=>{const x=base();x.version=3;assert.throws(()=>c.validate(x),/Backupformat/);const y=base();delete y.outbox;assert.throws(()=>c.validate(y),/Backupfeld/)});
test('duplicate binary references are rejected',()=>{const x=base();x.photos.push({...x.photos[0]});assert.throws(()=>c.validate(x),/Doppelte/)});
test('malformed outbox and conflicts are rejected',()=>{const x=base();x.outbox=[{requestId:'bad'}];assert.throws(()=>c.validate(x),/Outbox/);const y=base();y.conflicts=[{requestId:'c1',owner:'u1',householdId:''}];assert.throws(()=>c.validate(y),/Konflikt/)});

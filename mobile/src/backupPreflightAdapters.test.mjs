import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightMobileBackupFromAdapters} from './backupPreflightAdapters.mjs';
test('adapter integration remains read-only and never enables restore',async()=>{const bytes=Uint8Array.from([1,2]);const hash='a'.repeat(64);const manifest={schema_version:1,households:[7],documents:[{id:4,household_id:7,relative_path:'7/a',size:2,sha256:hash}]};const db={getAllAsync:async sql=>sql.includes('households')?[{id:7}]:[{id:4,household_id:7,relative_path:'7/a'}]};const fileSystem={lstat:async()=>({exists:true,isSymlink:false,size:2}),readBytes:async()=>bytes};const r=await preflightMobileBackupFromAdapters({db,fileSystem,manifest,hashBytes:x=>x===bytes?hash:'b'.repeat(64)});assert.equal(r.read_only,true);assert.equal(r.can_restore,false)});


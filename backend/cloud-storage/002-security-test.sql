-- Synthetischer Test auf dev-cloud-storage; keine bleibenden Testzeilen.
BEGIN;
SET LOCAL ROLE haushaltsapp_cloud_runtime;
DO $test$ DECLARE a uuid; BEGIN BEGIN
PERFORM set_config('haushaltsapp.actor_id','synthetic_A',true);
INSERT INTO cloud_storage.file_objects(owner_id,kind,size_bytes,ciphertext_sha256) VALUES ('synthetic_A','receipt',32,repeat('a',64)) RETURNING id INTO a;
IF NOT EXISTS (SELECT 1 FROM cloud_storage.file_objects WHERE id=a AND state='pending' AND bucket='haushaltsapp-receipts') THEN RAISE EXCEPTION 'pending failed'; END IF;
BEGIN UPDATE cloud_storage.file_objects SET state='verified',verified_at=now() WHERE id=a; RAISE EXCEPTION 'state update allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN INSERT INTO cloud_storage.file_objects(owner_id,kind,size_bytes,ciphertext_sha256,state,verified_at) VALUES ('synthetic_A','receipt',32,repeat('a',64),'verified',now()); RAISE EXCEPTION 'verified insert allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
INSERT INTO cloud_storage.backup_sets(owner_id,request_id,format_version,manifest_sha256,expected_parts,expected_bytes) VALUES ('synthetic_A','request1',4,repeat('a',64),1,32) ON CONFLICT(owner_id,request_id) DO NOTHING;
IF NOT EXISTS (SELECT 1 FROM cloud_storage.backup_sets WHERE request_id='request1' AND state='pending') THEN RAISE EXCEPTION 'backup pending failed'; END IF;
PERFORM set_config('haushaltsapp.actor_id','synthetic_B',true);
IF EXISTS (SELECT 1 FROM cloud_storage.file_objects WHERE id=a) OR EXISTS (SELECT 1 FROM cloud_storage.backup_sets WHERE request_id='request1') THEN RAISE EXCEPTION 'cross-owner read allowed'; END IF;
BEGIN INSERT INTO cloud_storage.file_objects(owner_id,kind,size_bytes,ciphertext_sha256) VALUES ('synthetic_A','receipt',32,repeat('a',64)); RAISE EXCEPTION 'cross-owner insert allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback synthetic fixtures';
EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL; END; END $test$;
SELECT 'PASS: pending registration, forbidden verification, cross-owner isolation; rollback' AS result;
ROLLBACK;

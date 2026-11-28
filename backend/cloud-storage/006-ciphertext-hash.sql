-- Freigegebener dev-cloud-storage-Testbranch.
-- Bindet neue vollständige Backups zusätzlich an den Hash der
-- zusammengesetzten verschlüsselten Bytes. Bestehende Zeilen bleiben
-- rückwärtskompatibel nullable und werden nicht verändert.
BEGIN;

ALTER TABLE cloud_storage.backup_sets
  ADD COLUMN IF NOT EXISTS ciphertext_sha256 text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'backup_sets_ciphertext_sha256_check'
      AND conrelid = 'cloud_storage.backup_sets'::regclass
  ) THEN
    ALTER TABLE cloud_storage.backup_sets
      ADD CONSTRAINT backup_sets_ciphertext_sha256_check
      CHECK (ciphertext_sha256 IS NULL OR ciphertext_sha256 ~ '^[0-9a-f]{64}$');
  END IF;
END $$;

GRANT INSERT (ciphertext_sha256)
  ON cloud_storage.backup_sets TO haushaltsapp_cloud_runtime;

COMMIT;

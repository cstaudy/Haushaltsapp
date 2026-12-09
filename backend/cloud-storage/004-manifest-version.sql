-- Freigegebener dev-cloud-storage-Testbranch. Versioniert den Manifest-Hash,
-- ohne bestehende vollständige Testbackups zu verändern oder zu löschen.
BEGIN;
ALTER TABLE cloud_storage.backup_sets
  ADD COLUMN IF NOT EXISTS manifest_version integer NOT NULL DEFAULT 1;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'backup_sets_manifest_version_check'
      AND conrelid = 'cloud_storage.backup_sets'::regclass
  ) THEN
    ALTER TABLE cloud_storage.backup_sets
      ADD CONSTRAINT backup_sets_manifest_version_check CHECK (manifest_version IN (1,2));
  END IF;
END $$;
GRANT INSERT (manifest_version) ON cloud_storage.backup_sets TO haushaltsapp_cloud_runtime;
COMMIT;

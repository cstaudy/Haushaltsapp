-- Nur für den freigegebenen dev-cloud-storage-Testbranch.
-- Die Funktion prüft die gespeicherten Metadaten atomar und markiert
-- die Backup-Part-Dateien erst zusammen mit dem Backup-Satz als verified/complete.
BEGIN;

CREATE OR REPLACE FUNCTION cloud_storage.complete_backup(p_id uuid, p_manifest_sha256 text, p_expected_parts integer, p_expected_bytes bigint)
RETURNS TABLE(id uuid, state text, parts integer)
LANGUAGE sql
SECURITY DEFINER
SET search_path = cloud_storage, pg_catalog
AS $$
WITH eligible AS (
  SELECT b.id
  FROM cloud_storage.backup_sets b
  WHERE b.id = p_id
    AND b.owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'')
    AND b.state = 'pending'
    AND b.manifest_sha256 = p_manifest_sha256
    AND b.expected_parts = p_expected_parts
    AND b.expected_bytes = p_expected_bytes
    AND (SELECT count(*) FROM cloud_storage.backup_parts p WHERE p.backup_id = b.id) = p_expected_parts
    AND (SELECT count(*) FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id = p.object_id AND f.owner_id = p.owner_id WHERE p.backup_id = b.id AND f.state = 'pending') = p_expected_parts
    AND (SELECT coalesce(sum(f.size_bytes),0) FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id = p.object_id AND f.owner_id = p.owner_id WHERE p.backup_id = b.id) = p_expected_bytes
    AND NOT EXISTS (
      SELECT 1 FROM generate_series(0,p_expected_parts-1) expected(part_index)
      WHERE NOT EXISTS (SELECT 1 FROM cloud_storage.backup_parts p WHERE p.backup_id = b.id AND p.part_index = expected.part_index)
    )
), verified_parts AS (
  UPDATE cloud_storage.file_objects f
  SET state = 'verified', verified_at = now()
  FROM cloud_storage.backup_parts p JOIN eligible e ON e.id = p.backup_id
  WHERE f.id = p.object_id AND f.owner_id = p.owner_id AND f.kind = 'backup' AND f.state = 'pending'
  RETURNING f.id
), updated AS (
  UPDATE cloud_storage.backup_sets b
  SET state = 'complete', completed_at = now()
  FROM eligible e
  WHERE b.id = e.id AND (SELECT count(*) FROM verified_parts) = p_expected_parts
  RETURNING b.id, b.state, b.expected_parts
)
SELECT id, state, expected_parts FROM updated
$$;

REVOKE ALL ON FUNCTION cloud_storage.complete_backup(uuid,text,integer,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cloud_storage.complete_backup(uuid,text,integer,bigint) TO haushaltsapp_cloud_runtime;

COMMIT;

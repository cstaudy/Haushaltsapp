-- Nur für den freigegebenen dev-cloud-storage-Testbranch.
-- Die Funktion prüft die gespeicherten Metadaten atomar und markiert
-- die Backup-Part-Dateien erst zusammen mit dem Backup-Satz als verified/complete.
BEGIN;

CREATE OR REPLACE FUNCTION cloud_storage.backup_manifest_sha256_legacy(p_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = cloud_storage, pg_catalog
AS $$
  SELECT encode(sha256(convert_to('[' || coalesce(string_agg(
    '{"index":' || p.part_index::text ||
    ',"sizeBytes":' || f.size_bytes::text ||
    ',"ciphertextSha256":"' || f.ciphertext_sha256 || '"}',
    ',' ORDER BY p.part_index
  ), '') || ']', 'UTF8')), 'hex')
  FROM cloud_storage.backup_parts p
  JOIN cloud_storage.file_objects f ON f.id = p.object_id AND f.owner_id = p.owner_id AND f.kind = 'backup'
  WHERE p.backup_id = p_id
    AND p.owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'');
$$;

REVOKE ALL ON FUNCTION cloud_storage.backup_manifest_sha256_legacy(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cloud_storage.backup_manifest_sha256_legacy(uuid) TO haushaltsapp_cloud_runtime;

CREATE OR REPLACE FUNCTION cloud_storage.backup_manifest_sha256(p_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = cloud_storage, pg_catalog
AS $$
  SELECT encode(sha256(convert_to(coalesce(string_agg(
    p.part_index::text || ':' || f.size_bytes::text || ':' || f.ciphertext_sha256,
    '|' ORDER BY p.part_index
  ), ''), 'UTF8')), 'hex')
  FROM cloud_storage.backup_parts p
  JOIN cloud_storage.file_objects f ON f.id = p.object_id AND f.owner_id = p.owner_id AND f.kind = 'backup'
  WHERE p.backup_id = p_id
    AND p.owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'');
$$;

REVOKE ALL ON FUNCTION cloud_storage.backup_manifest_sha256(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cloud_storage.backup_manifest_sha256(uuid) TO haushaltsapp_cloud_runtime;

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
    AND ((b.manifest_version = 1 AND cloud_storage.backup_manifest_sha256_legacy(b.id) = p_manifest_sha256)
      OR (b.manifest_version = 2 AND cloud_storage.backup_manifest_sha256(b.id) = p_manifest_sha256))
    AND b.expected_parts = p_expected_parts
    AND b.expected_bytes = p_expected_bytes
    AND (SELECT count(*) FROM cloud_storage.backup_parts p WHERE p.backup_id = b.id) = p_expected_parts
    AND (SELECT count(*) FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id = p.object_id AND f.owner_id = p.owner_id WHERE p.backup_id = b.id AND f.state = 'pending') = p_expected_parts
    AND (SELECT coalesce(sum(f.size_bytes),0) FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id = p.object_id AND f.owner_id = p.owner_id WHERE p.backup_id = b.id) = p_expected_bytes
    AND NOT EXISTS (
      SELECT 1 FROM generate_series(0,p_expected_parts-1) expected(part_index)
      WHERE NOT EXISTS (SELECT 1 FROM cloud_storage.backup_parts p WHERE p.backup_id = b.id AND p.part_index = expected.part_index)
    )
  FOR UPDATE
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

CREATE OR REPLACE FUNCTION cloud_storage.prevent_finalized_backup_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = cloud_storage, pg_catalog
AS $$
BEGIN
  IF TG_TABLE_NAME = 'backup_sets' THEN
    IF TG_OP IN ('UPDATE','DELETE') AND OLD.state = 'complete' THEN
      RAISE EXCEPTION 'completed backup is immutable' USING ERRCODE = '55006';
    END IF;
  ELSIF TG_TABLE_NAME = 'backup_parts' THEN
    IF TG_OP IN ('INSERT','UPDATE','DELETE') AND EXISTS (
      SELECT 1 FROM cloud_storage.backup_sets b
      WHERE b.id = COALESCE(NEW.backup_id, OLD.backup_id) AND b.state = 'complete'
    ) THEN
      RAISE EXCEPTION 'completed backup parts are immutable' USING ERRCODE = '55006';
    END IF;
  ELSIF TG_TABLE_NAME = 'file_objects' THEN
    IF TG_OP IN ('UPDATE','DELETE') AND OLD.kind = 'backup' AND OLD.state = 'verified' AND EXISTS (
      SELECT 1 FROM cloud_storage.backup_parts p WHERE p.object_id = OLD.id
    ) THEN
      RAISE EXCEPTION 'verified backup object is immutable' USING ERRCODE = '55006';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION cloud_storage.prevent_finalized_backup_mutation() FROM PUBLIC;

DROP TRIGGER IF EXISTS backup_sets_finalized_immutable ON cloud_storage.backup_sets;
CREATE TRIGGER backup_sets_finalized_immutable
BEFORE UPDATE OR DELETE ON cloud_storage.backup_sets
FOR EACH ROW EXECUTE FUNCTION cloud_storage.prevent_finalized_backup_mutation();

DROP TRIGGER IF EXISTS backup_parts_finalized_immutable ON cloud_storage.backup_parts;
CREATE TRIGGER backup_parts_finalized_immutable
BEFORE INSERT OR UPDATE OR DELETE ON cloud_storage.backup_parts
FOR EACH ROW EXECUTE FUNCTION cloud_storage.prevent_finalized_backup_mutation();

DROP TRIGGER IF EXISTS backup_files_finalized_immutable ON cloud_storage.file_objects;
CREATE TRIGGER backup_files_finalized_immutable
BEFORE UPDATE OR DELETE ON cloud_storage.file_objects
FOR EACH ROW EXECUTE FUNCTION cloud_storage.prevent_finalized_backup_mutation();

COMMIT;

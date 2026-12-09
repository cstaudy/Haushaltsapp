-- Freigegebener dev-cloud-storage-Testbranch.
-- Stellt den minimalen Part-Insert und die generische Actor-/Pending-Prüfung
-- für den eingeschränkten Runtime-Role her. Keine bestehende Testzeile wird
-- gelöscht oder verändert.
BEGIN;

GRANT INSERT (owner_id,backup_id,part_index,object_id,kind)
  ON cloud_storage.backup_parts TO haushaltsapp_cloud_runtime;

DROP POLICY IF EXISTS synthetic_part_insert ON cloud_storage.backup_parts;
DROP POLICY IF EXISTS backup_part_insert_invariants ON cloud_storage.backup_parts;
CREATE POLICY backup_part_insert_invariants
  ON cloud_storage.backup_parts
  AS RESTRICTIVE
  FOR INSERT
  TO haushaltsapp_cloud_runtime
  WITH CHECK (
    owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'')
    AND EXISTS (
      SELECT 1
      FROM cloud_storage.backup_sets b
      WHERE b.id = backup_parts.backup_id
        AND b.owner_id = backup_parts.owner_id
        AND b.state = 'pending'
        AND backup_parts.part_index < b.expected_parts
    )
  );

COMMIT;

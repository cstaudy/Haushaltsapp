-- Neon dev-cloud-storage only. Already applied there on 2026-11-25.
-- Do not run on main or an existing database without review and approval.
BEGIN;
CREATE SCHEMA cloud_storage;
REVOKE ALL ON SCHEMA cloud_storage FROM PUBLIC;
CREATE ROLE haushaltsapp_cloud_runtime NOLOGIN NOINHERIT NOBYPASSRLS;
CREATE TABLE cloud_storage.schema_versions (version integer PRIMARY KEY CHECK (version > 0), installed_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE cloud_storage.file_objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL CHECK (owner_id ~ '^[A-Za-z0-9_-]{1,128}$'), kind text NOT NULL CHECK (kind IN ('backup','receipt','document')), bucket text GENERATED ALWAYS AS (CASE kind WHEN 'backup' THEN 'haushaltsapp-backups' WHEN 'receipt' THEN 'haushaltsapp-receipts' WHEN 'document' THEN 'haushaltsapp-documents' END) STORED, object_key text GENERATED ALWAYS AS ('v1/' || id::text) STORED, size_bytes bigint NOT NULL CHECK (size_bytes BETWEEN 1 AND 4294967296), ciphertext_sha256 text NOT NULL CHECK (ciphertext_sha256 ~ '^[0-9a-f]{64}$'), state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','verified','aborted')), created_at timestamptz NOT NULL DEFAULT now(), verified_at timestamptz, CHECK ((state = 'verified') = (verified_at IS NOT NULL)), UNIQUE (owner_id,id,kind), UNIQUE(bucket,object_key));
CREATE TABLE cloud_storage.backup_sets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL CHECK (owner_id ~ '^[A-Za-z0-9_-]{1,128}$'), request_id text NOT NULL CHECK (request_id ~ '^[A-Za-z0-9_-]{1,128}$'), format_version integer NOT NULL CHECK (format_version = 4), manifest_sha256 text NOT NULL CHECK (manifest_sha256 ~ '^[0-9a-f]{64}$'), expected_parts integer NOT NULL CHECK (expected_parts BETWEEN 1 AND 512), expected_bytes bigint NOT NULL CHECK (expected_bytes BETWEEN 1 AND 4294967296), state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','complete','aborted')), created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz, CHECK ((state = 'complete') = (completed_at IS NOT NULL)), UNIQUE (owner_id,id), UNIQUE(owner_id,request_id));
CREATE TABLE cloud_storage.backup_parts (owner_id text NOT NULL, backup_id uuid NOT NULL, part_index integer NOT NULL CHECK (part_index BETWEEN 0 AND 511), object_id uuid NOT NULL, kind text NOT NULL DEFAULT 'backup' CHECK (kind = 'backup'), PRIMARY KEY (backup_id,part_index), UNIQUE(object_id), FOREIGN KEY (owner_id,backup_id) REFERENCES cloud_storage.backup_sets(owner_id,id), FOREIGN KEY (owner_id,object_id,kind) REFERENCES cloud_storage.file_objects(owner_id,id,kind));
CREATE INDEX file_objects_owner_idx ON cloud_storage.file_objects(owner_id,created_at DESC);
CREATE INDEX backup_sets_owner_idx ON cloud_storage.backup_sets(owner_id,created_at DESC);
INSERT INTO cloud_storage.schema_versions(version) VALUES (1);
GRANT USAGE ON SCHEMA cloud_storage TO haushaltsapp_cloud_runtime;
GRANT SELECT ON cloud_storage.schema_versions TO haushaltsapp_cloud_runtime;
GRANT SELECT ON cloud_storage.file_objects, cloud_storage.backup_sets, cloud_storage.backup_parts TO haushaltsapp_cloud_runtime;
GRANT INSERT (owner_id,kind,size_bytes,ciphertext_sha256) ON cloud_storage.file_objects TO haushaltsapp_cloud_runtime;
GRANT INSERT (owner_id,request_id,format_version,manifest_sha256,expected_parts,expected_bytes) ON cloud_storage.backup_sets TO haushaltsapp_cloud_runtime;
ALTER TABLE cloud_storage.file_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE cloud_storage.file_objects FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_isolation ON cloud_storage.file_objects TO haushaltsapp_cloud_runtime USING (owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'')) WITH CHECK (owner_id = nullif(current_setting('haushaltsapp.actor_id', true),''));
ALTER TABLE cloud_storage.backup_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE cloud_storage.backup_sets FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_isolation ON cloud_storage.backup_sets TO haushaltsapp_cloud_runtime USING (owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'')) WITH CHECK (owner_id = nullif(current_setting('haushaltsapp.actor_id', true),''));
ALTER TABLE cloud_storage.backup_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cloud_storage.backup_parts FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_isolation ON cloud_storage.backup_parts TO haushaltsapp_cloud_runtime USING (owner_id = nullif(current_setting('haushaltsapp.actor_id', true),'')) WITH CHECK (owner_id = nullif(current_setting('haushaltsapp.actor_id', true),''));
GRANT haushaltsapp_cloud_runtime TO haushaltsapp_owner WITH INHERIT FALSE, SET TRUE;
COMMIT;

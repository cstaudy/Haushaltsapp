// Read-only inventory across households, used solely to detect retention path collisions.
export const ALL_RETENTION_PATHS_SQL='SELECT household_id,relative_path,removed_at FROM local_document_retention ORDER BY household_id,relative_path';

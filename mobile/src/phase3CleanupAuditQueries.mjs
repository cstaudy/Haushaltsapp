// Shared SELECT statements for Expo SQLite and the Node SQLite fixture.
// These queries only read data; schema initialization happens separately.
export const CLEANUP_AUDIT_SELECT=Object.freeze({
 journal:'SELECT id,household_id,relative_path,removed_at,sha256,document_name,mime_type,document_type,entry_id,snapshot_complete,state,created_at FROM local_cleanup_journal ORDER BY id',
 retention:'SELECT household_id,relative_path,removed_at,document_name,mime_type,document_type,entry_id,sha256 FROM local_document_retention ORDER BY id',
 documents:'SELECT household_id,relative_path FROM local_documents ORDER BY id'
});

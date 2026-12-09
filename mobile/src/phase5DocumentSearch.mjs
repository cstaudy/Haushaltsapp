// Read-only, deterministic document filtering. File paths and bytes are never
// used for search, so a search cannot escape the private file adapter.

function dateValue(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}
export function searchLocalDocuments(documents = [], { query = '', type = 'all', from = null, to = null, entryId = null } = {}) {
  if (!Array.isArray(documents)) throw new Error('Dokumentliste ungueltig');
  const needle = String(query ?? '').trim().toLocaleLowerCase('de-DE');
  const fromDate = from === null ? null : dateValue(from);
  const toDate = to === null ? null : dateValue(to);
  if (from !== null && !fromDate || to !== null && !toDate || fromDate && toDate && fromDate > toDate) throw new Error('Dokumentzeitraum ungueltig');
  if (entryId !== null && (!Number.isSafeInteger(entryId) || entryId <= 0)) throw new Error('Buchungsfilter ungueltig');
  return documents.filter(document => {
    if (!document || typeof document !== 'object') return false;
    if (type !== 'all' && document.document_type !== type) return false;
    if (entryId !== null && document.entry_id !== entryId) return false;
    const created = dateValue(document.created_on);
    if (fromDate && (!created || created < fromDate)) return false;
    if (toDate && (!created || created > toDate)) return false;
    if (!needle) return true;
    return [document.name, document.mime_type, document.document_type, document.created_on]
      .filter(value => typeof value === 'string')
      .some(value => value.toLocaleLowerCase('de-DE').includes(needle));
  });
}

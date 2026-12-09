import test from 'node:test';
import assert from 'node:assert/strict';
import { searchLocalDocuments } from './phase5DocumentSearch.mjs';

const documents = [
  { id: 1, name: 'Miete-2026.pdf', mime_type: 'application/pdf', document_type: 'invoice', created_on: '2026-01-15', entry_id: null },
  { id: 2, name: 'Supermarkt.png', mime_type: 'image/png', document_type: 'receipt', created_on: '2026-02-03', entry_id: 7 },
  { id: 3, name: 'Police.jpg', mime_type: 'image/jpeg', document_type: 'insurance', created_on: '2026-02-20', entry_id: null },
];

test('document search filters query, type, date and linked booking', () => {
  assert.deepEqual(searchLocalDocuments(documents, { query: 'super', type: 'receipt' }).map(row => row.id), [2]);
  assert.deepEqual(searchLocalDocuments(documents, { from: '2026-02-01', to: '2026-02-28' }).map(row => row.id), [2, 3]);
  assert.deepEqual(searchLocalDocuments(documents, { entryId: 7 }).map(row => row.id), [2]);
});
test('document search rejects invalid ranges without touching files', () => {
  assert.throws(() => searchLocalDocuments(documents, { from: '2026-03-01', to: '2026-02-01' }), /zeitraum/i);
  assert.throws(() => searchLocalDocuments(documents, { entryId: 0 }), /Buchungsfilter/);
});

import { createCloudSnapshot, validateCloudSnapshot } from './cloudBackupSnapshot.mjs';
import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js';

const SAFE_PATH = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,240}$/;
const FINANCE_SCOPE = /^(private|shared)$/;
const FINANCE_OWNER = /^[A-Za-z0-9._:-]{1,120}$/;
const JSON_TABLES = Object.freeze([
  ['households', 'SELECT * FROM households WHERE id=?', true],
  ['categories', 'SELECT * FROM categories ORDER BY id', false],
  ['merchants', 'SELECT * FROM merchants ORDER BY id', false],
  ['merchant_category_preferences', 'SELECT * FROM merchant_category_preferences WHERE household_id=? ORDER BY finance_scope,owner_user_key,merchant_id', true],
  ['entries', 'SELECT * FROM entries WHERE household_id=? ORDER BY id', true],
  ['allocations', 'SELECT a.* FROM allocations a JOIN entries e ON e.id=a.entry_id WHERE e.household_id=? ORDER BY a.id', true],
  ['budgets', 'SELECT * FROM budgets WHERE household_id=? ORDER BY id', true],
  ['financial_accounts', 'SELECT * FROM financial_accounts WHERE household_id=? ORDER BY id', true],
  ['recurring_costs', 'SELECT * FROM recurring_costs WHERE household_id=? ORDER BY id', true],
  ['recurring_incomes', 'SELECT * FROM recurring_incomes WHERE household_id=? ORDER BY id', true],
  ['pets', 'SELECT * FROM pets WHERE household_id=? ORDER BY id', true],
  ['future_scenarios', 'SELECT * FROM future_scenarios WHERE household_id=? ORDER BY id', true],
  ['loans', 'SELECT * FROM loans WHERE household_id=? ORDER BY id', true],
  ['settings', 'SELECT * FROM settings WHERE household_id=?', true],
  ['household_modules', 'SELECT * FROM household_modules WHERE household_id=? ORDER BY position,module_key', true],
  ['household_module_preferences', 'SELECT * FROM household_module_preferences WHERE household_id=? ORDER BY user_key,position,module_key', true],
  ['joint_plan', 'SELECT * FROM joint_plan WHERE household_id=?', true],
  ['joint_plan_budgets', 'SELECT * FROM joint_plan_budgets WHERE household_id=? ORDER BY category', true],
  ['savings_goals', 'SELECT * FROM savings_goals WHERE household_id=? ORDER BY id', true],
  ['savings_deposits', 'SELECT d.* FROM savings_deposits d JOIN savings_goals g ON g.id=d.goal_id WHERE g.household_id=? ORDER BY d.id', true],
  ['local_documents', 'SELECT * FROM local_documents WHERE household_id=? ORDER BY id', true],
  ['booking_operation_keys', 'SELECT * FROM booking_operation_keys WHERE household_id=? ORDER BY operation_type,operation_key', true],
  ['account_booking_links', 'SELECT * FROM account_booking_links WHERE household_id=? ORDER BY entry_id', true],
  ['account_transfers', 'SELECT * FROM account_transfers WHERE household_id=? ORDER BY id', true],
  ['account_balance_adjustments', 'SELECT * FROM account_balance_adjustments WHERE household_id=? ORDER BY id', true],
  ['shopping_items', 'SELECT * FROM shopping_items WHERE household_id=? ORDER BY purchased,created_on DESC,id DESC', true],
  ['vehicle_plans', 'SELECT * FROM vehicle_plans WHERE household_id=? ORDER BY name,id', true],
  ['family_plans', 'SELECT * FROM family_plans WHERE household_id=? ORDER BY name,id', true],
]);

const REQUIRED_TABLES = `
CREATE TABLE IF NOT EXISTS merchant_category_preferences(household_id INTEGER NOT NULL,merchant_id INTEGER NOT NULL,category_id INTEGER NOT NULL,finance_scope TEXT NOT NULL,owner_user_key TEXT NOT NULL,last_confirmed_at TEXT NOT NULL,PRIMARY KEY(household_id,merchant_id,finance_scope,owner_user_key));
CREATE TABLE IF NOT EXISTS household_modules (household_id INTEGER NOT NULL, module_key TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), position INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(household_id,module_key));
CREATE TABLE IF NOT EXISTS household_module_preferences (household_id INTEGER NOT NULL, user_key TEXT NOT NULL, module_key TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), position INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(household_id,user_key,module_key));
CREATE TABLE IF NOT EXISTS joint_plan (household_id INTEGER PRIMARY KEY, my_contribution_cents INTEGER NOT NULL DEFAULT 0, partner_contribution_cents INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS joint_plan_budgets (household_id INTEGER NOT NULL, category TEXT NOT NULL, amount_cents INTEGER NOT NULL, PRIMARY KEY(household_id,category));
CREATE TABLE IF NOT EXISTS savings_goals (id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,target_cents INTEGER NOT NULL DEFAULT 0,opening_cents INTEGER NOT NULL DEFAULT 0,monthly_plan_cents INTEGER NOT NULL DEFAULT 0,target_date TEXT,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');
CREATE TABLE IF NOT EXISTS savings_deposits (id INTEGER PRIMARY KEY,goal_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,source_account_id INTEGER);
CREATE TABLE IF NOT EXISTS local_documents (id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,mime_type TEXT NOT NULL,document_type TEXT NOT NULL,relative_path TEXT NOT NULL,created_on TEXT NOT NULL,entry_id INTEGER,document_date TEXT,amount_cents INTEGER,category TEXT,counterparty TEXT,ocr_text TEXT,ocr_status TEXT NOT NULL DEFAULT 'not_requested',sha256 TEXT,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');
CREATE TABLE IF NOT EXISTS booking_operation_keys (household_id INTEGER NOT NULL,operation_type TEXT NOT NULL,operation_key TEXT NOT NULL,payload_signature TEXT NOT NULL,result_id INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(household_id,operation_type,operation_key));
CREATE TABLE IF NOT EXISTS account_booking_links (entry_id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,account_id INTEGER NOT NULL,delta_cents INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,voided_at TEXT);
CREATE TABLE IF NOT EXISTS account_transfers (id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,from_account_id INTEGER NOT NULL,to_account_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',voided_at TEXT);
CREATE TABLE IF NOT EXISTS account_balance_adjustments (id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,account_id INTEGER NOT NULL,old_balance_cents INTEGER NOT NULL,new_balance_cents INTEGER NOT NULL,changed_on TEXT NOT NULL,note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS shopping_items(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,quantity TEXT NOT NULL DEFAULT '',estimated_cents INTEGER NOT NULL DEFAULT 0,purchased INTEGER NOT NULL DEFAULT 0 CHECK(purchased IN (0,1)),created_on TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vehicle_plans(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,vehicle_type TEXT NOT NULL DEFAULT 'car',monthly_fuel_cents INTEGER NOT NULL DEFAULT 0,annual_insurance_cents INTEGER NOT NULL DEFAULT 0,annual_tax_cents INTEGER NOT NULL DEFAULT 0,annual_maintenance_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');
CREATE TABLE IF NOT EXISTS family_plans(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,member_type TEXT NOT NULL DEFAULT 'child',monthly_food_cents INTEGER NOT NULL DEFAULT 0,monthly_care_cents INTEGER NOT NULL DEFAULT 0,annual_education_cents INTEGER NOT NULL DEFAULT 0,annual_health_cents INTEGER NOT NULL DEFAULT 0,annual_activities_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');
CREATE TABLE IF NOT EXISTS pets(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,monthly_cents INTEGER NOT NULL DEFAULT 0,quarterly_cents INTEGER NOT NULL DEFAULT 0,yearly_cents INTEGER NOT NULL DEFAULT 0,annual_extra_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');
CREATE TABLE IF NOT EXISTS recurring_incomes(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,amount_cents INTEGER NOT NULL,day_of_month INTEGER NOT NULL CHECK(day_of_month BETWEEN 1 AND 31),interval_months INTEGER NOT NULL DEFAULT 1,annual_extra_cents INTEGER NOT NULL DEFAULT 0,first_due_on TEXT,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');
CREATE TABLE IF NOT EXISTS future_scenarios(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,monthly_income_cents INTEGER NOT NULL DEFAULT 0,monthly_expense_cents INTEGER NOT NULL DEFAULT 0,monthly_reserve_cents INTEGER NOT NULL DEFAULT 0,months INTEGER NOT NULL DEFAULT 12,annual_growth_bps INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');`;

async function ensureBackupTables(db) {
  await db.execAsync(REQUIRED_TABLES);
  const columns = await db.getAllAsync('PRAGMA table_info(loans)');
  for (const [name, type] of [['term_months', 'INTEGER'], ['annual_interest_percent', 'REAL'], ['start_date', 'TEXT'], ['first_due_on', 'TEXT']]) if (!columns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE loans ADD COLUMN ${name} ${type}`);
  const recurringColumns = await db.getAllAsync('PRAGMA table_info(recurring_costs)');
  for (const [name, type] of [['interval_months', 'INTEGER NOT NULL DEFAULT 1'], ['annual_extra_cents', 'INTEGER NOT NULL DEFAULT 0'], ['first_due_on', 'TEXT'], ['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!recurringColumns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE recurring_costs ADD COLUMN ${name} ${type}`);
  const petColumns = await db.getAllAsync('PRAGMA table_info(pets)');
  for (const [name, type] of [['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!petColumns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE pets ADD COLUMN ${name} ${type}`);
  const savingsGoalColumns = await db.getAllAsync('PRAGMA table_info(savings_goals)');
  for (const [name, type] of [['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!savingsGoalColumns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE savings_goals ADD COLUMN ${name} ${type}`);
  for (const table of ['entries', 'budgets']) {
    const columns = await db.getAllAsync(`PRAGMA table_info(${table})`);
    for (const [name, type] of [['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!columns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }
  for (const table of ['financial_accounts', 'loans']) {
    const columns = await db.getAllAsync(`PRAGMA table_info(${table})`);
    for (const [name, type] of [['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!columns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }
  const futureScenarioColumns = await db.getAllAsync('PRAGMA table_info(future_scenarios)');
  for (const [name, type] of [['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!futureScenarioColumns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE future_scenarios ADD COLUMN ${name} ${type}`);
  const moduleColumns = await db.getAllAsync('PRAGMA table_info(household_modules)');
  if (!moduleColumns.some(column => column.name === 'position')) await db.execAsync('ALTER TABLE household_modules ADD COLUMN position INTEGER NOT NULL DEFAULT 0');
  const categoryColumns = await db.getAllAsync('PRAGMA table_info(categories)');
  if (!categoryColumns.some(column => column.name === 'sort_order')) await db.execAsync('ALTER TABLE categories ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0');
  if (!categoryColumns.some(column => column.name === 'archived_at')) await db.execAsync('ALTER TABLE categories ADD COLUMN archived_at TEXT');
  const goalColumns = await db.getAllAsync('PRAGMA table_info(savings_goals)');
  if (!goalColumns.some(column => column.name === 'target_date')) await db.execAsync('ALTER TABLE savings_goals ADD COLUMN target_date TEXT');
  const documentColumns = await db.getAllAsync('PRAGMA table_info(local_documents)');
  for (const [name, type] of [['document_date', 'TEXT'], ['amount_cents', 'INTEGER'], ['category', 'TEXT'], ['counterparty', 'TEXT'], ['ocr_text', 'TEXT'], ['ocr_status', "TEXT NOT NULL DEFAULT 'not_requested'"], ['sha256', 'TEXT'], ['finance_scope', "TEXT NOT NULL DEFAULT 'private'"], ['owner_user_key', "TEXT NOT NULL DEFAULT 'local-device'"]]) if (!documentColumns.some(column => column.name === name)) await db.execAsync(`ALTER TABLE local_documents ADD COLUMN ${name} ${type}`);
}
function requireHousehold(value) { if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Haushalt für Cloud-Backup ungültig'); return value; }
function requirePath(value) { if (typeof value !== 'string' || !SAFE_PATH.test(value) || value.includes('..') || value.includes('\\')) throw new Error('Unsicherer Dokumentpfad'); return value; }
function decodeBase64(value) { const text = atob(value); const bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i); return bytes; }
function sha256Hex(bytes) { return Array.from(nobleSha256(bytes), byte => byte.toString(16).padStart(2, '0')).join(''); }

async function readDocumentBytes(fileSystem, relativePath) {
  return readDocumentBytesWithHash(fileSystem, relativePath);
  /*
  if (!fileSystem || fileSystem.symlinkSafeRead !== true || typeof fileSystem.getInfoAsync !== 'function' || typeof fileSystem.readAsStringAsync !== 'function') throw new Error('Sicheres Lesen lokaler Dokumente ist nicht verfügbar');
  const path = requirePath(relativePath);
  const info = await fileSystem.getInfoAsync(fileSystem.receiptsRoot + path, { size: true });
  if (!info?.exists || info.isSymlink === true || !Number.isSafeInteger(info.size) || info.size < 1 || info.size > 15 * 1024 * 1024) throw new Error('Lokales Dokument fehlt oder ist unsicher');
  const encoded = await fileSystem.readAsStringAsync(fileSystem.receiptsRoot + path, { encoding: 'base64' });
  const bytes = decodeBase64(encoded);
  if (bytes.length !== Number(info.size)) throw new Error('Lokales Dokument ist unvollständig');
  return encoded;
  */
}
async function readDocumentBytesWithHash(fileSystem, relativePath) {
  if (!fileSystem || fileSystem.symlinkSafeRead !== true || fileSystem.securityAttestation !== 'expo-private-canonical-root-v1' || typeof fileSystem.getInfoAsync !== 'function' || typeof fileSystem.readAsStringAsync !== 'function') throw new Error('Sicheres Lesen lokaler Dokumente ist nicht verfügbar');
  const path = requirePath(relativePath);
  const info = await fileSystem.getInfoAsync(fileSystem.receiptsRoot + path, { size: true });
  if (!info?.exists || info.isDirectory === true || info.isSymlink === true || !Number.isSafeInteger(info.size) || info.size < 1 || info.size > 15 * 1024 * 1024) throw new Error('Lokales Dokument fehlt oder ist unsicher');
  const encoded = await fileSystem.readAsStringAsync(fileSystem.receiptsRoot + path, { encoding: 'base64' });
  const bytes = decodeBase64(encoded);
  if (bytes.length !== Number(info.size)) throw new Error('Lokales Dokument ist unvollständig');
  return { bytesBase64: encoded, sizeBytes: bytes.length, sha256: sha256Hex(bytes) };
}

async function writeDocumentBytes(fileSystem, row) {
  const path = fileSystem.receiptsRoot + requirePath(row.relative_path);
  await fileSystem.makeDirectoryAsync(fileSystem.receiptsRoot, { intermediates: true });
  await fileSystem.writeAsStringAsync(path, row.bytesBase64, { encoding: 'base64' });
  const info = await fileSystem.getInfoAsync(path, { size: true });
  if (!info?.exists || info.isDirectory === true || info.isSymlink === true || info.size !== row.sizeBytes) throw new Error('Wiederhergestellte Datei ist unvollständig');
  const written = decodeBase64(await fileSystem.readAsStringAsync(path, { encoding: 'base64' }));
  if (written.length !== row.sizeBytes || sha256Hex(written) !== row.sha256) throw new Error('Wiederhergestellte Datei ist beschädigt');
}

async function captureDocumentState(fileSystem, relativePath) {
  const path = fileSystem.receiptsRoot + requirePath(relativePath);
  const info = await fileSystem.getInfoAsync(path, { size: true });
  if (!info?.exists) return { path, exists: false };
  if (info.isDirectory === true || info.isSymlink === true || !Number.isSafeInteger(info.size) || info.size < 1 || info.size > 15 * 1024 * 1024) throw new Error('Vorhandene lokale Datei ist unsicher');
  const bytesBase64 = await fileSystem.readAsStringAsync(path, { encoding: 'base64' });
  const bytes = decodeBase64(bytesBase64);
  if (bytes.length !== info.size) throw new Error('Vorhandene lokale Datei ist unvollstaendig');
  return { path, exists: true, bytesBase64, sizeBytes: bytes.length };
}

async function restoreDocumentState(fileSystem, state) {
  if (state.exists) {
    await fileSystem.writeAsStringAsync(state.path, state.bytesBase64, { encoding: 'base64' });
    const info = await fileSystem.getInfoAsync(state.path, { size: true });
    if (!info?.exists || info.isDirectory === true || info.isSymlink === true || info.size !== state.sizeBytes) throw new Error('Vorherige lokale Datei konnte nicht wiederhergestellt werden');
    return;
  }
  const current = await fileSystem.getInfoAsync(state.path, { size: true });
  if (!current?.exists) return;
  if (typeof fileSystem.deleteAsync !== 'function') throw new Error('Rollback lokaler Dateien ist nicht verfuegbar');
  await fileSystem.deleteAsync(state.path, { idempotent: true });
  const info = await fileSystem.getInfoAsync(state.path, { size: true });
  if (info?.exists) throw new Error('Neue lokale Datei konnte nicht zurueckgesetzt werden');
}

export function createLocalCloudSnapshotAdapter({ db, fileSystem, householdId, owner, pendingSyncStore } = {}) {
  const household = requireHousehold(householdId);
  if (!db || typeof db.getAllAsync !== 'function') throw new Error('SQLite-Cloudadapter fehlt');
  return Object.freeze({
    async create() {
      await ensureBackupTables(db);
      const tables = {};
      for (const [name, sql, scoped] of JSON_TABLES) tables[name] = await db.getAllAsync(sql, ...(scoped ? [household] : []));
      const documents = [];
      for (const row of tables.local_documents) documents.push({ ...row, ...(await readDocumentBytesWithHash(fileSystem, row.relative_path)) });
      tables.local_documents = documents;
      const pendingSync = pendingSyncStore ? await pendingSyncStore.export(owner) : undefined;
      return createCloudSnapshot({
        finance: tables.entries,
        accounts: tables.financial_accounts,
        bookings: tables.entries,
        categories: tables.categories,
        savingsGoals: tables.savings_goals,
        budgets: tables.budgets,
        recurringBookings: tables.recurring_costs,
        households: tables.households,
        receipts: documents.filter(row => row.document_type === 'receipt'),
        documents,
        outbox: tables.booking_operation_keys,
        conflicts: [],
        ...(pendingSync ? { pendingSync } : {}),
        settings: { householdId: household, tables },
      });
    },
  });
}
function rows(snapshot) {
  validateCloudSnapshot(snapshot);
  const tables = snapshot.settings?.tables;
  if (!tables || typeof tables !== 'object') throw new Error('Cloud-Backup enthält keine vollständigen Tabellen');
  for (const [table, records] of Object.entries(tables)) {
    if (!Array.isArray(records)) continue;
    for (const row of records) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(`Cloud-Backup-Tabelle ${table} enthält einen ungültigen Datensatz`);
      if (row.finance_scope != null && !FINANCE_SCOPE.test(row.finance_scope)) throw new Error(`Ungültiger Finanzbereich in ${table}`);
      if (row.owner_user_key != null && !FINANCE_OWNER.test(row.owner_user_key)) throw new Error(`Ungültiger Besitzer in ${table}`);
    }
  }
  return tables;
}

export function createLocalCloudRestoreAdapter({ db, fileSystem, householdId, owner, pendingSyncStore } = {}) {
  const household = requireHousehold(householdId);
  if (!db || (typeof db.withExclusiveTransactionAsync !== 'function' && typeof db.then !== 'function')) throw new Error('SQLite-Restoreadapter fehlt');
  const getDatabase = () => typeof db.then === 'function' ? db : Promise.resolve(db);
  return Object.freeze({
    async preview(snapshot) {
      const tables = rows(snapshot);
      if (snapshot.pendingSync && (!pendingSyncStore || typeof owner !== 'string' || snapshot.pendingSync.owner !== owner)) throw new Error('Offline-Sicherung ist an ein anderes oder nicht angemeldetes Konto gebunden');
      const pending = snapshot.pendingSync ? await pendingSyncStore.preview(owner, snapshot.pendingSync) : { entries: 0, conflicts: 0 };
      return { counts: { ...Object.fromEntries(Object.entries(tables).map(([name, value]) => [name, Array.isArray(value) ? value.length : 0])), pendingSync: pending.entries, pendingConflicts: pending.conflicts } };
    },
    async apply(snapshot, { explicitConfirmation = false, restoreId } = {}) {
      if (explicitConfirmation !== true) throw new Error('Restore benötigt ausdrückliche Bestätigung');
      const tables = rows(snapshot);
      if (!Array.isArray(tables.households) || tables.households.length !== 1) throw new Error('Restore benötigt genau einen Haushalt');
      if (snapshot.pendingSync && (!pendingSyncStore || typeof pendingSyncStore.merge !== 'function' || typeof owner !== 'string' || snapshot.pendingSync.owner !== owner)) throw new Error('Offline-Sicherung ist an ein anderes oder nicht angemeldetes Konto gebunden');
      if (pendingSyncStore && (typeof owner !== 'string' || typeof restoreId !== 'string' || typeof pendingSyncStore.beginRestore !== 'function' || typeof pendingSyncStore.completeRestore !== 'function')) throw new Error('Dauerhafte Synchronisierungssperre für Restore fehlt');
      const database = await getDatabase();
      const other = await database.getFirstAsync('SELECT id FROM households WHERE id<>?', household);
      if (other) throw new Error('Restore auf diesem Gerät würde fremde Haushalte überschreiben');
      await ensureBackupTables(database);
      const documents = Array.isArray(tables.local_documents) ? tables.local_documents : [];
      const documentPaths = new Set();
      for (const row of documents) {
        if (row.household_id !== household || documentPaths.has(row.relative_path)) throw new Error('Dokument gehört zu einem anderen oder doppelten Pfad');
        documentPaths.add(row.relative_path);
        if (typeof row.bytesBase64 !== 'string' || !Number.isSafeInteger(row.sizeBytes) || row.sizeBytes < 1 || row.sizeBytes > 15 * 1024 * 1024 || !/^[0-9a-f]{64}$/.test(row.sha256 || '')) throw new Error('Dokumentintegritätsdaten fehlen');
      }
      if (documents.length && (!fileSystem || fileSystem.symlinkSafeRead !== true || fileSystem.securityAttestation !== 'expo-private-canonical-root-v1' || typeof fileSystem.makeDirectoryAsync !== 'function' || typeof fileSystem.writeAsStringAsync !== 'function')) throw new Error('Sicheres Schreiben lokaler Dokumente ist nicht verfügbar');
      for (const row of documents) {
        requirePath(row.relative_path);
        if (typeof row.bytesBase64 !== 'string' || !Number.isSafeInteger(row.sizeBytes) || !/^[0-9a-f]{64}$/.test(row.sha256 || '')) throw new Error('Dokumentintegritätsdaten fehlen');
        const bytes = decodeBase64(row.bytesBase64);
        if (bytes.length !== row.sizeBytes || sha256Hex(bytes) !== row.sha256) throw new Error('Dokument-Hash oder Größe stimmt nicht überein');
      }
      for (const row of documents) { requirePath(row.relative_path); if (typeof row.bytesBase64 !== 'string') throw new Error('Dokumentbytes fehlen'); decodeBase64(row.bytesBase64); }
      if (snapshot.pendingSync) await pendingSyncStore.preview(owner, snapshot.pendingSync);
      if (pendingSyncStore) {
        const gate = await pendingSyncStore.beginRestore(owner, restoreId);
        if (gate?.blocked !== true) throw new Error('Synchronisierung konnte nicht dauerhaft angehalten werden');
      }
      // Merge the encrypted outbox before replacing household tables. Queue import
      // is additive and idempotent, so an interrupted household restore can retry.
      const pendingResult = snapshot.pendingSync ? await pendingSyncStore.merge(owner, snapshot.pendingSync) : null;
      const previousFiles = await Promise.all(documents.map(row => captureDocumentState(fileSystem, row.relative_path)));
      try {
        for (const row of documents) await writeDocumentBytes(fileSystem, row);
        await database.withExclusiveTransactionAsync(async tx => {
        for (const sql of [
          'DELETE FROM merchant_category_preferences', 'DELETE FROM account_booking_links', 'DELETE FROM account_transfers', 'DELETE FROM account_balance_adjustments',
          'DELETE FROM booking_operation_keys', 'DELETE FROM local_documents', 'DELETE FROM savings_deposits',
          'DELETE FROM savings_goals', 'DELETE FROM shopping_items', 'DELETE FROM vehicle_plans', 'DELETE FROM family_plans', 'DELETE FROM joint_plan_budgets', 'DELETE FROM joint_plan', 'DELETE FROM household_modules',
          'DELETE FROM household_module_preferences',
           'DELETE FROM allocations', 'DELETE FROM entries', 'DELETE FROM budgets', 'DELETE FROM recurring_costs', 'DELETE FROM recurring_incomes', 'DELETE FROM pets', 'DELETE FROM future_scenarios', 'DELETE FROM loans',
          'DELETE FROM financial_accounts', 'DELETE FROM settings', 'DELETE FROM households', 'DELETE FROM merchants', 'DELETE FROM categories',
        ]) await tx.runAsync(sql);
        const defaultValue = (table, column) => (table === 'household_modules' || table === 'categories') && column === 'position' ? 0 : table === 'categories' && column === 'sort_order' ? 0 : column === 'finance_scope' ? 'private' : column === 'owner_user_key' ? 'local-device' : null;
        const insert = async (table, columns, values) => { if (values.length) for (const row of values) await tx.runAsync(`INSERT INTO ${table}(${columns.join(',')}) VALUES(${columns.map(() => '?').join(',')})`, ...columns.map(column => row[column] ?? defaultValue(table, column))); };
        await insert('households', ['id', 'name'], tables.households);
        await insert('categories', ['id', 'name', 'parent_id', 'sort_order', 'archived_at'], tables.categories);
        await insert('merchants', ['id', 'name', 'country'], tables.merchants || []);
        await insert('merchant_category_preferences', ['household_id', 'merchant_id', 'category_id', 'finance_scope', 'owner_user_key', 'last_confirmed_at'], tables.merchant_category_preferences || []);
        await insert('entries', ['id', 'household_id', 'kind', 'merchant_id', 'amount_cents', 'booked_on', 'description', 'finance_scope', 'owner_user_key'], tables.entries);
        await insert('allocations', ['id', 'entry_id', 'category_id', 'amount_cents'], tables.allocations);
         await insert('local_documents', ['id', 'household_id', 'name', 'mime_type', 'document_type', 'relative_path', 'created_on', 'entry_id', 'document_date', 'amount_cents', 'category', 'counterparty', 'ocr_text', 'ocr_status', 'sha256', 'finance_scope', 'owner_user_key'], documents);
         await insert('recurring_incomes', ['id', 'household_id', 'name', 'amount_cents', 'day_of_month', 'interval_months', 'annual_extra_cents', 'first_due_on', 'finance_scope', 'owner_user_key'], tables.recurring_incomes || []);
        for (const [table, columns] of [['budgets', ['id', 'household_id', 'category_id', 'period', 'amount_cents', 'finance_scope', 'owner_user_key']], ['financial_accounts', ['id', 'household_id', 'name', 'balance_cents', 'as_of', 'bank_name', 'finance_scope', 'owner_user_key']], ['recurring_costs', ['id', 'household_id', 'name', 'amount_cents', 'day_of_month', 'category_id', 'interval_months', 'annual_extra_cents', 'first_due_on', 'finance_scope', 'owner_user_key']], ['shopping_items', ['id', 'household_id', 'name', 'quantity', 'estimated_cents', 'purchased', 'created_on']], ['vehicle_plans', ['id', 'household_id', 'name', 'vehicle_type', 'monthly_fuel_cents', 'annual_insurance_cents', 'annual_tax_cents', 'annual_maintenance_cents', 'created_on', 'finance_scope', 'owner_user_key']], ['family_plans', ['id', 'household_id', 'name', 'member_type', 'monthly_food_cents', 'monthly_care_cents', 'annual_education_cents', 'annual_health_cents', 'annual_activities_cents', 'created_on', 'finance_scope', 'owner_user_key']], ['pets', ['id', 'household_id', 'name', 'monthly_cents', 'quarterly_cents', 'yearly_cents', 'annual_extra_cents', 'created_on', 'finance_scope', 'owner_user_key']], ['future_scenarios', ['id', 'household_id', 'name', 'monthly_income_cents', 'monthly_expense_cents', 'monthly_reserve_cents', 'months', 'annual_growth_bps', 'created_on', 'finance_scope', 'owner_user_key']], ['loans', ['id', 'household_id', 'name', 'remaining_cents', 'monthly_payment_cents', 'day_of_month', 'as_of', 'first_due_on', 'term_months', 'annual_interest_percent', 'start_date', 'finance_scope', 'owner_user_key']], ['settings', ['household_id', 'detail']], ['household_modules', ['household_id', 'module_key', 'enabled', 'position']], ['household_module_preferences', ['household_id', 'user_key', 'module_key', 'enabled', 'position']], ['joint_plan', ['household_id', 'my_contribution_cents', 'partner_contribution_cents']], ['joint_plan_budgets', ['household_id', 'category', 'amount_cents']], ['savings_goals', ['id', 'household_id', 'name', 'target_cents', 'opening_cents', 'monthly_plan_cents', 'target_date', 'created_on', 'finance_scope', 'owner_user_key']], ['savings_deposits', ['id', 'goal_id', 'amount_cents', 'booked_on', 'source_account_id']], ['booking_operation_keys', ['household_id', 'operation_type', 'operation_key', 'payload_signature', 'result_id', 'created_at']], ['account_booking_links', ['entry_id', 'household_id', 'account_id', 'delta_cents', 'created_at', 'voided_at']], ['account_transfers', ['id', 'household_id', 'from_account_id', 'to_account_id', 'amount_cents', 'booked_on', 'note', 'voided_at']], ['account_balance_adjustments', ['id', 'household_id', 'account_id', 'old_balance_cents', 'new_balance_cents', 'changed_on', 'note']]]) await insert(table, columns, tables[table] || []);
      });
      if (documents.length && (!fileSystem || fileSystem.symlinkSafeRead !== true || fileSystem.securityAttestation !== 'expo-private-canonical-root-v1' || typeof fileSystem.makeDirectoryAsync !== 'function' || typeof fileSystem.writeAsStringAsync !== 'function')) throw new Error('Sicheres Schreiben lokaler Dokumente ist nicht verfügbar');
      } catch (error) {
        let rollbackError = null;
        for (const state of [...previousFiles].reverse()) {
          try { await restoreDocumentState(fileSystem, state); } catch (restoreError) { rollbackError = restoreError; break; }
        }
        if (rollbackError) throw new Error('Restore abgebrochen; lokaler Dateistatus konnte nicht sicher zurueckgesetzt werden');
        throw error;
      }
      if (pendingSyncStore) {
        const gate = await pendingSyncStore.completeRestore(owner, restoreId);
        if (gate?.released !== true) throw new Error('Synchronisierungssperre konnte nach dem Restore nicht sicher aufgehoben werden');
      }
      return { restored: true, tables: Object.fromEntries(Object.entries(tables).map(([name, value]) => [name, Array.isArray(value) ? value.length : 0])), pendingSync: pendingResult };
    },
  });
}

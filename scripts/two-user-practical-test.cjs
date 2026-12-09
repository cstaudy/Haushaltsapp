'use strict';

// Closed-loop, synthetic two-user acceptance probe for the local Android UI
// harness. Tokens and generated request IDs stay in this process and are never
// printed. The script intentionally uses only the /test/login identities.

const baseUrl = process.env.TWO_USER_TEST_BASE_URL || null;
const testHeader = { 'x-haushaltsapp-cloud-test': '1' };
const results = [];

async function call(token, method, path, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...testHeader, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  return { status: response.status, data };
}

function expect(response, status) {
  if (response.status !== status) throw new Error(`HTTP ${response.status}, erwartet ${status}`);
  return response.data;
}

function pass(name) { results.push({ name, status: 'PASS' }); }
function fail(name, error) { results.push({ name, status: 'FAIL', detail: error?.message || 'Fehler' }); }

async function step(name, action) {
  try { await action(); pass(name); }
  catch (error) { fail(name, error); }
}

async function main() {
  if (!baseUrl) {
    console.error('BLOCKED Zwei-Nutzer-Lauf: TWO_USER_TEST_BASE_URL fehlt; verwende scripts/run-two-user-isolated-test.cjs.');
    process.exitCode = 2;
    return;
  }
  const login1 = expect(await call(null, 'GET', '/test/login?user=1'), 200);
  const login2 = expect(await call(null, 'GET', '/test/login?user=2'), 200);
  const token1 = login1.token;
  const token2 = login2.token;
  if (typeof token1 !== 'string' || typeof token2 !== 'string') throw new Error('Testsession konnte nicht aufgebaut werden');

  const me1 = expect(await call(token1, 'GET', '/me'), 200);
  const me2 = expect(await call(token2, 'GET', '/me'), 200);
  const snap1 = expect(await call(token1, 'GET', '/sync/snapshot'), 200);
  const household = snap1.households?.[0];
  if (!household?.id || me1.id === me2.id) throw new Error('Zwei getrennte Testidentitäten fehlen');
  const hid = household.id;
  const user1 = String(me1.id);
  const user2 = String(me2.id);

  await step('Zwei getrennte Sitzungen und gemeinsamer Haushalt', async () => {
    if (snap1.households.length !== 1 || household.role !== 'owner') throw new Error('Eigentümer-Snapshot unerwartet');
    const members = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/members`), 200);
    if (members.length !== 2 || !members.some(m => String(m.id) === user1) || !members.some(m => String(m.id) === user2)) throw new Error('Mitgliedertrennung unerwartet');
  });

  const privateAccount = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/accounts`, {
    name: 'Synthetisches Privatkonto', balance_cents: 12345, as_of: '2026-11-29', visibility: 'private',
  }), 201);
  const sharedAccount = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/accounts`, {
    name: 'Synthetisches Gemeinschaftskonto', balance_cents: 50000, as_of: '2026-11-29', visibility: 'shared',
  }), 201);

  await step('Private und gemeinsame Konten mit Berechtigungsprüfung', async () => {
    const visible = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/accounts`), 200);
    if (visible.length !== 1 || visible[0].id !== sharedAccount.id) throw new Error('Privates Konto wurde sichtbar');
    const denied = await call(token2, 'PATCH', `/households/${encodeURIComponent(hid)}/accounts/${encodeURIComponent(privateAccount.id)}`, { expected_version: 1, balance_cents: 12346 });
    if (denied.status !== 403) throw new Error('Privates Konto ist für Mitglied änderbar');
  });

  const sharedAccountV2 = expect(await call(token1, 'PATCH', `/households/${encodeURIComponent(hid)}/accounts/${encodeURIComponent(privateAccount.id)}`, { expected_version: 1, visibility: 'shared' }), 200);
  await step('Bewusste Kontenfreigabe und Rücknahme', async () => {
    const afterShare = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/accounts`), 200);
    if (!afterShare.some(a => a.id === privateAccount.id && a.visibility === 'shared')) throw new Error('Freigegebenes Konto fehlt');
    expect(await call(token1, 'PATCH', `/households/${encodeURIComponent(hid)}/accounts/${encodeURIComponent(privateAccount.id)}`, { expected_version: sharedAccountV2.version, visibility: 'private' }), 200);
    const afterRevoke = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/accounts`), 200);
    if (afterRevoke.some(a => a.id === privateAccount.id)) throw new Error('Privates Konto bleibt nach Freigabeentzug sichtbar');
  });

  const personalRequest = `personal-${crypto.randomUUID()}`;
  const personalCreated = expect(await call(token1, 'POST', '/personal-entries', { request_id: personalRequest, amount_cents: 3210, booked_on: '2026-11-29', merchant: 'Synthetischer Privatkauf', category: 'Privat' }), 201);
  const sharedRequest = `shared-${crypto.randomUUID()}`;
  const sharedCreated = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/entries`, { request_id: sharedRequest, amount_cents: 9900, booked_on: '2026-11-29', visibility: 'shared', merchant: 'Synthetischer Haushaltskauf', category: 'Haushalt' }), 201);
  const privateSharedRequest = `private-shared-${crypto.randomUUID()}`;
  const privateShared = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/entries`, { request_id: privateSharedRequest, amount_cents: 4400, booked_on: '2026-11-29', visibility: 'private_shared_funds', merchant: 'Verborgene synthetische Ausgabe', category: 'Privat' }), 201);

  await step('Private Buchung und gemeinsame Buchung getrennt synchronisiert', async () => {
    const own = expect(await call(token1, 'GET', '/personal-entries'), 200);
    const other = expect(await call(token2, 'GET', '/personal-entries'), 200);
    if (!own.some(e => e.id === personalCreated.id) || other.length !== 0) throw new Error('Private Buchungstrennung unerwartet');
    const entries = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/entries`), 200);
    const shared = entries.find(e => e.id === sharedCreated.id);
    const hidden = entries.find(e => e.id === privateShared.id);
    if (!shared?.merchant || hidden?.merchant !== undefined || hidden?.category !== undefined) throw new Error('Private gemeinsame Details wurden offengelegt');
  });

  await step('Idempotente Wiederverbindung ohne Doppelbuchung', async () => {
    const duplicate = await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/entries`, { request_id: sharedRequest, amount_cents: 9900, booked_on: '2026-11-29', visibility: 'shared', merchant: 'Synthetischer Haushaltskauf', category: 'Haushalt' });
    if (duplicate.status !== 200 || duplicate.data?.id !== sharedCreated.id) throw new Error('Wiederholung wurde nicht dedupliziert');
    const entries = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/entries`), 200);
    if (entries.filter(e => e.id === sharedCreated.id).length !== 1) throw new Error('Doppelte Buchung nach Wiederverbindung');
  });

  const firstVersion = expect(await call(token1, 'GET', `/households/${encodeURIComponent(hid)}/entries`), 200).find(e => e.id === sharedCreated.id).version;
  expect(await call(token1, 'PATCH', `/households/${encodeURIComponent(hid)}/entries/${encodeURIComponent(sharedCreated.id)}`, { request_id: `update-${crypto.randomUUID()}`, expected_version: firstVersion, amount_cents: 10000 }), 200);
  await step('Konkurrierende Versionsänderung wird abgewiesen', async () => {
    const stale = await call(token1, 'PATCH', `/households/${encodeURIComponent(hid)}/entries/${encodeURIComponent(sharedCreated.id)}`, { request_id: `stale-${crypto.randomUUID()}`, expected_version: firstVersion, amount_cents: 10100 });
    if (stale.status !== 409) throw new Error('Stale Update wurde akzeptiert');
  });

  const financeRequest = `finance-${crypto.randomUUID()}`;
  const finance = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/shared-bookings`, { request_id: financeRequest, entry: { author_id: user1, payer_id: user2, amount_cents: 10000, booked_on: '2026-11-29', visibility: 'shared', merchant: 'Synthetische gemeinsame Kosten', split: { mode: 'fixed_percent', shares: { [user1]: 60, [user2]: 40 } } } }), 201);
  await step('Gemeinsame Buchung mit Zahler und Kostenaufteilung', async () => {
    const before = expect(await call(token1, 'GET', `/households/${encodeURIComponent(hid)}/shared-bookings`), 200);
    if (before.count !== 0) throw new Error('Nicht freigegebene Buchung bereits berücksichtigt');
    expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/shared-bookings/${encodeURIComponent(finance.id)}/approve`, { expected_version: 1 }), 200);
    const stillPending = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/shared-bookings`), 200);
    if (stillPending.count !== 0) throw new Error('Freigabegrenze nicht eingehalten');
    expect(await call(token2, 'POST', `/households/${encodeURIComponent(hid)}/shared-bookings/${encodeURIComponent(finance.id)}/approve`, { expected_version: 1 }), 200);
    const after = expect(await call(token1, 'GET', `/households/${encodeURIComponent(hid)}/shared-bookings`), 200);
    const allocation = after.allocations?.find(item => item.id === finance.id);
    if (after.total_cents !== 10000 || allocation?.target_cents?.[user1] !== 6000 || allocation?.target_cents?.[user2] !== 4000) throw new Error('Kostenaufteilung falsch berechnet');
  });

  const deleteRequest = `delete-${crypto.randomUUID()}`;
  const deleteTarget = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/entries`, { request_id: `delete-create-${crypto.randomUUID()}`, amount_cents: 1700, booked_on: '2026-11-29', visibility: 'shared', merchant: 'Synthetische Löschsynchronisierung', category: 'Test' }), 201);
  const deleteVersion = deleteTarget.version || 1;
  await step('Bestätigte synthetische Löschsynchronisierung', async () => {
    expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/entries/${encodeURIComponent(deleteTarget.id)}/delete`, { request_id: deleteRequest, expected_version: deleteVersion }), 200);
    const entries = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/entries`), 200);
    if (entries.some(e => e.id === deleteTarget.id)) throw new Error('Gelöschte Buchung bleibt sichtbar');
  });

  await step('Rechteentzug und erneute Einladung', async () => {
    expect(await call(token1, 'DELETE', `/households/${encodeURIComponent(hid)}/members/${encodeURIComponent(user2)}`), 200);
    const denied = await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/entries`);
    if (denied.status !== 403) throw new Error('Entzogenes Mitglied behält Haushaltszugriff');
    const invite = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/invitations`, { method: 'email', email: 'synthetic-household-user-2@example.invalid' }), 201);
    if (typeof invite.id !== 'string') throw new Error('Einladung ohne ID');
    const inbox = expect(await call(token2, 'GET', '/invitations/inbox'), 200);
    const pending = inbox.find(item => item.id === invite.id);
    if (!pending) throw new Error('Einladung nicht im Posteingang');
    expect(await call(token2, 'POST', '/invitations/accept-by-id', { id: pending.id }), 200);
    const members = expect(await call(token2, 'GET', `/households/${encodeURIComponent(hid)}/members`), 200);
    if (members.length !== 2) throw new Error('Einladung nicht angenommen');
  });

  await step('Haushaltsübertragung und Rückgabe', async () => {
    expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/transfer`, { user_id: user2 }), 200);
    const after = expect(await call(token2, 'GET', '/sync/snapshot'), 200);
    if (after.households?.[0]?.role !== 'owner') throw new Error('Neue Eigentümerrolle fehlt');
    expect(await call(token2, 'POST', `/households/${encodeURIComponent(hid)}/transfer`, { user_id: user1 }), 200);
    const restored = expect(await call(token1, 'GET', '/sync/snapshot'), 200);
    if (restored.households?.[0]?.role !== 'owner') throw new Error('Eigentümerrolle nicht zurückgegeben');
  });

  await step('Haushaltstrennung ohne Zugriff auf private Daten', async () => {
    expect(await call(token2, 'POST', `/households/${encodeURIComponent(hid)}/leave`), 200);
    const separated = expect(await call(token2, 'GET', '/sync/snapshot'), 200);
    if (separated.households.length !== 0) throw new Error('Haushaltstrennung nicht wirksam');
    const ownerPrivate = expect(await call(token1, 'GET', '/personal-entries'), 200);
    if (!ownerPrivate.some(e => e.id === personalCreated.id)) throw new Error('Private Daten des Eigentümers verloren');
    const invite = expect(await call(token1, 'POST', `/households/${encodeURIComponent(hid)}/invitations`, { method: 'email', email: 'synthetic-household-user-2@example.invalid' }), 201);
    const inbox = expect(await call(token2, 'GET', '/invitations/inbox'), 200);
    expect(await call(token2, 'POST', '/invitations/accept-by-id', { id: inbox.find(item => item.id === invite.id).id }), 200);
  });

  const failed = results.filter(item => item.status === 'FAIL');
  for (const item of results) console.log(`${item.status} ${item.name}${item.detail ? ` (${item.detail})` : ''}`);
  if (failed.length) process.exitCode = 1;
}

main().catch(error => { console.error(`FAIL Initialisierung (${error.message})`); process.exitCode = 1; });

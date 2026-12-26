'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const manifest = JSON.parse(read('scripts/android-ui-scenarios.json'));

test('Android-UI-Szenarien sind kurz, isoliert und synthetisch', () => {
  assert.equal(manifest.schema, 'android-ui-scenarios-v1');
  assert.equal(manifest.syntheticOnly, true);
  assert.deepEqual(manifest.devices, { owner: 'emulator-5554', member: 'emulator-5556' });
  assert.ok(manifest.scenarios.length >= 8);
  for (const scenario of manifest.scenarios) {
    assert.match(scenario.id, /^[a-z0-9-]+$/);
    assert.equal(scenario.isolated, true, scenario.id);
    const expectedReset = scenario.id === 'owner-session' || scenario.id === 'member-session' ? 'fresh-test-session' : 'scenario-fixture';
    assert.equal(scenario.reset, expectedReset, scenario.id);
    assert.ok(scenario.maxSteps <= 8, scenario.id);
    assert.ok(Array.isArray(scenario.selectors) && scenario.selectors.length >= 1, scenario.id);
  }
});

test('Native Runner führt beobachtete UI-Aktionen aus und wertet Gerätefehler ehrlich', () => {
  const runner = read('scripts/run-two-avd-native-ui.cjs');
  assert.match(runner, /uiautomator/);
  assert.match(runner, /dump', '--compressed', '\/dev\/tty/);
  assert.match(runner, /adbAsyncWithTimeout/);
  assert.match(runner, /terminateAdbProcessTree/);
  assert.match(runner, /async uiDump\(\) \{[\s\S]*?const result = await adbAsyncWithTimeout\(this\.device, \['exec-out', 'uiautomator', 'dump'/);
  assert.match(runner, /shellAsyncWithTimeout/);
  assert.match(runner, /input', 'tap/);
  assert.match(runner, /input', 'text/);
  assert.match(runner, /const result = await shellAsyncWithTimeout\(this\.device, Math\.min\(timeoutMs, 15000\), 'input', 'text'/);
  assert.match(runner, /const previousText = String\(visibleNode\.text/);
  assert.match(runner, /input:text-recovered-/);
  assert.match(runner, /async confirm/);
  assert.match(runner, /scrollBackOnce/);
  assert.match(runner, /Aktualisieren-Selektor sichtbar/);
  assert.match(runner, /let visible = await this\.find\(message\)/);
  assert.match(runner, /index < 2/);
  assert.match(runner, /const phases = \[/);
  assert.match(runner, /const wanted = selectors\.map\(String\)/);
  assert.match(runner, /const nodes = await this\.nodes\(\)/);
  assert.match(runner, /NATIVE_UI_TIMEOUT_MS \|\| 60000/);
  assert.match(runner, /NATIVE_UI_DUMP_TIMEOUT_MS \|\| 10000/);
  assert.match(runner, /dismissExpiredSessionAlert/);
  assert.match(runner, /Sitzung nicht wiederhergestellt/);
  assert.match(runner, /Synthetic two-user household/);
  assert.match(runner, /Keine vorgemerkten Buchungen\./);
  assert.match(runner, /Privat machen/);
  assert.match(runner, /Für Haushalt freigeben/);
  assert.match(runner, /x2 > 4096 \|\| y2 > 4096/);
  assert.match(runner, /queueOfflineHouseholdBooking/);
  assert.match(runner, /assertAbsent/);
  assert.match(runner, /setApiReverse/);
  assert.match(runner, /shared-input-geschaeft-beschreibung/);
  assert.match(runner, /options\.confirm === false/);
  assert.match(runner, /shared-input-geschaeft-beschreibung', label, null, \{confirm: false\}/);
  assert.match(runner, /let visibleNode = initialNode \|\| await this\.find\(selector\)/);
  assert.match(runner, /const amountNode = await revealHouseholdBookingForm\(driver\)/);
  assert.match(runner, /attempt < 6/);
  assert.match(runner, /attempt % 2 === 0 \? await this\.scrollBackOnce\(\) : await this\.scrollOnce\(\)/);
  assert.match(runner, /booking-form:before-description-input/);
  assert.match(runner, /assert-input/);
  assert.match(runner, /Scroll-Reset nach Haushaltsauswahl fehlgeschlagen/);
  assert.match(runner, /async function tapAfterFormScroll/);
  assert.match(runner, /booking-form:save-search-/);
  assert.match(runner, /booking-form:save-missing/);
  assert.match(runner, /async tapNode/);
  assert.match(runner, /await shellAsyncWithTimeout\(this\.device, Math\.min\(timeoutMs, 5000\), 'input', 'tap'/);
  assert.match(runner, /return driver\.tapNode\(node, selector, expected\)/);
  assert.match(runner, /function shellAsyncWithTimeout/);
  assert.match(runner, /uiDumpTimeoutMs/);
  assert.match(runner, /reverse', '--remove', 'tcp:8787'\], \{timeout: 5000\}/);
  assert.match(runner, /NATIVE_UI_PROGRESS/);
  assert.match(runner, /metadata-only/);
  assert.match(runner, /select-household:selection-ready/);
  assert.match(runner, /skipBookingJump/);
  assert.match(runner, /booking-jump-skipped/);
  assert.match(runner, /shared-action-gemeinsame-buchungen-oeffnen/);
  assert.match(runner, /waitForSharedReady = async \(readyTimeout = Math\.min\(timeoutMs, 5000\)\)/);
  assert.match(runner, /waitForSharedReady\(Math\.min\(timeoutMs, 20000\)\)/);
  assert.match(runner, /app-action-start/);
  assert.match(runner, /scope-shared/);
  assert.match(runner, /optional transient alert/);
  assert.match(runner, /offline-replay:after-network-off/);
  assert.match(runner, /if \(ok && !setApiReverse\(driver\.device, false\)\)/);
  assert.match(runner, /authenticated-ui-probe-/);
  assert.match(runner, /booking-form:initial-probe/);
  assert.match(runner, /driver\.bookingJumpAvailable = Boolean\(bookingJump\)/);
  assert.match(runner, /select-household:selection-ready/);
  assert.match(runner, /attempt < 16/);
  assert.doesNotMatch(runner, /shared-input-geschaft-beschreibung/);
  assert.match(runner, /shared-action-gemeinsame-konten-oeffnen/);
  assert.match(runner, /tapAfterShortUpSearch\(drivers\.owner, 'shared-action-gemeinsame-konten-oeffnen'/);
  assert.match(runner, /assertAfterShortDownSearch\(drivers\.owner, 'shared-account-create'/);
  assert.match(runner, /tapAfterShortDownSearch\(drivers\.owner, 'shared-account-create'/);
  assert.match(runner, /assertAfterShortUpSearch\(drivers\.owner, 'Privat machen'/);
  assert.match(runner, /assertAfterShortUpSearch\(drivers\.owner, 'F\u00fcr Haushalt freigeben'/);
  assert.match(runner, /function inputValueMatches\(actual, expected\)/);
  assert.match(runner, /replace\(',', '\.'\)/);
  assert.match(runner, /attempt < 3 && \(!node \|\| !inputValueMatches\(node\.text, expectedValue\)\)/);
  assert.match(runner, /find\('shared-action-daten-aktualisieren'\)/);
  assert.match(runner, /session:login-tapped/);
  assert.match(runner, /session:post-login-settled/);
  assert.match(runner, /session:post-local-login-settled/);
  assert.match(runner, /session:top-scroll-done/);
  assert.match(runner, /shared-action-nur-dieses-gerat-abmelden', Math\.min\(timeoutMs, 10000\)/);
  assert.match(runner, /session:login-visible-after-logout-probe/);
  assert.doesNotMatch(runner, /find\('Gemeinsamer Haushalt \(Test\)'\)\) \{/);
  assert.match(runner, /shell\(device, 'am', 'start', '-W', '-n'/);
  assert.match(runner, /async ensureActivityFocused\(\)/);
  assert.match(runner, /currentActivityMatches\(output, activityPattern\)/);
  assert.match(runner, /mCurrentFocus\|mFocusedApp\|topResumedActivity/);
  assert.match(runner, /loginVisibleAtStart/);
  assert.match(runner, /App-Activity nicht im Vordergrund/);
  assert.match(runner, /Login-Bereich nach erfolgloser Logout-Suche erreichen/);
  assert.match(runner, /status: 'BLOCKED'/);
  assert.match(runner, /status: ok \? 'PASS' :/);
  assert.match(runner, /dataReset: false/);
});

test('Isolierter Native-UI-Orchestrator nutzt nur frische In-Memory-Backends', () => {
  const orchestrator = read('scripts/run-two-avd-native-ui-isolated.cjs');
  assert.match(orchestrator, /DB_PATH: ':memory:'/);
  assert.match(orchestrator, /backendStorage: ':memory: fresh process per scenario'/);
  assert.match(orchestrator, /persistentDataTouched: false/);
  assert.match(orchestrator, /appDataReset: false/);
  assert.match(orchestrator, /NATIVE_UI_ISOLATED_SCENARIOS/);
  assert.match(orchestrator, /am', 'force-stop'/);
  assert.match(orchestrator, /reverse.*tcp:\$\{backendPort\}/s);
  assert.match(orchestrator, /EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST: '1'/);
  assert.match(orchestrator, /EXPO_PUBLIC_API_URL: `http:\/\/127\.0\.0\.1:\$\{backendPort\}`/);
  assert.match(orchestrator, /start', '--localhost', '--port'/);
  assert.match(orchestrator, /reverse.*tcp:\$\{metroPort\}/s);
  assert.match(orchestrator, /function terminateProcessTree\(child\)/);
  assert.match(orchestrator, /taskkill', \['\/PID', String\(child\.pid\), '\/T', '\/F'\]/);
  assert.match(orchestrator, /terminateProcessTree\(runner\)/);
  assert.match(orchestrator, /node_modules', 'expo', 'bin', 'cli'/);
  assert.match(orchestrator, /String\(scenario\.device\)\.split\('\+'\)/);
  assert.match(orchestrator, /unbekannte Native-UI-Rolle im Manifest/);
  assert.match(orchestrator, /NATIVE_UI_PROGRESS: '1'/);
  assert.match(orchestrator, /progress = output/);
  assert.doesNotMatch(orchestrator, /pm', 'clear'/);
  assert.doesNotMatch(orchestrator, /wipe-data/);
});

test('mobile source exposes deterministic accessibility IDs for the scenarios', () => {
  const app = read('mobile/App.js');
  const shared = read('mobile/src/SharedHouseholds.js');
  const accounts = read('mobile/src/SharedAccountsPanel.js');
  const finance = read('mobile/src/SharedFinancePanel.js');
  const cloud = read('mobile/src/CloudBackupPanel.js');
  const voice = read('mobile/src/VoiceBookingPanelNative.js');
  assert.match(app, /app-action-\$\{stableId/);
  assert.match(shared, /shared-action-\$\{stableId/);
  assert.match(accounts, /shared-account-(create|visibility)/);
  assert.match(finance, /shared-finance-action-\$\{stableId/);
  assert.match(cloud, /cloud-action-\$\{stableId/);
  assert.match(voice, /voice-action-\$\{stableId/);
  assert.match(shared, /Synthetisch als Testperson 1 anmelden/);
  assert.match(shared, /Synthetisch als Testperson 2 anmelden/);
});

test('shared household form does not reuse private-field selectors', () => {
  const shared = read('mobile/src/SharedHouseholds.js');
  assert.match(shared, /testID="shared-input-private-geschaeft-beschreibung"/);
  assert.match(shared, /testID="shared-input-geschaeft-beschreibung"/);
  assert.match(shared, /testID="shared-action-haushaltsbuchung-speichern"/);
  assert.match(shared, /testID="shared-action-gemeinsame-buchungen-oeffnen"/);
  assert.match(shared, /onSectionLayout\('bookings'/);
  assert.match(shared, /<View onLayout=\{event=>onSectionLayout\('bookings',event\)\} style=\{S\.card\}><Text style=\{S\.title\}>Haushaltsbuchungen<\/Text>[\s\S]*?<TextInput testID="shared-input-geschaeft-beschreibung" accessibilityLabel="Haushaltsbuchung: Geschäft oder Beschreibung"/);
  assert.match(shared, /testID="shared-action-private-bearbeiten"/);
  assert.match(shared, /testID="shared-action-bearbeiten"/);
  assert.match(shared, /testID="shared-input-bearbeitung-geschaeft-beschreibung"/);
});

test('native scenario selectors match the shared household form IDs', () => {
  const shared = read('mobile/src/SharedHouseholds.js');
  const scenarioSource = read('scripts/android-ui-scenarios.json');
  assert.match(shared, /testID="shared-input-geschaeft-beschreibung"/);
  assert.match(scenarioSource, /shared-input-geschaeft-beschreibung/);
  assert.doesNotMatch(scenarioSource, /shared-input-geschaft-beschreibung/);
});

test('literal native testIDs are unique across mobile source files', () => {
  const sourceRoot = path.join(root, 'mobile', 'src');
  const files = [];
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (/\.(?:js|jsx|mjs|ts|tsx)$/.test(entry.name)) files.push(file);
    }
  };
  visit(sourceRoot);
  const locations = new Map();
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/testID="([^"]+)"/g)) {
      const list = locations.get(match[1]) || [];
      list.push(path.relative(root, file));
      locations.set(match[1], list);
    }
  }
  const duplicates = [...locations.entries()].filter(([, list]) => list.length > 1);
  assert.deepEqual(duplicates, [], `Doppelte native testIDs: ${JSON.stringify(duplicates)}`);
});

test('Szenario-Manifest enthält keine Zugangsdaten oder produktive Zielpfade', () => {
  const source = read('scripts/android-ui-scenarios.json');
  assert.doesNotMatch(source, /postgres(?:ql)?:\/\//i);
  assert.doesNotMatch(source, /AWS_SECRET|PASSWORD|TOKEN|PRIVATE_KEY/i);
  assert.doesNotMatch(source, /main|production|deploy/i);
});

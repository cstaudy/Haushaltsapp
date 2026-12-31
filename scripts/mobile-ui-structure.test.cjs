'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '../mobile/App.js'), 'utf8');

const labelSources = [
  'mobile/App.js',
  'mobile/src/CloudBackupPanel.js',
  'mobile/src/PlanningPanel.js',
  'mobile/src/SharedFinancePanel.js',
  'mobile/src/SharedPlanningPanel.js',
  'mobile/src/ShoppingPanel.js',
  'mobile/src/VehiclePlanningPanel.js',
  'mobile/src/FamilyPlanningPanel.js',
  'mobile/src/VoiceBookingPanelNative.js',
].map(relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8'));

const homeOverview = fs.readFileSync(path.join(__dirname, '../mobile/src/HomeOverview.js'), 'utf8');
const monthlyFinanceSummary = fs.readFileSync(path.join(__dirname, '../mobile/src/MonthlyFinanceSummary.js'), 'utf8');
const databaseSource = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
const themeProvider = fs.readFileSync(path.join(__dirname, '../mobile/src/ThemeProvider.js'), 'utf8');
const profilePanel = fs.readFileSync(path.join(__dirname, '../mobile/src/ProfilePanel.js'), 'utf8');
const sharedHouseholds = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedHouseholds.js'), 'utf8');
const pendingEntryView = fs.readFileSync(path.join(__dirname, '../mobile/src/pendingEntryView.mjs'), 'utf8');
const mobileReadme = fs.readFileSync(path.join(__dirname, '../mobile/README.md'), 'utf8');
const rawPressableSources = [
  'mobile/src/HomeModuleSettings.js',
  'mobile/src/HomeOverview.js',
  'mobile/src/ProfilePanel.js',
  'mobile/src/SharedAccountsPanel.js',
  'mobile/src/SharedPlanningPanel.js',
  'mobile/src/SharedHouseholds.js',
].map(relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8'));

test('mobile recurring payments render their actual item data', () => {
  const start = app.indexOf('<Heading>Weitere regel');
  const end = app.indexOf('<Heading>{editingCost?', start);
  assert.ok(start >= 0 && end > start, 'mobile fixed-cost section is not structurally present');
  const section = app.slice(start, end);
  assert.match(section, /item\.name/);
  assert.match(section, /item\.day_of_month/);
  assert.match(section, /item\.amount_cents/);
  assert.match(section, /beginEditCost\(item\)/);
  assert.doesNotMatch(section, /Lege Miete, Versicherungen, Abos/);
});

test('mobile pressable fallbacks expose nested dynamic text as accessibility labels', () => {
  for (const source of labelSources) {
    assert.match(source, /accessibilityText\.mjs/);
    assert.match(source, /const childLabel\s*=\s*accessibleText/);
  }
});

test('mobile raw pressables expose labels and selected state', () => {
  assert.match(homeOverview, /accessibilityLabel="Fixkosten ansehen"/);
  assert.match(homeOverview, /accessibilityLabel=\{label\}/);
  assert.match(monthlyFinanceSummary, /accessibilityLabel=\{detailsOpen \? 'Prognose und Berechnung ausblenden' : 'Prognose und Berechnung anzeigen'\}/);
  assert.match(profilePanel, /accessibilityLabel=\{label\}/);
  assert.match(profilePanel, /accessibilityLabel="Profil speichern"/);
  assert.match(sharedHouseholds, /accessibilityLabel=\{`\$\{h\.name\}, \$\{h\.role\}`\}/);
  assert.match(sharedHouseholds, /accessibilityState=\{\{selected:selected===h\.id\}\}/);
});

test('home keeps core cards visible and groups saved optional modules behind one disclosure', () => {
  assert.match(homeOverview, /primaryVisible = visible\.filter/);
  assert.match(homeOverview, /optionalVisible = visible\.filter/);
  assert.match(homeOverview, /Weitere Startseitenbereiche anzeigen/);
  assert.match(homeOverview, /optionalOpen && optionalVisible\.map\(render\)/);
});

test('capture subpages use a compact visible back link and keep its destination accessible', () => {
  assert.match(app, /accessibilityLabel=\{'Zurück zu '\+\(mainTabs\.find\(\(\[id\]\)=>id===currentTab\)\?\.\[1\]\|\|'Mehr'\)\} onPress=\{\(\)=>navigate\(currentTab\)\}><Text style=\{styles\.link\}>‹ Zurück<\/Text>/);
});

test('recurring income forecasts flow into the shared real finance summary', () => {
  assert.match(app, /listRecurringIncomePlans/);
  assert.match(app, /setRecurringIncomePlans\(await listRecurringIncomePlans\(household,financeScope,financeOwnerKey\)\)/);
  assert.match(app, /recurringIncomes:recurringIncomePlansRaw/);
  assert.match(homeOverview, /MonthlyFinanceSummary/);
  assert.match(app, /<MonthlyFinanceSummary periodLabel/);
  assert.match(monthlyFinanceSummary, /projectedWithPlannedIncomeCents/);
  assert.match(monthlyFinanceSummary, /werden nicht automatisch gebucht/);
});

test('synthetic multi-month fixture includes deterministic recurring income forecasts', () => {
  const seederStart = databaseSource.indexOf('export async function ensureSyntheticMultiMonthHousehold');
  assert.ok(seederStart >= 0, 'synthetic multi-month seeder is missing');
  const seeder = databaseSource.slice(seederStart);
  assert.match(seeder, /INSERT INTO recurring_incomes/);
  assert.match(seeder, /Synthetik: geplantes Gehalt/);
  assert.match(seeder, /Synthetik: Quartalsbonus/);
  assert.match(seeder, /SELECT id FROM recurring_incomes WHERE household_id=\? AND name=\?/);
  assert.match(seeder, /'private','local-device'/);
  assert.match(seeder, /'2026-11-01'/);
  assert.match(seeder, /'2026-11-15'/);
});

test('synthetic scope normalization is one-time and keeps its private account private after restart', () => {
  assert.match(databaseSource, /normalizeSyntheticFinanceScopeOnce\(db,synthetic\.id\)/);
  assert.match(databaseSource, /CREATE TABLE IF NOT EXISTS local_migrations/);
  assert.match(databaseSource, /local_migrations WHERE migration_key=\?/);
  assert.match(databaseSource, /WHERE household_id=\? AND name<>\?/);
  assert.match(databaseSource, /UPDATE financial_accounts SET finance_scope='private',owner_user_key='local-device'/);
});

test('active household selection is persisted and restored from the local database', () => {
  assert.match(databaseSource, /CREATE TABLE IF NOT EXISTS app_preferences\(preference_key TEXT PRIMARY KEY,preference_value TEXT NOT NULL\)/);
  assert.match(databaseSource, /export async function getActiveHouseholdPreference\(\)/);
  assert.match(databaseSource, /export async function setActiveHouseholdPreference\(householdId\)/);
  assert.match(app, /getActiveHouseholdPreference\(\)/);
  assert.match(app, /setActiveHouseholdPreference\(demoId\)/);
  assert.match(app, /onChange=\{selectHousehold\}/);
});

test('all raw mobile pressables carry explicit accessibility labels', () => {
  for (const source of rawPressableSources) {
    const pressables = [...source.matchAll(/<Pressable\b([^>]*)>/g)].map(match => match[1]);
    assert.ok(pressables.length > 0, 'expected at least one raw Pressable');
    for (const props of pressables) assert.match(props, /\baccessibilityLabel=/);
  }
});

test('mobile display surfaces use theme palette roles for contrast colors', () => {
  assert.match(app, /palette\.onPrimary/);
  assert.doesNotMatch(app, /color:'#[0-9A-Fa-f]{3,8}'/);
  assert.match(sharedHouseholds, /const \{palette\}=useTheme\(\);/);
  assert.match(sharedHouseholds, /borderColor:palette\.divider/);
  assert.doesNotMatch(sharedHouseholds, /borderColor:'#ddd'/);
});

test('selection controls keep active and inactive states readable across themes', () => {
  assert.match(themeProvider, /chip: \{ backgroundColor: p\.surfaceRaised, borderColor: p\.border \}/);
  assert.match(themeProvider, /active: \{ backgroundColor: p\.primary, borderColor: p\.primary \}/);
  assert.match(themeProvider, /activeText: \{ color: p\.onPrimary \}/);
  assert.match(themeProvider, /scopeSelected: \{ backgroundColor: p\.tint, borderColor: p\.primary \}/);
  assert.match(themeProvider, /selectedText: \{ color: palette\.onPrimary \}/);
  assert.match(themeProvider, /disclosureLinkText: \{ color: p\.link/);
  assert.match(app, /testID="scope-private"/);
  assert.match(app, /testID="scope-shared"/);
});

test('mobile text inputs expose an accessible name', () => {
  assert.match(app, /<NativeTextInput \{\.\.\.props\} placeholder=\{placeholder\}/, 'shared input wrapper must render its visible placeholder');
  const sources = [app, ...labelSources, homeOverview, profilePanel, sharedHouseholds];
  for (const source of sources) {
    const inputs = [...source.matchAll(/<TextInput\b([^>]*)>/g)].map(match => match[1]);
    for (const props of inputs) assert.match(props, /\b(accessibilityLabel|placeholder)=/, `unnamed TextInput: ${props.slice(0, 100)}`);
  }
  assert.match(app, /accessibilityLabel="Umbuchungsbetrag in Euro"/);
  assert.match(app, /accessibilityLabel="Gemeinsames Budget in Euro"/);
  assert.match(labelSources[2], /accessibilityLabel="Anzahl Monate im Szenario"/);
  assert.match(labelSources[3], /accessibilityLabel="Korrekturbetrag in Euro"/);
});

test('mobile shared inputs enforce server-aligned length bounds', () => {
  assert.match(app, /appInputLimit=.*passwort.*return 256/);
  assert.match(app, /label\.includes\('kategorie'\).*return 80/);
  assert.match(app, /label\.includes\('betrag'\).*return 12/);
  assert.match(app, /maxLength=\{maxLength\?\?appInputLimit/);
  const sharedFinance = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedFinancePanel.js'), 'utf8');
  assert.match(sharedFinance, /financeInputLimit=.*prozent.*return 3/);
  assert.match(sharedFinance, /label\.includes\('betrag'\).*return 12/);
  assert.match(sharedFinance, /maxLength=\{maxLength\?\?financeInputLimit/);
  assert.match(sharedHouseholds, /householdInputLimit=.*einrichtungscode.*return undefined/);
  assert.match(sharedHouseholds, /label\.includes\('passwort'\).*return 256/);
  assert.match(sharedHouseholds, /label\.includes\('kategorie'\).*return 80/);
  assert.match(sharedHouseholds, /label\.includes\('betrag'\).*return 12/);
  assert.match(sharedHouseholds, /maxLength=\{maxLength\?\?householdInputLimit/);
});

test('synthetic shared login waits for persisted-session restoration', () => {
  assert.match(sharedHouseholds, /!restoring&&!token&&typeof testLoginProvider==='function'/);
  assert.match(sharedHouseholds, /shared-action-gemeinsame-konten-oeffnen/);
  assert.match(app, /onJumpToSection/);
  assert.match(app, /scrollTo\(\{y:Math\.max\(0,y-24\),animated:false\}\)/);
  assert.match(app, /setTimeout\(jump,180\)/);
  assert.match(app, /attempts<10/);
});

test('shared finance resets the selected payer when the authenticated user changes', () => {
  const sharedFinance = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedFinancePanel.js'), 'utf8');
  assert.match(sharedFinance, /useEffect\(\(\)=>\{setPayer\(String\(userId\|\|''\)\)\},\[userId\]\)/);
});

test('mobile household administration exposes safe pending-invitation controls', () => {
  assert.match(fs.readFileSync(path.join(__dirname, '../mobile/src/householdApi.js'), 'utf8'), /listHouseholdInvitations/);
  assert.match(fs.readFileSync(path.join(__dirname, '../mobile/src/householdApi.js'), 'utf8'), /revokeInvitation/);
  assert.match(sharedHouseholds, /Offene Einladungen/);
  assert.match(sharedHouseholds, /Einladung für \$\{item\.intended_email\} widerrufen/);
  assert.match(sharedHouseholds, /api\.revokeInvitation\(selected,item\.id\)/);
});

test('mobile shared-finance panel renders the server-authoritative settlement', () => {
  const sharedFinance = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedFinancePanel.js'), 'utf8');
  assert.match(sharedFinance, /summary\?\.settlement/);
  assert.match(sharedFinance, /unallocated_cents/);
  assert.match(sharedFinance, /transfers\.map/);
  assert.match(sharedFinance, /Empfohlene Überweisungen/);
  assert.match(sharedFinance, /members\.length>=2/);
  assert.match(sharedFinance, /splitShares/);
  assert.match(sharedFinance, /members\.map\(member=>\<TextInput/);
  assert.match(sharedFinance, /summaryData\.bookings/);
  assert.doesNotMatch(sharedFinance, /api\.listHouseholdEntries\(householdId\)/);
  assert.match(sharedFinance, /approved_by/);
  assert.match(sharedFinance, /entryKind/);
  assert.match(sharedFinance, /summary\.income_cents/);
  assert.match(sharedFinance, /Crypto\.randomUUID\(\)/);
  assert.doesNotMatch(sharedFinance, /Math\.random\(\)/);
});

test('legacy household overview does not contradict the authoritative settlement panel', () => {
  assert.match(sharedHouseholds, /Erfassung nach Person/);
  assert.match(sharedHouseholds, /Kostenaufteilung und Kostenausgleich/);
  assert.match(sharedHouseholds, /vollständig bestätigte, ausdrücklich aufgeteilte Ausgaben/);
  assert.doesNotMatch(sharedHouseholds, /Eine faire Aufteilung oder ein Ausgleich wird hier noch nicht berechnet/);
});

test('mobile README does not describe the implemented settlement path as missing', () => {
  assert.doesNotMatch(mobileReadme, /Noch keine getrennte Zahlererfassung, keine Ausgleichsberechnung/);
  assert.match(mobileReadme, /bestätigungsgebundene(?:n)? Kostenausgleich/);
  assert.match(mobileReadme, /SharedFinancePanel/);
});

test('pending deletions stay visible until receipt and use scoped projections', () => {
  assert.match(pendingEntryView, /pendingDeleteEntryIds/);
  assert.match(sharedHouseholds, /pendingPersonalDeletes/);
  assert.match(sharedHouseholds, /pendingHouseholdDeletes/);
  assert.match(sharedHouseholds, /Löschung vorgemerkt/);
  assert.match(sharedHouseholds, /Noch nicht bestätigt/);
});

test('mobile overview keeps long euro metrics visible on narrow screens', () => {
  assert.match(monthlyFinanceSummary, /useWindowDimensions/);
  assert.match(monthlyFinanceSummary, /width <= 360/);
  assert.match(monthlyFinanceSummary, /numberOfLines=\{1\} adjustsFontSizeToFit/);
  assert.match(monthlyFinanceSummary, /visibleAccounts/);
});

test('mobile loan detail page exposes the same fail-closed repayment forecast as the home module', () => {
  assert.match(app, /import \{forecastLoanRepayment\} from '\.\/src\/phase4Planning\.mjs'/);
  assert.match(app, /const loanProjection=loan=>/);
  assert.match(app, /Voraussichtlich abbezahlt nach/);
  assert.match(app, /Zinskosten ca\./);
  assert.match(app, /Laufzeit und Zinssatz ergänzen/);
  assert.doesNotMatch(app, /keine automatische Tilgungsberechnung/);
});

test('mobile shell keeps form content above the native keyboard', () => {
  assert.match(app, /KeyboardAvoidingView/);
  assert.match(app, /behavior=\{Platform\.OS==='ios'\?'padding':undefined\}/);
  assert.match(app, /keyboardVerticalOffset=\{Platform\.OS==='ios'\?12:0\}/);
  assert.match(app, /keyboardShouldPersistTaps="handled"/);
  assert.match(app, /function KeyboardSafeScroll\(/);
});

test('mobile shell uses measured safe-area insets on every native platform', () => {
  assert.match(app, /from 'react-native-safe-area-context'/);
  assert.match(app, /SafeAreaProvider/);
  assert.match(app, /useSafeAreaInsets\(\)/);
  assert.match(app, /paddingTop:insets\.top/);
  assert.match(app, /Math\.max\(insets\.bottom,12\)/);
});

test('hero supporting text uses the primary-surface contrast role', () => {
  assert.match(themeProvider, /heroEyebrow: \{ color: p\.onPrimary \}/);
  assert.match(themeProvider, /heroNote: \{ color: p\.onPrimary \}/);
});

test('shared layout roles protect long labels, actions and euro values from clipping', () => {
  assert.match(themeProvider, /buttonText: \{ flexShrink: 1, textAlign: 'center' \}/);
  assert.match(themeProvider, /lineName: \{ flex: 1, minWidth: 0, flexShrink: 1 \}/);
  assert.match(themeProvider, /tileAmount: \{ fontSize: 20, fontWeight: '700', flexShrink: 1, minWidth: 0, textAlign: 'right' \}/);
  assert.match(themeProvider, /summaryAmount: \{ fontSize: 18, fontWeight: '700', flexShrink: 1, minWidth: 0, textAlign: 'right' \}/);
  assert.match(themeProvider, /field: \{ flex: 1, gap: 4, minWidth: 0 \}/);
  assert.match(themeProvider, /warning: \{ backgroundColor: palette\.warningSurface, color: palette\.warning, borderRadius: 12, padding: 12, fontWeight: '600', flexShrink: 1 \}/);
});

test('finance error messages contain valid UTF-8 German text', () => {
  const phase4Planning = fs.readFileSync(path.join(__dirname, '../mobile/src/phase4Planning.mjs'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.doesNotMatch(phase4Planning, /[ÃÂâ]/, 'phase4Planning enthält Mojibake');
  assert.doesNotMatch(database, /[ÃÂâ]/, 'database enthält Mojibake');
  assert.match(phase4Planning, /Jährlicher Zusatzbetrag/);
  assert.match(database, /Einnahmenplan ungültig/);
});

test('mobile shared planning panel exposes versioned shared contributions and budgets', () => {
  const planning = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedPlanningPanel.js'), 'utf8');
  const apiSource = fs.readFileSync(path.join(__dirname, '../mobile/src/householdApi.js'), 'utf8');
  assert.match(planning, /getSharedPlan/);
  assert.match(planning, /expected_version/);
  assert.match(planning, /Gemeinsame Planung speichern/);
  assert.match(planning, /Gemeinsames Budget hinzufügen/);
  assert.match(planning, /planningInputLimit=.*return 12/);
  assert.match(planning, /maxLength=\{maxLength\?\?planningInputLimit/);
  assert.match(apiSource, /getSharedPlan/);
  assert.match(apiSource, /saveSharedPlan/);
});

test('More page contains a short guide, payroll, archive and settings destinations', () => {
  assert.equal((app.match(/<MoreMenuGroup title=/g) || []).length, 7);
  assert.match(app, /accessibilityState=\{\{expanded:open\}\}/);
  assert.match(app, /accessibilityLabel="Kurzanleitung öffnen"/);
  assert.match(app, /title="Organisation"/);
  assert.match(app, /title="Kategorien & Ansicht"/);
  assert.match(app, /title="Buchungen & Auswertungen"/);
  assert.match(app, /title="Budget & Rücklagen"/);
  assert.match(app, /title="Alltag planen"/);
  assert.match(app, /title="Testen & Feedback"/);
  assert.doesNotMatch(app, /title="Haushalt & Dokumente"|title="Finanzen & Buchungen"|title="App & Personalisierung"/);
  assert.match(app, /if\(page==='finances'\)/);
  assert.match(app, /\{page==='planning'&&/);
  const financesHub = app.slice(app.indexOf("if(page==='finances')"), app.indexOf("if(page==='overview')"));
  const planningHub = app.slice(app.indexOf("{page==='planning'&&"), app.indexOf("{page==='shopping'&&"));
  for (const id of ['budgets', 'fixed', 'loans', 'savings']) {
    assert.doesNotMatch(financesHub, new RegExp(`'${id}'`), `${id} must not be listed in Finanzen`);
    assert.match(planningHub, new RegExp(`'${id}'`), `${id} must be listed under Planung`);
  }
  assert.match(app, /const showFinanceContext=currentTab!=='planning'/);
  assert.match(app, /currentTab==='planning'&&<View[^>]*>.*?Bereich:/);
});

test('local and synchronized planning entries remain visibly distinct', () => {
  const app = fs.readFileSync(path.join(__dirname, '../mobile/App.js'), 'utf8');
  assert.match(app, /'jointplan','wallet','Gemeinsamer Plan'/);
  assert.match(app, /<Heading>Lokaler Planungsentwurf<\/Heading>/);
  const sharedPlanning = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedPlanningPanel.js'), 'utf8');
  assert.match(sharedPlanning, /Gemeinsame Planung/);
  assert.match(sharedPlanning, /serverseitig versionsgebunden gespeichert/);
});

test('conflict review uses user-facing summaries instead of raw queue metadata', () => {
  assert.match(sharedHouseholds, /function conflictSummary\(value\)/);
  assert.match(sharedHouseholds, /Lokaler Stand:/);
  assert.match(sharedHouseholds, /Aktueller Serverstand:/);
  assert.doesNotMatch(sharedHouseholds, /JSON\.stringify\(conflictReview/);
  assert.doesNotMatch(sharedHouseholds, /Auftrag: \{conflictReview\.kind\}/);
});

test('shared edit action has a stable native selector', () => {
  assert.match(sharedHouseholds, /<Button testID="shared-action-anderungen-speichern" label="Änderungen speichern"/);
});

test('shared capture forwards income drafts to the authoritative finance panel', () => {
  assert.doesNotMatch(app, /Gemeinsame Einnahmen sind .*noch nicht vorgesehen/);
  assert.match(app, /kind:entryType/);
  const sharedFinance = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedFinancePanel.js'), 'utf8');
  assert.match(sharedFinance, /draft\.kind==='income'/);
  assert.match(sharedHouseholds, /draft=\{draft\}/);
});

test('browser synthetic demo skips native-only document fixture without blocking the household', () => {
  assert.match(app, /if\(Platform\.OS==='web'\)return false/);
  assert.match(app, /const documentFixture=await ensureSyntheticDocumentFixture\(demoId\)/);
  assert.match(app, /documentFixture\?' Ein synthetisches Dokument wurde ebenfalls angelegt\.'/);
  assert.match(app, /Im Browser wird die native Dokumentdatei nicht automatisch angelegt/);
});

test('shopping list exposes local persistence, estimates and explicit deletion', () => {
  const shopping = fs.readFileSync(path.join(__dirname, '../mobile/src/ShoppingPanel.js'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /ShoppingPanel/);
  assert.match(app, /items=\{\[\[\s*'shopping','grid','Einkaufsliste'/);
  assert.match(shopping, /listShoppingItems/);
  assert.match(shopping, /addShoppingItem/);
  assert.match(shopping, /toggleShoppingItem/);
  assert.match(shopping, /Alert\.alert\('Artikel entfernen'/);
  assert.match(database, /CREATE TABLE IF NOT EXISTS shopping_items/);
  assert.match(database, /export async function deleteShoppingItem/);
});

test('vehicle planning exposes scoped cost reserves and explicit deletion', () => {
  const vehicle = fs.readFileSync(path.join(__dirname, '../mobile/src/VehiclePlanningPanel.js'), 'utf8');
  const rules = fs.readFileSync(path.join(__dirname, '../mobile/src/vehicleRules.mjs'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /VehiclePlanningPanel/);
  assert.match(app, /'vehicles','calendar','Fahrzeuge'/);
  assert.match(vehicle, /listVehiclePlans/);
  assert.match(vehicle, /summarizeVehiclePlans/);
  assert.match(vehicle, /Alert\.alert\('Fahrzeugplan entfernen'/);
  assert.match(vehicle, /updateVehiclePlan\(householdId, editingId, \{ \.\.\.values, financeScope, ownerUserKey \}\)/);
  assert.match(vehicle, /deleteVehiclePlan\(householdId, vehicle\.id, financeScope, ownerUserKey\)/);
  assert.match(vehicle, /planningInputLimit\s*=.*12/);
  assert.match(vehicle, /maxLength=\{planningInputLimit\(label\)\}/);
  assert.match(rules, /monthlyReserveCents/);
  assert.match(database, /CREATE TABLE IF NOT EXISTS vehicle_plans/);
  assert.match(database, /export async function updateVehiclePlan\(householdId,id,[\s\S]*financeScope='private',ownerUserKey='local-device'/);
});

test('family planning exposes scoped cost reserves and explicit deletion', () => {
  const family = fs.readFileSync(path.join(__dirname, '../mobile/src/FamilyPlanningPanel.js'), 'utf8');
  const rules = fs.readFileSync(path.join(__dirname, '../mobile/src/familyRules.mjs'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /FamilyPlanningPanel/);
  assert.match(app, /'family','home','Familie','Kosten und Aktivitäten'/);
  assert.match(family, /listFamilyPlans/);
  assert.match(family, /summarizeFamilyPlans/);
  assert.match(family, /Alert\.alert\('Familienplan entfernen'/);
  assert.match(family, /updateFamilyPlan\(householdId, editingId, \{ \.\.\.values, financeScope, ownerUserKey \}\)/);
  assert.match(family, /deleteFamilyPlan\(householdId, member\.id, financeScope, ownerUserKey\)/);
  assert.match(family, /planningInputLimit\s*=.*12/);
  assert.match(family, /maxLength=\{planningInputLimit\(label\)\}/);
  assert.match(rules, /monthlyReserveCents/);
  assert.match(database, /CREATE TABLE IF NOT EXISTS family_plans/);
  assert.match(database, /export async function updateFamilyPlan\(householdId,id,[\s\S]*financeScope='private',ownerUserKey='local-device'/);
});

test('pet planning enforces scope, supports editing and confirms deletion', () => {
  const planning = fs.readFileSync(path.join(__dirname, '../mobile/src/PlanningPanel.js'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  const navigation = fs.readFileSync(path.join(__dirname, '../mobile/src/navigationState.mjs'), 'utf8');
  assert.match(app, /'pets','Haustiere','Kosten für Tiere'/);
  assert.match(app, /resolveNavigation\(next,financeScope\)/);
  assert.match(navigation, /next === 'planning' \|\| next === 'pets'/);
  assert.match(planning, /listPets\(householdId, financeScope, ownerUserKey\)/);
  assert.match(planning, /updatePet/);
  assert.match(planning, /Alert\.alert\('Haustierplan entfernen\?/);
  assert.match(database, /export async function updatePet/);
  assert.match(database, /owner_user_key=\? OR owner_user_key='local-device'/);
});

test('planning scenarios and entries enforce finance scope', () => {
  const planning = fs.readFileSync(path.join(__dirname, '../mobile/src/PlanningPanel.js'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(planning, /<Text style=\{styles\.note\}>Vorschau, keine Buchung\.<\/Text>/);
  assert.doesNotMatch(planning, /Übersichten zuerst: gespeicherte Pläne und Auswertungen bleiben sichtbar/);
  assert.match(planning, /Verfügbar nach Planungen:/);
  assert.match(planning, /const \[planningToolsOpen, setPlanningToolsOpen\] = useState\(false\)/);
  assert.match(planning, /accessibilityLabel=\{planningToolsOpen \? 'Planungsfunktionen schließen' : 'Planungsfunktionen anzeigen'\}/);
  assert.match(planning, /planningToolsOpen && <>[\s\S]*Wiederkehrende Einnahmen/);
  assert.match(planning, /accessibilityLabel=\{planningDetailsOpen \? 'Planungsdetails ausblenden' : 'Planungsdetails anzeigen'\}/);
  assert.match(planning, /planningDetailsOpen && <>[\s\S]*Noch nicht gebuchte Monatsrücklagen:/);
  assert.match(planning, /listFutureScenarios\(householdId, financeScope, ownerUserKey\)/);
  assert.match(planning, /listPlanningEntries\(householdId, financeScope, ownerUserKey\)/);
  assert.match(planning, /financeScope, ownerUserKey \}\)/);
  assert.match(database, /export async function listFutureScenarios\(householdId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function createFutureScenario\(householdId,[\s\S]*financeScope='private',ownerUserKey='local-device'/);
  assert.match(database, /CREATE TABLE IF NOT EXISTS future_scenarios/);
  assert.match(planning, /planningInputLimit\s*=.*12/);
  assert.match(planning, /maxLength=\{planningInputLimit\(label\)\}/);
  assert.match(planning, /maxLength=\{3\}/);
});

test('recurring costs and subscriptions enforce scope and explicit deletion', () => {
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /listRecurringCosts\(household,financeScope,financeOwnerKey\)/);
  assert.match(app, /deleteRecurringCost/);
  assert.match(app, /confirmCostRemoval/);
  assert.match(database, /export async function deleteRecurringCost/);
  assert.match(database, /export async function updateRecurringCost/);
  assert.match(database, /r\.owner_user_key=\? OR r\.owner_user_key='local-device'/);
});

test('accounts and loans enforce scope across CRUD and balance mutations', () => {
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /listFinancialAccounts\(household,financeScope,financeOwnerKey\)/);
  assert.match(app, /deleteFinancialAccount\(household,account\.id,financeScope,financeOwnerKey\)/);
  assert.match(app, /confirmAccountRemoval/);
  assert.match(app, /listLoans\(household,financeScope,financeOwnerKey\)/);
  assert.match(app, /deleteLoan\(household,loan\.id,financeScope,financeOwnerKey\)/);
  assert.match(app, /financeScope,ownerUserKey:financeOwnerKey/);
  assert.match(app, /transferBetweenAccounts\(household,Number\(transferFrom\),Number\(transferTo\),cents,date\(\),transferNote,key,financeScope,financeOwnerKey\)/);
  assert.match(database, /export async function listFinancialAccounts\(householdId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function updateFinancialAccount/);
  assert.match(database, /export async function deleteFinancialAccount\(householdId,id,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /Konto hat verknüpfte Buchungen/);
  assert.match(database, /Konto hat Umbuchungen/);
  assert.match(database, /Konto hat Kontostandskorrekturen/);
  assert.match(database, /export async function listLoans\(householdId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function deleteLoan\(householdId,id,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function saveAccountLinkedBooking/);
  assert.match(database, /export async function transferBetweenAccounts/);
  assert.match(database, /function scopedAccountWhere/);
});

test('savings goals enforce scope for goals, deposits and reversals', () => {
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /listSavingsGoals\(household,financeScope,financeOwnerKey\)/);
  assert.match(app, /createSavingsGoalWithTargetDate\(household,savingsName,[\s\S]*financeScope,financeOwnerKey\)/);
  assert.match(app, /updateSavingsGoal\(household,editingSavingsGoal,[\s\S]*financeScope,financeOwnerKey\)/);
  assert.match(app, /deleteSavingsGoal\(household,goal\.id,financeScope,financeOwnerKey\)/);
  assert.match(app, /addSavingsDeposit\(household,savingsSelected,cents,today,savingsTransferRef\.current\.key,financeScope,financeOwnerKey\)/);
  assert.match(app, /reverseSavingsDeposit\(household,item\.id,financeScope,financeOwnerKey\)/);
  assert.match(database, /export async function listSavingsGoals\(householdId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function updateSavingsGoal\(householdId,goalId,name,targetCents,openingCents,monthlyPlanCents,targetDate=null,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function deleteSavingsGoal\(householdId,goalId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /Sparziel enthält noch Einzahlungen/);
  assert.match(database, /export async function addSavingsDeposit\(householdId,goalId,amountCents,bookedOn,operationKey=null,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function reverseSavingsDeposit\(householdId,depositId,financeScope='private',ownerUserKey='local-device'\)/);
});

test('categories expose explicit fail-closed deletion', () => {
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /deleteCategory\(category\.id\)/);
  assert.match(app, /confirmCategoryRemoval/);
  assert.match(app, /CategorySortArchive/);
  assert.match(app, /changeCategoryArchive/);
  assert.match(app, /shiftCategory/);
  assert.match(database, /export async function deleteCategory\(id\)/);
  assert.match(database, /export async function setCategoryArchived\(id,archived\)/);
  assert.match(database, /export async function moveCategory\(id,direction\)/);
  assert.match(database, /Kategorie hat Unterkategorien/);
  assert.match(database, /Kategorie ist Buchungen zugeordnet/);
  assert.match(database, /Kategorie wird in Budgets verwendet/);
  assert.match(database, /Kategorie wird in Kostenplänen verwendet/);
});

test('bookings, budgets and documents persist and enforce finance scope', () => {
  const database = fs.readFileSync(path.join(__dirname, '../mobile/src/database.js'), 'utf8');
  assert.match(app, /saveIncome\(\{householdId:household,amountCents:cents,date:entryDate,description,operationKey,financeScope,ownerUserKey:financeOwnerKey\}\)/);
  assert.match(app, /saveExpense\(\{\.\.\.payload,operationKey,financeScope,ownerUserKey:financeOwnerKey\}\)/);
  assert.match(app, /upsertBudget\(\{householdId:household,categoryId:budgetCategory,period,amountCents:cents,financeScope,ownerUserKey:financeOwnerKey\}\)/);
  assert.match(app, /deleteBudget\(household,budget\.id,financeScope,financeOwnerKey\)/);
  assert.match(app, /listLocalDocuments\(household,financeScope,financeOwnerKey\)/);
  assert.match(database, /export async function saveIncome\(\{householdId,amountCents,date,description,operationKey=null,financeScope='private',ownerUserKey='local-device'\}\)/);
  assert.match(database, /export async function saveExpense\(\{householdId,merchantId,amountCents,date,description,allocations,operationKey=null,financeScope='private',ownerUserKey='local-device'\}\)/);
  assert.match(database, /export async function getPeriodReport\(householdId,period,customStart=null,customEnd=null,scope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function getExpenseComparison\(householdId,start,end,comparisonMode='equal',scope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function upsertBudget\(\{householdId,categoryId,period,amountCents,financeScope='private',ownerUserKey='local-device'\}\)/);
  assert.match(database, /export async function deleteBudget\(householdId,budgetId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /export async function listLocalDocuments\(householdId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /INSERT INTO entries\(household_id,kind,merchant_id,amount_cents,booked_on,description,finance_scope,owner_user_key\)/);
  assert.match(database, /export async function voidAccountLinkedBooking\(householdId,entryId,financeScope='private',ownerUserKey='local-device'\)/);
  assert.match(database, /finance_scope TEXT NOT NULL DEFAULT 'private'/);
});

test('start and finance expose one primary place for each function', () => {
  assert.match(app, /\['capture','Erfassen'/);
  assert.doesNotMatch(homeOverview, /onNavigate\('entry'\)|accessibilityLabel="Buchung erfassen"/);
  assert.equal((app.match(/Beispielhaushalt öffnen/g) || []).length, 1);
  assert.doesNotMatch(app, /\{page==='overview'&&<>/);
  assert.match(app, /Haushalt verwalten/);
  assert.doesNotMatch(app, /Gemeinsamer Haushalt<\/Text><Text style=\{styles\.note\}>Gemeinsame Buchungen und Mitglieder/);
});

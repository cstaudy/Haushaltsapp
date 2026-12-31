'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const mobilePackage = JSON.parse(read('mobile/package.json'));
const appConfig = JSON.parse(read('mobile/app.json'));

test('native document and speech adapters are declared for the supported Expo build', () => {
  assert.equal(mobilePackage.dependencies['@react-native-ml-kit/text-recognition'], '2.0.0');
  assert.equal(mobilePackage.dependencies['expo-speech-recognition'], '58.0.1');
  assert.equal(mobilePackage.dependencies['@react-native-voice/voice'], undefined);
  assert.ok(appConfig.expo.plugins.includes('expo-speech-recognition'));
});

test('speech input is local-only and confirmation-gated', () => {
  const source = read('mobile/src/VoiceBookingPanelNative.js');
  const wrapper = read('mobile/src/VoiceBookingPanel.js');
  assert.match(source, /requiresOnDeviceRecognition:\s*true/);
  assert.match(source, /prepareConfirmedVoiceBooking/);
  assert.match(source, /Vorschlag prüfen und übernehmen/);
  assert.match(source, /Alert\.alert\('Buchungsvorschlag übernehmen\?/);
  assert.match(wrapper, /isExpoGoRuntime\(Constants\.appOwnership\)/);
  assert.match(wrapper, /import\('\.\/VoiceBookingPanelNative'\)/);
  assert.match(wrapper, /Expo Go enthält das benötigte Spracherkennungsmodul nicht/);
});

test('receipt OCR is native, local-only, and confirmation-gated by the app flow', () => {
  const adapter = read('mobile/src/receiptNativeOcr.mjs');
  const app = read('mobile/App.js');
  assert.match(adapter, /@react-native-ml-kit\/text-recognition/);
  assert.match(adapter, /isExpoGoRuntime\(Constants\.appOwnership\)/);
  assert.match(adapter, /prepareReceiptOcrDraft/);
  assert.doesNotMatch(adapter, /fetch\s*\(/);
  assert.match(app, /applyReceiptOcr/);
  assert.match(app, /Erkannte Angaben prüfen/);
  assert.match(app, /addLocalDocumentWithMetadata/);
  assert.match(app, /sha256File/);
  assert.match(app, /setEntryDate\(draft\.bookedOn\)/);
  assert.doesNotMatch(app, /else\{[\s\S]{0,400}setDocumentDate\(draft\.bookedOn\)/);
  assert.match(app, /ocrBusy/);
  assert.match(app, /quality:1/);
  assert.match(app, /recognizeBrowserReceipt/);
  assert.match(app, /setOcrDraft\(draft\)/);
  assert.match(app, /ReceiptOcrReview/);
  assert.match(app, /await applyReceiptOcr\(next,\{forDocument:true\}\)/);
  assert.match(app, /applyOcrMerchantSuggestion\(draft\.merchant\)/);
  assert.match(app, /findExistingMerchantByName\(name,country\)/);
  assert.match(app, /getMerchantCategorySuggestion\(household,match\.id,financeScope,financeOwnerKey\)/);
  assert.match(app, /Kategorie vorgeschlagen anhand früher bestätigter Buchungen/);
  assert.match(app, /ocrSuggestionRequestRef/);
  const database = read('mobile/src/database.js');
  assert.match(database, /export async function findExistingMerchantByName/);
  assert.match(database, /SELECT id,name,country FROM merchants WHERE country=\? ORDER BY id/);
  assert.match(database, /resolveMerchantNameMatch\(name,candidates\)/);
  const browserAdapter = read('mobile/src/receiptBrowserOcr.mjs');
  assert.match(browserAdapter, /workerPath: new URL\('worker\.min\.js'/);
  assert.match(browserAdapter, /corePath: new URL\('core\/tesseract-core-lstm\.wasm\.js'/);
  assert.match(browserAdapter, /langPath: new URL\('lang\/4\.0\.0_best_int'/);
  assert.doesNotMatch(browserAdapter, /https?:\/\//);
});

test('receipt workflow separates archive, explicit booking and journal access', () => {
  const app = read('mobile/App.js');
  const db = read('mobile/src/database.js');
  assert.match(app, /Als Ausgabe speichern/);
  assert.match(app, /Nur archivieren/);
  assert.match(app, /openJournalReceipt/);
  assert.match(app, /await refresh\(\)/);
  assert.match(db, /scopedDocumentWhere/);
  assert.match(db, /Beleg ist bereits einer Ausgabe zugeordnet/);
  assert.match(db, /receipt_relative_path/);
  assert.match(db, /finance_scope=e\.finance_scope/);
});

test('document imports verify file signatures before local copy', () => {
  const signature = read('mobile/src/documentSignature.mjs');
  const app = read('mobile/App.js');
  assert.match(signature, /application\/pdf/);
  assert.match(signature, /image\/jpeg/);
  assert.match(signature, /image\/png/);
  assert.match(signature, /assertDocumentSignature/);
  assert.match(app, /assertDocumentSignature\(new Uint8Array\(await source\.file\.slice\(0,16\)\.arrayBuffer\(\)\),mime\)/);
  assert.match(app, /assertDocumentSignature\(Uint8Array\.from\(binary/);
  assert.match(app, /const blob=new Blob\(\[await source\.file\.arrayBuffer\(\)\],\{type:mime\|\|source\.file\.type\|\|'application\/octet-stream'\}\)/);
  assert.match(app, /const uri=await putWebDocument\(filename,blob\)/);
  assert.match(app, /sha256:await sha256Blob\(await getWebDocument\(webFileName\(uri\)\)\)/);
  assert.match(app, /sha256:await sha256File\(FileSystem,destination\)/);
});

test('opening a local document verifies its stored hash before display', () => {
  const hash = read('mobile/src/documentHash.mjs');
  const app = read('mobile/App.js');
  assert.match(hash, /export function assertSha256/);
  assert.match(app, /async function verifyLocalDocument\(item\)/);
  assert.match(app, /if\(item\.sha256\)assertSha256\(item\.sha256,actualHash\)/);
  assert.match(app, /sha256:actualHash/);
});

test('document metadata persists OCR state without exposing file bytes or secrets', () => {
  const db = read('mobile/src/database.js');
  assert.match(db, /ocr_status/);
  assert.match(db, /document_date/);
  assert.match(db, /sha256/);
  assert.match(db, /updateLocalDocumentMetadata/);
  assert.match(read('mobile/App.js'), /sha256:stored\.sha256/);
});

test('two-user emulator login is explicitly test-flagged and creates no app credential path', () => {
  const server = read('backend/server.js');
  const shared = read('mobile/src/SharedHouseholds.js');
  const app = read('mobile/App.js');
  assert.match(server, /MOBILE_TWO_USER_UI_TEST/);
  assert.match(server, /searchParams\.get\('user'\)/);
  assert.match(shared, /Synthetisch als Testperson 1 anmelden/);
  assert.match(shared, /Synthetisch als Testperson 2 anmelden/);
  assert.match(app, /EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST/);
  assert.doesNotMatch(app, /password.*test\/login/i);
});

test('shared account refresh does not race the pending-write reconciliation lock', () => {
  const shared = read('mobile/src/SharedHouseholds.js');
  assert.match(shared, /async function reload\(\{reconcilePendingWrites=true\}=\{\}\)/);
  assert.match(shared, /if\(userId&&reconcilePendingWrites\)await reconcilePending/);
  assert.match(shared, /reload\(\{reconcilePendingWrites:false\}\)/);
});

test('shared account save uses one guarded async operation', () => {
  const accounts = read('mobile/src/SharedAccountsPanel.js');
  assert.match(accounts, /async function save\(\)/);
  assert.match(accounts, /onPress=\{\(\)=>perform\(save\)\}/);
  assert.doesNotMatch(accounts, /return perform\(async\(\)=>\{/);
});

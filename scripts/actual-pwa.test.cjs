'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const mobile = path.join(root, 'mobile');
const web = path.join(mobile, 'web');
const dist = path.join(mobile, 'dist');
const read = file => fs.readFileSync(file, 'utf8');

const manifest = JSON.parse(read(path.join(web, 'manifest.webmanifest')));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.orientation, 'portrait');
assert.equal(manifest.lang, 'de-AT');
assert.ok(manifest.icons.some(icon => icon.src.endsWith('apple-touch-icon.png')));
for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(web, icon.src.replace(/^\.\//, ''))), `PWA icon missing: ${icon.src}`);

const sourceWorker = read(path.join(web, 'service-worker.js'));
const worker = read(path.join(dist, 'service-worker.js'));
new vm.Script(sourceWorker, { filename: 'mobile/web/service-worker.js' });
new vm.Script(worker, { filename: 'mobile/web/service-worker.js' });
assert.match(worker, /request\.method !== 'GET'/);
assert.match(worker, /request\.mode === 'navigate'/);
assert.match(worker, /haushaltsplaner-pwa-[0-9a-f]{16}/);
assert.match(worker, /const ASSET_ALLOWLIST = new Set\(\[/);
assert.match(worker, /filter\(asset => !asset\.startsWith\('ocr\/'\)\)/);
assert.match(worker, /key\.startsWith\('haushaltsplaner-pwa-'/);
assert.doesNotMatch(worker, /__PWA_/);
assert.match(read(path.join(dist, 'pwa-bootstrap.js')), /__HAUSHALTSAPP_SQLITE_WASM_URL__\s*=\s*new URL\(['"]\.\/assets\/node_modules\/expo-sqlite\/web\/wa-sqlite\/[^'"]+\.wasm['"], window\.location\.href\)\.href/);
assert.match(read(path.join(root, 'mobile', 'src', 'database.js')), /__HAUSHALTSAPP_SQLITE_WASM_URL__/);
assert.match(read(path.join(root, 'scripts', 'start-pwa-test-host.cjs')), /function walkFiles\(directory, prefix = ''\)/);
assert.match(read(path.join(root, 'scripts', 'start-pwa-test-host.cjs')), /walkFiles\(absolute\)/);
assert.match(sourceWorker, /__PWA_BUILD_VERSION__/);
assert.match(sourceWorker, /__PWA_ASSET_ALLOWLIST__/);
assert.doesNotMatch(worker, /fetch\([^)]*backup|authorization|session/i);

const bootstrap = read(path.join(web, 'pwa-bootstrap.js'));
new vm.Script(bootstrap, { filename: 'mobile/web/pwa-bootstrap.js' });
assert.match(bootstrap, /serviceWorker\.register\('\.\/service-worker\.js'/);
assert.match(bootstrap, /updateViaCache:\s*['"]none['"]/);
assert.match(bootstrap, /navigator\.storage\.persist/);

const index = read(path.join(dist, 'index.html'));
for (const expected of ['manifest.webmanifest', 'apple-touch-icon.png', 'apple-mobile-web-app-capable', 'viewport-fit=cover', 'pwa-bootstrap.js', 'safe-area-inset-bottom']) assert.match(index, new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
for (const required of ['manifest.webmanifest', 'service-worker.js', 'pwa-bootstrap.js', 'icon.svg', 'apple-touch-icon.png']) assert.ok(fs.existsSync(path.join(dist, required)), `Exported PWA file missing: ${required}`);
for (const required of ['ocr/worker.min.js', 'ocr/core/tesseract-core-lstm.wasm.js', 'ocr/core/tesseract-core-lstm.wasm', 'ocr/lang/4.0.0_best_int/deu.traineddata.gz']) assert.ok(fs.existsSync(path.join(dist, required)), `Local OCR asset missing: ${required}`);
assert.ok(fs.existsSync(path.join(dist, 'assets', 'pdf.worker.mjs')), 'Same-origin PDF.js worker missing from PWA export');

const store = read(path.join(mobile, 'src', 'webDocumentStore.mjs'));
assert.match(store, /indexedDB\.open/);
assert.match(store, /onversionchange/);
assert.match(store, /onblocked/);
assert.match(store, /readwrite/);
assert.match(store, /tx\.oncomplete/);
assert.doesNotMatch(store, /localStorage|sessionStorage|SecureStore/);

const app = read(path.join(mobile, 'App.js'));
assert.match(app, /Platform\.OS==='web'/);
assert.match(app, /pickWebFile/);
assert.match(app, /putWebDocument/);
assert.match(app, /recognizeBrowserReceipt/);
assert.match(app, /extractBrowserReceiptPdf/);
assert.match(app, /supportsReceiptOcr\(next\.mimeType\)/);
assert.match(app, /await applyReceiptOcr\(next,\{forDocument:true\}\)/);
assert.match(app, /ReceiptOcrReview/);
const browserOcr = read(path.join(mobile, 'src', 'receiptBrowserOcr.mjs'));
assert.match(browserOcr, /workerBlobURL: false/);
assert.match(browserOcr, /corePath: new URL\('core\/tesseract-core-lstm\.wasm\.js'/);
assert.doesNotMatch(browserOcr, /https?:\/\//);
const pdfReader = read(path.join(mobile, 'src', 'receiptPdfText.web.js'));
assert.match(pdfReader, /pdfjs-dist\/legacy\/build\/pdf\.mjs/);
assert.match(pdfReader, /MAX_PDF_BYTES/);
assert.match(pdfReader, /MAX_PDF_PAGES/);
assert.match(pdfReader, /kein maschinenlesbarer Text|keinen maschinenlesbaren Text|gescannt/i);
assert.doesNotMatch(pdfReader, /https?:\/\//);

const config = JSON.parse(read(path.join(mobile, 'app.json'))).expo;
assert.equal(config.ios.bundleIdentifier, 'app.haushalt.planer.iphone.test');
assert.equal(config.ios.buildNumber, '1');
for (const key of ['NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSMicrophoneUsageDescription']) assert.ok(config.ios.infoPlist[key]);

console.log('Actual Expo PWA packaging, Safari-safe shell, web document store and iOS config checks passed.');

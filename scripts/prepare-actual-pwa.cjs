'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const web = path.join(root, 'mobile', 'web');
if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Zuerst `npx expo export --platform web` ausführen.');

const fixedAssets = ['index.html', 'manifest.webmanifest', 'pwa-bootstrap.js', 'icon.svg', 'apple-touch-icon.png', 'metadata.json'];
const ocrAssets = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'ocr/worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'ocr/core/tesseract-core-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm', 'ocr/core/tesseract-core-lstm.wasm'],
  ['node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz', 'ocr/lang/4.0.0_best_int/deu.traineddata.gz'],
];
for (const [source, target] of ocrAssets) {
  const sourcePath = path.join(root, 'mobile', source);
  if (!fs.existsSync(sourcePath)) throw new Error(`Lokale OCR-Ressource fehlt: ${source}`);
  const targetPath = path.join(dist, target);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.copyFileSync(sourcePath, targetPath);
}
const pdfWorkerSource = path.join(root, 'mobile', 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
const pdfWorkerTarget = path.join(dist, 'assets', 'pdf.worker.mjs');
if (!fs.existsSync(pdfWorkerSource)) throw new Error('Lokaler PDF.js-Worker fehlt.');
fs.mkdirSync(path.dirname(pdfWorkerTarget), { recursive: true });
fs.copyFileSync(pdfWorkerSource, pdfWorkerTarget);
const sqlJsWasmSource = path.join(root, 'mobile', 'node_modules', 'sql.js', 'dist', 'sql-wasm-browser.wasm');
const sqlJsWasmTarget = path.join(dist, 'assets', 'sqljs', 'sql-wasm-browser.wasm');
if (!fs.existsSync(sqlJsWasmSource)) throw new Error('Lokales SQLite-Fallback-WASM fehlt.');
fs.mkdirSync(path.dirname(sqlJsWasmTarget), { recursive: true });
fs.copyFileSync(sqlJsWasmSource, sqlJsWasmTarget);
const walk = (directory, prefix = '') => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const relative = path.posix.join(prefix, entry.name);
  return entry.isDirectory() ? walk(path.join(directory, entry.name), relative) : [relative];
});
const exportedAssets = walk(dist).filter(file => file.startsWith('_expo/static/js/web/') || file.startsWith('assets/'));
const allowlist = [...new Set([...fixedAssets, ...exportedAssets, ...ocrAssets.map(([, target]) => target)])].sort();
const wasmAsset = allowlist.find(file => file.startsWith('assets/node_modules/expo-sqlite/web/wa-sqlite/') && file.endsWith('.wasm'));
if (!wasmAsset) throw new Error('Expo-SQLite-WASM-Datei fehlt im Webexport.');
const buildVersion = crypto.createHash('sha256').update(allowlist.join('\n')).update(readFile(path.join(dist, 'index.html'))).digest('hex').slice(0, 16);
for (const file of ['manifest.webmanifest', 'icon.svg', 'apple-touch-icon.png']) fs.copyFileSync(path.join(web, file), path.join(dist, file));
const bootstrap = fs.readFileSync(path.join(web, 'pwa-bootstrap.js'), 'utf8').replace('__PWA_SQLITE_WASM_URL__', `./${wasmAsset}`);
fs.writeFileSync(path.join(dist, 'pwa-bootstrap.js'), bootstrap, 'utf8');
const sourceWorker = fs.readFileSync(path.join(web, 'service-worker.js'), 'utf8');
fs.writeFileSync(path.join(dist, 'service-worker.js'), sourceWorker.replace('__PWA_BUILD_VERSION__', buildVersion).replace('__PWA_ASSET_ALLOWLIST__', JSON.stringify(allowlist)), 'utf8');

const indexPath = path.join(dist, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace('<html lang="en">', '<html lang="de-AT">');
html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />');
const marker = '<!-- Haushaltsplaner PWA shell -->';
if (!html.includes(marker)) {
  html = html.replace('</head>', `  ${marker}\n  <link rel="manifest" href="./manifest.webmanifest" />\n  <link rel="icon" href="./icon.svg" type="image/svg+xml" />\n  <link rel="apple-touch-icon" href="./apple-touch-icon.png" />\n  <meta name="theme-color" content="#0b6e69" />\n  <meta name="apple-mobile-web-app-capable" content="yes" />\n  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n  <meta name="apple-mobile-web-app-title" content="Haushalt" />\n  <style id="haushaltsplaner-pwa-safe-area">html,body,#root{min-height:100%;}body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);}</style>\n  <script src="./pwa-bootstrap.js" defer></script>\n</head>`);
}
fs.writeFileSync(indexPath, html, 'utf8');
console.log(`Prepared actual Expo web export as PWA: ${dist}`);
console.log(`PWA build version: ${buildVersion}; allowlisted assets: ${allowlist.length}`);

function readFile(file) { return fs.readFileSync(file); }

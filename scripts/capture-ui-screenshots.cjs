'use strict';

// Captures the existing public-demo UI with synthetic browser-local data. The
// script never opens an existing browser profile and never contacts a backend.
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { URL } = require('node:url');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs', 'ui-screenshots');

function findEdge() {
  return [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']
    .filter(Boolean).find(file => fs.existsSync(file));
}

function safeFile(base, relative) {
  const rootPath = path.resolve(base);
  const file = path.resolve(rootPath, relative);
  return file === rootPath || file.startsWith(rootPath + path.sep) ? file : null;
}

function startServer() {
  const server = http.createServer((request, response) => {
    try {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      const file = safeFile(path.join(root, 'public-demo'), url.pathname.slice(1) || 'index.html');
      if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        response.writeHead(404); response.end('not found'); return;
      }
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };
      response.writeHead(200, { 'cache-control': 'no-store', 'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'x-content-type-options': 'nosniff' });
      fs.createReadStream(file).pipe(response);
    } catch { response.writeHead(400); response.end('bad request'); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}

async function clearState(page) {
  await page.evaluate(async () => {
    localStorage.clear();
    if (typeof indexedDB?.databases === 'function') for (const item of await indexedDB.databases()) if (item.name) indexedDB.deleteDatabase(item.name);
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
}

async function seed(page) {
  await page.locator('[data-tab="more"]').click();
  await page.locator('[data-section="accounts"]').click();
  for (const item of [
    { bank: 'Synthetikbank', label: 'Girokonto Demo', amount: '2450,00', owner: 'Person A' },
    { bank: 'Synthetikbank', label: 'Rücklagen Demo', amount: '800,00', owner: 'Gemeinsam' },
  ]) {
    await page.locator('[data-action="new"]').click();
    const form = page.locator('#edit-form');
    await form.locator('input[name="bank"]').fill(item.bank);
    await form.locator('input[name="label"]').fill(item.label);
    await form.locator('input[name="amount"]').fill(item.amount);
    await form.locator('select[name="owner"]').selectOption(item.owner);
    await form.locator('button[type="submit"]').click();
  }

  await page.locator('[data-tab="entries"]').click();
  for (const item of [
    { label: 'Synthetisches Gehalt', amount: '2450,00', category: 'Gehalt', kind: 'income', scope: 'private' },
    { label: 'Synthetischer Einkauf', amount: '86,40', category: 'Lebensmittel', kind: 'expense', scope: 'private' },
    { label: 'Synthetische Haushaltsausgabe', amount: '120,00', category: 'Wohnen', kind: 'expense', scope: 'shared' },
  ]) {
    await page.locator('[data-action="quick-entry"]').click();
    const form = page.locator('#edit-form');
    await form.locator('input[name="label"]').fill(item.label);
    await form.locator('input[name="amount"]').fill(item.amount);
    await form.locator('select[name="kind"]').selectOption(item.kind);
    await form.locator('select[name="category"]').selectOption({ index: 0 });
    await form.locator('select[name="scope"]').selectOption(item.scope);
    await form.locator('input[name="date"]').fill('2026-11-29');
    await form.locator('button[type="submit"]').click();
  }

  await page.locator('[data-tab="more"]').click();
  await page.locator('[data-section="fixed"]').click();
  for (const item of [
    { label: 'Synthetisches Abo', amount: '14,90', category: 'Abonnements', frequency: 'monthly', due: '5' },
    { label: 'Synthetische Jahresrate', amount: '120,00', category: 'Kredite & Raten', frequency: 'yearly', due: '15', start: '2026-11' },
  ]) {
    await page.locator('[data-action="new"]').click();
    const form = page.locator('#edit-form');
    await form.locator('input[name="label"]').fill(item.label);
    await form.locator('input[name="amount"]').fill(item.amount);
    await form.locator('select[name="category"]').selectOption({ label: item.category });
    await form.locator('select[name="paymentFrequency"]').selectOption(item.frequency);
    await form.locator('input[name="dueDay"]').fill(item.due);
    if (item.start) await form.locator('input[name="startMonth"]').fill(item.start);
    await form.locator('button[type="submit"]').click();
  }

  await page.locator('[data-tab="more"]').click();
  await page.locator('[data-section="categories"]').click();
  await page.locator('input.variable-budget').first().fill('350,00');
  await page.locator('input.variable-budget').first().dispatchEvent('change');

  await page.locator('[data-tab="home"]').click();
  const goal = page.locator('#savings-goal-form');
  await goal.locator('input[name="label"]').fill('Synthetisches Sparziel');
  await goal.locator('input[name="target"]').fill('1200,00');
  await goal.locator('input[name="saved"]').fill('320,00');
  await goal.locator('input[name="deadline"]').fill('2027-06');
  await goal.locator('button[type="submit"]').click();
}

async function capture(page, name, label) {
  const file = path.join(output, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  return { name, label, file: path.relative(root, file).replace(/\\/g, '/') };
}

async function captureBrowserScreens(page, base, viewportLabel) {
  await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
  await clearState(page);
  await seed(page);
  const suffix = viewportLabel;
  const shots = [];
  await page.locator('[data-tab="home"]').click(); shots.push(await capture(page, `browser-home-${suffix}`, 'Startseite · synthetische Konten, Buchungen und Sparziel'));
  await page.locator('[data-tab="entries"]').click(); shots.push(await capture(page, `browser-finances-${suffix}`, 'Finanzen · Plan/Ist, Einnahmen, Ausgaben und Buchungen'));
  await page.locator('[data-action="quick-entry"]').click(); shots.push(await capture(page, `browser-booking-form-${suffix}`, 'Buchungserfassung · Bestätigung vor Speicherung')); await page.locator('[data-action="cancel"]').click();
  await page.locator('[data-tab="shared"]').click(); shots.push(await capture(page, `browser-shared-${suffix}`, 'Gemeinsamer Haushalt · synthetischer Vorschaufluss'));
  await page.locator('[data-tab="more"]').click(); await page.locator('[data-section="accounts"]').click(); shots.push(await capture(page, `browser-accounts-${suffix}`, 'Konten · private und gemeinsame Planungsstände'));
  await page.locator('[data-tab="more"]').click(); await page.locator('[data-section="fixed"]').click(); shots.push(await capture(page, `browser-fixed-subscriptions-loans-${suffix}`, 'Fixkosten, Abonnements und Kredite'));
  await page.locator('[data-tab="more"]').click(); await page.locator('[data-section="categories"]').click(); shots.push(await capture(page, `browser-budgets-${suffix}`, 'Budgets und Kategorien'));
  await page.locator('[data-tab="more"]').click(); await page.locator('[data-section="identity"]').click(); shots.push(await capture(page, `browser-profile-settings-${suffix}`, 'Profil und Einstellungen'));
  await page.locator('[data-tab="more"]').click(); await page.locator('[data-tab="receipts"]').click(); shots.push(await capture(page, `browser-documents-${suffix}`, 'Belege, Dokumente, Suche und Prüfübersicht'));
  await page.locator('[data-action="scan"]').click(); await page.locator('[data-action="sample-receipt"]').click(); shots.push(await capture(page, `browser-ocr-confirmation-${suffix}`, 'OCR-/Belegvorschlag mit ausdrücklicher Prüfung'));
  return shots;
}

async function main() {
  const edge = findEdge();
  if (!edge) throw new Error('Microsoft Edge wurde nicht gefunden');
  const { chromium } = require('./playwright-loader.cjs');
  fs.mkdirSync(output, { recursive: true });
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-screenshot-edge-'));
  const context = await chromium.launchPersistentContext(profile, { executablePath: edge, headless: true, locale: 'de-DE', colorScheme: 'light', serviceWorkers: 'block' });
  const shots = [];
  try {
    for (const viewport of [{ label: 'desktop-light', width: 1440, height: 1000 }, { label: 'smartphone-light', width: 390, height: 844 }]) {
      const page = await context.newPage({ viewport });
      shots.push(...await captureBrowserScreens(page, `http://127.0.0.1:${port}`, viewport.label));
      await page.close();
    }
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
  const androidLabels = new Map([
    ['android-overview-smartphone.png', 'Android · Startseite · synthetische Finanzübersicht'],
    ['android-accounts-smartphone.png', 'Android · Konten · synthetische Kontenübersicht'],
    ['android-analysis-smartphone.png', 'Android · Analyse · synthetische Ausgabenübersicht'],
    ['android-fixed-smartphone.png', 'Android · Fixkosten · synthetische Planung'],
    ['android-more-smartphone.png', 'Android · Mehr · weitere Funktionen'],
    ['android-planning-smartphone.png', 'Android · Planung & Rechner · synthetischer Ist/Plan-Nachweis'],
    ['android-shared-household-smartphone.png', 'Android · Gemeinsamer Haushalt · Einladung und Cloud-Testansicht'],
  ]);
  for (const fileName of [...androidLabels.keys()].sort()) {
    const android = [fileName, androidLabels.get(fileName)];
    const androidPath = path.join(output, android[0]);
    if (fs.existsSync(androidPath)) shots.push({ name: path.basename(android[0], '.png'), label: android[1], file: path.relative(root, androidPath).replace(/\\/g, '/') });
  }
  const manifest = { generatedAt: new Date().toISOString(), source: 'public-demo/index.html', fixture: 'synthetic-ui-v2', commit: process.env.GIT_COMMIT || 'local-working-tree', darkMode: 'NOT_AVAILABLE: public-demo has no dark-mode implementation or toggle', ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows', screenshots: shots };
  fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const gallery = `<!doctype html><html lang="de"><meta charset="utf-8"><title>Haushaltsapp · UI-Screenshot-Galerie</title><style>body{font-family:system-ui,sans-serif;margin:0;padding:24px;background:#f4f7f7;color:#17343a}main{max-width:1200px;margin:auto}h1{margin-top:0}.note{background:#fff3cf;padding:14px;border-radius:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}figure{background:white;padding:12px;border-radius:14px;box-shadow:0 3px 14px #17343a18;margin:0}img{display:block;width:100%;height:auto;border:1px solid #d8e1e2;border-radius:10px}figcaption{padding-top:10px;font-weight:650}small{display:block;color:#647a7d;font-weight:400;margin-top:5px;word-break:break-word}</style><main><h1>Haushaltsapp · reale UI-Screenshots</h1><p class="note">Nur die bestehende Browser-Testoberfläche mit synthetischen Daten. Desktop und Smartphone wurden in einer isolierten Edge-Testinstanz aufgenommen. Ein Dunkelmodus ist im aktuellen Produktstand nicht vorhanden; iOS-Hardwareausführung bleibt unter Windows NOT_RUN.</p><section class="grid">${shots.map(shot => `<figure><img src="${path.basename(shot.file)}" alt="${shot.label}"><figcaption>${shot.label}<small>${shot.file}</small></figcaption></figure>`).join('')}</section></main></html>`;
  fs.writeFileSync(path.join(output, 'index.html'), gallery, 'utf8');
  console.log(`PASS ui-screenshots: ${shots.length} Aufnahmen erstellt (Browser und vorhandene Android-Nachweise)`);
}

main().catch(error => { console.error(`FAIL ui-screenshots: ${error.message}`); process.exitCode = 1; });

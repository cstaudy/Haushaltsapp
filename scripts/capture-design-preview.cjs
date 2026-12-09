'use strict';

// Local-only capture of the isolated design comparison. It uses a temporary
// Edge profile, loopback HTTP and embedded synthetic data only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { URL } = require('node:url');

const root = path.resolve(__dirname, '..');
const previewRoot = path.join(root, 'docs', 'design-preview');
const outputRoot = path.join(previewRoot, 'screenshots');

function safeFile(relative) {
  const base = path.resolve(previewRoot);
  const candidate = path.resolve(base, relative);
  return candidate === base || candidate.startsWith(base + path.sep) ? candidate : null;
}

function startServer() {
  const server = http.createServer((request, response) => {
    try {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      const relative = decodeURIComponent(url.pathname.slice(1) || 'index.html');
      const file = safeFile(relative);
      if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end('not found'); return; }
      const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
      response.writeHead(200, { 'cache-control': 'no-store', 'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'x-content-type-options': 'nosniff' });
      fs.createReadStream(file).pipe(response);
    } catch { response.writeHead(400); response.end('bad request'); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}

function findEdge() {
  return [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']
    .filter(Boolean).find(file => fs.existsSync(file));
}

async function inspectResponsiveState(page, viewport) {
  const result = await page.evaluate(() => {
    const visible = element => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };
    const named = element => Boolean(element.textContent.trim() || element.getAttribute('aria-label') || element.getAttribute('title') || (element.id && document.querySelector('label[for="' + element.id + '"]')) || element.closest('label'));
    const controls = Array.from(document.querySelectorAll('button, input, select'));
    const labels = Array.from(document.querySelectorAll('input, select')).every(element => {
      if (element.type === 'checkbox' || element.type === 'radio') return Boolean(element.getAttribute('aria-label'));
      return Boolean(element.getAttribute('aria-label') || (element.id && document.querySelector('label[for="' + element.id + '"]')));
    });
    const targets = controls.filter(visible).map(element => {
      const rect = element.getBoundingClientRect();
      return { tag: element.tagName, width: rect.width, height: rect.height, named: named(element) };
    });
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      breakpoint: document.body.dataset.breakpoint,
      horizontalOverflow: document.documentElement.scrollWidth - window.innerWidth,
      desktopNavigation: getComputedStyle(document.querySelector('[data-testid="desktop-nav"]')).display,
      bottomNavigation: getComputedStyle(document.querySelector('[data-testid="bottom-nav"]')).display,
      allControlsNamed: targets.every(item => item.named),
      allInputsLabelled: labels,
      touchTargets: targets
    };
  });
  const mobile = viewport.label === 'smartphone';
  assert.equal(result.innerWidth, viewport.width);
  assert.equal(result.innerHeight, viewport.height);
  assert.equal(result.breakpoint, mobile ? 'mobile' : 'desktop');
  assert.ok(result.horizontalOverflow <= 1, viewport.label + ' ' + viewport.theme + ' horizontal overflow: ' + result.horizontalOverflow);
  assert.equal(result.bottomNavigation, mobile ? 'grid' : 'none');
  assert.equal(result.desktopNavigation, mobile ? 'none' : 'flex');
  assert.equal(result.allControlsNamed, true, viewport.label + ' ' + viewport.theme + ' ' + (viewport.scene || '') + ' has unnamed controls: ' + JSON.stringify(result.touchTargets.filter(item => !item.named)));
  assert.equal(result.allInputsLabelled, true, viewport.label + ' ' + viewport.theme + ' has unlabelled inputs');
  for (const target of result.touchTargets) assert.ok(target.width >= 40 && target.height >= 40, 'touch target too small: ' + target.tag + ' ' + target.width + 'x' + target.height);
  return result;
}

async function main() {
  const edge = findEdge();
  if (!edge) throw new Error('Microsoft Edge wurde nicht gefunden');
  const { chromium } = require('./playwright-loader.cjs');
  fs.mkdirSync(outputRoot, { recursive: true });
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-design-preview-'));
  const context = await chromium.launchPersistentContext(profile, { executablePath: edge, headless: true, locale: 'de-DE', serviceWorkers: 'block' });
  const screenshots = [];
  const viewports = [
    { label: 'smartphone', width: 390, height: 844 },
    { label: 'desktop', width: 1440, height: 1000 }
  ];
  const jobs = [
    ...['a', 'b', 'c'].map(variant => ({ variant, scene: 'overview', params: {} })),
    { variant: 'final', scene: 'overview', params: {} },
    { variant: 'final', scene: 'finances-actual', params: { nav: 'finances', financeTab: 'actual' } },
    { variant: 'final', scene: 'finances-analysis', params: { nav: 'finances', financeTab: 'analysis' } },
    { variant: 'final', scene: 'capture-booking', params: { nav: 'capture', captureTab: 'booking' } },
    { variant: 'final', scene: 'planning-budgets', params: { nav: 'planning', planningTab: 'budgets' } },
    { variant: 'final', scene: 'more-modules', params: { nav: 'more' } },
    { variant: 'final', scene: 'accounts', params: { nav: 'accounts' } },
    { variant: 'final', scene: 'household', params: { nav: 'household' } },
    { variant: 'final', scene: 'settings', params: { nav: 'settings' } }
  ];
  try {
    for (const job of jobs) {
      for (const theme of ['light', 'dark']) {
        for (const viewport of viewports) {
          const page = await context.newPage();
          await page.setViewportSize({ width: viewport.width, height: viewport.height });
          const params = new URLSearchParams({ variant: job.variant, theme });
          for (const [key, value] of Object.entries(job.params)) params.set(key, value);
          const url = 'http://127.0.0.1:' + port + '/index.html?' + params.toString();
          await page.goto(url, { waitUntil: 'domcontentloaded' });
          await page.locator('[data-testid="nav-overview"]').waitFor({ state: 'attached' });
          const responsive = await inspectResponsiveState(page, { ...viewport, theme, scene: job.scene });
          const isOverview = !job.params.nav || job.params.nav === 'overview';
          if (isOverview) {
            const available = await page.locator('[data-testid="balance-available"]').innerText();
            assert.ok(available.includes('3.045,10'), 'berechneter frei verfügbarer Betrag fehlt');
            assert.equal(await page.evaluate(() => document.body.innerText.includes('Cloud')), false, 'Cloud-Hinweis in primärer Finanzübersicht');
          }
          const name = (job.variant === 'final' ? 'final-' + job.scene : 'variant-' + job.variant) + '-' + viewport.label + '-' + theme;
          const file = path.join(outputRoot, name + '.png');
          if (viewport.label === 'smartphone') await page.evaluate(() => document.body.classList.add('capture-full-page'));
          await page.screenshot({ path: file, fullPage: true });
          screenshots.push({
            name,
            variant: job.variant,
            scene: job.scene,
            theme,
            viewport: viewport.label,
            viewportWidth: responsive.innerWidth,
            viewportHeight: responsive.innerHeight,
            breakpoint: responsive.breakpoint,
            horizontalOverflow: responsive.horizontalOverflow,
            file: path.relative(root, file).replace(/\\/g, '/')
          });
          await page.close();
        }
      }
    }
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
  const manifest = {
    generatedAt: new Date().toISOString(),
    source: 'docs/design-preview/index.html',
    fixture: 'synthetic-design-v3-final-combined',
    commit: process.env.GIT_COMMIT || 'local-working-tree',
    variants: ['a', 'b', 'c', 'final'],
    scenes: [...new Set(jobs.map(job => job.scene))],
    viewports: [
      { name: 'smartphone', width: 390, height: 844, breakpoint: 'mobile' },
      { name: 'desktop', width: 1440, height: 1000, breakpoint: 'desktop' }
    ],
    screenshots
  };
  fs.writeFileSync(path.join(previewRoot, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const galleryItems = screenshots.map(item => '<figure><img src="screenshots/' + path.basename(item.file) + '" alt="' + item.name + '"><figcaption>' + (item.variant === 'final' ? 'Kombiniert · ' + item.scene : 'Variante ' + item.variant.toUpperCase()) + ' · ' + item.viewport + ' · ' + item.theme + '</figcaption><small>' + item.viewportWidth + '×' + item.viewportHeight + ' · ' + item.breakpoint + ' · Überlauf ' + item.horizontalOverflow + 'px</small></figure>').join('');
  const gallery = '<!doctype html><html lang="de-AT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Finanzzentrale · Designvergleich</title><style>body{font:15px system-ui,sans-serif;margin:0;padding:24px;background:#f5f7fb;color:#172433}main{max-width:1480px;margin:auto}h1{margin-top:0}.note{background:#e8f3ed;padding:14px;border-radius:14px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}figure{background:#fff;padding:12px;border-radius:16px;box-shadow:0 4px 18px #1f334f18;margin:0}img{display:block;width:100%;height:auto;border:1px solid #dce3ed;border-radius:11px}figcaption{padding-top:10px;font-weight:800}small{display:block;color:#687687;font-weight:400;margin-top:5px;word-break:break-word}</style><main><h1>Gerenderte Finanz-App-Varianten</h1><p class="note">Die kombinierte Richtung verbindet die ruhige A-Finanzzentrale mit B-Analyse und C-Schnellaktionen. Alle Hauptbereiche, Einstellungen und privaten/gemeinsamen Ansichten wurden als Smartphone und Desktop in Hell- und Dunkelmodus aufgenommen. Keine Netzwerkverbindung und keine echten Daten.</p><section class="grid">' + galleryItems + '</section></main></html>';
  fs.writeFileSync(path.join(previewRoot, 'gallery.html'), gallery, 'utf8');
  console.log('PASS design-preview: ' + screenshots.length + ' Aufnahmen, Viewports und Accessibility geprüft');
}

main().catch(error => { console.error('FAIL design-preview: ' + error.message); process.exitCode = 1; });

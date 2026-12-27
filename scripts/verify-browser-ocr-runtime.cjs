'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, webkit } = require('./browser-tools/node_modules/playwright');
const browserName = process.argv[2] === 'webkit' ? 'WebKit' : 'Chromium';
const browserType = browserName === 'WebKit' ? webkit : chromium;

const dist = path.resolve(__dirname, '../mobile/dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const browserOcrSource = fs.readFileSync(path.resolve(__dirname, '../mobile/src/receiptBrowserOcr.mjs'), 'utf8');
assert.doesNotMatch(browserOcrSource, /https?:\/\//, 'Browser OCR adapter must not use a remote worker, model or service');

function syntheticPdf(text = '') {
  const content = text.split(/\r?\n/).map((line, index) => `BT /F1 18 Tf 48 ${760 - index * 24} Td (${line.replace(/[()\\]/g, '\\$&')}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let index = 0; index < objects.length; index++) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

function syntheticScannedPdf(images) {
  assert.ok(Array.isArray(images) && images.length > 0 && images.length <= 10);
  const pageRefs = images.map((_, index) => `${3 + index * 3} 0 R`).join(' ');
  const objects = [Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'), Buffer.from(`<< /Type /Pages /Kids [${pageRefs}] /Count ${images.length} >>`)];
  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    const pageRef = 3 + index * 3;
    const contentRef = pageRef + 1;
    const imageRef = pageRef + 2;
    const content = Buffer.from('q\n500 0 0 700 56 46 cm\n/Im0 Do\nQ\n');
    objects.push(Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im0 ${imageRef} 0 R >> >> /Contents ${contentRef} 0 R >>`));
    objects.push(Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from('endstream')]));
    objects.push(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.jpeg.length} >>\nstream\n`), image.jpeg, Buffer.from('\nendstream')]));
  }
  const chunks = [Buffer.from('%PDF-1.4\n')];
  const offsets = [0];
  let length = chunks[0].length;
  for (let index = 0; index < objects.length; index++) {
    offsets.push(length);
    const object = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), objects[index], Buffer.from('\nendobj\n')]);
    chunks.push(object);
    length += object.length;
  }
  const xrefOffset = length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(Buffer.from(xref));
  return Buffer.concat(chunks);
}

function safeFile(urlPath) {
  const decoded = decodeURIComponent(new URL(urlPath, 'http://localhost').pathname);
  if (decoded === '/') return path.join(dist, 'index.html');
  const absolute = path.resolve(dist, `.${decoded}`);
  return absolute.startsWith(`${dist}${path.sep}`) || absolute === path.join(dist, 'index.html') ? absolute : null;
}

(async () => {
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'Run `npm --prefix mobile run pwa:build` first');
  const server = http.createServer((request, response) => {
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const file = safeFile(request.url);
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end(); return; }
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    if (path.basename(file) === 'service-worker.js') response.setHeader('Service-Worker-Allowed', '/');
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await browserType.launch({ headless: true });
  try {
    const page = await browser.newPage();
    if (browserName === 'WebKit') await page.addInitScript(() => { window.__HAUSHALTSAPP_SQLITE_BACKEND_TEST__ = 'indexeddb'; });
    const errors = [];
    const transientBlobRequests = [];
    page.on('dialog', async dialog => { errors.push(`dialog: ${dialog.type()} ${dialog.message()}`); await dialog.accept(); });
    const externalRequests = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin !== origin) { externalRequests.push(route.request().url()); return route.abort(); }
      return route.continue();
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`response: ${response.status()} ${response.url()}`); });
    page.on('console', message => { if (message.type() === 'error' && message.text() !== 'Failed to load resource') errors.push(`console: ${message.text()}`); });
    page.on('requestfailed', request => { if(request.url().startsWith('blob:'))transientBlobRequests.push(request.url());else errors.push(`request: ${request.url()} ${request.failure()?.errorText || ''}`); });
    await page.goto(origin, { waitUntil: 'networkidle', timeout: 90000 });
    await page.waitForTimeout(5000);
    try { await page.getByRole('button', { name: /Beispielhaushalt/ }).click({timeout:10000}); }
    catch(error) {
      const state=await page.evaluate(()=>({body:document.body.innerText.slice(0,2000),title:document.title,ready:document.readyState,sqlJs:typeof initSqlJs,backend:window.__HAUSHALTSAPP_SQLITE_BACKEND_TEST__})).catch(()=>({}));
      throw new Error(`Synthetic home action unavailable: ${JSON.stringify({state,errors,wait:error.message})}`);
    }
    await page.waitForFunction(() => document.body.innerText.includes('Privatkonto'), null, { timeout: 15000 });
    await page.reload({ waitUntil: 'networkidle', timeout: 90000 });
    try { await page.waitForFunction(() => document.body.innerText.includes('Privatkonto'), null, { timeout: 20000 }); }
    catch (error) {
      const state = await page.evaluate(() => ({ body: document.body.innerText.slice(0, 1800), buttons: [...document.querySelectorAll('button,[role="tab"]')].map(button => button.innerText || button.getAttribute('aria-label')).filter(Boolean) }));
      throw new Error(`Synthetic private account missing after reload: ${JSON.stringify(state)}`);
    }
    const persistedSyntheticHome = await page.locator('body').innerText();
    assert.match(persistedSyntheticHome, /1\.200,00/, 'synthetic private account did not survive a local database restart');
    try { await page.getByRole('tab', { name: 'Mehr' }).click({ timeout: 10000 }); }
    catch (error) {
      if (browserName !== 'WebKit') throw error;
      const state = await page.evaluate(async () => ({
        title: document.title,
        body: document.body.innerText.slice(0, 1200),
        crossOriginIsolated: self.crossOriginIsolated,
        secureContext: isSecureContext,
        indexedDb: typeof indexedDB !== 'undefined',
        opfs: typeof navigator.storage?.getDirectory === 'function',
      }));
      throw new Error(`WebKit app did not expose navigation controls: ${JSON.stringify({ state, errors })}`);
    }
    await page.getByRole('button', { name: 'Kurzanleitung öffnen' }).click();
    await page.getByRole('heading', { name: 'So funktioniert die App' }).waitFor({ timeout: 10000 });
    const guideText = await page.locator('body').innerText();
    assert.match(guideText, /Beleg aufnehmen → Angaben prüfen → Ausgabe speichern/);
    assert.match(guideText, /LohnCheck bleibt privat/);
    await page.getByRole('button', { name: 'Zurück zu Mehr' }).click();
    await page.getByRole('button', { name: 'Organisation' }).click();
    await page.getByRole('button', { name: 'LohnCheck' }).click();
    await page.getByText('Dein lokaler Tresor', { exact: true }).waitFor({ timeout: 10000 });
    const syntheticLohnPassphrase = 'browser-synthetic-lohncheck-passphrase';
    await page.getByLabel('Passphrase (mindestens 12 Zeichen)').fill(syntheticLohnPassphrase);
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByRole('tab', { name: 'Übersicht' }).waitFor({ timeout: 30000 });
    await page.getByRole('tab', { name: 'Arbeitszeit' }).click();
    await page.getByRole('button', { name: 'Schicht speichern' }).click();
    await page.getByText(/06:00–14:00 · 30 min Pause/).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Sperren' }).click();
    await page.getByText('Dein lokaler Tresor', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByLabel('Passphrase (mindestens 12 Zeichen)').fill(syntheticLohnPassphrase);
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByRole('tab', { name: 'Übersicht' }).waitFor({ timeout: 30000 });
    await page.getByRole('tab', { name: 'Arbeitszeit' }).click();
    await page.getByText(/06:00–14:00 · 30 min Pause/).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: '‹ Zurück' }).click();
    await page.getByRole('tab', { name: 'Mehr' }).waitFor({ timeout: 10000 });
    console.log('PASS integrated-lohncheck-browser: navigation, WebCrypto vault create, encrypted write, lock, reopen and readback');
    await page.getByRole('button', { name: 'Organisation' }).click();
    await page.getByRole('button', { name: 'Belegarchiv' }).click();
    await page.getByRole('button', { name: 'Kassenbon als Ausgabe erfassen' }).click();
    await page.getByRole('heading', { name: 'Neue Buchung', exact: true }).waitFor({ timeout: 10000 });
    const chooserPromise = page.waitForEvent('filechooser');
    await page.getByText('Bild auswählen', { exact: true }).click();
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 520;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 46px Arial'; context.fillText('TEST MARKT', 60, 90);
      context.font = '36px Arial'; context.fillText('12.11.2026', 60, 170); context.fillText('Brot 4,90 EUR', 60, 255);
      context.font = 'bold 42px Arial'; context.fillText('GESAMT 24,90 EUR', 60, 355);
      return { png: canvas.toDataURL('image/png').split(',')[1], jpeg: canvas.toDataURL('image/jpeg', 0.94).split(',')[1], width: canvas.width, height: canvas.height };
    });
    const receiptBytes = Buffer.from(png.png, 'base64');
    const ocrStartedAt = Date.now();
    await (await chooserPromise).setFiles({ name: 'synthetic-receipt.png', mimeType: 'image/png', buffer: receiptBytes });
    await page.waitForFunction(() => {
      const values = [...document.querySelectorAll('input')].map(input => input.value);
      return values.includes('24,90') && values.includes('2026-11-12') && values.some(value => /TEST.?MARKT/.test(value));
    }, null, { timeout: 30000 });
    const ocrElapsedMs = Date.now() - ocrStartedAt;
    const archiveDraftValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => input.value));
    assert.ok(archiveDraftValues.includes('24,90'), 'OCR total was not transferred to the unified draft');
    assert.ok(archiveDraftValues.includes('2026-11-12'), 'OCR date was not transferred to the unified draft');
    await page.getByText('Nur archivieren – keine Ausgabe buchen', { exact: true }).click();
    await page.getByRole('heading', { name: 'Belegarchiv', exact: true }).waitFor({ timeout: 15000 });
    await page.getByText('synthetic-receipt.png', { exact: true }).waitFor({ timeout: 10000 });
    const archiveText = await page.locator('body').innerText();
    assert.match(archiveText, /24,90/);

    // The same archived receipt can be reviewed and explicitly posted later without a second file.
    await page.getByRole('tab', { name: 'Erfassen' }).click();
    await page.getByRole('heading', { name: 'Neue Buchung', exact: true }).waitFor({ timeout: 10000 });
    const bookingChooserPromise = page.waitForEvent('filechooser');
    await page.getByText('Bild auswählen', { exact: true }).click();
    await (await bookingChooserPromise).setFiles({ name: 'synthetic-booking-receipt.png', mimeType: 'image/png', buffer: receiptBytes });
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some(input => input.value === '24,90'), null, { timeout: 30000 });
    await page.getByLabel('Geschäft').fill('TEST-MARKT');
    await page.getByText('TEST-MARKT“ hinzufügen', { exact: false }).click();
    await page.getByText('Gewählt: TEST-MARKT', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Lebensmittel', exact: true }).click();
    await page.getByRole('button', { name: 'Buchung speichern', exact: true }).click();
    try { await page.getByText('Buchung speichern', { exact: true }).waitFor({ state: 'hidden', timeout: 20000 }); }
    catch(error) { const testAlerts=await page.evaluate(()=>window.__HAUSHALTSAPP_SQLITE_TEST_ALERTS__||[]); throw new Error(`Synthetic receipt booking did not close: ${JSON.stringify({body:(await page.locator('body').innerText()).slice(0,2500),testAlerts,errors,wait:error.message})}`); }
    await page.waitForTimeout(500);
    // A confirmed merchant/category pair must be reusable by a later receipt.
    await page.getByRole('tab', { name: 'Erfassen' }).click();
    await page.getByRole('heading', { name: 'Neue Buchung', exact: true }).waitFor({ timeout: 10000 });
    const repeatChooserPromise = page.waitForEvent('filechooser');
    await page.getByText('Bild auswählen', { exact: true }).click();
    const repeatChooser = await repeatChooserPromise;
    const repeatReceipt = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 520;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 46px Arial'; context.fillText('TESTMARKT', 60, 90);
      context.font = '36px Arial'; context.fillText('13.11.2026', 60, 170);
      context.font = 'bold 42px Arial'; context.fillText('GESAMT 8,25 EUR', 60, 355);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await repeatChooser.setFiles({ name: 'synthetic-repeat-merchant.png', mimeType: 'image/png', buffer: Buffer.from(repeatReceipt, 'base64') });
    try { await page.getByText(/Kategorie vorgeschlagen anhand früher bestätigter Buchungen:/).waitFor({ timeout: 30000 }); }
    catch (error) {
      const state = await page.locator('body').innerText().catch(() => 'UI nicht verfügbar');
      throw new Error(`Repeat merchant OCR did not prepare a review draft. UI: ${state}; Browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`);
    }
    const learnedCategoryText = await page.locator('body').innerText();
    assert.match(learnedCategoryText, /Kategorie vorgeschlagen anhand früher bestätigter Buchungen: .*Bitte prüfen\./);

    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByRole('button', { name: /Buchungsjournal.*öffnen/i }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Lokales Buchungsjournal dieses Geräts'), null, { timeout: 10000 });
    await page.waitForFunction(() => document.body.innerText.includes('Belege: 1'), null, { timeout: 10000 });
    const journalText = await page.locator('body').innerText();
    assert.match(journalText, /Ausgabe\s*·\s*€\s*24,90/);
    assert.match(journalText, /TEST.?MARKT/);
    assert.match(journalText, /Belege: 1/);
    await page.getByText('Beleg öffnen', { exact: true }).click();
    await page.getByText('Vorschau schließen', { exact: true }).waitFor({ timeout: 10000 });
    const receiptPreview=await page.locator('img').last().evaluate(image=>({complete:image.complete,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,src:image.currentSrc.slice(0,40)}));
    assert.ok(receiptPreview.complete&&receiptPreview.naturalWidth>0,`stored WebKit receipt preview did not decode: ${JSON.stringify(receiptPreview)}`);
    const receiptLinkedText = await page.locator('body').innerText();
    assert.match(receiptLinkedText, /synthetic-booking-receipt\.png/);
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByTestId('scope-shared').click();
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Gemeinsamer Haushalt'), null, { timeout: 10000 });
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('more-group-buchungen-auswertungen').click();
    await page.getByRole('button', { name: 'Buchungsjournal' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Buchungen durchsuchen'), null, { timeout: 10000 });
    const sharedJournalText = await page.locator('body').innerText();
    assert.doesNotMatch(sharedJournalText, /TEST.?MARKT|synthetic-receipt\.png|Belege: 1/, 'private receipt leaked into the shared finance journal');
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByTestId('scope-private').click();
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Organisation' }).click();
    await page.getByRole('button', { name: 'Belegarchiv' }).click();
    await page.getByText('Weitere Unterlagen archivieren', { exact: true }).click();
    const pdfChooserPromise = page.waitForEvent('filechooser');
    await page.getByText('PDF oder Bilddatei auswählen', { exact: true }).click();
    const pdfChooser = await pdfChooserPromise;
    await pdfChooser.setFiles({ name: 'synthetic-text-receipt.pdf', mimeType: 'application/pdf', buffer: syntheticPdf('TESTMARKT\n12.11.2026\nGESAMT 24,90 EUR') });
    await page.getByText('Ausgewählt: synthetic-text-receipt.pdf', { exact: true }).waitFor({ timeout: 10000 });
    await page.waitForTimeout(3000);
    const pdfReviewText = await page.locator('body').innerText();
    assert.match(pdfReviewText, /Erkannte Angaben prüfen/, `Text-PDF extraction did not prepare a review draft. UI: ${pdfReviewText}; Browser errors: ${errors.join('; ')}`);
    const pdfText = await page.locator('body').innerText();
    assert.match(pdfText, /TESTMARKT/);
    assert.match(pdfText, /24,90/);
    await page.getByRole('button', { name: 'Angaben übernehmen' }).click();
    await page.getByPlaceholder('2026-11-28').waitFor({ timeout: 10000 });
    const pdfFormValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => input.value));
    assert.ok(pdfFormValues.includes('2026-11-12'), 'PDF date was not transferred to editable document metadata');
    assert.ok(pdfFormValues.includes('24,90'), 'PDF total was not transferred to editable document metadata');
    assert.ok(pdfFormValues.includes('TESTMARKT'), 'PDF merchant was not transferred to editable document metadata');

    const scannedChooserPromise = page.waitForEvent('filechooser');
    await page.getByText('PDF oder Bilddatei auswählen', { exact: true }).click();
    const scannedChooser = await scannedChooserPromise;
    const scanPages = await page.evaluate(() => [
      [['TESTMARKT', 60, 90, 46, true], ['12.11.2026', 60, 170, 36, false], ['Brot 4,90 EUR', 60, 255, 36, false]],
      [['GESAMT 24,90 EUR', 60, 355, 42, true]],
    ].map(lines => {
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 520;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111';
      for (const [text, x, y, size, bold] of lines) { context.font = `${bold ? 'bold ' : ''}${size}px Arial`; context.fillText(text, x, y); }
      return { jpeg: canvas.toDataURL('image/jpeg', 0.94).split(',')[1], width: canvas.width, height: canvas.height };
    }));
    await scannedChooser.setFiles({ name: 'synthetic-scanned-receipt.pdf', mimeType: 'application/pdf', buffer: syntheticScannedPdf(scanPages.map(image => ({ ...image, jpeg: Buffer.from(image.jpeg, 'base64') }))) });
    try { await page.getByText('Erkannte Angaben prüfen', { exact: true }).waitFor({ timeout: 60000 }); }
    catch (error) {
      const state = await page.locator('body').innerText().catch(() => 'UI nicht verfügbar');
      throw new Error(`Scanned PDF did not prepare a review draft. UI: ${state}; Browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`);
    }
    const scannedText = await page.locator('body').innerText();
    assert.match(scannedText, /TESTMARKT/);
    assert.match(scannedText, /24,90/);
    assert.match(scannedText, /Gescannte PDF/);
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Kategorien & Ansicht' }).click();
    await page.getByRole('button', { name: 'Kategorien', exact: true }).click();
    await page.getByRole('heading', { name: 'Kategorien', exact: true }).waitFor({ timeout: 10000 });
    const categoryName = page.getByLabel('Name der neuen Kategorie');
    await categoryName.fill('SYNTHETIC_PARENT');
    await page.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
    await page.getByRole('button', { name: 'SYNTHETIC_PARENT', exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'SYNTHETIC_PARENT', exact: true }).click();
    await categoryName.fill('SYNTHETIC_CHILD');
    await page.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
    await page.getByRole('button', { name: 'Aufklappen: SYNTHETIC_PARENT' }).click();
    await page.getByRole('button', { name: 'Aktionen: SYNTHETIC_CHILD' }).click();
    await page.getByRole('button', { name: 'Archivieren: SYNTHETIC_CHILD' }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Archivieren: SYNTHETIC_CHILD' }).click();
    await page.getByRole('button', { name: 'Reaktivieren: SYNTHETIC_CHILD' }).waitFor({ timeout: 10000 });
    assert.match(await page.locator('body').innerText(), /SYNTHETIC_CHILD · Archiviert/);
    await page.getByRole('button', { name: 'Reaktivieren: SYNTHETIC_CHILD' }).click();
    await page.getByRole('button', { name: 'Archivieren: SYNTHETIC_CHILD' }).waitFor({ timeout: 10000 });
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByRole('button', { name: /Buchungsjournal.*öffnen/i }).click();
    assert.equal(errors.length, 0, `Browser runtime errors: ${errors.join('; ')}`);
    assert.deepEqual(externalRequests, [], 'Browser OCR attempted to contact an external service');
    const browserHeapBytes = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
    console.log(JSON.stringify({ result: 'PASS', browser: browserName, syntheticScopePersistenceAcrossReload: true, syntheticReceiptImage: true, storedReceiptPreviewDecoded: receiptPreview, syntheticTextPdfLocalExtraction: true, syntheticScannedPdfLocalOcr: true, recognizedProposalVisible: true, editableFieldsPrefilled: true, repeatMerchantCategorySuggestion: true, categoryParentChildCreateArchiveRestore: true, ocrElapsedMs, browserHeapBytes, transientBlobRequests, externalRequests, errors }, null, 2));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });

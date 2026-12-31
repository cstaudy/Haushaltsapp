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
    page.on('dialog', async dialog => { await dialog.accept(); });
    const errors = [];
    const externalRequests = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin !== origin) { externalRequests.push(route.request().url()); return route.abort(); }
      return route.continue();
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
    page.on('requestfailed', request => errors.push(`request: ${request.url()} ${request.failure()?.errorText || ''}`));
    await page.goto(origin, { waitUntil: 'networkidle', timeout: 90000 });
    await page.waitForTimeout(5000);
    const sampleButton = page.getByRole('button', { name: /Beispielhaushalt/ });
    if (await sampleButton.count()) await sampleButton.first().click();
    else {
      try { await page.waitForFunction(() => document.body.innerText.includes('Privatkonto'), null, { timeout: 15000 }); }
      catch (error) {
       const state = await page.evaluate(() => ({
        title: document.title,
        body: document.body.innerText.slice(0, 1800),
        crossOriginIsolated: self.crossOriginIsolated,
        secureContext: isSecureContext,
        indexedDb: typeof indexedDB !== 'undefined',
        opfs: typeof navigator.storage?.getDirectory === 'function',
        controls: [...document.querySelectorAll('button,[role="tab"]')].map(control => control.innerText || control.getAttribute('aria-label')).filter(Boolean),
       }));
       throw new Error(`App did not expose a ready synthetic home: ${JSON.stringify({ browserName, state, errors, wait: error.message })}`);
      }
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
    await page.getByRole('button', { name: 'Archiv' }).click();
    await page.getByRole('button', { name: 'Beleg- und Dokumentarchiv' }).click();
    await page.getByText('Weitere Unterlagen archivieren', { exact: true }).click();
    const chooserPromise = page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null);
    await page.getByText('Bild auswählen', { exact: true }).click();
    const chooser = await chooserPromise;
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 520;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 46px Arial'; context.fillText('TESTMARKT', 60, 90);
      context.font = '36px Arial'; context.fillText('12.11.2026', 60, 170); context.fillText('Brot 4,90 EUR', 60, 255);
      context.font = 'bold 42px Arial'; context.fillText('GESAMT 24,90 EUR', 60, 355);
      return { png: canvas.toDataURL('image/png').split(',')[1], jpeg: canvas.toDataURL('image/jpeg', 0.94).split(',')[1], width: canvas.width, height: canvas.height };
    });
    const syntheticImage = { name: 'synthetic-receipt.png', mimeType: 'image/png', buffer: Buffer.from(png.png, 'base64') };
    if (chooser) await chooser.setFiles(syntheticImage);
    else {
      const inputs = page.locator('input[type="file"]');
      assert.ok(await inputs.count(), 'web image picker must expose its live local file input');
      await inputs.last().setInputFiles(syntheticImage);
    }
    await page.waitForFunction(() => document.body.innerText.includes('Ausgewählt: synthetic-receipt.png'), null, { timeout: 15000 });
    const ocrStartedAt = Date.now();
    try { await page.getByText('Erkannte Angaben prüfen', { exact: true }).waitFor({ timeout: 15000 }); }
    catch (error) {
      const state = await page.locator('body').innerText().catch(() => 'UI nicht verfügbar');
      throw new Error(`Synthetic receipt photo did not prepare a review draft. UI: ${state}; Browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`);
    }
    const ocrElapsedMs = Date.now() - ocrStartedAt;
    const text = await page.locator('body').innerText();
    assert.match(text, /TESTMARKT/);
    assert.match(text, /24,90/);
    await page.getByRole('button', { name: 'Angaben übernehmen' }).click();
    const formValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => ({ placeholder: input.placeholder, value: input.value })));
    assert.ok(formValues.some(input => input.value === '24,90'), 'recognized receipt amount was not transferred to editable form');
    assert.ok(formValues.some(input => input.value === '2026-11-12'), 'recognized receipt date was not transferred to editable form');
    assert.ok(formValues.some(input => input.value === 'TESTMARKT'), 'recognized merchant was not transferred to editable form');
    await page.getByText('Ausgabe pr\u00fcfen', { exact: true }).click();
    await page.getByText('Buchung speichern', { exact: true }).waitFor({ timeout: 10000 });
    const bookingValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => input.value));
    assert.ok(bookingValues.includes('24,90'), 'receipt total was not carried into the booking');
    assert.ok(bookingValues.includes('2026-11-12'), 'receipt date was not carried into the booking');
    assert.ok(bookingValues.includes('TESTMARKT'), 'receipt merchant was not carried into the booking description');
    await page.getByText('Buchung speichern', { exact: true }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Meine Finanzen'), null, { timeout: 15000 });
    await page.getByRole('button', { name: /Buchungsjournal.*öffnen/i }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Lokales Buchungsjournal dieses Geräts'), null, { timeout: 10000 });
    await page.waitForFunction(() => document.body.innerText.includes('Belege: 1'), null, { timeout: 10000 });
    const journalText = await page.locator('body').innerText();
    assert.match(journalText, /Ausgabe\s*·\s*€\s*24,90/);
    assert.match(journalText, /TESTMARKT/);
    assert.match(journalText, /Belege: 1/);
    await page.getByText('Beleg öffnen', { exact: true }).click();
    await page.getByText('Vorschau schließen', { exact: true }).waitFor({ timeout: 10000 });
    const receiptLinkedText = await page.locator('body').innerText();
    assert.match(receiptLinkedText, /synthetic-receipt\.png/);
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByTestId('scope-shared').click();
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Gemeinsamer Haushalt'), null, { timeout: 10000 });
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('more-group-buchungen-auswertungen').click();
    await page.getByRole('button', { name: 'Buchungsjournal' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Buchungen durchsuchen'), null, { timeout: 10000 });
    const sharedJournalText = await page.locator('body').innerText();
    assert.doesNotMatch(sharedJournalText, /TESTMARKT|synthetic-receipt\.png|Belege: 1/, 'private receipt leaked into the shared finance journal');
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByTestId('scope-private').click();
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Archiv' }).click();
    await page.getByRole('button', { name: 'Beleg- und Dokumentarchiv' }).click();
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
    await page.getByRole('button', { name: 'Kategorien & Einstellungen' }).click();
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
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Lohnprüfung' }).click();
    await page.getByRole('button', { name: 'LohnCheck' }).click();
    const payrollChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'TXT / JPG / PNG / PDF auswählen' }).click();
    const payrollChooser = await payrollChooserPromise;
    const payslipImage = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 700;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 52px Arial'; context.fillText('GEHALTSABRECHNUNG', 60, 100);
      context.font = '38px Arial'; context.fillText('Netto nach diesen Abzügen', 60, 250);
      context.font = 'bold 62px Arial'; context.fillText('2345,67 EUR', 60, 380);
      return { png: canvas.toDataURL('image/png').split(',')[1], jpeg: canvas.toDataURL('image/jpeg', 0.94).split(',')[1] };
    });
    await payrollChooser.setFiles({ name: 'synthetic-payslip.png', mimeType: 'image/png', buffer: Buffer.from(payslipImage.png, 'base64') });
    await page.getByLabel(/Passphrase/).fill('synthetic-payroll-test-passphrase');
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByRole('tab', { name: 'Prüfung' }).click();
    const recognizedPayrollText = await page.getByLabel('Lohnzetteltext (Testdaten)').inputValue();
    assert.match(recognizedPayrollText, /GEHALTSABRECHNUNG/i, 'local LohnCheck image OCR did not return editable recognized text');
    assert.match(recognizedPayrollText.replace(/\s+/g, ' '), /2345[,.]67/, 'local LohnCheck OCR missed the synthetic net amount');
    await page.getByRole('button', { name: 'Text lokal analysieren' }).click();
    await page.getByLabel('Soll (EUR)').nth(9).fill('2345,67');
    await page.getByLabel('Ist (EUR)').nth(9).fill('2345,67');
    await page.getByRole('button', { name: /Gleichartige Monatsbeträge bestätigt/ }).click();
    await page.getByRole('button', { name: 'Vergleichen' }).click();
    try { await page.getByRole('button', { name: 'Netto als private Einnahme vorbereiten' }).click({ timeout: 5000 }); }
    catch (error) { throw new Error(`LohnCheck income handoff missing. UI: ${(await page.locator('body').innerText()).slice(-5000)}; browser errors: ${errors.join('; ')}; wait: ${error.message}`); }
    await page.getByText('Neue Buchung', { exact: true }).waitFor({ timeout: 10000 });
    const payrollDraftValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => input.value));
    assert.ok(payrollDraftValues.includes('2345,67'), 'confirmed payroll net was not handed to household income draft');
    const payrollMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    assert.ok(payrollDraftValues.includes(`Nettoeinkommen laut LohnCheck · ${payrollMonth}`), 'payroll source/month was not recorded in the draft description');
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('more-group-buchungen-auswertungen').click();
    await page.getByRole('button', { name: 'Buchungsjournal' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Buchungen durchsuchen'), null, { timeout: 10000 });
    assert.doesNotMatch(await page.locator('body').innerText(), /Nettoeinkommen laut LohnCheck/, 'LohnCheck draft must not post a booking before household confirmation');

    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Lohnprüfung' }).click();
    await page.getByRole('button', { name: 'LohnCheck' }).click();
    const payrollPdfChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'TXT / JPG / PNG / PDF auswählen' }).click();
    const payrollPdfChooser = await payrollPdfChooserPromise;
    const payslipPdfImage = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 840;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 42px Arial'; context.fillText('GEHALTSABRECHNUNG', 35, 95);
      context.font = '32px Arial'; context.fillText('Netto nach diesen Abzügen', 35, 260);
      context.font = 'bold 48px Arial'; context.fillText('2345,67 EUR', 35, 345);
      return canvas.toDataURL('image/jpeg', 0.98).split(',')[1];
    });
    await payrollPdfChooser.setFiles({ name: 'synthetic-scanned-payslip.pdf', mimeType: 'application/pdf', buffer: syntheticScannedPdf([{ jpeg: Buffer.from(payslipPdfImage, 'base64'), width: 600, height: 840 }]) });
    await page.getByLabel(/Passphrase/).fill('synthetic-payroll-test-passphrase');
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByRole('tab', { name: 'Prüfung' }).click();
    const recognizedPayrollPdfText = await page.getByLabel('Lohnzetteltext (Testdaten)').inputValue();
    assert.match(recognizedPayrollPdfText, /GEHALTSABRECHNUNG/i, 'local LohnCheck OCR did not read the scanned payslip PDF');
    assert.match(recognizedPayrollPdfText.replace(/\s+/g, ' '), /2345[,.]67/, `local LohnCheck OCR missed the scanned PDF net amount: ${recognizedPayrollPdfText}`);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.getByRole('tab', { name: 'Lohn', exact: true }).click();
    const primaryBoxes = await Promise.all(['Übersicht', 'Arbeitszeit', 'Plan', 'Lohn', 'Mehr'].map(name => page.getByRole('tab', { name, exact: true }).boundingBox()));
    assert.ok(primaryBoxes.every(box => box && box.width >= 48), 'primary LohnCheck navigation must fit a small phone width');
    for (let index = 1; index < primaryBoxes.length; index++) assert.ok(primaryBoxes[index - 1].x + primaryBoxes[index - 1].width <= primaryBoxes[index].x + 1, 'primary tabs must not overlap on a small phone');
    await page.getByRole('tab', { name: 'Kollektivvertrag', exact: true }).click();
    await page.getByRole('heading', { name: 'Persönliche KV-Einstufung' }).waitFor({ timeout: 10000 });
    await page.getByRole('tab', { name: 'Prüfung', exact: true }).click();
    await page.getByRole('button', { name: 'Bankeingang aus CSV prüfen' }).click();
    const bankCsvChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'CSV-Datei auswählen' }).click();
    const bankCsvChooser = await bankCsvChooserPromise;
    await bankCsvChooser.setFiles({ name: 'synthetic-bank-statement.csv', mimeType: 'text/csv', buffer: Buffer.from('Buchungsdatum;Betrag;Verwendungszweck\n30.12.2026;1800,00;Gehalt alt\n31.12.2026;2345,67;Gehalt Dezember\n29.12.2026;125,00;Rückerstattung\n28.12.2026;-48,90;Supermarkt\n27.12.2026;3000,00;älterer Eingang') });
    assert.match(await page.getByLabel('Kontoauszug-CSV einfügen').inputValue(), /Gehalt Dezember/, 'local CSV file was not loaded into the editable review field');
    await page.getByRole('button', { name: 'CSV lokal prüfen' }).click();
    const bankReviewText = await page.locator('body').innerText();
    assert.match(bankReviewText, /5 Buchungen gelesen/);
    assert.doesNotMatch(bankReviewText, /älterer Eingang/, 'CSV review should show only the latest three positive credits');
    await page.getByRole('button', { name: /Gehalt Dezember/ }).click();
    assert.match(await page.locator('body').innerText(), /Kein passender gespeicherter Netto-Istbetrag/, 'bank amount must not be presented as a verified payroll match without a saved payroll comparison');
    await page.getByRole('button', { name: 'Als private Einnahme vorbereiten' }).click();
    await page.getByText('Neue Buchung', { exact: true }).waitFor({ timeout: 10000 });
    const bankDraftValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => input.value));
    assert.ok(bankDraftValues.includes('2345,67'), 'selected bank entry amount was not carried into the editable household draft');
    assert.ok(bankDraftValues.includes('2026-12-31'), 'actual bank booking date was not preserved in the household draft');
    assert.ok(bankDraftValues.includes('Bankeingang laut Kontoauszug · 2026-12'), 'bank statement provenance was not preserved in draft description');
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('more-group-buchungen-auswertungen').click();
    await page.getByRole('button', { name: 'Buchungsjournal' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Buchungen durchsuchen'), null, { timeout: 10000 });
    assert.doesNotMatch(await page.locator('body').innerText(), /Bankeingang laut Kontoauszug/, 'bank statement selection must not post a booking automatically');
    await page.getByRole('tab', { name: 'Erfassen' }).click();
    await page.getByText('Neue Buchung', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByText('Buchung speichern', { exact: true }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Bankeingang laut Kontoauszug'), null, { timeout: 15000 });
    const savedPrivateIncome = await page.locator('body').innerText();
    assert.match(savedPrivateIncome, /Bankeingang laut Kontoauszug · 2026-12/, 'confirmed income did not appear in the household overview');
    assert.match(savedPrivateIncome, /\+€\s*2\.345,67/, 'confirmed income amount did not appear in the household overview');
    assert.equal(errors.length, 0, `Browser runtime errors: ${errors.join('; ')}`);
    assert.deepEqual(externalRequests, [], 'Browser OCR attempted to contact an external service');
    const browserHeapBytes = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
    console.log(JSON.stringify({ result: 'PASS', browser: browserName, smallPhoneNavigationNoOverlap: true, syntheticScopePersistenceAcrossReload: true, syntheticReceiptImage: true, syntheticPayrollImageLocalOcr: true, syntheticPayrollScannedPdfLocalOcr: true, syntheticTextPdfLocalExtraction: true, syntheticScannedPdfLocalOcr: true, recognizedProposalVisible: true, editableFieldsPrefilled: true, categoryParentChildCreateArchiveRestore: true, simplifiedPayrollNavigation: true, payrollHandoffAsPrivateDraft: true, bankCsvLocalReviewAndDraft: true, confirmedPrivateIncomeVisibleOnHouseholdHome: true, noAutomaticPayrollBooking: true, ocrElapsedMs, browserHeapBytes, externalRequests, errors }, null, 2));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });

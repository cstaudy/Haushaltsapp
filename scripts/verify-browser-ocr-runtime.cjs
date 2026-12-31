'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, webkit } = require('./browser-tools/node_modules/playwright');
const initSqlJs = require('../mobile/node_modules/sql.js');
const browserName = process.argv[2] === 'webkit' ? 'WebKit' : 'Chromium';
const browserType = browserName === 'WebKit' ? webkit : chromium;

async function enterLohnPassphrase(page, passphrase) {
  const field = page.getByLabel('Passphrase (mindestens 12 Zeichen)');
  const unlock = page.getByRole('button', { name: 'Tresor öffnen / erstellen' });
  await field.fill(passphrase);
  try {
    await page.waitForFunction(() => {
      const input = [...document.querySelectorAll('input')].find(item => item.getAttribute('aria-label') === 'Passphrase (mindestens 12 Zeichen)');
      const button = [...document.querySelectorAll('button')].find(item => item.innerText.includes('Tresor öffnen / erstellen'));
      return input?.value.length >= 12 && button && !button.disabled;
    }, null, { timeout: 3000 });
  } catch (error) {
    const state = await page.evaluate(() => {
      const input = [...document.querySelectorAll('input')].find(item => item.getAttribute('aria-label') === 'Passphrase (mindestens 12 Zeichen)');
      const button = [...document.querySelectorAll('button')].find(item => item.innerText.includes('Tresor öffnen / erstellen'));
      return { inputFound: Boolean(input), inputLength: input?.value.length ?? null, buttonDisabled: button?.disabled ?? null };
    });
    throw new Error(`${browserName} did not enable LohnCheck unlock after passphrase entry: ${JSON.stringify(state)}; ${error.message}`);
  }
  await unlock.click();
}

const dist = path.resolve(__dirname, '../mobile/dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const browserOcrSource = fs.readFileSync(path.resolve(__dirname, '../mobile/src/receiptBrowserOcr.mjs'), 'utf8');
function verifyExpandedWebAccessibilitySource() {
  const files = [
    '../mobile/App.js',
    '../mobile/features/lohncheck/App.jsx',
    '../mobile/src/HomeOverview.js',
    '../mobile/src/MonthlyFinanceSummary.js',
    '../mobile/src/PlanningPanel.js',
  ];
  let count = 0;
  for (const relative of files) {
    const source = fs.readFileSync(path.resolve(__dirname, relative), 'utf8');
    const toggles = source.match(/<Pressable\b[^>]*accessibilityState=\{\{\s*expanded[^}]*\}\}[^>]*>/g) || [];
    assert.ok(toggles.length > 0, `No expanded controls found in ${relative}`);
    for (const toggle of toggles) {
      count += 1;
      assert.match(toggle, /aria-expanded=/, `Expanded control does not expose aria-expanded in ${relative}: ${toggle}`);
    }
  }
  assert.equal(count, 14, `Expected every expanded control in the actual app, found ${count}`);
  return count;
}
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

function syntheticHybridPdf(text, image) {
  const content = Buffer.from(text.split(/\r?\n/).map((line, index) => `BT /F1 18 Tf 48 ${760 - index * 24} Td (${line.replace(/[()\\]/g, '\\$&')}) Tj ET`).join('\n'));
  const imageContent = Buffer.from('q\n500 0 0 700 56 46 cm\n/Im0 Do\nQ\n');
  const objects = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>'),
    Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from('\nendstream')]),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im0 8 0 R >> >> /Contents 7 0 R >>'),
    Buffer.concat([Buffer.from(`<< /Length ${imageContent.length} >>\nstream\n`), imageContent, Buffer.from('endstream')]),
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.jpeg.length} >>\nstream\n`), image.jpeg, Buffer.from('\nendstream')]),
  ];
  const chunks = [Buffer.from('%PDF-1.4\n')];
  const offsets = [0];
  let length = chunks[0].length;
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(length);
    const object = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), objects[index], Buffer.from('\nendobj\n')]);
    chunks.push(object);
    length += object.length;
  }
  const xrefOffset = length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
  chunks.push(Buffer.from(`${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`));
  return Buffer.concat(chunks);
}

function safeFile(urlPath) {
  const decoded = decodeURIComponent(new URL(urlPath, 'http://localhost').pathname);
  if (decoded === '/') return path.join(dist, 'index.html');
  const absolute = path.resolve(dist, `.${decoded}`);
  return absolute.startsWith(`${dist}${path.sep}`) || absolute === path.join(dist, 'index.html') ? absolute : null;
}

async function inspectSyntheticWebKitPreferences(page, SQL) {
  if (browserName !== 'WebKit') return null;
  const image = await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('haushaltsapp-safari-v1-haushaltsplaner.db');
    request.onerror = () => reject(request.error || new Error('IndexedDB diagnostic open failed'));
    request.onsuccess = () => {
      const database = request.result;
      try {
        if (!database.objectStoreNames.contains('records')) { database.close(); resolve(null); return; }
        const transaction = database.transaction('records', 'readonly');
        const get = transaction.objectStore('records').get('snapshot');
        get.onerror = () => reject(get.error || new Error('IndexedDB snapshot read failed'));
        get.onsuccess = () => {
          const snapshot = get.result;
          resolve(snapshot?.bytes ? {generation:snapshot.generation, bytes:Array.from(new Uint8Array(snapshot.bytes))} : null);
        };
        transaction.oncomplete = () => database.close();
        transaction.onabort = () => { database.close(); reject(transaction.error || new Error('IndexedDB snapshot read aborted')); };
      } catch (error) { database.close(); reject(error); }
    };
  }));
  if (!image?.bytes?.length) return {snapshot:false};
  const database = new SQL.Database(Uint8Array.from(image.bytes));
  try {
    const rows = database.exec("SELECT p.finance_scope,COUNT(*) AS count FROM merchant_category_preferences p GROUP BY p.finance_scope ORDER BY p.finance_scope");
    const merchantRows = database.exec("SELECT COUNT(*) AS count FROM merchant_category_preferences p JOIN merchants m ON m.id=p.merchant_id WHERE m.name='TEST-MARKT' AND m.country='AT'");
    const savedRows = database.exec("SELECT e.id,e.kind,e.merchant_id,e.finance_scope,e.owner_user_key,COUNT(a.category_id) AS allocation_count FROM entries e JOIN merchants m ON m.id=e.merchant_id LEFT JOIN allocations a ON a.entry_id=e.id WHERE m.name='TEST-MARKT' AND m.country='AT' GROUP BY e.id,e.kind,e.merchant_id,e.finance_scope,e.owner_user_key ORDER BY e.id");
    const merchants = database.exec("SELECT id,name,country FROM merchants ORDER BY id DESC LIMIT 8");
    const recentEntries = database.exec("SELECT id,kind,merchant_id,finance_scope,owner_user_key FROM entries ORDER BY id DESC LIMIT 8");
    return {snapshot:true,generation:image.generation,preferenceCounts:rows[0]?.values||[],syntheticMerchantPreferenceCount:Number(merchantRows[0]?.values?.[0]?.[0]||0),syntheticSavedRows:savedRows[0]?.values||[],recentMerchants:merchants[0]?.values||[],recentEntries:recentEntries[0]?.values||[]};
  } finally { database.close(); }
}

(async () => {
  const expandedAccessibilityControls = verifyExpandedWebAccessibilitySource();
  const SQL = await initSqlJs();
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'Run `npm --prefix mobile run pwa:build` first');
  const server = http.createServer((request, response) => {
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (new URL(request.url, 'http://127.0.0.1').pathname === '/__test__/expoSqliteOpfsLock.web.mjs') {
      response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      fs.createReadStream(path.resolve(__dirname, '../mobile/src/expoSqliteOpfsLock.web.mjs')).pipe(response);
      return;
    }
    const file = safeFile(request.url);
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end(); return; }
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    if (path.basename(file) === 'service-worker.js') response.setHeader('Service-Worker-Allowed', '/');
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const originHost = process.argv[5] === 'localhost' ? 'localhost' : '127.0.0.1';
  const origin = `http://${originHost}:${server.address().port}`;
  const browser = await browserType.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const sqliteTestBackend = (browserName === 'WebKit' && process.argv[3] !== 'expo-sqlite-probe') || process.argv[4] === 'indexeddb-test-adapter' ? 'indexeddb-test-adapter' : 'expo-sqlite';
    if (sqliteTestBackend === 'indexeddb-test-adapter') await page.addInitScript(() => { window.__HAUSHALTSAPP_SQLITE_BACKEND_TEST__ = 'indexeddb'; });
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
    if (process.argv[3] === 'opfs-lock-test') {
      const lockResult = await page.evaluate(async () => {
        const directoryName = `haushaltsapp-opfs-lock-test-${crypto.randomUUID()}`;
        const source = `let access; onmessage=async e=>{try{if(e.data==='open'){const root=await navigator.storage.getDirectory();const dir=await root.getDirectoryHandle(${JSON.stringify(directoryName)},{create:true});const file=await dir.getFileHandle('fixture',{create:true});access=await file.createSyncAccessHandle();const bytes=new Uint8Array([19,37,55,73]);access.write(bytes,{at:0});postMessage({ok:true})}else if(e.data==='close'){access?.close();access=null;postMessage({closed:true})}}catch(error){postMessage({ok:false,name:error.name,message:error.message})}}`;
        const startWriter = () => {
          const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
          const result = new Promise(resolve => { worker.onmessage = event => resolve(event.data); });
          worker.postMessage('open');
          return { worker, result };
        };
        const writer = startWriter();
        const writerOpened = await writer.result;
        if (!writerOpened.ok) throw new Error(`writer setup failed: ${JSON.stringify(writerOpened)}`);
        const module = await import('/__test__/expoSqliteOpfsLock.web.mjs');
        let blockedByWriter = false;
        try { await module.openLockedExpoSqliteOpfsSnapshot({ directoryName }); }
        catch (error) { blockedByWriter = /NoModificationAllowedError/.test(error.message); }
        const writerClosed = new Promise(resolve => { writer.worker.onmessage = event => resolve(event.data); });
        writer.worker.postMessage('close');
        await writerClosed;
        writer.worker.terminate();
        if (!blockedByWriter) throw new Error('OPFS snapshot did not refuse a directory held by an active writer');
        const snapshot = await module.openLockedExpoSqliteOpfsSnapshot({ directoryName });
        const sourceBytes = [...snapshot.files.find(file => file.name === 'fixture').bytes];
        const competingWriter = startWriter();
        const competingResult = await competingWriter.result;
        competingWriter.worker.terminate();
        if (competingResult.ok || competingResult.name !== 'NoModificationAllowedError') throw new Error(`OPFS snapshot did not block a concurrent writer: ${JSON.stringify(competingResult)}`);
        await snapshot.release();
        const reopenedWriter = startWriter();
        const reopenedResult = await reopenedWriter.result;
        reopenedWriter.worker.terminate();
        if (!reopenedResult.ok) throw new Error('OPFS writer did not resume after snapshot release');
        return { blockedExistingWriter: blockedByWriter, snapshotBytesVerified: JSON.stringify(sourceBytes) === JSON.stringify([19,37,55,73]), blockedConcurrentWriter: !competingResult.ok, writerResumedAfterRelease: reopenedResult.ok };
      });
      assert.deepEqual(lockResult, { blockedExistingWriter: true, snapshotBytesVerified: true, blockedConcurrentWriter: true, writerResumedAfterRelease: true });
      assert.equal(errors.length, 0, JSON.stringify(errors));
      console.log(JSON.stringify({ result: 'PASS', browser: browserName, opfsExclusiveReadLock: lockResult, externalRequests, errors }, null, 2));
      await browser.close();
      await new Promise(resolve => server.close(resolve));
      return;
    }
    if (browserName === 'WebKit' && process.argv[3] === 'expo-sqlite-probe') {
      await page.waitForFunction(() => /Beispielhaushalt öffnen|Dein Haushaltsplaner|Die lokale Datenbank antwortet|Datenbank.*nicht verfügbar/i.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
      const state = await page.evaluate(() => ({
        title: document.title,
        crossOriginIsolated,
        sharedArrayBuffer: typeof SharedArrayBuffer === 'function',
        opfs: typeof navigator.storage?.getDirectory === 'function',
        syncAccessHandle: typeof globalThis.FileSystemFileHandle?.prototype?.createSyncAccessHandle === 'function',
        appReady: document.body.innerText.includes('Beispielhaushalt öffnen') || document.body.innerText.includes('Dein Haushaltsplaner'),
        startupError: document.body.innerText.slice(0, 900),
      }));
      const opfsProbe = await page.evaluate(async () => {
        const workerProbe = await new Promise(resolve => {
          try {
            const worker = new Worker(URL.createObjectURL(new Blob([`onmessage=async()=>{try{const root=await navigator.storage.getDirectory();postMessage({root:'ok',syncHandle:typeof FileSystemFileHandle?.prototype?.createSyncAccessHandle})}catch(e){postMessage({rootError:{name:e.name,message:e.message},syncHandle:typeof FileSystemFileHandle?.prototype?.createSyncAccessHandle})}}`], { type: 'text/javascript' })));
            worker.onmessage = event => { resolve(event.data); worker.terminate(); };
            worker.onerror = event => { resolve({ workerError: event.message }); worker.terminate(); };
            worker.postMessage(null);
          } catch (error) { resolve({ workerError: error?.message }); }
        });
        try {
          const root = await navigator.storage.getDirectory();
          try {
            const directory = await root.getDirectoryHandle('expo-sqlite');
            const entries = [];
            for await (const entry of directory.values()) entries.push({ kind: entry.kind, name: entry.name });
            return { root: 'ok', directory: 'ok', entries };
          } catch (error) { return { root: 'ok', directoryError: { name: error?.name, message: error?.message }, workerProbe }; }
        } catch (error) { return { rootError: { name: error?.name, message: error?.message }, workerProbe }; }
      });
      console.log(JSON.stringify({ result: 'DIAGNOSTIC', browser: browserName, productionExpoSqlitePath: true, ...state, opfsProbe, errors }, null, 2));
      await browser.close();
      await new Promise(resolve => server.close(resolve));
      return;
    }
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
    if (process.argv[3] === 'bank-csv-only') {
      await page.getByRole('tab', { name: 'Mehr' }).click();
      await page.getByRole('button', { name: 'Organisation' }).click();
      await page.getByRole('button', { name: 'LohnCheck' }).click();
      await page.getByText('Dein lokaler Tresor', { exact: true }).waitFor({ timeout: 10000 });
      const chooser = page.waitForEvent('filechooser');
      await page.getByRole('button', { name: 'Bankbeleg / Kontoauszug prüfen' }).click();
      await (await chooser).setFiles({ name: 'synthetic-bank-statement.csv', mimeType: 'text/csv', buffer: Buffer.from('Buchungsdatum;Buchungstext;Betrag\r\n15.12.2026;"Gehalt; Beispiel GmbH";+1.500,00 EUR\r\n', 'utf8') });
      await page.getByText(/Bankbeleg ausgewählt/).waitFor({ timeout: 10000 });
      await enterLohnPassphrase(page, 'browser-synthetic-lohncheck-passphrase');
      await page.getByText('Bankzahlung prüfen · privat', { exact: true }).waitFor({ timeout: 15000 });
      const importStatus = await page.locator('body').innerText();
      assert.match(importStatus, /Original verschlüsselt im privaten LohnCheck-Archiv gespeichert/);
      await page.getByRole('button', { name: 'Bankumsätze lokal erkennen' }).click();
      const review = await page.locator('body').innerText();
      assert.match(review, /1 Zeilen erkannt · 0 unklar/);
      assert.match(review, /Gehalt; Beispiel GmbH/);
      assert.match(review, /Nichts wird gebucht/);
      assert.equal(errors.length, 0, JSON.stringify(errors));
      assert.deepEqual(externalRequests, []);
      for (const [index, amount] of [[2, '1.610,00'], [3, '1.720,00']]) {
        await page.getByRole('button', { name: 'Sperren' }).click();
        const nextChooser = page.waitForEvent('filechooser');
        await page.getByRole('button', { name: 'Bankbeleg / Kontoauszug prüfen' }).click();
        await (await nextChooser).setFiles({ name: `synthetic-bank-statement-${index}.csv`, mimeType: 'text/csv', buffer: Buffer.from(`Buchungsdatum;Buchungstext;Betrag\r\n15.12.2026;Gehalt Beispiel GmbH;+${amount} EUR\r\n`, 'utf8') });
        await page.getByText(/Bankbeleg ausgewählt/).waitFor({ timeout: 10000 });
        await enterLohnPassphrase(page, 'browser-synthetic-lohncheck-passphrase');
        await page.getByText('Bankzahlung prüfen · privat', { exact: true }).waitFor({ timeout: 15000 });
        assert.match(await page.locator('body').innerText(), /Original verschlüsselt im privaten LohnCheck-Archiv gespeichert/);
      }
      assert.equal(errors.length, 0, JSON.stringify(errors));
      console.log(JSON.stringify({ result: 'PASS', browser: browserName, localBankCsvImport: true, encryptedOriginal: true, repeatedImports: 3, externalRequests, errors }, null, 2));
      await browser.close();
      await new Promise(resolve => server.close(resolve));
      return;
    }
    if (process.argv[3] === 'hybrid-only') {
      await page.getByRole('tab', { name: 'Mehr' }).click();
      await page.getByRole('button', { name: 'Organisation' }).click();
      await page.getByRole('button', { name: 'Belegarchiv' }).click();
      await page.getByText('Weitere Unterlagen archivieren', { exact: true }).click();
      const chooserPromise = page.waitForEvent('filechooser');
      await page.getByText('PDF oder Bilddatei auswählen', { exact: true }).click();
      const image = await page.evaluate(() => {
        const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 520;
        const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#111'; context.font = 'bold 42px Arial'; context.fillText('GESAMT 24,90 EUR', 60, 350);
        return { jpeg: canvas.toDataURL('image/jpeg', 0.94).split(',')[1], width: canvas.width, height: canvas.height };
      });
      await (await chooserPromise).setFiles({ name: 'synthetic-hybrid-only.pdf', mimeType: 'application/pdf', buffer: syntheticHybridPdf('TESTMARKT\n12.11.2026\nBrot 4,90 EUR', { ...image, jpeg: Buffer.from(image.jpeg, 'base64') }) });
      await page.waitForFunction(() => document.body.innerText.includes('PDF: Textseiten und 1 gescannte Seite'), null, { timeout: 60000 });
      const body = await page.locator('body').innerText();
      assert.match(body, /TESTMARKT/);
      assert.match(body, /24,90/);
      assert.equal(errors.length, 0, JSON.stringify(errors));
      console.log(JSON.stringify({ result: 'PASS', browser: browserName, sqliteTestBackend, hybridPdf: true, searchablePagePreserved: true, scannedPageRecognizedLocally: true, externalRequests, errors }, null, 2));
      await browser.close();
      await new Promise(resolve => server.close(resolve));
      return;
    }
    const homeMonthlySummary = page.getByTestId('monthly-finance-summary');
    await homeMonthlySummary.waitFor({ timeout: 10000 });
    assert.match(await homeMonthlySummary.innerText(), /Einnahmen gebucht/);
    assert.match(await homeMonthlySummary.innerText(), /Ausgaben gebucht/);
    assert.match(await homeMonthlySummary.innerText(), /Differenz aus Buchungen/);
    assert.equal(await homeMonthlySummary.getByRole('button').count(), 1, 'home finance summary should expose only its details disclosure, not a duplicate analysis link');
    assert.equal(await page.getByRole('button', { name: 'Prognose und Berechnung anzeigen' }).getAttribute('aria-expanded'), 'false', 'forecast details should start collapsed');
    await page.getByRole('button', { name: 'Prognose und Berechnung anzeigen' }).click();
    assert.equal(await page.getByRole('button', { name: 'Prognose und Berechnung ausblenden' }).getAttribute('aria-expanded'), 'true', 'forecast disclosure should announce its expanded state');
    await page.getByRole('button', { name: 'Prognose und Berechnung ausblenden' }).click();
    await page.getByRole('tab', { name: 'Planung' }).click();
    const planningToolsToggle = page.getByTestId('planning-tools-toggle');
    assert.equal(await planningToolsToggle.getAttribute('aria-expanded'), 'false', 'planning tools should start collapsed');
    await planningToolsToggle.click();
    assert.equal(await planningToolsToggle.getAttribute('aria-expanded'), 'true', 'planning tools should announce expanded state');
    const planningDetailsToggle = page.getByRole('button', { name: 'Planungsdetails anzeigen' });
    assert.equal(await planningDetailsToggle.getAttribute('aria-expanded'), 'false', 'planning details should start collapsed');
    await planningDetailsToggle.click();
    assert.equal(await page.getByRole('button', { name: 'Planungsdetails ausblenden' }).getAttribute('aria-expanded'), 'true', 'planning details should announce expanded state');
    await page.getByRole('tab', { name: 'Start' }).click();
    const persistedSyntheticHome = await page.locator('body').innerText();
    assert.match(persistedSyntheticHome, /1\.200,00/, 'synthetic private account did not survive a local database restart');
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    const monthlyFinanceSummary = page.getByTestId('monthly-finance-summary');
    await monthlyFinanceSummary.waitFor({ timeout: 10000 });
    const euroCentsFromRow = async testId => {
      const value = await page.getByTestId(testId).innerText();
      const match = value.match(/(-?)€\s*([\d.]+),([\d]{2})/);
      assert.ok(match, `could not read formatted euro value from ${testId}: ${value}`);
      return (match[1] ? -1 : 1) * (Number(match[2].replace(/\./g, '')) * 100 + Number(match[3]));
    };
    const bookedIncome = await euroCentsFromRow('monthly-flow-income');
    const bookedExpenses = await euroCentsFromRow('monthly-flow-expense');
    const bookedDifference = await euroCentsFromRow('monthly-flow-difference');
    assert.equal(bookedDifference, bookedIncome - bookedExpenses, 'monthly difference must equal booked income minus booked expenses');
    await page.getByRole('button', { name: 'Prognose und Berechnung anzeigen' }).click();
    await monthlyFinanceSummary.getByText('Geplante Einnahmen', { exact: true }).waitFor({ timeout: 5000 });
    assert.match(await monthlyFinanceSummary.innerText(), /Offene Zahlungen/);
    assert.match(await monthlyFinanceSummary.innerText(), /Noch nicht fällige Rücklagen/);
    await page.getByRole('button', { name: 'Prognose und Berechnung ausblenden' }).click();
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
    await page.getByRole('heading', { name: 'Kurzanleitung' }).waitFor({ timeout: 10000 });
    const guideText = await page.locator('body').innerText();
    assert.match(guideText, /Beleg fotografieren oder Buchung eingeben/);
    assert.match(guideText, /Nur archivieren/);
    assert.match(guideText, /LohnCheck bleibt privat/);
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Kategorien & Ansicht' }).click();
    await page.getByRole('button', { name: 'Startseite', exact: true }).click();
    await page.getByText('Startseite anpassen', { exact: true }).waitFor({ timeout: 10000 });
    const homeModulesText = await page.locator('body').innerText();
    assert.match(homeModulesText, /Blende Module aus oder ändere ihre Reihenfolge/);
    const accountsModuleToggle = page.getByTestId('home-module-accounts-toggle');
    await accountsModuleToggle.getByText('An', { exact: true }).waitFor({ timeout: 5000 });
    await accountsModuleToggle.click();
    await accountsModuleToggle.getByText('Aus', { exact: true }).waitFor({ timeout: 5000 });
    await accountsModuleToggle.click();
    await accountsModuleToggle.getByText('An', { exact: true }).waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: '‹ Zurück zu Mehr', exact: true }).click();
    await page.getByRole('button', { name: 'Kategorien & Ansicht' }).click();
    await page.getByRole('button', { name: 'Darstellung', exact: true }).click();
    await page.getByRole('heading', { name: 'Darstellung', exact: true }).waitFor({ timeout: 10000 });
    assert.match(await page.locator('body').innerText(), /Farbmodus/);
    assert.match(await page.locator('body').innerText(), /Akzentfarbe/);
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Organisation' }).click();
    await page.getByRole('button', { name: 'LohnCheck' }).click();
    await page.getByText('Dein lokaler Tresor', { exact: true }).waitFor({ timeout: 10000 });
    const syntheticLohnPassphrase = 'browser-synthetic-lohncheck-passphrase';
    await enterLohnPassphrase(page, syntheticLohnPassphrase);
    await page.getByRole('tab', { name: 'Start' }).waitFor({ timeout: 30000 });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.getByRole('tab', { name: 'Gehalt' }).click();
    const salaryDisclosure = page.getByRole('button', { name: /Prognosen und Gehaltsverlauf/ });
    const salaryDisclosureMarkup = await salaryDisclosure.evaluate(element => element.outerHTML);
    assert.equal(await salaryDisclosure.getAttribute('aria-expanded'), 'false', `salary forecasts should start collapsed: ${salaryDisclosureMarkup}`);
    assert.doesNotMatch(await page.locator('body').innerText(), /Brutto-Gehaltsprognose/, 'collapsed salary forecast should not add page length');
    await salaryDisclosure.click();
    await page.getByText('Brutto-Gehaltsprognose', { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await salaryDisclosure.getAttribute('aria-expanded'), 'true', 'salary forecast disclosure should announce its expanded state');
    const narrowLayout = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    assert.ok(narrowLayout.document <= narrowLayout.viewport && narrowLayout.body <= narrowLayout.viewport, `LohnCheck overflows a 320px viewport: ${JSON.stringify(narrowLayout)}`);
    const modelDisclosure = page.getByRole('button', { name: /Netto-Modell/ });
    assert.equal(await modelDisclosure.getAttribute('aria-expanded'), 'false', 'optional net model should start collapsed');
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Kollektivvertrag' }).click();
    const tariffDisclosure = page.getByRole('button', { name: /Weitere Lohn- und Zulagenprüfungen/ });
    assert.equal(await tariffDisclosure.getAttribute('aria-expanded'), 'false', 'additional tariff checks should start collapsed');
    await tariffDisclosure.click();
    await page.getByText('Nachtzeit-Analyse', { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await tariffDisclosure.getAttribute('aria-expanded'), 'true', 'tariff disclosure should announce its expanded state');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.getByRole('tab', { name: 'Zeit' }).click();
    await page.getByRole('button', { name: 'Schicht speichern' }).click();
    await page.getByText(/06:00–14:00 · 30 min Pause/).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Sperren' }).click();
    await page.getByText('Dein lokaler Tresor', { exact: true }).waitFor({ timeout: 10000 });
    await enterLohnPassphrase(page, syntheticLohnPassphrase);
    await page.getByRole('tab', { name: 'Start' }).waitFor({ timeout: 30000 });
    await page.getByRole('tab', { name: 'Zeit' }).click();
    await page.getByText(/06:00–14:00 · 30 min Pause/).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Sperren' }).click();
    const payrollChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Lohnzettel prüfen' }).click();
    await (await payrollChooser).setFiles({ name: 'synthetic-payslip.txt', mimeType: 'text/plain', buffer: Buffer.from('Synthetische Abrechnung\nMonat 2026-12\nNetto 1.500,00 EUR', 'utf8') });
    await enterLohnPassphrase(page, syntheticLohnPassphrase);
    await page.getByRole('tab', { name: 'Prüfen' }).waitFor({ timeout: 30000 });
    const payrollImportText = await page.locator('body').innerText();
    if (!payrollImportText.includes('Original verschlüsselt im privaten LohnCheck-Archiv gespeichert')) throw new Error('LohnCheck archive status missing: ' + JSON.stringify(payrollImportText.slice(-1200)));
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Archiv & Fristen' }).click();
    await page.getByText('synthetic-payslip.txt', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByText(/verschlüsselt/).waitFor({ timeout: 10000 });
    await page.getByRole('tab', { name: 'Prüfen' }).click();
    await page.getByLabel('Soll (EUR)').nth(9).fill('1500');
    const netInputs = page.getByLabel('Ist (EUR)');
    await netInputs.nth(9).fill('1500');
    await page.getByRole('button', { name: /Gleichartige Monatsbeträge bestätigt/ }).click();
    await page.getByRole('button', { name: 'Vergleichen' }).click();
    await page.getByRole('button', { name: 'Vergleich im Tresor speichern' }).click();
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Archiv & Fristen' }).click();
    await page.getByText('2026-12', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('tab', { name: 'Prüfen' }).click();
    await page.getByLabel('Soll (EUR)').nth(9).fill('1500');
    await page.getByLabel('Ist (EUR)').nth(9).fill('1500');
    await page.getByRole('button', { name: /Gleichartige Monatsbeträge bestätigt/ }).click();
    await page.getByRole('button', { name: 'Vergleichen' }).click();
    await page.getByRole('button', { name: 'Netto als private Einnahme vorbereiten' }).click();
    await page.getByRole('heading', { name: 'Neue Buchung', exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await page.getByLabel('Betrag in Euro').inputValue(), '1500,00');
    assert.match(await page.getByLabel('Beschreibung').inputValue(), /Netto aus LohnCheck/);
    assert.match(await page.locator('body').innerText(), /Buchung wird erst nach deiner Bestätigung gespeichert/);
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Organisation' }).click();
    await page.getByRole('button', { name: 'LohnCheck' }).click();
    await page.getByText('Dein lokaler Tresor', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByLabel('Passphrase (mindestens 12 Zeichen)').fill(syntheticLohnPassphrase);
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByRole('tab', { name: 'Start' }).waitFor({ timeout: 30000 });
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Datenschutz & Backup' }).click();
    const syntheticBackupPassphrase = 'browser-synthetic-backup-passphrase-2026';
    await page.getByLabel('Backup-Passphrase (mindestens 16 Zeichen)').fill(syntheticBackupPassphrase);
    await page.getByLabel('Passphrase bestätigen (für Export)').fill(syntheticBackupPassphrase);
    const backupDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Vollbackup mit Originalen erstellen' }).click();
    const backupDownload = await backupDownloadPromise;
    const backupBytes = fs.readFileSync(await backupDownload.path());
    const encryptedBackup = JSON.parse(backupBytes.toString('utf8'));
    assert.equal(encryptedBackup.format, 'lohncheck-native-backup-v2');
    assert.equal(encryptedBackup.iterations, 600000);
    assert.match(encryptedBackup.sealed, /^[0-9a-f]+$/i);
    assert.doesNotMatch(backupBytes.toString('utf8'), /synthetic-payslip\.txt|Lohnzetteltext/);
    await page.getByText(/Verschlüsseltes Vollbackup mit 1 Originalen erstellt\./).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Sperren' }).click();
    const bankChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Bankbeleg / Kontoauszug prüfen' }).click();
    await (await bankChooser).setFiles({ name: 'synthetic-bank-statement.pdf', mimeType: 'application/pdf', buffer: syntheticPdf('15.12.2026 Gehalt Beispiel GmbH +1.500,00 EUR\n16.12.2026 Kartenzahlung Supermarkt -48,90 EUR') });
    try { await page.getByText(/Bankbeleg ausgewählt/).waitFor({ timeout: 10000 }); }
    catch (error) { throw new Error(`LohnCheck bank PDF selection failed. UI: ${await page.locator('body').innerText()}; browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`); }
    await page.getByLabel('Passphrase (mindestens 12 Zeichen)').fill(syntheticLohnPassphrase);
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    try { await page.getByText('Bankzahlung prüfen · privat', { exact: true }).waitFor({ timeout: 15000 }); }
    catch (error) { throw new Error(`LohnCheck bank PDF import did not reach review. UI: ${await page.locator('body').innerText()}; browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`); }
    await page.getByRole('button', { name: 'Bankumsätze lokal erkennen' }).click();
    await page.getByRole('button', { name: /2026-12 · Netto/ }).click();
    try { await page.getByRole('button', { name: /Gehalt Beispiel GmbH/ }).click({ timeout: 5000 }); }
    catch (error) { throw new Error(`LohnCheck bank PDF transaction was not selectable. UI: ${await page.locator('body').innerText()}; browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`); }
    await page.getByRole('button', { name: /Zahlung, Richtung und Abrechnungsmonat geprüft/ }).click();
    await page.getByRole('button', { name: 'Zahlung mit Lohnzettel vergleichen' }).click();
    await page.getByText('Betrag stimmt genau überein.', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Abgleich verschlüsselt im Tresor speichern' }).click();
    await page.getByText('Letzte drei gespeicherte Gehaltsabgleiche', { exact: true }).waitFor({ timeout: 10000 });
    assert.match(await page.locator('body').innerText(), /2026-12/);
    assert.match(await page.locator('body').innerText(), /1500,00 €/);
    const bankCheckText = await page.locator('body').innerText();
    assert.match(bankCheckText, /keine Finanzbuchung erstellt/i);
    assert.match(bankCheckText, /Original verschlüsselt im privaten LohnCheck-Archiv gespeichert/);
    await page.getByRole('button', { name: 'Sperren' }).click();
    const bankImageChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Bankbeleg / Kontoauszug prüfen' }).click();
    const bankImage = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 1680;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 40px Arial'; context.fillText('15.12.2026 Gehalt Beispiel GmbH +1.500,00 EUR', 48, 900);
      return { png: canvas.toDataURL('image/png').split(',')[1], jpeg: canvas.toDataURL('image/jpeg', 0.96).split(',')[1], width: canvas.width, height: canvas.height };
    });
    await (await bankImageChooser).setFiles({ name: 'synthetic-bank-statement.png', mimeType: 'image/png', buffer: Buffer.from(bankImage.png, 'base64') });
    await page.getByText(/Bankbeleg ausgewählt/).waitFor({ timeout: 10000 });
    await page.getByLabel('Passphrase (mindestens 12 Zeichen)').fill(syntheticLohnPassphrase);
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByText('Bankzahlung prüfen · privat', { exact: true }).waitFor({ timeout: 15000 });
    await page.getByText('Letzte drei gespeicherte Gehaltsabgleiche', { exact: true }).waitFor({ timeout: 10000 });
    const bankImageSourceText = await page.getByLabel('Auszugstext (synthetische Testdaten)').inputValue();
    assert.match(bankImageSourceText, /15\.12\.2026/);
    await page.getByRole('button', { name: 'Bankumsätze lokal erkennen' }).click();
    await page.getByRole('button', { name: /2026-12 · Netto/ }).click();
    const imageIncome = page.getByRole('button', { name: /Gehalt Beispiel GmbH/ });
    await imageIncome.waitFor({ timeout: 10000 });
    await imageIncome.click();
    await page.getByRole('button', { name: /Zahlung, Richtung und Abrechnungsmonat geprüft/ }).click();
    await page.getByRole('button', { name: 'Zahlung mit Lohnzettel vergleichen' }).click();
    await page.getByText('Betrag stimmt genau überein.', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Sperren' }).click();
    const scannedBankChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Bankbeleg / Kontoauszug prüfen' }).click();
    await (await scannedBankChooser).setFiles({ name: 'synthetic-scanned-bank.pdf', mimeType: 'application/pdf', buffer: syntheticScannedPdf([{ ...bankImage, jpeg: Buffer.from(bankImage.jpeg, 'base64') }]) });
    await page.getByText(/Bankbeleg ausgewählt/).waitFor({ timeout: 10000 });
    await page.getByLabel('Passphrase (mindestens 12 Zeichen)').fill(syntheticLohnPassphrase);
    await page.getByRole('button', { name: 'Tresor öffnen / erstellen' }).click();
    await page.getByText('Bankzahlung prüfen · privat', { exact: true }).waitFor({ timeout: 15000 });
    const scannedBankSourceText = await page.getByLabel('Auszugstext (synthetische Testdaten)').inputValue();
    assert.match(scannedBankSourceText, /15\.12\.2026/);
    assert.match(await page.locator('body').innerText(), /Texterkennung \(OCR\)/);
    await page.getByRole('button', { name: 'Bankumsätze lokal erkennen' }).click();
    await page.getByRole('button', { name: /2026-12 · Netto/ }).click();
    await page.getByRole('button', { name: /Gehalt Beispiel GmbH/ }).click();
    await page.getByRole('button', { name: /Zahlung, Richtung und Abrechnungsmonat geprüft/ }).click();
    await page.getByRole('button', { name: 'Zahlung mit Lohnzettel vergleichen' }).click();
    await page.getByText('Betrag stimmt genau überein.', { exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Sperren' }).click();
    const bankCsvChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Bankbeleg / Kontoauszug prüfen' }).click();
    await (await bankCsvChooser).setFiles({
      name: 'synthetic-bank-statement.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Buchungsdatum;Buchungstext;Betrag\r\n15.12.2026;"Gehalt; Beispiel GmbH";+1.500,00 EUR\r\n', 'utf8'),
    });
    await page.getByText(/Bankbeleg ausgewählt/).waitFor({ timeout: 10000 });
    await enterLohnPassphrase(page, syntheticLohnPassphrase);
    await page.getByText('Bankzahlung prüfen · privat', { exact: true }).waitFor({ timeout: 15000 });
    const bankCsvText = await page.getByLabel('Auszugstext (synthetische Testdaten)').inputValue();
    assert.match(bankCsvText, /Gehalt; Beispiel GmbH/);
    const bankCsvStatus = await page.locator('body').innerText();
    assert.match(bankCsvStatus, /Original verschlüsselt im privaten LohnCheck-Archiv gespeichert/);
    await page.getByRole('button', { name: 'Bankumsätze lokal erkennen' }).click();
    await page.getByRole('button', { name: /Gehalt; Beispiel GmbH/ }).waitFor({ timeout: 10000 });
    const bankCsvReview = await page.locator('body').innerText();
    assert.match(bankCsvReview, /1 Zeilen erkannt · 0 unklar/);
    assert.match(bankCsvReview, /Nichts wird gebucht/);
    assert.doesNotMatch(bankCsvReview, /Betrag stimmt genau|Abweichung:/);
    await page.getByRole('button', { name: '‹ Zurück' }).click();
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('tab', { name: 'Mehr' }).waitFor({ timeout: 10000 });
    console.log('PASS integrated-lohncheck-browser: encrypted payslip archive, bank PDF text/CSV, bank photo OCR, scanned bank PDF OCR, exact payout comparison and confirmation-only booking');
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
    try {
      await page.waitForFunction(() => {
        const values = [...document.querySelectorAll('input')].map(input => input.value);
        return values.includes('24,90') && values.includes('2026-11-12') && values.some(value => /TEST.?MARKT/.test(value));
      }, null, { timeout: 30000 });
    } catch (error) {
      const state = await page.evaluate(() => ({ body: document.body.innerText.slice(-1400), inputs: [...document.querySelectorAll('input')].map(input => ({ label: input.getAttribute('aria-label'), value: input.value })) }));
      throw new Error(`Synthetic receipt OCR did not populate the unified draft: ${JSON.stringify(state)}; browserErrors=${JSON.stringify(errors)}; ${error.message}`);
    }
    // Amount/date fields are populated before the async local merchant/category
    // lookup settles in WebKit. Wait for its visible progress indicator before
    // editing the merchant or choosing a category so the user action wins.
    await page.waitForFunction(() => document.querySelectorAll('[role="progressbar"]').length === 0, null, { timeout: 30000 });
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
    await page.getByLabel('Betrag in Euro').fill('');
    await page.getByLabel('Geschäft').fill('');
    const bookingChooserPromise = page.waitForEvent('filechooser');
    await page.getByText('Bild auswählen', { exact: true }).click();
    await (await bookingChooserPromise).setFiles({ name: 'synthetic-booking-receipt.png', mimeType: 'image/png', buffer: receiptBytes });
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some(input => input.value === '24,90'), null, { timeout: 30000 });
    await page.waitForFunction(() => /Geschäft erkannt\. Bitte Kategorie auswählen\.|Kategorie vorgeschlagen anhand früher bestätigter Buchungen:|Kein gespeicherter Händlervorschlag\./.test(document.body.innerText), null, { timeout: 30000 });
    await page.getByLabel('Geschäft').fill('TEST-MARKT');
    await page.getByText('TEST-MARKT“ hinzufügen', { exact: false }).click();
    await page.getByText('Gewählt: TEST-MARKT', { exact: true }).waitFor({ timeout: 10000 });
    await page.evaluate(() => { window.__receiptCategoryClicks = 0; });
    const receiptCategoryButton = page.getByRole('button', { name: 'Lebensmittel', exact: true });
    await receiptCategoryButton.evaluate(element => element.addEventListener('click', () => { window.__receiptCategoryClicks += 1; }));
    await receiptCategoryButton.click();
    await page.getByText('Geschäft erkannt. Bitte Kategorie auswählen.', { exact: true }).waitFor({ state: 'hidden', timeout: 5000 });
    await page.evaluate(() => { window.__receiptSaveClicks = 0; });
    const receiptSaveButton = page.getByRole('button', { name: 'Buchung speichern', exact: true });
    await receiptSaveButton.evaluate(element => element.addEventListener('click', () => { window.__receiptSaveClicks += 1; }));
    await receiptSaveButton.click();
    try { await page.getByText('Buchung speichern', { exact: true }).waitFor({ state: 'hidden', timeout: 20000 }); }
    catch(error) { const testAlerts=await page.evaluate(()=>window.__HAUSHALTSAPP_SQLITE_TEST_ALERTS__||[]); const categoryState=await page.getByRole('button',{name:'Lebensmittel',exact:true}).evaluate(element=>({pressed:element.getAttribute('aria-pressed'),checked:element.getAttribute('aria-checked'),selected:element.getAttribute('aria-selected'),className:element.className,background:getComputedStyle(element).backgroundColor,text:element.textContent})).catch(()=>null); const clickCount=await page.evaluate(()=>window.__receiptCategoryClicks); const saveClickCount=await page.evaluate(()=>window.__receiptSaveClicks); const sqlite=await inspectSyntheticWebKitPreferences(page,SQL).catch(diagnosticError=>({diagnosticError:diagnosticError.message})); throw new Error(`Synthetic receipt booking did not close: ${JSON.stringify({body:(await page.locator('body').innerText()).slice(0,2500),categoryState,clickCount,saveClickCount,sqlite,testAlerts,errors,wait:error.message})}`); }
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
      const sqlite = await inspectSyntheticWebKitPreferences(page, SQL).catch(diagnosticError => ({diagnosticError:diagnosticError.message}));
      throw new Error(`Repeat merchant OCR did not prepare a review draft. UI: ${state}; SQLite diagnostic: ${JSON.stringify(sqlite)}; Browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`);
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
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('scope-shared').click();
    await page.getByRole('tab', { name: 'Start' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Aktueller Überblick: Gemeinsam'), null, { timeout: 10000 });
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('more-group-buchungen-auswertungen').click();
    await page.getByRole('button', { name: 'Buchungsjournal' }).click();
    await page.waitForFunction(() => document.body.innerText.includes('Buchungen durchsuchen'), null, { timeout: 10000 });
    const sharedJournalText = await page.locator('body').innerText();
    assert.doesNotMatch(sharedJournalText, /TEST.?MARKT|synthetic-receipt\.png|Belege: 1/, 'private receipt leaked into the shared finance journal');
    await page.getByRole('tab', { name: 'Finanzen' }).click();
    await page.getByTestId('scope-private').click();
    await page.getByRole('tab', { name: 'Start' }).click();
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
    assert.match(scannedText, /PDF: Textseiten und 2 gescannte Seite/);

    const hybridChooserPromise = page.waitForEvent('filechooser');
    await page.getByText('PDF oder Bilddatei auswählen', { exact: true }).click();
    const hybridChooser = await hybridChooserPromise;
    const totalScan = scanPages[1];
    await hybridChooser.setFiles({ name: 'synthetic-hybrid-receipt.pdf', mimeType: 'application/pdf', buffer: syntheticHybridPdf('TESTMARKT\n12.11.2026\nBrot 4,90 EUR', { jpeg: Buffer.from(totalScan.jpeg, 'base64'), width: totalScan.width, height: totalScan.height }) });
    await page.getByText('Ausgewählt: synthetic-hybrid-receipt.pdf', { exact: true }).waitFor({ timeout: 10000 });
    try { await page.waitForFunction(() => document.body.innerText.includes('PDF: Textseiten und 1 gescannte Seite'), null, { timeout: 60000 }); }
    catch (error) {
      const state = await page.locator('body').innerText().catch(() => 'UI nicht verfügbar');
      throw new Error(`Hybrid text/scanned PDF did not prepare a review draft. UI: ${state}; Browser errors: ${errors.join('; ') || 'none'}; wait: ${error.message}`);
    }
    const hybridText = await page.locator('body').innerText();
    assert.match(hybridText, /TESTMARKT/, 'searchable PDF page text was dropped');
    assert.match(hybridText, /24,90/, 'OCR from the scanned PDF page was dropped');
    assert.match(hybridText, /Textseiten und 1 gescannte Seite/, 'hybrid PDF processing was not described accurately');
    await page.getByRole('tab', { name: 'Mehr' }).click();
    const categoriesMenuGroup = page.getByRole('button', { name: 'Kategorien & Ansicht' });
    assert.equal(await categoriesMenuGroup.getAttribute('aria-expanded'), 'false');
    await categoriesMenuGroup.click();
    assert.equal(await categoriesMenuGroup.getAttribute('aria-expanded'), 'true');
    await page.getByRole('button', { name: 'Kategorien', exact: true }).click();
    await page.getByRole('heading', { name: 'Kategorien', exact: true }).waitFor({ timeout: 10000 });
    const categoryName = page.getByLabel('Name der neuen Kategorie');
    await categoryName.fill('SYNTHETIC_PARENT');
    await page.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
    await page.getByRole('button', { name: 'SYNTHETIC_PARENT', exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'SYNTHETIC_PARENT', exact: true }).click();
    await categoryName.fill('SYNTHETIC_CHILD');
    await page.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
    const parentToggle = page.getByRole('button', { name: 'Aufklappen: SYNTHETIC_PARENT' });
    assert.equal(await parentToggle.getAttribute('aria-expanded'), 'false');
    await parentToggle.click();
    const expandedParentToggle = page.getByRole('button', { name: 'Zuklappen: SYNTHETIC_PARENT' });
    assert.equal(await expandedParentToggle.getAttribute('aria-expanded'), 'true');
    const childActionsToggle = page.getByRole('button', { name: 'Aktionen: SYNTHETIC_CHILD' });
    assert.equal(await childActionsToggle.getAttribute('aria-expanded'), 'false');
    await childActionsToggle.click();
    assert.equal(await childActionsToggle.getAttribute('aria-expanded'), 'true');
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
    console.log(JSON.stringify({ result: 'PASS', browser: browserName, sqliteTestBackend, expandedAccessibilityControls, homeAndPlanningDisclosureStates: true, syntheticScopePersistenceAcrossReload: true, syntheticReceiptImage: true, storedReceiptPreviewDecoded: receiptPreview, syntheticTextPdfLocalExtraction: true, syntheticScannedPdfLocalOcr: true, recognizedProposalVisible: true, editableFieldsPrefilled: true, repeatMerchantCategorySuggestion: true, categoryParentChildCreateArchiveRestore: true, ocrElapsedMs, browserHeapBytes, transientBlobRequests, externalRequests, errors }, null, 2));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });

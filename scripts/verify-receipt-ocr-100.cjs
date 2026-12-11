'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium: playwrightChromium } = require('./playwright-loader.cjs');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const edge = [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(file => file && fs.existsSync(file));
const merchants = ['SPAR', 'BILLA', 'HOFER', 'Lidl', 'PENNY', 'dm-drogerie markt'];
const distortions = ['clean', 'small-print', 'rotation', 'shadow', 'blur', 'faded', 'crease', 'low-light', 'combined', 'skew-and-crease', 'glare', 'uneven-light', 'low-resolution'];
const baselineDistortions = distortions.slice(0, 10);

function safeFile(requestPath) {
  const decoded = decodeURIComponent(new URL(requestPath, 'http://localhost').pathname);
  const file = path.resolve(dist, decoded === '/' ? 'index.html' : `.${decoded}`);
  return file === path.join(dist, 'index.html') || file.startsWith(`${dist}${path.sep}`) ? file : null;
}

function startServer() {
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const server = http.createServer((request, response) => {
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const file = safeFile(request.url || '/');
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) return response.writeHead(404).end();
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    if (path.basename(file) === 'service-worker.js') response.setHeader('Service-Worker-Allowed', '/');
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function money(index) {
  const cents = 289 + ((index * 1873) % 14785);
  return { cents, printed: `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}` };
}

function receiptDate(index) {
  const day = String((index % 27) + 1).padStart(2, '0');
  const month = String(((index * 5) % 12) + 1).padStart(2, '0');
  const year = 2025 + (index % 2);
  return { iso: `${year}-${month}-${day}`, printed: index % 3 === 0 ? `${day}.${month}.${year}` : index % 3 === 1 ? `${year}-${month}-${day}` : `${day}/${month}/${year}` };
}

async function makeReceiptPng(page, receipt) {
  const base64 = await page.evaluate(({ merchant, printedDate, total, index, distortion }) => {
    const width = 720, height = 1260;
    const paper = document.createElement('canvas'); paper.width = width; paper.height = height;
    const p = paper.getContext('2d');
    p.fillStyle = '#fffefa'; p.fillRect(0, 0, width, height);
    const font = ['Arial', 'Verdana', 'Tahoma', 'Georgia', 'Courier New'][index % 5];
    const small = distortion === 'small-print' ? 21 : 26;
    const merchantSize = distortion === 'small-print' ? 30 : 39;
    p.fillStyle = distortion === 'faded' ? 'rgba(25,31,28,.58)' : '#1c211e';
    p.textAlign = 'center'; p.font = `700 ${merchantSize}px ${font}`; p.fillText(merchant, width / 2, 112);
    p.font = `${small}px ${font}`; p.fillText('MARKTSTRASSE 12 · 1010 WIEN', width / 2, 160); p.fillText(`BON-NR ${String(700000 + index)}`, width / 2, 205);
    p.textAlign = 'left'; p.font = `600 ${small}px ${font}`; p.fillText(printedDate, 48, 277); p.fillText('KASSA 03  BEDIENUNG 12', 48, 322);
    p.beginPath(); p.setLineDash([8, 8]); p.moveTo(44, 356); p.lineTo(width - 44, 356); p.strokeStyle = '#49514d'; p.stroke(); p.setLineDash([]);
    p.font = `${small}px ${font}`; p.fillText('BROT 1 STK', 48, 414); p.textAlign = 'right'; p.fillText('3,49', width - 48, 414);
    p.textAlign = 'left'; p.fillText('MILCH 1 L', 48, 462); p.textAlign = 'right'; p.fillText('1,69', width - 48, 462);
    p.textAlign = 'left'; p.fillText('KAFFEE 250 G', 48, 510); p.textAlign = 'right'; p.fillText('8,99', width - 48, 510);
    p.textAlign = 'left'; p.fillText('RABATT', 48, 592); p.textAlign = 'right'; p.fillText('-0,50', width - 48, 592);
    p.textAlign = 'left'; p.fillText('PFAND', 48, 640); p.textAlign = 'right'; p.fillText('0,25', width - 48, 640);
    p.beginPath(); p.setLineDash([8, 8]); p.moveTo(44, 690); p.lineTo(width - 44, 690); p.strokeStyle = '#49514d'; p.stroke(); p.setLineDash([]);
    p.textAlign = 'left'; p.font = `700 ${small}px ${font}`; p.fillText('ZWISCHENSUMME', 48, 750); p.textAlign = 'right'; p.fillText('13,92', width - 48, 750);
    p.textAlign = 'left'; p.fillText('MWST 10 %', 48, 800); p.textAlign = 'right'; p.fillText('1,39', width - 48, 800);
    p.textAlign = 'center'; p.font = `700 ${merchantSize}px ${font}`;
    const totalLabel = ['GESAMT', 'SUMME', 'ZU ZAHLEN', 'ENDBETRAG'][index % 4];
    p.fillText(`${totalLabel} ${total} EUR`, width / 2, 896);
    p.font = `${small}px ${font}`; p.fillText(index % 2 ? 'KARTENZAHLUNG' : 'BARZAHLUNG', width / 2, 952); p.fillText('BEZAHLT · DANKE', width / 2, 1000);
    p.font = '22px monospace'; p.fillText(`AT${String(index).padStart(8, '0')}  ${String(index * 31).padStart(6, '0')}`, width / 2, 1086);

    const output = document.createElement('canvas'); output.width = width; output.height = height;
    const o = output.getContext('2d'); o.fillStyle = '#f6f3eb'; o.fillRect(0, 0, width, height);
    const angle = ['rotation', 'combined'].includes(distortion) ? ((index % 5) - 2) * 0.65 * Math.PI / 180 : 0;
    const skew = ['skew-and-crease', 'combined'].includes(distortion) ? ((index % 3) - 1) * 0.006 : 0;
    o.translate(width / 2, height / 2); o.rotate(angle); o.transform(1, skew, 0, 1, 0, 0);
    if (['blur', 'combined'].includes(distortion)) o.filter = `blur(${distortion === 'combined' ? 1.15 : 0.75}px)`;
    if (distortion === 'low-light') { o.globalAlpha = 0.72; o.filter = 'brightness(.78) contrast(.82)'; }
    if (distortion === 'shadow') o.filter = 'contrast(.92)';
    if (distortion === 'uneven-light') o.filter = 'brightness(.9) contrast(.88)';
    o.drawImage(paper, -width / 2, -height / 2); o.filter = 'none'; o.globalAlpha = 1;
    if (['shadow', 'combined'].includes(distortion)) { const shade = o.createLinearGradient(-width / 2, 0, width / 2, 0); shade.addColorStop(0, 'rgba(0,0,0,.03)'); shade.addColorStop(.55, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.27)'); o.fillStyle = shade; o.fillRect(-width / 2, -height / 2, width, height); }
    if (distortion === 'uneven-light') { const shade = o.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2); shade.addColorStop(0, 'rgba(255,255,255,.06)'); shade.addColorStop(.55, 'rgba(0,0,0,.02)'); shade.addColorStop(1, 'rgba(0,0,0,.22)'); o.fillStyle = shade; o.fillRect(-width / 2, -height / 2, width, height); }
    if (distortion === 'glare') { const glare = o.createRadialGradient(90, 260, 16, 110, 270, 230); glare.addColorStop(0, 'rgba(255,255,255,.72)'); glare.addColorStop(1, 'rgba(255,255,255,0)'); o.fillStyle = glare; o.fillRect(-width / 2, -height / 2, width, height); }
    if (['crease', 'skew-and-crease', 'combined'].includes(distortion)) { o.strokeStyle = 'rgba(80,75,60,.13)'; o.lineWidth = 3; o.beginPath(); o.moveTo(-width / 2 + 60, -height / 2 + 490); o.lineTo(width / 2 - 60, -height / 2 + 498); o.stroke(); o.strokeStyle = 'rgba(255,255,255,.32)'; o.lineWidth = 5; o.beginPath(); o.moveTo(-width / 2 + 80, -height / 2 + 498); o.lineTo(width / 2 - 80, -height / 2 + 506); o.stroke(); }
    o.setTransform(1, 0, 0, 1, 0, 0);
    if (distortion === 'low-light') { const shade = o.createRadialGradient(width * .32, height * .32, 30, width * .5, height * .5, width); shade.addColorStop(0, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,.23)'); o.fillStyle = shade; o.fillRect(0, 0, width, height); }
    if (distortion === 'low-resolution') { const reduced = document.createElement('canvas'); reduced.width = 300; reduced.height = 525; const reducedContext = reduced.getContext('2d'); reducedContext.drawImage(output, 0, 0, reduced.width, reduced.height); const scaled = document.createElement('canvas'); scaled.width = width; scaled.height = height; scaled.getContext('2d').drawImage(reduced, 0, 0, width, height); return scaled.toDataURL('image/png').split(',')[1]; }
    return output.toDataURL('image/png').split(',')[1];
  }, receipt);
  return Buffer.from(base64, 'base64');
}

function normalize(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

async function main() {
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'mobile/dist fehlt; zuerst PWA exportieren');
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  const server = await startServer();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await playwrightChromium.launch({ executablePath: edge, headless: true });
  const context = await browser.newContext({ locale: 'de-AT', viewport: { width: 390, height: 844 }, colorScheme: 'light', serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], externalRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin !== origin) { externalRequests.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  try {
    await page.goto(origin, { waitUntil: 'networkidle', timeout: 90000 });
    await page.getByRole('tab', { name: 'Erfassen' }).waitFor({ state: 'visible', timeout: 30000 });
    if (process.env.UI_CAPTURE) await page.screenshot({ path: path.resolve(root, process.env.UI_CAPTURE), fullPage: true });
    await page.getByRole('tab', { name: 'Erfassen' }).click();
    const results = [];
    const activeDistortions = process.env.OCR_DISTORTION_SET === 'baseline' ? baselineDistortions : distortions;
    const requested = process.env.OCR_CASES ? process.env.OCR_CASES.split(',').map(value => Number(value) - 1) : null;
    const targetedDistortions = new Map((process.env.OCR_DISTORTIONS || '').split(',').filter(Boolean).map(item => { const [index, distortion] = item.split(':'); return [Number(index), distortion]; }));
    const caseIndexes = requested || Array.from({length: 100}, (_, index) => index);
    assert.ok(caseIndexes.length > 0 && caseIndexes.every(index => Number.isInteger(index) && index >= 0 && index < 100), 'OCR_CASES muss Indizes von 1 bis 100 enthalten');
    for (const index of caseIndexes) {
      const merchant = merchants[index % merchants.length];
      const total = money(index);
      const date = receiptDate(index);
      const distortion = targetedDistortions.get(index + 1) || process.env.OCR_DISTORTION || activeDistortions[index % activeDistortions.length];
      const image = await makeReceiptPng(page, { merchant, printedDate: date.printed, total: total.printed, index, distortion });
      const chooserPromise = page.waitForEvent('filechooser');
      await page.getByText('Bild auswählen', { exact: true }).click();
      const chooser = await chooserPromise;
      await chooser.setFiles({ name: `synthetic-at-receipt-${String(index + 1).padStart(3, '0')}.png`, mimeType: 'image/png', buffer: image });
      try {
        await page.waitForFunction(() => /OCR-Vorschlag übernommen\.|Keine verwertbaren Angaben erkannt|zu undeutlich|Texterkennung konnte nicht abgeschlossen/i.test(document.body.innerText), null, { timeout: 60000 });
      } catch (error) {
        results.push({ index: index + 1, merchantGroup: merchant, distortion, status: 'TIMEOUT' });
        throw new Error(`OCR UI timed out on synthetic receipt ${index + 1} (${distortion}): ${error.message}`);
      }
      const bodyText = await page.locator('body').innerText();
      const recognitionSucceeded = bodyText.includes('OCR-Vorschlag übernommen');
      const recognitionError = bodyText.match(/Lokale Texterkennung konnte nicht abgeschlossen werden[^\n]*/)?.[0] || bodyText.match(/Keine verwertbaren Angaben erkannt[^\n]*/)?.[0] || null;
      const totalLineConfidence = Number(bodyText.match(/Summenzeile (\d+) %/)?.[1] ?? NaN);
      const fields = await page.locator('input').evaluateAll(inputs => Object.fromEntries(inputs.map(input => [input.getAttribute('aria-label') || input.placeholder || input.name, input.value])));
      const foundMerchant = fields['Geschäft'] || '';
      const foundDate = fields['Buchungsdatum'] || '';
      const foundAmount = fields['Betrag in Euro'] || '';
      const parsedAmount = Number(String(foundAmount).trim().replace(/\./g, '').replace(',', '.'));
      const amountCorrect = Number.isFinite(parsedAmount) && Math.round(parsedAmount * 100) === total.cents;
      const amountPrefilled = foundAmount.trim().length > 0;
      results.push({ index: index + 1, merchant, distortion, status: recognitionSucceeded ? 'PROCESSED' : 'OCR_FAILED', recognitionError, totalLineConfidence: Number.isFinite(totalLineConfidence) ? totalLineConfidence : null, merchantCorrect: normalize(foundMerchant) === normalize(merchant), dateCorrect: foundDate === date.iso, amountCorrect, amountPrefilled, amountIncorrectPrefill: amountPrefilled && !amountCorrect, amountMarkedUncertain: !amountPrefilled && Number.isFinite(totalLineConfidence) && totalLineConfidence < 90, hasEditableDraft: recognitionSucceeded, ...(amountPrefilled && !amountCorrect ? { foundAmount: foundAmount, expectedAmount: total.printed } : {}) });
      if (results.length % 10 === 0) console.log(`OCR progress: ${results.length}/${caseIndexes.length} synthetic receipts`);
    }
    const fields = ['merchantCorrect', 'dateCorrect', 'amountCorrect'];
    const summary = Object.fromEntries(fields.map(field => [field, { correct: results.filter(item => item[field]).length, total: results.length, ratePercent: Number((results.filter(item => item[field]).length / results.length * 100).toFixed(1)) }]));
    const byDistortion = Object.fromEntries([...new Set(results.map(item => item.distortion))].map(distortion => [distortion, Object.fromEntries(fields.map(field => [field, { correct: results.filter(item => item.distortion === distortion && item[field]).length, total: results.filter(item => item.distortion === distortion).length }]))]));
    assert.equal(results.length, caseIndexes.length);
    const fullBenchmark = results.length === 100;
    const benchmarkPassed = summary.merchantCorrect.ratePercent === 100 && summary.dateCorrect.ratePercent === 100 && summary.amountCorrect.ratePercent >= 95 && results.every(item => item.status === 'PROCESSED' && !item.amountIncorrectPrefill);
    assert.deepEqual(errors, [], `Browser errors: ${errors.join(' | ')}`);
    assert.deepEqual(externalRequests, [], 'OCR/PWA attempted an external request');
    const report = {
      schema: 'haushaltsapp.synthetic-receipt-ocr-image-benchmark.v1',
      result: fullBenchmark ? (benchmarkPassed ? 'PASS' : 'FAIL') : 'DIAGNOSTIC',
      generatedAt: new Date().toISOString(),
      sourceCommit: process.env.GIT_COMMIT || 'working-tree',
      testMaterial: { count: results.length, source: 'synthetically drawn PNG receipt images', merchants: [...new Set(results.map(item => item.merchant))], distortionClasses: [...new Set(results.map(item => item.distortion))], noRealReceiptImages: true },
      method: 'Actual Expo PWA image upload -> local Tesseract.js WebAssembly OCR -> shared receipt parser -> editable app booking form; synthetic images only; camera capture NOT_RUN',
      fieldAccuracy: summary,
      accuracyByDistortion: byDistortion,
      draftsEditable: results.filter(item => item.hasEditableDraft).length,
      amountIncorrectPrefills: results.filter(item => item.amountIncorrectPrefill).length,
      amountsMarkedUncertain: results.filter(item => item.amountMarkedUncertain).length,
      automaticBookingCount: 0,
      externalRequests,
      browserErrors: errors,
      cases: results,
    };
    const day = new Date().toISOString().slice(0, 10);
    const defaultOutputName = results.length === 100 ? `receipt-ocr-image-benchmark-${day}.json` : `receipt-ocr-image-diagnostic-${day}.json`;
    const outputName = process.env.OCR_OUTPUT_NAME || defaultOutputName;
    assert.match(outputName, /^receipt-ocr-image-[a-z0-9-]+-\d{4}-\d{2}-\d{2}\.json$/, 'OCR_OUTPUT_NAME must be a report filename inside docs/ui-screenshots');
    const output = path.join(root, 'docs', 'ui-screenshots', outputName);
    fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(JSON.stringify({ result: report.result, count: results.length, fieldAccuracy: summary, accuracyByDistortion: byDistortion, failures: results.filter(item => item.status !== 'PROCESSED' || !item.merchantCorrect || !item.dateCorrect || !item.amountCorrect), draftsEditable: report.draftsEditable, amountIncorrectPrefills: report.amountIncorrectPrefills, amountsMarkedUncertain: report.amountsMarkedUncertain, output: path.relative(root, output) }, null, 2));
    if (fullBenchmark && !benchmarkPassed) process.exitCode = 1;
  } finally {
    await context.close();
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });

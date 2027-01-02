'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium: playwrightChromium } = require('./playwright-loader.cjs');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const tesseractBrowserBundle = path.join(root, 'mobile', 'node_modules', 'tesseract.js', 'dist', 'tesseract.min.js');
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
    if (new URL(request.url || '/', 'http://localhost').pathname === '/__debug/tesseract.min.js' && process.env.OCR_CAPTURE_RAW === '1') {
      response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      return fs.createReadStream(tesseractBrowserBundle).pipe(response);
    }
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
  const base64 = await page.evaluate(({ merchant, printedDate, total, index, distortion, layout }) => {
    const width = 720, height = 1260;
    const paper = document.createElement('canvas'); paper.width = width; paper.height = height;
    const p = paper.getContext('2d');
    p.fillStyle = '#fffefa'; p.fillRect(0, 0, width, height);
    const font = ['Arial', 'Verdana', 'Tahoma', 'Georgia', 'Courier New'][index % 5];
    const small = distortion === 'small-print' ? 21 : 26;
    const merchantSize = distortion === 'small-print' ? 30 : 39;
    p.fillStyle = distortion === 'faded' ? 'rgba(25,31,28,.58)' : '#1c211e';
    const left = layout === 'narrow-column' ? 82 : 48;
    const right = width - left;
    p.textAlign = layout === 'left-header' ? 'left' : 'center'; p.font = `700 ${merchantSize}px ${font}`; p.fillText(merchant, layout === 'left-header' ? left : width / 2, 112);
    p.font = `${small}px ${font}`;
    if (layout === 'split-header') {
      p.textAlign = 'left'; p.fillText('MARKTSTRASSE 12', left, 160); p.textAlign = 'right'; p.fillText('1010 WIEN', right, 160);
      p.textAlign = 'left'; p.fillText(`BON-NR ${String(700000 + index)}`, left, 205);
    } else {
      p.textAlign = 'center'; p.fillText('MARKTSTRASSE 12 · 1010 WIEN', width / 2, 160); p.fillText(`BON-NR ${String(700000 + index)}`, width / 2, 205);
    }
    p.textAlign = 'left'; p.font = `600 ${small}px ${font}`; p.fillText(printedDate, 48, 277); p.fillText('KASSA 03  BEDIENUNG 12', 48, 322);
    p.beginPath(); p.setLineDash([8, 8]); p.moveTo(44, 356); p.lineTo(width - 44, 356); p.strokeStyle = '#49514d'; p.stroke(); p.setLineDash([]);
    p.font = `${small}px ${font}`; p.fillText('BROT 1 STK', 48, 414); p.textAlign = 'right'; p.fillText('3,49', width - 48, 414);
    p.textAlign = 'left'; p.fillText('MILCH 1 L', 48, 462); p.textAlign = 'right'; p.fillText('1,69', width - 48, 462);
    p.textAlign = 'left'; p.fillText('KAFFEE 250 G', 48, 510); p.textAlign = 'right'; p.fillText('8,99', width - 48, 510);
    p.textAlign = 'left'; p.fillText('RABATT', 48, 592); p.textAlign = 'right'; p.fillText('-0,50', width - 48, 592);
    p.textAlign = 'left'; p.fillText('PFAND', 48, 640); p.textAlign = 'right'; p.fillText('0,25', width - 48, 640);
    p.beginPath(); p.setLineDash([8, 8]); p.moveTo(44, 690); p.lineTo(width - 44, 690); p.strokeStyle = '#49514d'; p.stroke(); p.setLineDash([]);
    p.textAlign = 'left'; p.font = `700 ${small}px ${font}`; p.fillText('ZWISCHENSUMME', left, 750); p.textAlign = 'right'; p.fillText('13,92', right, 750);
    p.textAlign = 'left'; p.fillText('MWST 10 %', left, 800); p.textAlign = 'right'; p.fillText('1,39', right, 800);
    const totalLabel = ['GESAMT', 'SUMME', 'ZU ZAHLEN', 'ENDBETRAG'][index % 4];
    if (layout === 'boxed-total') {
      p.strokeStyle = '#303630'; p.lineWidth = 3; p.strokeRect(left - 8, 844, right - left + 16, 92);
      p.textAlign = 'left'; p.font = `700 ${small}px ${font}`; p.fillText(totalLabel, left + 8, 900);
      p.textAlign = 'right'; p.font = `700 ${merchantSize}px ${font}`; p.fillText(`${total} EUR`, right - 8, 900);
    } else {
      p.textAlign = layout === 'left-header' ? 'left' : 'center'; p.font = `700 ${merchantSize}px ${font}`;
      p.fillText(`${totalLabel} ${total} EUR`, layout === 'left-header' ? left : width / 2, 896);
    }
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
  page.on('console', message => { if (message.type() === 'error' && !(process.env.OCR_CAPTURE_RAW === '1' && /^Estimating resolution as \d+$/.test(message.text()))) errors.push(message.text()); });
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin !== origin) { externalRequests.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  try {
    await page.goto(origin, { waitUntil: 'networkidle', timeout: 90000 });
    await page.getByRole('tab', { name: 'Erfassen' }).waitFor({ state: 'visible', timeout: 30000 });
    if (process.env.OCR_CAPTURE_RAW === '1') {
      assert.ok(fs.existsSync(tesseractBrowserBundle), 'Lokale Tesseract-Diagnosebibliothek fehlt');
      await page.addScriptTag({ url: `${origin}/__debug/tesseract.min.js` });
      await page.evaluate(async () => {
        window.__syntheticOcrDiagnosticWorker = await window.Tesseract.createWorker('deu', 1, {
          workerPath: new URL('ocr/worker.min.js', location.href).href,
          corePath: new URL('ocr/core/tesseract-core-lstm.wasm.js', location.href).href,
          langPath: new URL('ocr/lang/4.0.0_best_int', location.href).href,
          gzip: true,
          workerBlobURL: false,
          logger: () => {},
        });
      });
    }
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
      const layouts = ['centered', 'left-header', 'split-header', 'narrow-column', 'boxed-total'];
      const layout = layouts[index % layouts.length];
      const distortion = targetedDistortions.get(index + 1) || process.env.OCR_DISTORTION || activeDistortions[index % activeDistortions.length];
      const image = await makeReceiptPng(page, { merchant, printedDate: date.printed, total: total.printed, index, distortion, layout });
      const rawOcrText = process.env.OCR_CAPTURE_RAW === '1' ? await page.evaluate(async base64 => {
        const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
        const result = await window.__syntheticOcrDiagnosticWorker.recognize(bytes, { rotateAuto: true }, { blocks: true });
        return result.data.text;
      }, image.toString('base64')) : undefined;
      const rawTotalCropText = process.env.OCR_CAPTURE_RAW === '1' ? await page.evaluate(async base64 => {
        const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        try {
          const top = Math.floor(bitmap.height * 0.61), cropHeight = Math.floor(bitmap.height * 0.2);
          const output = {};
          const variants = [
            ['normal', 0.61, 0.2, 2, 'none'],
            ['contrast', 0.61, 0.2, 2, 'grayscale(1) contrast(1.8) brightness(1.08)'],
            ['tight', 0.655, 0.14, 3, 'none'],
            ['tightContrast', 0.655, 0.14, 3, 'grayscale(1) contrast(1.4) brightness(1.04)'],
          ];
          for (const [name, topRatio, heightRatio, scale, filter] of variants) {
            const cropTop = Math.floor(bitmap.height * topRatio), cropHeight = Math.floor(bitmap.height * heightRatio);
            const crop = new OffscreenCanvas(bitmap.width * scale, cropHeight * scale);
            const context = crop.getContext('2d');
            context.filter = filter;
            context.drawImage(bitmap, 0, cropTop, bitmap.width, cropHeight, 0, 0, crop.width, crop.height);
            context.filter = 'none';
            const result = await window.__syntheticOcrDiagnosticWorker.recognize(crop, { rotateAuto: false }, { blocks: true });
            const totalLineConfidence = (result.data.blocks || []).flatMap(block => block.paragraphs || []).flatMap(paragraph => paragraph.lines || []).filter(line => /\b(?:zu\s+zahlen|zahlbetrag|zahl\s*betrag|endbetrag|gesamt(?:betrag|summe)?|summe|total|rechnungsbetrag|betrag)\b/i.test(line.text || '') && Number.isFinite(line.confidence)).map(line => line.confidence);
            output[name] = { text: result.data.text, confidence: result.data.confidence, totalLineConfidence: totalLineConfidence.length ? Math.round(Math.min(...totalLineConfidence)) : null };
          }
          const preparedScale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
          const prepared = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * preparedScale)), Math.max(1, Math.round(bitmap.height * preparedScale)));
          const preparedContext = prepared.getContext('2d');
          preparedContext.filter = 'grayscale(1) contrast(1.2)';
          preparedContext.drawImage(bitmap, 0, 0, prepared.width, prepared.height);
          output.appPrepared = {};
          for (const [name, topRatio, heightRatio, scale, filter] of variants) {
            const cropTop = Math.floor(prepared.height * topRatio), cropHeight = Math.floor(prepared.height * heightRatio);
            const crop = new OffscreenCanvas(prepared.width * scale, cropHeight * scale);
            const context = crop.getContext('2d');
            context.filter = filter;
            context.drawImage(prepared, 0, cropTop, prepared.width, cropHeight, 0, 0, crop.width, crop.height);
            const result = await window.__syntheticOcrDiagnosticWorker.recognize(crop, { rotateAuto: true }, { blocks: true });
            const confidence = (result.data.blocks || []).flatMap(block => block.paragraphs || []).flatMap(paragraph => paragraph.lines || []).filter(line => /\b(?:zu\s+zahlen|zahlbetrag|zahl\s*betrag|endbetrag|gesamt(?:betrag|summe)?|summe|total|rechnungsbetrag|betrag)\b/i.test(line.text || '') && Number.isFinite(line.confidence)).map(line => line.confidence);
            output.appPrepared[name] = { text: result.data.text, confidence: result.data.confidence, totalLineConfidence: confidence.length ? Math.round(Math.min(...confidence)) : null };
          }
          return output;
        } finally { bitmap.close?.(); }
      }, image.toString('base64')) : undefined;
      // Start every case from a blank, user-correctable draft so a failed OCR pass
      // cannot inherit the previous receipt's amount, date or merchant.
      await page.getByLabel('Betrag in Euro').fill('');
      await page.getByLabel('Buchungsdatum').fill('');
      await page.getByLabel('Geschäft').fill('');
      const chooserPromise = page.waitForEvent('filechooser');
      await page.getByRole('button', { name: 'Bild auswählen', exact: true }).click();
      const chooser = await chooserPromise;
      await chooser.setFiles({ name: `synthetic-at-receipt-${String(index + 1).padStart(3, '0')}.png`, mimeType: 'image/png', buffer: image });
      try {
        await page.waitForFunction(() => /OCR-Vorschlag übernommen\.|Keine verwertbaren Angaben erkannt|zu undeutlich|Lokale Texterkennung fehlgeschlagen/i.test(document.body.innerText), null, { timeout: 60000 });
      } catch (error) {
        results.push({ index: index + 1, merchantGroup: merchant, layout, distortion, status: 'TIMEOUT' });
        throw new Error(`OCR UI timed out on synthetic receipt ${index + 1} (${layout}, ${distortion}): ${error.message}`);
      }
      const bodyText = await page.locator('body').innerText();
      const recognitionSucceeded = bodyText.includes('OCR-Vorschlag übernommen');
      const recognitionError = bodyText.match(/Lokale Texterkennung fehlgeschlagen[^\n]*/)?.[0] || bodyText.match(/Keine verwertbaren Angaben erkannt[^\n]*/)?.[0] || null;
      const totalLineConfidence = Number(bodyText.match(/Summenzeile (\d+) %/)?.[1] ?? NaN);
      const fields = await page.locator('input').evaluateAll(inputs => Object.fromEntries(inputs.map(input => [input.getAttribute('aria-label') || input.placeholder || input.name, input.value])));
      const foundMerchant = fields['Geschäft'] || '';
      const foundDate = fields['Buchungsdatum'] || '';
      const foundAmount = fields['Betrag in Euro'] || '';
      const parsedAmount = Number(String(foundAmount).trim().replace(/\./g, '').replace(',', '.'));
      const amountCorrect = Number.isFinite(parsedAmount) && Math.round(parsedAmount * 100) === total.cents;
      const amountPrefilled = foundAmount.trim().length > 0;
      results.push({ index: index + 1, merchant, foundMerchant, layout, distortion, status: recognitionSucceeded ? 'PROCESSED' : 'OCR_FAILED', recognitionError, expectedDate: date.iso, foundDate, expectedAmount: total.printed, foundAmount, totalLineConfidence: Number.isFinite(totalLineConfidence) ? totalLineConfidence : null, ...(rawOcrText === undefined ? {} : { rawOcrText, rawTotalCropText }), merchantCorrect: normalize(foundMerchant) === normalize(merchant), dateCorrect: foundDate === date.iso, amountCorrect, amountPrefilled, amountIncorrectPrefill: amountPrefilled && !amountCorrect, amountMarkedUncertain: !amountPrefilled, hasEditableDraft: recognitionSucceeded });
      if (results.length % 10 === 0) console.log(`OCR progress: ${results.length}/${caseIndexes.length} synthetic receipts`);
    }
    const fields = ['merchantCorrect', 'dateCorrect', 'amountCorrect'];
    const summary = Object.fromEntries(fields.map(field => [field, { correct: results.filter(item => item[field]).length, total: results.length, ratePercent: Number((results.filter(item => item[field]).length / results.length * 100).toFixed(1)) }]));
    const byDistortion = Object.fromEntries([...new Set(results.map(item => item.distortion))].map(distortion => [distortion, Object.fromEntries(fields.map(field => [field, { correct: results.filter(item => item.distortion === distortion && item[field]).length, total: results.filter(item => item.distortion === distortion).length }]))]));
    const byLayout = Object.fromEntries([...new Set(results.map(item => item.layout))].map(layout => [layout, Object.fromEntries(fields.map(field => [field, { correct: results.filter(item => item.layout === layout && item[field]).length, total: results.filter(item => item.layout === layout).length }]))]));
    assert.equal(results.length, caseIndexes.length);
    const fullBenchmark = results.length === 100;
    const benchmarkPassed = summary.merchantCorrect.ratePercent === 100 && summary.dateCorrect.ratePercent === 100 && summary.amountCorrect.ratePercent >= 95 && results.every(item => item.status === 'PROCESSED' && !item.amountIncorrectPrefill);
    assert.equal(results.filter(item => item.amountIncorrectPrefill).length, 0, 'OCR must leave an uncertain total blank instead of pre-filling a wrong amount');
    assert.deepEqual(errors, [], `Browser errors: ${errors.join(' | ')}`);
    assert.deepEqual(externalRequests, [], 'OCR/PWA attempted an external request');
    const report = {
      schema: 'haushaltsapp.synthetic-receipt-ocr-image-benchmark.v1',
      result: fullBenchmark ? (benchmarkPassed ? 'PASS' : 'FAIL') : 'DIAGNOSTIC',
      generatedAt: new Date().toISOString(),
      sourceCommit: process.env.GIT_COMMIT || 'working-tree',
      testMaterial: { count: results.length, source: 'synthetically drawn PNG receipt images', merchants: [...new Set(results.map(item => item.merchant))], layouts: [...new Set(results.map(item => item.layout))], distortionClasses: [...new Set(results.map(item => item.distortion))], noRealReceiptImages: true },
      method: 'Actual Expo PWA image upload -> local Tesseract.js WebAssembly OCR -> shared receipt parser -> editable app booking form; synthetic images only; camera capture NOT_RUN',
      fieldAccuracy: summary,
      accuracyByDistortion: byDistortion,
      accuracyByLayout: byLayout,
      draftsEditable: results.filter(item => item.hasEditableDraft).length,
      merchantIncorrectPrefills: results.filter(item => item.foundMerchant && !item.merchantCorrect).length,
      merchantsNotRecognized: results.filter(item => !item.foundMerchant).length,
      dateIncorrectPrefills: results.filter(item => item.foundDate && !item.dateCorrect).length,
      datesNotRecognized: results.filter(item => !item.foundDate).length,
      amountIncorrectPrefills: results.filter(item => item.amountIncorrectPrefill).length,
      amountsNotRecognized: results.filter(item => !item.amountPrefilled).length,
      amountsMarkedUncertain: results.filter(item => item.amountMarkedUncertain).length,
      ocrProcessingFailures: results.filter(item => item.status !== 'PROCESSED').length,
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
    console.log(JSON.stringify({ result: report.result, count: results.length, fieldAccuracy: summary, accuracyByDistortion: byDistortion, failures: results.filter(item => item.status !== 'PROCESSED' || !item.merchantCorrect || !item.dateCorrect || !item.amountCorrect), draftsEditable: report.draftsEditable, merchantIncorrectPrefills: report.merchantIncorrectPrefills, merchantsNotRecognized: report.merchantsNotRecognized, dateIncorrectPrefills: report.dateIncorrectPrefills, datesNotRecognized: report.datesNotRecognized, amountIncorrectPrefills: report.amountIncorrectPrefills, amountsNotRecognized: report.amountsNotRecognized, amountsMarkedUncertain: report.amountsMarkedUncertain, ocrProcessingFailures: report.ocrProcessingFailures, output: path.relative(root, output) }, null, 2));
    if (fullBenchmark && !benchmarkPassed) process.exitCode = 1;
  } finally {
    if (process.env.OCR_CAPTURE_RAW === '1') await page.evaluate(() => window.__syntheticOcrDiagnosticWorker?.terminate()).catch(() => {});
    await context.close();
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });

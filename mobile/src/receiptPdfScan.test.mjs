import test from 'node:test';
import assert from 'node:assert/strict';
import { recognizeScannedReceiptPages, receiptPdfProgressText } from './receiptPdfScan.mjs';

test('recognizes all scanned pages sequentially and releases each image', async () => {
  const events = [];
  const result = await recognizeScannedReceiptPages({
    pageCount: 3,
    renderPage: async pageNumber => { events.push(`render:${pageNumber}`); return { pageNumber }; },
    recognizePage: async image => { events.push(`ocr:${image.pageNumber}`); return { text: `Seite ${image.pageNumber}`, confidence: 80 + image.pageNumber }; },
    releasePage: async image => events.push(`release:${image.pageNumber}`),
    onProgress: event => events.push(event.status),
  });
  assert.equal(result.text, 'Seite 1\nSeite 2\nSeite 3');
  assert.equal(result.confidence, 82);
  assert.equal(result.pagesRecognized, 3);
  assert.deepEqual(events.filter(value => typeof value === 'string' && /^(render|ocr|release):/.test(value)), [
    'render:1', 'ocr:1', 'release:1', 'render:2', 'ocr:2', 'release:2', 'render:3', 'ocr:3', 'release:3',
  ]);
});

test('recognizes only selected scanned pages while retaining their original page numbers', async () => {
  const rendered = [];
  const result = await recognizeScannedReceiptPages({
    pageCount: 4,
    pageNumbers: [2, 4],
    renderPage: async pageNumber => { rendered.push(pageNumber); return { pageNumber }; },
    recognizePage: async image => ({ text: `Scanseite ${image.pageNumber}`, confidence: 90 }),
    releasePage: async () => {},
  });
  assert.deepEqual(rendered, [2, 4]);
  assert.deepEqual(result.pageTexts, [
    { pageNumber: 2, text: 'Scanseite 2' },
    { pageNumber: 4, text: 'Scanseite 4' },
  ]);
  assert.equal(result.pagesRecognized, 2);
});

test('rejects duplicate or unordered selected PDF pages before rendering', async () => {
  let rendered = 0;
  await assert.rejects(() => recognizeScannedReceiptPages({
    pageCount: 3,
    pageNumbers: [2, 2],
    renderPage: async () => { rendered += 1; },
    recognizePage: async () => ({ text: 'unreachable' }),
  }), /Ungültige Seitenauswahl/);
  assert.equal(rendered, 0);
});

test('releases the current page when recognition fails and does not continue', async () => {
  const released = [];
  await assert.rejects(() => recognizeScannedReceiptPages({
    pageCount: 2,
    renderPage: async pageNumber => ({ pageNumber }),
    recognizePage: async () => { throw new Error('OCR failure'); },
    releasePage: async image => released.push(image.pageNumber),
  }), /OCR failure/);
  assert.deepEqual(released, [1]);
});

test('rejects excessive page counts before rendering and caps oversized combined OCR text', async () => {
  let rendered = 0;
  await assert.rejects(() => recognizeScannedReceiptPages({
    pageCount: 11,
    renderPage: async () => { rendered++; },
    recognizePage: async () => ({ text: '' }),
  }), /mehr als 10 Seiten/);
  assert.equal(rendered, 0);

  await assert.rejects(() => recognizeScannedReceiptPages({
    pageCount: 2,
    renderPage: async pageNumber => pageNumber,
    recognizePage: async () => ({ text: 'x'.repeat(7000) }),
  }), /zu umfangreich/);
});

test('formats visible local OCR progress with page number and bounded percentage', () => {
  assert.equal(receiptPdfProgressText({ status: 'pdf-render', pageNumber: 2, pageCount: 4 }), 'Bereite gescannte PDF-Seite 2/4 vor');
  assert.equal(receiptPdfProgressText({ status: 'recognizing text', pageNumber: 3, pageCount: 4, progress: 0.456 }), 'Lese gescannte PDF-Seite 3/4 (46 %)');
  assert.equal(receiptPdfProgressText({ status: 'downloading language', progress: 1.4 }), 'Lade deutsches OCR-Modell (100 %)');
});

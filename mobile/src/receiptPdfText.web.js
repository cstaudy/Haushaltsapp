import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';
import { recognizeBrowserReceiptImageSource } from './receiptBrowserOcr.mjs';

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const MAX_PDF_PAGES = 10;

function pageText(items) {
  const rows = [];
  for (const item of items) {
    if (typeof item?.str !== 'string' || !item.str.trim()) continue;
    const x = Number(item.transform?.[4]) || 0;
    const y = Number(item.transform?.[5]) || 0;
    let row = rows.find(candidate => Math.abs(candidate.y - y) <= 2.5);
    if (!row) { row = { y, cells: [] }; rows.push(row); }
    row.cells.push({ x, text: item.str });
  }
  return rows.sort((left, right) => right.y - left.y)
    .map(row => row.cells.sort((left, right) => left.x - right.x).map(cell => cell.text.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' '))
    .filter(Boolean).join('\n');
}

export async function extractBrowserReceiptPdf(file, { householdId, onProgress = () => {} } = {}) {
  if (!file || file.type !== 'application/pdf' || typeof file.arrayBuffer !== 'function') {
    throw new Error('Bitte eine PDF-Datei auswählen.');
  }
  if (!Number.isSafeInteger(householdId) || householdId <= 0) throw new Error('Haushalt für die lokale PDF-Prüfung ungültig.');
  if (file.size > MAX_PDF_BYTES) throw new Error('Das PDF ist größer als 20 MB. Bitte eine einzelne Seite exportieren oder die Angaben manuell erfassen.');

  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('/assets/pdf.worker.mjs', window.location.origin).href;
  const task = pdfjsLib.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useSystemFonts: true,
    disableAutoFetch: true,
    disableStream: true,
  });
  let document;
  try {
    document = await task.promise;
    if (document.numPages > MAX_PDF_PAGES) throw new Error('Das PDF hat mehr als 10 Seiten. Bitte nur die Belegseiten auswählen.');
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      onProgress({ status: 'pdf-text', progress: pageNumber / document.numPages });
      const page = await document.getPage(pageNumber);
      pages.push(pageText((await page.getTextContent()).items));
      page.cleanup();
    }
    const text = pages.join('\n').trim();
    if (text.length < 8) {
      onProgress({ status: 'pdf-render', progress: 0 });
      const page = await document.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const maxPixels = 4_000_000;
      const scale = Math.min(2, 2200 / Math.max(base.width, base.height), Math.sqrt(maxPixels / (base.width * base.height)));
      const viewport = page.getViewport({ scale: Math.max(0.1, scale) });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
      if (!context) throw new Error('Das gescannte PDF konnte auf diesem Browser nicht als Bild vorbereitet werden. Bitte eine Seite als JPG/PNG importieren oder die Angaben manuell erfassen.');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: context, viewport, canvas }).promise;
      page.cleanup();
      onProgress({ status: 'pdf-ocr', progress: 0 });
      return recognizeBrowserReceiptImageSource(canvas, {
        householdId,
        source: 'file',
        onProgress,
        extraWarnings: [document.numPages > 1 ? 'Gescannte PDF: Nur Seite 1 wurde lokal erkannt. Weitere Seiten bitte einzeln prüfen.' : 'Gescannte PDF: Angaben aus Seite 1 sind ein lokaler Vorschlag und müssen geprüft werden.'],
      });
    }
    return prepareReceiptOcrDraft(text, { householdId, source: 'file' });
  } finally {
    try { await task.destroy(); } catch { /* PDF.js may already have released a failed or completed worker. */ }
  }
}

function createCanvas(width, height) {
  if (typeof globalThis.document === 'undefined' || typeof globalThis.document.createElement !== 'function') throw new Error('Lokale PDF-Bilderkennung ist in dieser Umgebung nicht verfügbar.');
  const canvas = globalThis.document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export { pageText as pdfReceiptPageText };

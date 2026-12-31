import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { recognizeBrowserTextImage } from '../../../src/receiptBrowserOcr.mjs';

const MAX_FILE_BYTES = 8_000_000;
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
  return rows.sort((a, b) => b.y - a.y)
    .map(row => row.cells.sort((a, b) => a.x - b.x).map(cell => cell.text.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' '))
    .filter(Boolean).join('\n');
}

function assertFile(file, kind, expectedSize) {
  if (!file || typeof file.arrayBuffer !== 'function' || !Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_FILE_BYTES || file.size !== expectedSize) {
    throw new Error('Die lokale Datei ist nicht mehr verfügbar, wurde geändert oder ist größer als 8 MB.');
  }
  if (kind === 'image' && !['image/jpeg', 'image/png'].includes(file.type)) throw new Error('Bitte ein JPG- oder PNG-Bild auswählen.');
  if (kind === 'pdf' && file.type && file.type !== 'application/pdf') throw new Error('Bitte eine PDF-Datei auswählen.');
}

async function extractPdfPage(file, requested, onProgress) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('/assets/pdf.worker.mjs', window.location.origin).href;
  const task = pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true, disableAutoFetch: true, disableStream: true });
  let document;
  let page;
  try {
    document = await task.promise;
    if (document.numPages < 1 || document.numPages > MAX_PDF_PAGES) throw new Error('Das PDF muss zwischen 1 und 10 Seiten haben.');
    if (requested === 0 && document.numPages !== 1) throw new Error('Bitte bei einem mehrseitigen PDF zuerst eine Seite von 1 bis 10 angeben.');
    const pageNumber = requested || 1;
    if (pageNumber > document.numPages) throw new Error(`Das PDF hat nur ${document.numPages} Seiten.`);
    page = await document.getPage(pageNumber);
    onProgress({ status: 'pdf-text', progress: 0.1, pageNumber, pageCount: document.numPages });
    const text = pageText((await page.getTextContent()).items).trim();
    if (text.length >= 8) return Object.freeze({ text, page: pageNumber, pageCount: document.numPages, method: 'pdf-text' });
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2, 2200 / Math.max(base.width, base.height), Math.sqrt(4_000_000 / (base.width * base.height)));
    const viewport = page.getViewport({ scale: Math.max(0.1, scale) });
    const canvas = globalThis.document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
    if (!context) throw new Error('Die PDF-Seite kann hier nicht als Bild gelesen werden.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    try {
      await page.render({ canvasContext: context, viewport, canvas }).promise;
      onProgress({ status: 'recognizing text', progress: 0.2, pageNumber, pageCount: document.numPages });
      const result = await recognizeBrowserTextImage(canvas, { onProgress: message => onProgress({ ...message, pageNumber, pageCount: document.numPages }) });
      return Object.freeze({ text: result.text, page: pageNumber, pageCount: document.numPages, method: 'pdf-ocr' });
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    try { page?.cleanup(); } catch { /* PDF.js may already have released it. */ }
    try { await task.destroy(); } catch { /* PDF.js may already have released it. */ }
  }
}

export async function extractLohnCheckBrowserPage(_uri, kind, size, requested, file, onProgress = () => {}) {
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX_FILE_BYTES || !Number.isSafeInteger(requested) || requested < 0 || requested > MAX_PDF_PAGES) throw new Error('Ungültige lokale Dokumentangaben.');
  assertFile(file, kind, size);
  if (kind === 'image') {
    if (requested !== 0) throw new Error('Für ein Bild ist keine Seitenauswahl möglich.');
    const result = await recognizeBrowserTextImage(file, { onProgress });
    return Object.freeze({ text: result.text, page: 1, pageCount: 1, method: 'image-ocr' });
  }
  if (kind !== 'pdf') throw new Error('Nur PDF- und Bilddateien werden hier erkannt.');
  return extractPdfPage(file, requested, onProgress);
}

import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {recognizeBrowserPayrollImage} from './receiptBrowserOcr.mjs';

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PAGES = 10;
const MAX_TEXT = 12000;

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

function renderCanvas(page) {
  const base = page.getViewport({ scale: 1 });
  const pixels = base.width * base.height;
  const scale = Math.min(1.8, 2000 / Math.max(base.width, base.height), Math.sqrt(4_000_000 / pixels));
  const viewport = page.getViewport({ scale: Math.max(0.1, scale) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
  if (!context) throw new Error('PDF-Seite kann in diesem Browser nicht als Bild gelesen werden.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, viewport, context };
}

export async function recognizeBrowserPayrollPdf(file, { onProgress = () => {} } = {}) {
  if (!file || file.type !== 'application/pdf' || typeof file.arrayBuffer !== 'function') throw new Error('Bitte eine PDF-Datei auswählen.');
  if (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_BYTES) throw new Error('Das Lohnzettel-PDF ist leer oder größer als 8 MB.');
  if (typeof window === 'undefined' || typeof document === 'undefined') throw new Error('PDF-Erkennung ist nur lokal im Browser verfügbar.');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('/assets/pdf.worker.mjs', window.location.origin).href;
  const task = pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true, disableAutoFetch: true, disableStream: true });
  let pdf;
  const pages = [];
  try {
    pdf = await task.promise;
    if (!Number.isSafeInteger(pdf.numPages) || pdf.numPages < 1 || pdf.numPages > MAX_PAGES) throw new Error('Das Lohnzettel-PDF muss zwischen 1 und 10 Seiten haben.');
    const textPages = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      onProgress({ status: 'pdf-text', progress: number / pdf.numPages, pageNumber: number, pageCount: pdf.numPages });
      const page = await pdf.getPage(number);
      pages.push(page);
      textPages.push(pageText((await page.getTextContent()).items));
    }
    const embeddedText = textPages.join('\n').trim();
    if (embeddedText.length >= 8) return Object.freeze({ text: embeddedText.slice(0, MAX_TEXT), method: 'pdf-text', confidence: null, pageCount: pdf.numPages });

    const recognized = [];
    const confidences = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = pages[number - 1];
      onProgress({ status: 'pdf-render', progress: (number - 1) / pdf.numPages, pageNumber: number, pageCount: pdf.numPages });
      const { canvas, viewport, context } = renderCanvas(page);
      try {
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        const result = await recognizeBrowserPayrollImage(canvas, { onProgress: message => onProgress({ ...message, pageNumber: number, pageCount: pdf.numPages }) });
        recognized.push(result.text);
        if (result.confidence !== null) confidences.push(result.confidence);
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
        pages[number - 1] = null;
      }
      if (recognized.join('\n').length > MAX_TEXT) throw new Error('Erkannter Lohnzetteltext ist zu umfangreich. Bitte einzelne Seiten oder Textimport verwenden.');
    }
    const text = recognized.join('\n').trim();
    if (!text) throw new Error('Im PDF wurde kein lesbarer Lohnzetteltext erkannt.');
    return Object.freeze({ text, method: 'pdf-ocr', confidence: confidences.length ? Math.min(...confidences) : null, pageCount: pdf.numPages });
  } catch (error) {
    if (error instanceof Error && /Lohnzettel|Seiten|lesbarer|umfangreich|PDF-Seite|lokal im Browser/.test(error.message)) throw error;
    throw new Error('Lokale PDF-Erkennung fehlgeschlagen. Bitte neu fotografieren oder den Lohnzetteltext einfügen.');
  } finally {
    for (const page of pages) { try { page?.cleanup(); } catch { /* PDF.js may already have released it. */ } }
    try { await task.destroy(); } catch { /* PDF.js may already have released a failed or completed worker. */ }
  }
}

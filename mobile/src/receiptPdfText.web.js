import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';
import { recognizeBrowserReceiptImagePages } from './receiptBrowserOcr.mjs';
export { receiptPdfProgressText } from './receiptPdfScan.mjs';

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
  const pdfPages = [];
  try {
    document = await task.promise;
    if (document.numPages > MAX_PDF_PAGES) throw new Error('Das PDF hat mehr als 10 Seiten. Bitte nur die Belegseiten auswählen.');
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      onProgress({ status: 'pdf-text', progress: pageNumber / document.numPages, pageNumber, pageCount: document.numPages });
      const page = await document.getPage(pageNumber);
      pdfPages.push(page);
      pages.push(pageText((await page.getTextContent()).items));
    }
    const scannedPageNumbers = pages.map((text, index) => text.trim().length < 8 ? index + 1 : null).filter(Number.isSafeInteger);
    if (scannedPageNumbers.length) {
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        if (!scannedPageNumbers.includes(pageNumber)) {
          pdfPages[pageNumber - 1]?.cleanup();
          pdfPages[pageNumber - 1] = null;
        }
      }
      return await recognizeBrowserReceiptImagePages({
        pageCount: document.numPages,
        pageNumbers: scannedPageNumbers,
        existingPageTexts: pages,
        renderPage: async pageNumber => {
          const page = pdfPages[pageNumber - 1];
          if (!page) throw new Error('PDF page proxy is unavailable.');
          try {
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
            return canvas;
          } finally {
            page.cleanup();
            pdfPages[pageNumber - 1] = null;
          }
        },
        releasePage: canvas => { canvas.width = 0; canvas.height = 0; },
        householdId,
        onProgress,
        extraWarnings: [document.numPages > 1
          ? `PDF: Textseiten und ${scannedPageNumbers.length} gescannte Seite(n) wurden lokal ausgewertet. Erkannte Angaben bleiben ein Vorschlag und müssen geprüft werden.`
          : 'Gescannte PDF: Angaben aus Seite 1 sind ein lokaler Vorschlag und müssen geprüft werden.'],
      });
    }
    return prepareReceiptOcrDraft(pages.join('\n').trim(), { householdId, source: 'file' });
  } finally {
    for (const page of pdfPages) {
      try { page?.cleanup(); } catch { /* PDF.js may already have released this page. */ }
    }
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

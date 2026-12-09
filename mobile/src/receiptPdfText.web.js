import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';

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
      throw new Error('Das PDF enthält keinen maschinenlesbaren Text. Es wirkt gescannt. Bitte ein Seitenbild importieren und lokal erkennen lassen oder die Angaben manuell erfassen.');
    }
    return prepareReceiptOcrDraft(text, { householdId, source: 'file' });
  } finally {
    try { await task.destroy(); } catch { /* PDF.js may already have released a failed or completed worker. */ }
  }
}

export { pageText as pdfReceiptPageText };

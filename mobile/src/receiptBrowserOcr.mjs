import { createWorker } from 'tesseract.js';
import { guardReceiptOcrDraftTotalConfidence, prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';
import { recognizeScannedReceiptPages } from './receiptPdfScan.mjs';

const OCR_ROOT = new URL('./ocr/', window.location.href).href;
const workerOptions = {
  workerPath: new URL('worker.min.js', OCR_ROOT).href,
  corePath: new URL('core/tesseract-core-lstm.wasm.js', OCR_ROOT).href,
  langPath: new URL('lang/4.0.0_best_int', OCR_ROOT).href,
  gzip: true,
  workerBlobURL: false,
  cacheMethod: 'write',
  logger: () => {},
};


let sharedImageWorker = null;
let activeImageProgress = () => {};
let imageRecognitionQueue = Promise.resolve();

async function getSharedImageWorker(onProgress) {
  activeImageProgress = onProgress;
  if (!sharedImageWorker) {
    sharedImageWorker = createWorker('deu', 1, { ...workerOptions, logger: message => activeImageProgress(message) })
      .then(async worker => {
        await worker.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
        return worker;
      })
      .catch(error => { sharedImageWorker = null; throw error; });
  }
  return sharedImageWorker;
}

function progressText(message) {
  const status = String(message?.status || '');
  const pct = Math.max(0, Math.min(100, Math.round((message?.progress || 0) * 100)));
  if (status === 'pdf-render') return `Bereite gescannte PDF-Seite ${message.pageNumber}/${message.pageCount} vor`;
  if (status === 'pdf-ocr-page') return `Lese gescannte PDF-Seite ${message.pageNumber}/${message.pageCount}`;
  if (status === 'pdf-page-complete') return `PDF-Seite ${message.pageNumber}/${message.pageCount} geprüft`;
  if (status.includes('download')) return `Lade deutsches OCR-Modell (${pct} %)`;
  if (status.includes('initializ')) return 'Starte lokale Texterkennung …';
  if (status.includes('recogniz') && message.pageNumber) return `Lese gescannte PDF-Seite ${message.pageNumber}/${message.pageCount} (${pct} %)`;
  if (status.includes('recogniz')) return `Lese Kassenbon (${pct} %)`;
  return 'Bereite lokale Texterkennung vor …';
}

async function prepareImage(file) {
  if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
    const context = canvas.getContext('2d', { willReadFrequently: false });
    if (!context) return file;
      context.filter = 'grayscale(1) contrast(1.2)';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    bitmap.close?.();
  }
}

async function recognizeImageSource(image, { householdId, onProgress = () => {}, source = 'photo', extraWarnings = [] } = {}) {
  if (!image || typeof image !== 'object') throw new Error('Belegbild kann nicht vorbereitet werden.');
  const task = imageRecognitionQueue.then(async () => {
    try {
      const worker = await getSharedImageWorker(onProgress);
      const result = await worker.recognize(image, { rotateAuto: true }, { blocks: true });
      const text = result?.data?.text || '';
      if (!text.trim() || (result?.data?.confidence != null && result.data.confidence < 15)) {
        throw new Error('Das Foto ist zu undeutlich. Bitte neu und gut beleuchtet fotografieren oder die Angaben manuell erfassen.');
      }
      const draft = prepareReceiptOcrDraft(text, { householdId, source });
      const totalLines = (Array.isArray(result?.data?.blocks) ? result.data.blocks : []).flatMap(block => Array.isArray(block?.paragraphs) ? block.paragraphs : []).flatMap(paragraph => Array.isArray(paragraph?.lines) ? paragraph.lines : []).filter(line => /\b(?:zu\s+zahlen|zahlbetrag|zahl\s*betrag|endbetrag|gesamt(?:betrag|summe)?|summe|total|rechnungsbetrag|betrag)\b/i.test(String(line?.text || '')) && Number.isFinite(line?.confidence));
      const ocrTotalConfidence = totalLines.length ? Math.round(Math.min(...totalLines.map(line => line.confidence))) : null;
      const guardedDraft = guardReceiptOcrDraftTotalConfidence(draft, ocrTotalConfidence);
      return Object.freeze({ ...guardedDraft, warnings: Object.freeze([...(guardedDraft.warnings || []), ...extraWarnings]), ocrConfidence: Number.isFinite(result?.data?.confidence) ? Math.round(result.data.confidence) : null });
    } catch (error) {
      if (error instanceof Error && /undeutlich/.test(error.message)) throw error;
      throw new Error('Lokale Texterkennung konnte nicht abgeschlossen werden. Bitte erneut fotografieren oder manuell erfassen.');
    }
  });
  imageRecognitionQueue = task.catch(() => {});
  return task;
}

export async function recognizeBrowserReceiptImagePages({ pageCount, renderPage, releasePage, householdId, onProgress = () => {}, extraWarnings = [] } = {}) {
  if (!Number.isSafeInteger(householdId) || householdId <= 0) throw new Error('Haushalt für die lokale PDF-Prüfung ungültig.');
  let worker;
  let failureStage = 'OCR-Worker-Start';
  let activePageNumber = null;
  try {
    worker = await createWorker('deu', 1, { ...workerOptions, logger: message => onProgress({ ...message, pageNumber: activePageNumber, pageCount }) });
    await worker.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
    const recognized = await recognizeScannedReceiptPages({
      pageCount,
      renderPage: async pageNumber => {
        failureStage = `PDF-Seite-${pageNumber}-Rendern`;
        return renderPage(pageNumber);
      },
      releasePage,
      onProgress,
      recognizePage: async (image, { pageNumber }) => {
        failureStage = `OCR-Seite-${pageNumber}`;
        activePageNumber = pageNumber;
        const result = await worker.recognize(image, { rotateAuto: true });
        const confidence = Number.isFinite(result?.data?.confidence) ? result.data.confidence : null;
        if (!String(result?.data?.text || '').trim() || (confidence !== null && confidence < 15)) {
          throw new Error('Eine PDF-Seite war für eine sichere Texterkennung zu undeutlich. Bitte neu und gut beleuchtet fotografieren oder die Angaben manuell erfassen.');
        }
        return { text: result.data.text, confidence };
      },
    });
    failureStage = 'Buchungsvorschlag-Auswertung';
    const draft = prepareReceiptOcrDraft(recognized.text, { householdId, source: 'file' });
    return Object.freeze({
      ...draft,
      warnings: Object.freeze([...(draft.warnings || []), ...extraWarnings]),
      ocrConfidence: recognized.confidence,
      pagesRecognized: recognized.pagesRecognized,
    });
  } catch (error) {
    if (error instanceof Error && /undeutlich|umfangreich|mehr als .*Seiten|ungültige Seitenanzahl/i.test(error.message)) throw error;
    const code = failureStage.replace(/[^a-z0-9]+/gi, '_').toUpperCase();
    throw Object.assign(new Error(`Lokale Texterkennung des gescannten PDFs konnte nicht abgeschlossen werden (${code}). Bitte eine einzelne Belegseite importieren oder die Angaben manuell erfassen.`), { code });
  } finally {
    await worker?.terminate().catch(() => {});
  }
}

export async function recognizeBrowserReceiptImageSource(image, options = {}) {
  return recognizeImageSource(image, { ...options, source: options.source || 'file' });
}

export async function recognizeBrowserReceipt(file, { householdId, onProgress = () => {} } = {}) {
  if (!file || typeof file !== 'object' || typeof file.type !== 'string' || !['image/jpeg', 'image/png'].includes(file.type)) {
    throw new Error('Bitte ein JPG- oder PNG-Foto des Kassenbons auswählen.');
  }
  if (file.size > 20 * 1024 * 1024) throw new Error('Das Foto ist größer als 20 MB. Bitte kleiner zuschneiden oder neu fotografieren.');
  try {
    const preparedImage = await prepareImage(file);
    return await recognizeImageSource(preparedImage, { householdId, onProgress, source: 'photo' });
  } catch (error) {
    if (error instanceof Error && /undeutlich|größer als|JPG- oder PNG/.test(error.message)) throw error;
    throw new Error('Lokale Texterkennung konnte nicht abgeschlossen werden. Prüfe die Internetverbindung für den erstmaligen Modell-Download oder fotografiere den Beleg erneut.');
  }
}

// Payroll OCR returns only local text for the existing LohnCheck review form.
// The image is processed in the app origin by the same locally hosted WASM worker.
export async function recognizeBrowserPayrollImage(file, { onProgress = () => {} } = {}) {
  if (!file || typeof file !== 'object') throw new Error('Lohnzettelbild fehlt.');
  const isImageFile = ['image/jpeg', 'image/png'].includes(file.type);
  const isCanvas = Number.isSafeInteger(file.width) && file.width > 0 && Number.isSafeInteger(file.height) && file.height > 0;
  if (!isImageFile && !isCanvas) throw new Error('Bitte ein JPG- oder PNG-Foto des Lohnzettels auswählen.');
  if (isImageFile && (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > 8 * 1024 * 1024)) throw new Error('Das Lohnzettelbild ist zu groß oder leer. Bitte ein JPG/PNG bis 8 MB wählen.');
  const task = imageRecognitionQueue.then(async () => {
    try {
      const preparedImage = await prepareImage(file);
      const worker = await getSharedImageWorker(onProgress);
      const result = await worker.recognize(preparedImage, { rotateAuto: true });
      const text = String(result?.data?.text || '').trim();
      if (!text || text.length > 12000 || (Number.isFinite(result?.data?.confidence) && result.data.confidence < 15)) {
        throw new Error('Das Foto ist zu undeutlich. Bitte neu und gut beleuchtet fotografieren oder den Text einfügen.');
      }
      return Object.freeze({ text, confidence: Number.isFinite(result?.data?.confidence) ? Math.round(result.data.confidence) : null });
    } catch (error) {
      if (error instanceof Error && /undeutlich|zu groß|JPG- oder PNG/.test(error.message)) throw error;
      throw new Error('Lokale Lohnzettel-OCR konnte nicht abgeschlossen werden. Bitte erneut fotografieren oder Text einfügen.');
    }
  });
  imageRecognitionQueue = task.catch(() => {});
  return task;
}

export { progressText as receiptOcrProgressText };

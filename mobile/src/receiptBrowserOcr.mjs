import { createWorker } from 'tesseract.js';
import { prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';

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

function progressText(message) {
  const status = String(message?.status || '');
  const pct = Math.max(0, Math.min(100, Math.round((message?.progress || 0) * 100)));
  if (status.includes('download')) return `Lade deutsches OCR-Modell (${pct} %)`;
  if (status.includes('initializ')) return 'Starte lokale Texterkennung …';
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
  if (!image || typeof image !== 'object') throw new Error('Das Belegbild konnte nicht für die lokale Erkennung vorbereitet werden.');
  let worker;
  try {
    worker = await createWorker('deu', 1, { ...workerOptions, logger: onProgress });
    await worker.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
    const result = await worker.recognize(image, { rotateAuto: true });
    const text = result?.data?.text || '';
    if (!text.trim() || (result?.data?.confidence != null && result.data.confidence < 15)) {
      throw new Error('Das Foto war für eine sichere Texterkennung zu undeutlich. Bitte neu und gut beleuchtet fotografieren oder die Angaben manuell erfassen.');
    }
    const draft = prepareReceiptOcrDraft(text, { householdId, source });
    return Object.freeze({ ...draft, warnings: Object.freeze([...(draft.warnings || []), ...extraWarnings]), ocrConfidence: Number.isFinite(result?.data?.confidence) ? Math.round(result.data.confidence) : null });
  } catch (error) {
    if (error instanceof Error && /undeutlich/.test(error.message)) throw error;
    throw new Error('Lokale Texterkennung konnte nicht abgeschlossen werden. Prüfe die Internetverbindung für den erstmaligen Modell-Download oder fotografiere den Beleg erneut.');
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

export { progressText as receiptOcrProgressText };

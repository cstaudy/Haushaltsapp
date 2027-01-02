import { createWorker } from 'tesseract.js';
import { guardReceiptOcrDraftTotalConfidence, prepareReceiptOcrDraft, selectCorroboratedReceiptCropTotal, shouldPreferReceiptOcrRetry, suppressReceiptOcrDraftAmount } from './receiptOcrDraft.mjs';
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

async function resetSharedImageWorker() {
  const pendingWorker = sharedImageWorker;
  sharedImageWorker = null;
  if (!pendingWorker) return;
  try {
    const worker = await pendingWorker;
    await worker.terminate();
  } catch {
    // A worker that already failed is discarded; the next request creates a fresh one.
  }
}

async function recognizeImageWithWorkerRecovery(image, onProgress, { rotateAuto = true } = {}) {
  let worker = await getSharedImageWorker(onProgress);
  try {
    return await worker.recognize(image, { rotateAuto }, { blocks: true });
  } catch {
    // WebAssembly workers can become unusable after another local OCR flow. Recreate
    // the local worker once, then retry the same in-memory image without network I/O.
    await resetSharedImageWorker();
    worker = await getSharedImageWorker(onProgress);
    return worker.recognize(image, { rotateAuto }, { blocks: true });
  }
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

async function prepareContrastRetry(image) {
  if (typeof OffscreenCanvas !== 'function' || !(image instanceof OffscreenCanvas)) return null;
  const scale = Math.min(1, 2200 / Math.max(image.width, image.height));
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)));
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.filter = 'grayscale(1) contrast(2) brightness(1.15)';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function prepareOriginalReceiptCanvas(file) {
  if (!file || typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') return null;
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    bitmap.close?.();
  }
}

function prepareReceiptTotalCrop(image, { top, height, scale = 2, filter = 'none' } = {}) {
  if (typeof OffscreenCanvas !== 'function' || !(image instanceof OffscreenCanvas)) return null;
  const cropTop = Math.max(0, Math.min(image.height - 1, Math.round(image.height * top)));
  const cropHeight = Math.max(1, Math.min(image.height - cropTop, Math.round(image.height * height)));
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(cropHeight * scale)));
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.filter = filter;
  context.drawImage(image, 0, cropTop, image.width, cropHeight, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function prepareAdaptiveThresholdRetry(image, windowSize, sensitivity = 0.9) {
  if (typeof OffscreenCanvas !== 'function' || !(image instanceof OffscreenCanvas)) return null;
  const width = image.width;
  const height = image.height;
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0);
  const frame = context.getImageData(0, 0, width, height);
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < width; x += 1) {
      const pixel = (y * width + x) * 4;
      const luminance = Math.round(frame.data[pixel] * 0.2126 + frame.data[pixel + 1] * 0.7152 + frame.data[pixel + 2] * 0.0722);
      frame.data[pixel] = luminance;
      frame.data[pixel + 1] = luminance;
      frame.data[pixel + 2] = luminance;
      rowSum += luminance;
      integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + rowSum;
    }
  }
  const radius = Math.max(3, Math.floor(windowSize / 2));
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width - 1, x + radius);
      const area = (right - left + 1) * (bottom - top + 1);
      const sum = integral[(bottom + 1) * stride + right + 1] - integral[top * stride + right + 1] - integral[(bottom + 1) * stride + left] + integral[top * stride + left];
      const pixel = (y * width + x) * 4;
      const value = frame.data[pixel] < (sum / area) * sensitivity ? 0 : 255;
      frame.data[pixel] = value;
      frame.data[pixel + 1] = value;
      frame.data[pixel + 2] = value;
      frame.data[pixel + 3] = 255;
    }
  }
  context.putImageData(frame, 0, 0);
  return canvas;
}

function totalLineConfidence(result) {
  const lines = (Array.isArray(result?.data?.blocks) ? result.data.blocks : [])
    .flatMap(block => Array.isArray(block?.paragraphs) ? block.paragraphs : [])
    .flatMap(paragraph => Array.isArray(paragraph?.lines) ? paragraph.lines : [])
    .filter(line => /\b(?:zu\s+zahlen|zahlbetrag|zahl\s*betrag|endbetrag|gesamt(?:betrag|summe)?|summe|total|rechnungsbetrag|betrag)\b/i.test(String(line?.text || '')) && Number.isFinite(line?.confidence));
  return lines.length ? Math.round(Math.min(...lines.map(line => line.confidence))) : null;
}

async function recognizeImageSource(image, { householdId, onProgress = () => {}, source = 'photo', extraWarnings = [], originalFile = null } = {}) {
  if (!image || typeof image !== 'object') throw new Error('Belegbild kann nicht vorbereitet werden.');
  const task = imageRecognitionQueue.then(async () => {
    let failureStage = 'worker';
    try {
      let result = await recognizeImageWithWorkerRecovery(image, onProgress);
      let text = result?.data?.text || '';
      if (!text.trim() || (result?.data?.confidence != null && result.data.confidence < 15)) {
        throw new Error('Das Foto ist zu undeutlich. Bitte neu und gut beleuchtet fotografieren oder die Angaben manuell erfassen.');
      }
      failureStage = 'receipt-analysis';
      let draft = prepareReceiptOcrDraft(text, { householdId, source });
      failureStage = 'worker';
      let ocrTotalConfidence = totalLineConfidence(result);
      const observedAmounts = [{ amountCents: draft.amountCents, confidence: ocrTotalConfidence }];
      // Retry only when the printed total is uncertain; this avoids adding latency to clean images.
      if (ocrTotalConfidence !== null && ocrTotalConfidence < 98) {
        const retryImage = await prepareContrastRetry(image);
        if (retryImage) {
          failureStage = 'contrast-retry';
          const retry = await recognizeImageWithWorkerRecovery(retryImage, onProgress);
          const retryConfidence = totalLineConfidence(retry);
          failureStage = 'receipt-analysis';
          const retryDraft = prepareReceiptOcrDraft(retry?.data?.text || '', { householdId, source });
          failureStage = 'worker';
          if (retryConfidence !== null) {
            observedAmounts.push({ amountCents: retryDraft.amountCents, confidence: retryConfidence });
            const amountAgrees = draft.amountCents === retryDraft.amountCents;
            if (!amountAgrees) {
              result = retry;
              text = retry?.data?.text || text;
              draft = suppressReceiptOcrDraftAmount(retryDraft, 'Zwei Texterkennungen lesen unterschiedliche Endbeträge. Bitte den Betrag manuell ergänzen.');
              ocrTotalConfidence = Math.min(ocrTotalConfidence, retryConfidence);
            } else if (shouldPreferReceiptOcrRetry(draft, ocrTotalConfidence, retryDraft, retryConfidence)) {
              result = retry;
              text = retry?.data?.text || text;
              draft = retryDraft;
              // A retry may corroborate but may not raise total confidence.
              ocrTotalConfidence = Math.min(ocrTotalConfidence, retryConfidence);
            }
          }
        }
      }
      const needsAmountCorroboration = draft.amountCents === null || (Number.isFinite(ocrTotalConfidence) && ocrTotalConfidence < 90);
      if (needsAmountCorroboration && typeof OffscreenCanvas === 'function' && image instanceof OffscreenCanvas) {
        const existingAmounts = [...new Set(observedAmounts.map(candidate => candidate.amountCents).filter(Number.isSafeInteger))];
        if (existingAmounts.length <= 1) {
          const adaptiveCandidates = [];
          for (const windowSize of [31, 61]) {
            const adaptiveImage = prepareAdaptiveThresholdRetry(image, windowSize);
            if (!adaptiveImage) break;
            failureStage = 'adaptive-retry';
            const adaptiveResult = await recognizeImageWithWorkerRecovery(adaptiveImage, onProgress);
            const adaptiveConfidence = totalLineConfidence(adaptiveResult);
            failureStage = 'receipt-analysis';
            const adaptiveDraft = prepareReceiptOcrDraft(adaptiveResult?.data?.text || '', { householdId, source });
            failureStage = 'adaptive-retry';
            adaptiveCandidates.push({ result: adaptiveResult, draft: adaptiveDraft, confidence: adaptiveConfidence });
          }
          const [first, second] = adaptiveCandidates;
          if (first?.draft.amountCents !== null && first?.draft.amountCents === second?.draft.amountCents && Number.isFinite(first.confidence) && first.confidence >= 90 && Number.isFinite(second.confidence) && second.confidence >= 90 && (existingAmounts.length === 0 || existingAmounts[0] === first.draft.amountCents)) {
            const missingFields = (draft.missingFields || []).filter(field => field !== 'amount');
            const warnings = (draft.warnings || []).filter(warning => !/endbetrag|betrag/i.test(warning));
            draft = Object.freeze({ ...draft, amountCents: first.draft.amountCents, reason: draft.reason === 'ambiguous_total' || draft.reason === 'low_confidence_total' ? null : draft.reason, missingFields: Object.freeze(missingFields), warnings: Object.freeze([...warnings, 'Betrag durch zwei zusätzliche Bildprüfungen bestätigt. Bitte vor dem Speichern prüfen.']) });
            result = first.result;
            ocrTotalConfidence = Math.min(first.confidence, second.confidence);
          }
        }
        if (draft.amountCents === null && originalFile) {
          const originalCanvas = await prepareOriginalReceiptCanvas(originalFile);
          if (originalCanvas) {
            const cropCandidates = [];
            for (const cropOption of [
              { top: 0.61, height: 0.2, scale: 2 },
              { top: 0.655, height: 0.14, scale: 3 },
              { top: 0.61, height: 0.2, scale: 2, filter: 'grayscale(1) contrast(1.8) brightness(1.08)' },
            ]) {
              const crop = prepareReceiptTotalCrop(originalCanvas, cropOption);
              if (!crop) continue;
              failureStage = 'original-total-crop-retry';
              const cropResult = await recognizeImageWithWorkerRecovery(crop, onProgress, { rotateAuto: false });
              failureStage = 'receipt-analysis';
              const cropDraft = prepareReceiptOcrDraft(cropResult?.data?.text || '', { householdId, source });
              cropCandidates.push({ amountCents: cropDraft.amountCents, confidence: totalLineConfidence(cropResult) });
            }
            const trustedExistingAmounts = observedAmounts
              .filter(candidate => Number.isFinite(candidate.confidence) && candidate.confidence >= 90)
              .map(candidate => candidate.amountCents);
            const corroborated = selectCorroboratedReceiptCropTotal(cropCandidates, trustedExistingAmounts);
            if (corroborated) {
              const missingFields = (draft.missingFields || []).filter(field => field !== 'amount');
              const warnings = (draft.warnings || []).filter(warning => !/endbetrag|betrag/i.test(warning));
              draft = Object.freeze({ ...draft, amountCents: corroborated.amountCents, reason: null, missingFields: Object.freeze(missingFields), warnings: Object.freeze([...warnings, 'Endbetrag durch zwei lokale Bildzuschnitte bestätigt. Bitte vor dem Speichern prüfen.']) });
              ocrTotalConfidence = corroborated.confidence;
            }
          }
        }
      }
      const guardedDraft = guardReceiptOcrDraftTotalConfidence(draft, ocrTotalConfidence);
      return Object.freeze({ ...guardedDraft, warnings: Object.freeze([...(guardedDraft.warnings || []), ...extraWarnings]), ocrConfidence: Number.isFinite(result?.data?.confidence) ? Math.round(result.data.confidence) : null });
    } catch (error) {
      if (error instanceof Error && /undeutlich/.test(error.message)) throw error;
      const errorType = String(error?.name || 'Error').replace(/[^A-Za-z0-9]/g, '').slice(0, 24) || 'Error';
      const debugDetail = typeof window !== 'undefined' && window.__APP_OCR_DIAGNOSTICS__ === true
        ? `: ${String(error?.message || '').replace(/[\r\n]/g, ' ').slice(0, 160)}`
        : '';
      const wrapped = new Error(`Lokale Texterkennung fehlgeschlagen. Bitte erneut fotografieren oder manuell erfassen.${debugDetail}`);
      wrapped.code = `OCR_${failureStage.toUpperCase().replace(/-/g, '_')}_${errorType.toUpperCase()}`;
      throw wrapped;
    }
  });
  imageRecognitionQueue = task.catch(() => {});
  return task;
}

export async function recognizeBrowserReceiptImagePages({ pageCount, pageNumbers, existingPageTexts = [], renderPage, releasePage, householdId, onProgress = () => {}, extraWarnings = [] } = {}) {
  if (!Number.isSafeInteger(householdId) || householdId <= 0) throw new Error('Haushalt für die lokale PDF-Prüfung ungültig.');
  let worker;
  let failureStage = 'OCR-Worker-Start';
  let activePageNumber = null;
  try {
    worker = await createWorker('deu', 1, { ...workerOptions, logger: message => onProgress({ ...message, pageNumber: activePageNumber, pageCount }) });
    await worker.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
    const recognized = await recognizeScannedReceiptPages({
      pageCount,
      pageNumbers,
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
    if (existingPageTexts.length && existingPageTexts.length !== pageCount) throw new Error('PDF-Textseiten passen nicht zur Seitenanzahl.');
    const combinedPageTexts = existingPageTexts.length ? [...existingPageTexts] : Array(pageCount).fill('');
    for (const page of recognized.pageTexts) combinedPageTexts[page.pageNumber - 1] = page.text;
    const draft = prepareReceiptOcrDraft(combinedPageTexts.filter(text => String(text || '').trim()).join('\n'), { householdId, source: 'file' });
    return Object.freeze({
      ...draft,
      warnings: Object.freeze([...(draft.warnings || []), ...extraWarnings]),
      ocrConfidence: recognized.confidence,
      pagesRecognized: existingPageTexts.length ? pageCount : recognized.pagesRecognized,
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

export async function recognizeBrowserTextImage(image, { onProgress = () => {} } = {}) {
  if (!image || typeof image !== 'object') throw new Error('Das Dokumentbild kann nicht vorbereitet werden.');
  const task = imageRecognitionQueue.then(async () => {
    try {
      const preparedImage = await prepareImage(image);
      const worker = await getSharedImageWorker(onProgress);
      const result = await worker.recognize(preparedImage, { rotateAuto: true });
      const text = typeof result?.data?.text === 'string' ? result.data.text.trim() : '';
      if (!text || (Number.isFinite(result?.data?.confidence) && result.data.confidence < 15)) {
        throw new Error('Das Dokumentbild ist zu undeutlich. Bitte ein schärferes Bild auswählen oder den Text einfügen.');
      }
      return Object.freeze({ text, confidence: Number.isFinite(result?.data?.confidence) ? Math.round(result.data.confidence) : null });
    } catch (error) {
      if (error instanceof Error && /undeutlich/.test(error.message)) throw error;
      throw new Error('Lokale Texterkennung konnte nicht abgeschlossen werden. Bitte erneut versuchen oder den Text einfügen.');
    }
  });
  imageRecognitionQueue = task.catch(() => {});
  return task;
}

export async function recognizeBrowserReceipt(file, { householdId, onProgress = () => {} } = {}) {
  if (!file || typeof file !== 'object' || typeof file.type !== 'string' || !['image/jpeg', 'image/png'].includes(file.type)) {
    throw new Error('Bitte ein JPG- oder PNG-Foto des Kassenbons auswählen.');
  }
  if (file.size > 20 * 1024 * 1024) throw new Error('Das Foto ist größer als 20 MB. Bitte kleiner zuschneiden oder neu fotografieren.');
  try {
    const preparedImage = await prepareImage(file);
    return await recognizeImageSource(preparedImage, { householdId, onProgress, source: 'photo', originalFile: file });
  } catch (error) {
    if (error instanceof Error && /undeutlich|größer als|JPG- oder PNG/.test(error.message)) throw error;
    if (error instanceof Error && error.code) throw error;
    throw new Error('Lokale Texterkennung fehlgeschlagen (Bildvorbereitung). Bitte das Bild prüfen oder die Angaben manuell erfassen.');
  }
}

export { progressText as receiptOcrProgressText };

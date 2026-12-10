const MAX_OCR_TEXT_LENGTH = 12000;

export function receiptPdfProgressText(message = {}) {
  const status = String(message.status || '');
  const page = message.pageNumber && message.pageCount ? ` ${message.pageNumber}/${message.pageCount}` : '';
  const percent = Math.max(0, Math.min(100, Math.round((message.progress || 0) * 100)));
  if (status === 'pdf-render') return `Bereite gescannte PDF-Seite${page} vor`;
  if (status === 'pdf-ocr-page') return `Lese gescannte PDF-Seite${page} lokal`;
  if (status === 'pdf-page-complete') return `Gescannte PDF-Seite${page} geprüft`;
  if (status.includes('download')) return `Lade deutsches OCR-Modell (${percent} %)`;
  if (status.includes('initializ')) return 'Starte lokale Texterkennung';
  if (status.includes('recogniz')) return `Lese gescannte PDF-Seite${page} (${percent} %)`;
  return `PDF-Text lokal lesen (${percent} %)`;
}

/** Process scanned pages one at a time so only one rendered page stays in memory. */
export async function recognizeScannedReceiptPages({
  pageCount,
  maxPages = 10,
  renderPage,
  recognizePage,
  releasePage = async () => {},
  onProgress = () => {},
}) {
  if (!Number.isSafeInteger(pageCount) || pageCount < 1) throw new Error('Ungültige Seitenanzahl für die PDF-Texterkennung.');
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || pageCount > maxPages) throw new Error(`Das PDF hat mehr als ${maxPages} Seiten. Bitte nur die Belegseiten auswählen.`);
  if (typeof renderPage !== 'function' || typeof recognizePage !== 'function' || typeof releasePage !== 'function') {
    throw new Error('Die lokale PDF-Texterkennung ist nicht vollständig verfügbar.');
  }

  const textPages = [];
  const confidences = [];
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
    onProgress({ status: 'pdf-render', pageNumber, pageCount, progress: (pageNumber - 1) / pageCount });
    const image = await renderPage(pageNumber);
    try {
      onProgress({ status: 'pdf-ocr-page', pageNumber, pageCount, progress: (pageNumber - 1) / pageCount });
      const result = await recognizePage(image, { pageNumber, pageCount });
      if (typeof result?.text === 'string' && result.text.trim()) textPages.push(result.text.trim());
      if (Number.isFinite(result?.confidence)) confidences.push(Math.max(0, Math.min(100, result.confidence)));
    } finally {
      await releasePage(image, { pageNumber, pageCount });
    }
    onProgress({ status: 'pdf-page-complete', pageNumber, pageCount, progress: pageNumber / pageCount });
  }

  const text = textPages.join('\n');
  if (text.length > MAX_OCR_TEXT_LENGTH) throw new Error('Der erkannte PDF-Text ist zu umfangreich für eine sichere automatische Auswertung. Bitte einzelne Belegseiten oder die manuelle Erfassung verwenden.');
  return Object.freeze({
    text,
    confidence: confidences.length ? Math.round(confidences.reduce((sum, value) => sum + value, 0) / confidences.length) : null,
    pagesRecognized: pageCount,
  });
}

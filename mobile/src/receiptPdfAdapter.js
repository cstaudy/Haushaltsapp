export function receiptPdfProgressText() {
  return 'PDF-Texterkennung ist nur im Browser verfügbar.';
}

export async function extractBrowserReceiptPdf() {
  throw new Error('Lokale PDF-Texterkennung ist auf diesem Gerät nicht verfügbar. Bitte den Beleg als Bild auswählen.');
}

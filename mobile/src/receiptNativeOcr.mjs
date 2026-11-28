import { Platform } from 'react-native';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';

// OCR is local-only. The native adapter receives a local file URI and never
// sends the image or the recognized text to a network service.
export async function recognizeReceiptImage(uri, { householdId } = {}) {
  if (Platform.OS === 'web') throw new Error('Texterkennung ist im Browser-Testbuild nicht verfügbar.');
  if (typeof uri !== 'string' || !uri) throw new Error('Lokale Bilddatei fehlt.');
  const result = await TextRecognition.recognize(uri);
  return prepareReceiptOcrDraft(result?.text || '', { householdId, source: 'photo' });
}

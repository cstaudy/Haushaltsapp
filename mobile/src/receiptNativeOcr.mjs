import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { prepareReceiptOcrDraft } from './receiptOcrDraft.mjs';
import { isExpoGoRuntime } from './expoRuntimeCapabilities.mjs';

// OCR is local-only. The native adapter receives a local file URI and never
// sends the image or the recognized text to a network service.
export async function recognizeReceiptImage(uri, { householdId } = {}) {
  if (Platform.OS === 'web') throw new Error('Texterkennung ist im Browser-Testbuild nicht verfügbar.');
  if (typeof uri !== 'string' || !uri) throw new Error('Lokale Bilddatei fehlt.');
  if (isExpoGoRuntime(Constants.appOwnership)) throw new Error('Lokale Kassenbon-Erkennung ist in Expo Go nicht enthalten. Die übrige App kann getestet werden; für OCR ist eine eigene iOS-Testversion erforderlich.');
  let TextRecognition;
  try {
    ({ default: TextRecognition } = await import('@react-native-ml-kit/text-recognition'));
  } catch {
    throw new Error('Lokale Kassenbon-Erkennung ist in Expo Go nicht enthalten. Die übrige App kann getestet werden; für OCR ist eine eigene iOS-Testversion erforderlich.');
  }
  const result = await TextRecognition.recognize(uri);
  return prepareReceiptOcrDraft(result?.text || '', { householdId, source: 'photo' });
}

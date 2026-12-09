const SIGNATURES = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

function asBytes(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  throw new Error('Dateibytes fehlen');
}

export function identifyDocumentMime(value) {
  const bytes = asBytes(value);
  return SIGNATURES.find(({ bytes: signature }) => signature.every((byte, index) => bytes[index] === byte))?.mime || null;
}

export function assertDocumentSignature(value, declaredMime) {
  if (!SIGNATURES.some(signature => signature.mime === declaredMime)) throw new Error('Nicht unterstützter Dokumenttyp');
  const actualMime = identifyDocumentMime(value);
  if (!actualMime) throw new Error('Dateityp konnte anhand des Dateiinhalts nicht bestätigt werden');
  if (actualMime !== declaredMime) throw new Error('Dateiinhaltsformat und deklarierter Dateityp stimmen nicht überein');
  return actualMime;
}

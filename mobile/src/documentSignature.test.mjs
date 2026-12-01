import test from 'node:test';
import assert from 'node:assert/strict';
import { assertDocumentSignature, identifyDocumentMime } from './documentSignature.mjs';

const bytes = (...values) => new Uint8Array(values);

test('document signatures identify the supported formats', () => {
  assert.equal(identifyDocumentMime(bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31)), 'application/pdf');
  assert.equal(identifyDocumentMime(bytes(0xff, 0xd8, 0xff, 0xe0)), 'image/jpeg');
  assert.equal(identifyDocumentMime(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), 'image/png');
});

test('document signatures fail closed for empty, spoofed, and unsupported input', () => {
  assert.throws(() => assertDocumentSignature(bytes(), 'image/png'), /nicht bestätigt/);
  assert.throws(() => assertDocumentSignature(bytes(0x25, 0x50, 0x44, 0x46, 0x2d), 'image/png'), /stimmen nicht überein/);
  assert.throws(() => assertDocumentSignature(bytes(0x25, 0x50, 0x44, 0x46, 0x2d), 'text/plain'), /Nicht unterstützter/);
});

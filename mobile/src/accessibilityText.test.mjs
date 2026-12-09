import test from 'node:test';
import assert from 'node:assert/strict';
import { accessibleText } from './accessibilityText.mjs';

test('accessibleText collects nested React-like children', () => {
  const children = [
    'Konto',
    { props: { children: ['öffnen', { props: { children: '›' } }] } },
  ];
  assert.equal(accessibleText(children), 'Konto öffnen ›');
});

test('accessibleText normalizes whitespace and ignores empty values', () => {
  assert.equal(accessibleText(['  Zahlung', null, { props: { children: '   prüfen  ' } }, false]), 'Zahlung prüfen');
  assert.equal(accessibleText(undefined), 'action');
  assert.equal(accessibleText([], 'Aktion ausführen'), 'Aktion ausführen');
});

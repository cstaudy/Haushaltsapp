import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCENT_OPTIONS, APPEARANCE_OPTIONS, formatEuro, resolvePalette } from './designSystem.mjs';

test('Designsystem liefert alle drei Darstellungsmodi und vier Akzentfarben', () => {
  assert.deepEqual(APPEARANCE_OPTIONS.map(item => item.id), ['system', 'light', 'dark']);
  assert.deepEqual(ACCENT_OPTIONS.map(item => item.id), ['teal', 'blue', 'violet', 'coral']);
});

test('Systemmodus folgt dem Geräteschema und überschreibt nur den Akzent', () => {
  const dark = resolvePalette('system', 'dark', 'coral');
  assert.equal(dark.mode, 'dark');
  assert.equal(dark.primary, '#B45545');
  assert.equal(dark.background, '#121916');
  assert.equal(resolvePalette('light', 'dark', 'blue').mode, 'light');
});

test('Euroformatierung verwendet österreichische Lokalisierung', () => {
  assert.equal(formatEuro(304510), '3.045,10 €');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

function channel(value) {
  const normalized = Number.parseInt(value, 16) / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function contrast(foreground, background) {
  const rgb = color => [channel(color.slice(1, 3)), channel(color.slice(3, 5)), channel(color.slice(5, 7))];
  const luminance = color => { const [r, g, b] = rgb(color); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

test('Alle Akzentfarben bleiben in Hell- und Dunkelmodus kontrastreich', () => {
  for (const accent of ACCENT_OPTIONS.map(item => item.id)) {
    for (const mode of ['light', 'dark']) {
      const palette = resolvePalette(mode, mode, accent);
      assert.ok(contrast(palette.onPrimary, palette.primary) >= 4.5, `${accent}/${mode}: Primärfläche`);
      assert.ok(contrast(palette.text, palette.background) >= 4.5, `${accent}/${mode}: Haupttext`);
      assert.ok(contrast(palette.link, palette.background) >= 4.5, `${accent}/${mode}: Links`);
      assert.ok(contrast(palette.link, palette.surface) >= 4.5, `${accent}/${mode}: Links auf Karten`);
      assert.ok(contrast(palette.link, palette.tint) >= 4.5, `${accent}/${mode}: Links auf getoenten Flaechen`);
      assert.ok(contrast(palette.primaryStrong, palette.soft) >= 4.5, `${accent}/${mode}: Auswahltext`);
      assert.ok(contrast(palette.text, palette.tint) >= 4.5, `${accent}/${mode}: getönte Oberfläche`);
    }
  }
});

test('aktive Chips verwenden den kontrastreichen On-Primary-Textstil', () => {
  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'ThemeProvider.js'), 'utf8');
  assert.match(source, /chipText: \{ fontSize: 13 \}, activeText: \{\}/);
  assert.match(source, /activeText: \{ color: p\.onPrimary \}/);
  assert.match(source, /link: \{ color: p\.link \}/);
  for (const accent of ACCENT_OPTIONS.map(item => item.id)) {
    for (const mode of ['light', 'dark']) {
      const palette = resolvePalette(mode, mode, accent);
      assert.ok(contrast(palette.onPrimary, palette.primary) >= 4.5, `${accent}/${mode}: aktiver Chip`);
    }
  }
});

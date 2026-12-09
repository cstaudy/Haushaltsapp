'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'docs', 'ui-screenshots', 'manifest.json');
const baselinePath = path.join(root, 'docs', 'ui-screenshots', 'visual-baselines.json');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

function resolveRepositoryPath(relativePath) {
  const resolved = path.resolve(root, relativePath);
  assert.ok(resolved === root || resolved.startsWith(`${root}${path.sep}`), `Pfad außerhalb des Repositorys: ${relativePath}`);
  return resolved;
}

function pngSize(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Keine gültige PNG-Datei');
  assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR', 'PNG-IHDR fehlt');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

test('aktuelle Produktgalerie erfüllt Manifest- und Bildintegritätsvertrag', () => {
  const manifest = readJson(manifestPath);
  const baseline = readJson(baselinePath);
  assert.equal(baseline.schema, 'haushaltsapp.visual-baseline.v1');
  assert.ok(Array.isArray(manifest.screenshots) && manifest.screenshots.length >= baseline.screenshots.length);

  const manifestFiles = new Set(manifest.screenshots.map(item => item.file));
  for (const item of baseline.screenshots) {
    assert.ok(manifestFiles.has(item.file), `Visual-Baseline fehlt im Galerie-Manifest: ${item.file}`);
    const file = resolveRepositoryPath(item.file);
    assert.ok(fs.existsSync(file), `Visual-Baseline fehlt: ${item.file}`);
    const bytes = fs.readFileSync(file);
    const { width, height } = pngSize(bytes);
    assert.equal(`${width}x${height}`, item.viewport, `Viewportgröße geändert: ${item.file}`);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), item.sha256, `Screenshot geändert: ${item.file}`);
  }
});

test('alle Galerie-Bildpfade sind vorhanden und liegen innerhalb des Repositorys', () => {
  const manifest = readJson(manifestPath);
  for (const item of manifest.screenshots) {
    const file = resolveRepositoryPath(item.file);
    assert.ok(fs.existsSync(file), `Galerie-Datei fehlt: ${item.file}`);
    if (path.extname(file).toLowerCase() === '.png') pngSize(fs.readFileSync(file));
  }
});

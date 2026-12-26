'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { packageWindowsPortable } = require('./scripts/package-win.cjs');

test('assembles a portable Windows layout without replacing existing output', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-electron-package-'));
  const electronDist = path.join(root, 'electron-dist');
  const renderer = path.join(root, 'renderer');
  const output = path.join(root, 'output');
  fs.mkdirSync(path.join(electronDist, 'resources'), { recursive: true });
  fs.mkdirSync(renderer, { recursive: true });
  fs.writeFileSync(path.join(electronDist, 'electron.exe'), 'electron-fixture');
  fs.writeFileSync(path.join(electronDist, 'resources', 'default_app.asar'), 'default');
  fs.writeFileSync(path.join(renderer, 'index.html'), 'app');
  fs.writeFileSync(path.join(renderer, 'bundle.js'), 'bundle');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const destination = packageWindowsPortable({ electronDist, rendererRoot: renderer, outputRoot: output, version: '0.1.0', arch: 'x64' });
  assert.equal(fs.readFileSync(path.join(destination, 'Haushaltsplaner-Test.exe'), 'utf8'), 'electron-fixture');
  assert.equal(fs.existsSync(path.join(destination, 'electron.exe')), false);
  assert.equal(fs.readFileSync(path.join(destination, 'resources', 'app', 'renderer', 'index.html'), 'utf8'), 'app');
  assert.equal(fs.readFileSync(path.join(destination, 'resources', 'app', 'main.cjs'), 'utf8'), fs.readFileSync(path.join(__dirname, 'main.cjs'), 'utf8'));
  assert.throws(() => packageWindowsPortable({ electronDist, rendererRoot: renderer, outputRoot: output, version: '0.1.0', arch: 'x64' }), /existiert bereits/);
});

test('rejects invalid build inputs and unsupported architectures', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-electron-package-'));
  const electronDist = path.join(root, 'electron-dist');
  const renderer = path.join(root, 'renderer');
  fs.mkdirSync(electronDist); fs.mkdirSync(renderer);
  fs.writeFileSync(path.join(electronDist, 'electron.exe'), 'exe'); fs.writeFileSync(path.join(renderer, 'index.html'), 'app');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.throws(() => packageWindowsPortable({ electronDist, rendererRoot: renderer, outputRoot: path.join(root, 'out'), version: '../bad', arch: 'x64' }), /version/);
  assert.throws(() => packageWindowsPortable({ electronDist, rendererRoot: renderer, outputRoot: path.join(root, 'out'), version: '0.1.0', arch: 'ia32' }), /Architektur/);
});

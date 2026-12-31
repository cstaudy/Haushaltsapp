'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..', '..');
const mobileRoot = path.join(root, 'mobile');
const expoCli = path.join(mobileRoot, 'node_modules', 'expo', 'bin', 'cli');
const exportResult = spawnSync(process.execPath, [expoCli, 'export', '--platform', 'web'], { cwd: mobileRoot, stdio: 'inherit', env: process.env });
if (exportResult.error || exportResult.status !== 0) throw exportResult.error || new Error('Expo-Webexport fehlgeschlagen.');
const prepareResult = spawnSync(process.execPath, [path.join(root, 'scripts', 'prepare-actual-pwa.cjs')], { cwd: root, stdio: 'inherit', env: process.env });
if (prepareResult.error || prepareResult.status !== 0) throw prepareResult.error || new Error('PWA-Aufbereitung fehlgeschlagen.');

const source = path.join(mobileRoot, 'dist');
const destination = path.join(__dirname, '..', 'renderer');
if (!fs.existsSync(path.join(source, 'index.html'))) throw new Error('Der Expo-Webexport enthält keine index.html.');
fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true, errorOnExist: true, force: false });
console.log(`Renderer für Electron vorbereitet: ${destination}`);

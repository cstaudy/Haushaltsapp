'use strict';

const fs = require('node:fs');
const path = require('node:path');

function packageWindowsPortable({ electronDist, rendererRoot, outputRoot, version, arch = 'x64' }) {
  const resolvedElectron = fs.realpathSync(electronDist);
  const resolvedRenderer = fs.realpathSync(rendererRoot);
  if (!fs.statSync(resolvedElectron).isDirectory() || !fs.statSync(resolvedRenderer).isDirectory()) throw new TypeError('Electron und Renderer müssen vorhandene Verzeichnisse sein');
  if (!fs.existsSync(path.join(resolvedElectron, 'electron.exe'))) throw new Error('Electron-Windows-Programmdatei fehlt');
  if (!fs.existsSync(path.join(resolvedRenderer, 'index.html'))) throw new Error('Expo-Renderer fehlt');
  if (!/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i.test(version)) throw new TypeError('Ungültige Desktopversion');
  if (!['x64', 'arm64'].includes(arch)) throw new TypeError('Nicht unterstützte Windows-Architektur');

  const resolvedOutputRoot = path.resolve(outputRoot);
  const destination = path.join(resolvedOutputRoot, `Haushaltsplaner-Test-${version}-win-${arch}`);
  const relative = path.relative(resolvedOutputRoot, destination);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Buildziel liegt außerhalb des Desktop-Ausgabeordners');
  if (fs.existsSync(destination)) throw new Error(`Buildziel existiert bereits; es wird nichts überschrieben: ${destination}`);

  fs.mkdirSync(resolvedOutputRoot, { recursive: true });
  fs.cpSync(resolvedElectron, destination, { recursive: true, errorOnExist: true, force: false });
  const appDirectory = path.join(destination, 'resources', 'app');
  fs.mkdirSync(appDirectory, { recursive: true });
  for (const file of ['main.cjs', 'local-server.cjs', 'package.json']) fs.copyFileSync(path.join(__dirname, '..', file), path.join(appDirectory, file), fs.constants.COPYFILE_EXCL);
  fs.cpSync(resolvedRenderer, path.join(appDirectory, 'renderer'), { recursive: true, errorOnExist: true, force: false });

  const executable = path.join(destination, 'electron.exe');
  const namedExecutable = path.join(destination, 'Haushaltsplaner-Test.exe');
  if (fs.existsSync(namedExecutable)) throw new Error('Benannte Desktop-Programmdatei existiert bereits');
  fs.renameSync(executable, namedExecutable);
  return destination;
}

if (require.main === module) {
  const packageRoot = path.resolve(__dirname, '..');
  const electronDist = path.join(packageRoot, 'node_modules', 'electron', 'dist');
  const rendererRoot = path.join(packageRoot, 'renderer');
  const outputRoot = path.join(packageRoot, 'dist');
  const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  const destination = packageWindowsPortable({ electronDist, rendererRoot, outputRoot, version: packageJson.version, arch: process.arch });
  console.log(`Windows-Desktoppaket erstellt: ${destination}`);
}

module.exports = { packageWindowsPortable };

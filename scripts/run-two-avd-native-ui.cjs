'use strict';

// Read-only native UI gate for the two-device scenarios. It deliberately does
// not clear app data, uninstall packages, or reset either emulator. A scenario
// is only eligible for execution after both devices expose a responsive app
// window and the requested accessibility selectors.
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const packageName = 'app.haushalt.planer';
const manifestPath = path.join(__dirname, 'android-ui-scenarios.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const deviceIds = {owner: 'emulator-5554', member: 'emulator-5556'};

function adb(device, args) {
  try {
    return execFileSync('adb', ['-s', device, ...args], {encoding: 'utf8', timeout: 15000, windowsHide: true});
  } catch (error) {
    const output = `${error.stdout || ''}${error.stderr || ''}`.trim();
    return `COMMAND_FAILED: ${output || error.message}`;
  }
}

function shell(device, command, ...args) {
  return adb(device, ['shell', command, ...args]);
}

function inspectDevice(device) {
  const state = adb(device, ['get-state']).trim();
  if (state !== 'device') return {device, ok: false, reason: `ADB state is ${state || 'unavailable'}`};

  // Start the installed release/debug activity without touching its data.
  shell(device, 'am', 'start', '-n', `${packageName}/.MainActivity`);
  const windowDump = shell(device, 'dumpsys', 'window', 'windows');
  const uiDump = shell(device, 'uiautomator', 'dump', '/dev/tty');
  const packageFocused = windowDump.includes(`${packageName}/.MainActivity`);
  const systemAnr = /(?:Process system|Pixel Launcher|System UI) isn't responding|Application Not Responding|ANR in/i.test(`${windowDump}\n${uiDump}`);
  const appRunning = shell(device, 'pidof', packageName).trim().length > 0;
  const hasReactRoot = /content-desc="(?:app-|shared-|home-|finance-)|text="(?:Start|Finanzen|Erfassen|Planung|Mehr)"/i.test(uiDump);
  const reason = systemAnr ? 'Android-System/Launcher meldet ANR' : !packageFocused ? 'App-Fenster nicht fokussiert' : !appRunning ? 'App-Prozess nicht aktiv' : !hasReactRoot ? 'Keine zugängliche App-Oberfläche erkannt' : null;
  return {device, ok: !reason, packageFocused, appRunning, hasReactRoot, systemAnr, reason};
}

const devices = Object.values(deviceIds).map(inspectDevice);
const byRole = Object.fromEntries(Object.entries(deviceIds).map(([role, device]) => [role, devices.find(item => item.device === device)]));
const bothResponsive = devices.every(item => item.ok);
const scenarios = manifest.scenarios.map(scenario => {
  const roles = scenario.device.split('+');
  const blockers = roles.map(role => byRole[role]).filter(item => !item?.ok).map(item => `${item.device}: ${item.reason}`);
  return {
    id: scenario.id,
    status: blockers.length ? 'BLOCKED' : 'NOT_RUN',
    reason: blockers.length ? blockers.join('; ') : 'Native flow runner is ready; scenario actions require a responsive app surface.'
  };
});

const result = {
  schema: 'two-avd-native-ui-gate-v1',
  packageName,
  syntheticOnly: true,
  dataReset: false,
  devices,
  bothResponsive,
  scenarios,
  summary: {pass: 0, blocked: scenarios.filter(item => item.status === 'BLOCKED').length, notRun: scenarios.filter(item => item.status === 'NOT_RUN').length}
};
console.log(JSON.stringify(result, null, 2));
process.exitCode = result.summary.blocked || result.summary.notRun ? 2 : 0;

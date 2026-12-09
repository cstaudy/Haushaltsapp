'use strict';

// Runs every native UI scenario against a fresh loopback-only in-memory
// backend process. The Android app is only force-stopped and relaunched;
// package data, emulator data and persistent databases are never cleared.
// This is intentionally test-only and must not be used with a persistent or
// remote backend.
const {execFileSync, spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const mobileRoot = path.join(root, 'mobile');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'android-ui-scenarios.json'), 'utf8'));
const backendPort = Number(process.env.NATIVE_UI_ISOLATED_API_PORT || 8787);
const metroPort = Number(process.env.NATIVE_UI_ISOLATED_METRO_PORT || 8081);
const uiDumpTimeoutMs = Math.max(1000, Number(process.env.NATIVE_UI_DUMP_TIMEOUT_MS || 10000));
const devices = [manifest.devices.owner, manifest.devices.member];

function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function terminateProcessTree(child) {
  if (!child || child.exitCode !== null || !child.pid) return;
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
        timeout: 5000
      });
    } catch (_) {
      // The process may have exited between the timeout and taskkill.
    }
    return;
  }
  try { child.kill('SIGKILL'); } catch (_) { /* already exited */ }
}

async function fetchWithTimeout(url, timeoutMs = 1500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {signal: controller.signal});
  } finally {
    clearTimeout(timer);
  }
}

function adb(device, args) {
  return execFileSync('adb', ['-s', device, ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: args[0] === 'exec-out' && args[1] === 'uiautomator' ? uiDumpTimeoutMs : 30000,
    windowsHide: true
  });
}

function restartApp(device) {
  try {
    adb(device, ['reverse', `tcp:${backendPort}`, `tcp:${backendPort}`]);
    adb(device, ['reverse', `tcp:${metroPort}`, `tcp:${metroPort}`]);
    adb(device, ['shell', 'am', 'force-stop', 'app.haushalt.planer.test']);
    adb(device, ['shell', 'am', 'start', '-n', 'app.haushalt.planer.test/app.haushalt.planer.test.MainActivity']);
  } catch (_) {
    // The scenario runner performs the authoritative device/app check and
    // reports a timeout as BLOCKED/NOT_RUN; one transient restart timeout must
    // not abort the remaining isolated scenarios.
  }
}

async function waitForNativeAppReady(device) {
  // This is only a short bundle-settle hint. The scenario runner remains the
  // authoritative readiness check and has its own selector timeouts; a slow
  // uiautomator dump must not hold the complete isolated suite for minutes.
  const timeoutMs = Math.max(5000, Number(process.env.NATIVE_UI_READY_TIMEOUT_MS || 30000));
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const result = adb(device, ['exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty']);
      const xml = typeof result === 'string' ? result : result.output || '';
      if (!/Unable to load script|rn_redbox/i.test(xml) && (/content-desc="Mehr"/.test(xml) || /resource-id="app\.haushalt\.planer\.test:id\/app-action-mehr"/.test(xml))) return true;
    } catch (_) {
      // The next short poll or the runner's selector timeout will provide the
      // authoritative result; do not convert a transient dump failure into a
      // suite-wide hang.
    }
    await wait(500);
  }
  return false;
}

function safeBackendEnvironment() {
  const env = {
    ...process.env,
    PORT: String(backendPort),
    DEV_HOST: '127.0.0.1',
    DB_PATH: ':memory:',
    NODE_ENV: 'test',
    MOBILE_TWO_USER_UI_TEST: '1',
    SHARED_FINANCE_EXPERIMENTAL: '1',
    CLOUD_BACKUP_FEATURE_ENABLED: '0',
    CLOUD_STORAGE_EXPERIMENTAL: '0'
  };
  for (const name of [
    'DATABASE_URL', 'PGPASSWORD', 'NEON_API_KEY', 'NEON_API_TOKEN',
    'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN',
    'CLOUD_STORAGE_ACCESS_KEY_ID', 'CLOUD_STORAGE_SECRET_ACCESS_KEY'
  ]) delete env[name];
  return env;
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetchWithTimeout(`http://127.0.0.1:${backendPort}/health`);
      if (response.ok) return;
    } catch (_) {
      // The isolated backend may still be starting.
    }
    await wait(250);
  }
  throw new Error('isolierter Native-UI-Testserver wurde nicht bereit');
}

async function assertBackendPortFree() {
  try {
    const response = await fetchWithTimeout(`http://127.0.0.1:${backendPort}/health`);
    throw new Error(`isolierter Testport ${backendPort} ist bereits belegt (HTTP ${response.status})`);
  } catch (error) {
    if (error?.message?.startsWith('isolierter Testport')) throw error;
    // A refused connection is the expected precondition for a fresh backend.
  }
}

function startBackend() {
  return spawn(process.execPath, ['backend/server.js'], {
    cwd: root,
    env: safeBackendEnvironment(),
    stdio: ['ignore', 'ignore', 'ignore'],
    windowsHide: true
  });
}

async function assertPortFree(port, label) {
  try {
    const response = await fetchWithTimeout(`http://127.0.0.1:${port}/`);
    throw new Error(`${label} ${port} ist bereits belegt (HTTP ${response.status})`);
  } catch (error) {
    if (error?.message?.startsWith(`${label} ${port} ist bereits belegt`)) throw error;
    // A refused connection is the expected precondition for an isolated run.
  }
}

function startMetro() {
  const command = path.join(mobileRoot, 'node_modules', 'expo', 'bin', 'cli');
  const metro = spawn(process.execPath, [command, 'start', '--localhost', '--port', String(metroPort)], {
    cwd: mobileRoot,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST: '1',
      EXPO_PUBLIC_API_URL: `http://127.0.0.1:${backendPort}`
    },
    stdio: ['ignore', 'ignore', 'ignore'],
    windowsHide: true
  });
  metro.startupError = null;
  metro.once('error', error => { metro.startupError = error; });
  return metro;
}

async function waitForMetro(metro) {
  const timeoutMs = Math.max(10000, Number(process.env.NATIVE_UI_METRO_READY_TIMEOUT_MS || 90000));
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (metro.startupError) throw new Error(`lokaler Metro-Testserver konnte nicht gestartet werden: ${metro.startupError.message}`);
    if (metro.exitCode !== null) throw new Error(`lokaler Metro-Testserver wurde vor dem Start beendet (${metro.exitCode})`);
    try {
      const response = await fetchWithTimeout(`http://127.0.0.1:${metroPort}/status`);
      if (response.ok) return;
    } catch (_) {
      // Metro is still starting.
    }
    await wait(500);
  }
  throw new Error(`lokaler Metro-Testserver wurde auf Port ${metroPort} nicht bereit`);
}

async function stopMetro(metro) {
  if (!metro || metro.exitCode !== null) return;
  metro.kill();
  await new Promise(resolve => {
    const timer = setTimeout(resolve, 3000);
    metro.once('close', () => { clearTimeout(timer); resolve(); });
  });
  terminateProcessTree(metro);
}

function removeMetroReverse(device) {
  try { adb(device, ['reverse', '--remove', `tcp:${metroPort}`]); } catch (_) { /* device may be offline */ }
}

async function stopBackend(server) {
  if (!server || server.exitCode !== null) return;
  server.kill();
  await new Promise(resolve => {
    const timer = setTimeout(resolve, 3000);
    server.once('close', () => {
      clearTimeout(timer);
      resolve();
    });
  });
  terminateProcessTree(server);
}

function runScenario(id) {
  return new Promise((resolve, reject) => {
    const output = [];
    const scenarioTimeoutMs = Math.max(10000, Number(process.env.NATIVE_UI_SCENARIO_TIMEOUT_MS || 120000));
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const runner = spawn(process.execPath, ['scripts/run-two-avd-native-ui.cjs'], {
      cwd: root,
      env: {
        ...process.env,
        NATIVE_UI_SCENARIOS: id,
        NATIVE_UI_FORCE_REAUTH: '1',
        NATIVE_UI_PROGRESS: '1'
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    });
    const timer = setTimeout(() => {
      terminateProcessTree(runner);
      const progress = output.join('').split(/\r?\n/).filter(line => line.includes('[native-ui-progress]')).slice(-12);
      finish({id, exitCode: null, result: {id, status: 'NOT_RUN', reason: `Native-UI-Runner Timeout nach ${scenarioTimeoutMs} ms`, steps: [], progress}});
    }, scenarioTimeoutMs);
    runner.stdout.on('data', chunk => output.push(String(chunk)));
    runner.stderr.on('data', chunk => output.push(String(chunk)));
    runner.once('error', error => finish({id, exitCode: 1, result: {id, status: 'NOT_RUN', reason: `Native-UI-Runner konnte nicht starten: ${error.message}`, steps: []}}));
    runner.once('close', code => {
      if (settled) return;
      const text = output.join('').trim();
      const jsonStart = text.lastIndexOf('\n{');
      const jsonText = jsonStart >= 0 ? text.slice(jsonStart + 1) : text;
      try {
        const result = JSON.parse(jsonText);
        finish({id, exitCode: code, result});
      } catch (error) {
        finish({id, exitCode: code, result: {id, status: 'NOT_RUN', reason: `Kein JSON-Bericht: ${error.message}`, steps: []}});
      }
    });
  });
}

async function main() {
  if (process.env.NODE_ENV === 'production' || process.env.DB_PATH && process.env.DB_PATH !== ':memory:') {
    throw new Error('Isolierter Native-UI-Lauf erfordert NODE_ENV!=production und DB_PATH=:memory:');
  }
  const scenarios = [];
  let metro;
  const requested = process.env.NATIVE_UI_ISOLATED_SCENARIOS
    ? new Set(process.env.NATIVE_UI_ISOLATED_SCENARIOS.split(',').map(value => value.trim()).filter(Boolean))
    : null;
  try {
    await assertPortFree(backendPort, 'isolierter Testport');
    await assertPortFree(metroPort, 'isolierter Metro-Testport');
    metro = startMetro();
    await waitForMetro(metro);
    for (const scenario of manifest.scenarios.filter(item => !requested || requested.has(item.id))) {
      let server;
      try {
        await assertBackendPortFree();
        server = startBackend();
        await waitForHealth();
        // Start and readiness-check only the roles this scenario actually
        // uses. Single-device flows must not inherit a timeout from an
        // unrelated second AVD; paired scenarios still require both roles.
        const roles = [...new Set(String(scenario.device).split('+').map(value => value.trim()).filter(Boolean))];
        for (const role of roles) {
          const device = manifest.devices[role];
          if (!device) throw new Error(`unbekannte Native-UI-Rolle im Manifest: ${role}`);
          restartApp(device);
          await waitForNativeAppReady(device);
        }
        await wait(1500);
        const report = (await runScenario(scenario.id)).result;
        scenarios.push(report.scenarios?.[0] || report);
      } finally {
        await stopBackend(server);
      }
    }
  } finally {
    for (const device of devices) removeMetroReverse(device);
    await stopMetro(metro);
  }
  const summary = {
    pass: scenarios.filter(item => item.status === 'PASS').length,
    fail: scenarios.filter(item => item.status === 'FAIL').length,
    blocked: scenarios.filter(item => item.status === 'BLOCKED').length,
    notRun: scenarios.filter(item => item.status === 'NOT_RUN').length
  };
  console.log(JSON.stringify({
    schema: 'two-avd-native-ui-isolated-v1',
    syntheticOnly: true,
    persistentDataTouched: false,
    appDataReset: false,
    backendStorage: ':memory: fresh process per scenario',
    scenarios,
    summary
  }, null, 2));
  process.exitCode = summary.fail || summary.blocked || summary.notRun ? 2 : 0;
}

main().catch(error => {
  console.error(JSON.stringify({schema: 'two-avd-native-ui-isolated-v1', status: 'FAIL', error: error.message}, null, 2));
  process.exitCode = 1;
});

'use strict';

// Reproducible two-user acceptance runner.
// It starts a loopback-only backend with an in-memory SQLite database so that
// persistent Android/UI data cannot change the result. No cloud credentials
// are forwarded to the child process and no test database file is created.

const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : null;
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForHealth(baseUrl) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch (_) {
      // The backend may still be starting.
    }
    await wait(100);
  }
  throw new Error('isolierter Testserver wurde nicht bereit');
}

function childEnvironment(port, baseUrl) {
  const env = {
    ...process.env,
    PORT: String(port),
    DB_PATH: ':memory:',
    NODE_ENV: 'test',
    SHARED_FINANCE_EXPERIMENTAL: '1',
    MOBILE_TWO_USER_UI_TEST: '1',
    TWO_USER_TEST_BASE_URL: baseUrl,
    CLOUD_BACKUP_FEATURE_ENABLED: '0',
    CLOUD_STORAGE_EXPERIMENTAL: '0',
  };
  for (const name of [
    'DATABASE_URL',
    'PGPASSWORD',
    'NEON_API_KEY',
    'NEON_API_TOKEN',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_SESSION_TOKEN',
    'CLOUD_STORAGE_ACCESS_KEY_ID',
    'CLOUD_STORAGE_SECRET_ACCESS_KEY',
  ]) delete env[name];
  return env;
}

function runAcceptance(baseUrl, env) {
  return new Promise((resolve, reject) => {
    const test = spawn(process.execPath, ['scripts/two-user-practical-test.cjs'], {
      cwd: root,
      env,
      stdio: 'inherit',
    });
    test.once('error', reject);
    test.once('exit', (code, signal) => resolve(typeof code === 'number' ? code : (signal ? 1 : 0)));
  });
}

async function main() {
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ['backend/server.js'], {
    cwd: root,
    env: childEnvironment(port, baseUrl),
    stdio: 'ignore',
  });
  try {
    await waitForHealth(baseUrl);
    process.exitCode = await runAcceptance(baseUrl, childEnvironment(port, baseUrl));
  } finally {
    if (!server.killed) server.kill();
  }
}

main().catch(error => {
  console.error(`FAIL isolierter Zwei-Nutzer-Lauf (${error.message})`);
  process.exitCode = 1;
});

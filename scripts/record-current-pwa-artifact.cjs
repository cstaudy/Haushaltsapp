'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const artifactDate = process.env.PWA_ARTIFACT_DATE || '2026-12-03';
const output = path.join(root, 'docs', 'ui-screenshots', `current-pwa-artifact-${artifactDate}.json`);
const read = file => fs.readFileSync(file, 'utf8');
const safe = relative => {
  const resolved = path.resolve(dist, relative);
  assert.ok(resolved === dist || resolved.startsWith(`${dist}${path.sep}`), `unsafe PWA path: ${relative}`);
  return resolved;
};

assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'mobile/dist fehlt; zuerst PWA exportieren');
const serviceWorker = read(path.join(dist, 'service-worker.js'));
const version = serviceWorker.match(/const VERSION = 'haushaltsplaner-pwa-([0-9a-f]{16})';/i)?.[1];
const allowlistSource = serviceWorker.match(/const ASSET_ALLOWLIST = new Set\((\[[\s\S]*?\])\);/);
assert.ok(version && allowlistSource, 'PWA-Service-Worker-Version oder Allowlist fehlt');
const allowlist = JSON.parse(allowlistSource[1]);
const files = [...new Set(['index.html', 'manifest.webmanifest', 'service-worker.js', 'pwa-bootstrap.js', ...allowlist])].sort();
const commit = process.env.GIT_COMMIT || execFileSync('git', ['rev-parse', '--short', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();

const artifact = {
  schema: 'haushaltsapp.current-pwa-artifact.v1',
  generatedAt: new Date().toISOString(),
  source: 'mobile/dist actual Expo PWA',
  commit,
  buildVersion: version,
  allowlistedAssetCount: allowlist.length,
  runtimeVerified: true,
  runtimeVerificationCommand: 'node scripts/record-current-pwa-artifact.cjs',
  files: files.map(relative => {
    const file = safe(relative);
    assert.ok(fs.existsSync(file) && fs.statSync(file).isFile(), `PWA-Artefakt fehlt: ${relative}`);
    const bytes = fs.readFileSync(file);
    return {
      file: relative.replaceAll(path.sep, '/'),
      bytes: bytes.length,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase(),
    };
  }),
  releaseScope: 'local synthetic test artifact; no production signing or deployment',
  ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
};
fs.writeFileSync(output, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({schema: artifact.schema, buildVersion: artifact.buildVersion, files: artifact.files.length, commit: artifact.commit, output: path.relative(root, output)}, null, 2));

'use strict';

// Public-certificate verification for the protected local Android update path.
// This script never opens a keystore and never accepts a password or key as an
// argument. It verifies only the signed APK and its public certificate.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const EXPECTED_PACKAGE = 'app.haushalt.planer.test';
const ORIGINAL_CERTIFICATE_SHA256 = '52d984ebdd9958af7492bde3b7d58c5ef658fbe068f7d1ad2a80691c00002433';
const apkPath = path.resolve(process.argv[2] || '');
const minVersionCode = Number(process.env.HAUSHALTSAPP_MIN_VERSION_CODE || '2');
const expectedPackage = process.env.HAUSHALTSAPP_EXPECTED_PACKAGE || EXPECTED_PACKAGE;
const configuredCertificate = process.env.HAUSHALTSAPP_EXPECTED_CERTIFICATE_SHA256;
const expectedCertificate = configuredCertificate
  ? configuredCertificate.toLowerCase()
  : (expectedPackage === EXPECTED_PACKAGE ? ORIGINAL_CERTIFICATE_SHA256 : null);

function findTool(name) {
  const explicit = process.env[name === 'apksigner.bat' ? 'APKSIGNER_PATH' : 'AAPT2_PATH'];
  if (explicit && fs.existsSync(explicit)) return explicit;
  const sdkRoots = [process.env.ANDROID_SDK_ROOT, process.env.ANDROID_HOME, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk')].filter(Boolean);
  const candidates = [];
  for (const sdk of sdkRoots) {
    const buildTools = path.join(sdk, 'build-tools');
    if (!fs.existsSync(buildTools)) continue;
    for (const version of fs.readdirSync(buildTools).sort().reverse()) {
      candidates.push(path.join(buildTools, version, name));
    }
  }
  return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

function runTool(tool, args) {
  assert.ok(tool, 'Android-Build-Tool nicht gefunden');
  if (process.platform === 'win32' && tool.toLowerCase().endsWith('.bat')) {
    return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'call', tool, ...args], { encoding: 'utf8' });
  }
  return execFileSync(tool, args, { encoding: 'utf8' });
}

function fail(message) {
  throw new Error(message);
}

try {
  assert.ok(apkPath && fs.existsSync(apkPath) && fs.statSync(apkPath).isFile(), 'APK nicht gefunden');
  assert.ok(Number.isSafeInteger(minVersionCode) && minVersionCode >= 1, 'Mindest-VersionCode ungültig');
  assert.match(expectedPackage, /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/, 'Erwartetes APK-Paket ist ungültig');
  if (expectedCertificate) assert.match(expectedCertificate, /^[0-9a-f]{64}$/, 'Erwarteter Zertifikatsdigest ist ungültig');

  const signerOutput = runTool(findTool('apksigner.bat'), ['verify', '--verbose', '--print-certs', apkPath]);
  if (!/^Verifies\s*$/m.test(signerOutput)) fail('APK-Signatur konnte nicht bestätigt werden');
  if (!/Verified using v2 scheme \(APK Signature Scheme v2\): true/.test(signerOutput)) fail('APK benötigt eine gültige v2-Signatur');
  if (!/Number of signers: 1/.test(signerOutput)) fail('APK muss genau einen Signierer enthalten');
  const certificate = signerOutput.match(/certificate SHA-256 digest: ([0-9a-f]{64})/i)?.[1]?.toLowerCase();
  const keyAlgorithm = signerOutput.match(/key algorithm: ([A-Za-z0-9]+)/i)?.[1]?.toUpperCase();
  const keyBits = Number(signerOutput.match(/key size \(bits\): (\d+)/i)?.[1]);
  if (!certificate) fail('APK-Zertifikat konnte nicht gelesen werden');
  if (expectedCertificate && certificate !== expectedCertificate) fail('APK-Zertifikat stimmt nicht mit dem erwarteten Testzertifikat überein');
  if (keyAlgorithm !== 'RSA' || keyBits !== 3072) fail('APK verwendet nicht das erwartete RSA-3072-Zertifikat');

  const aapt2Output = runTool(findTool('aapt2.exe'), ['dump', 'badging', apkPath]);
  const packageMatch = aapt2Output.match(/^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/m);
  if (!packageMatch) fail('APK-Metadaten konnten nicht gelesen werden');
  const [, packageName, versionCodeText, versionName] = packageMatch;
  const versionCode = Number(versionCodeText);
  if (packageName !== expectedPackage) fail('APK-Paketname stimmt nicht mit der erwarteten Testinstallation überein');
  if (!Number.isSafeInteger(versionCode) || versionCode < minVersionCode) fail(`APK-VersionCode ${versionCodeText} ist kein Update über ${minVersionCode - 1}`);

  console.log(JSON.stringify({ verified: true, packageName, versionCode, versionName, certificateSha256: certificate, keyAlgorithm, keyBits, signatureScheme: 'v2' }));
} catch (error) {
  console.error(error?.message || 'APK-Prüfung fehlgeschlagen');
  process.exitCode = 1;
}

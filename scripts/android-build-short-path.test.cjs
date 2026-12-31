'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'scripts', 'build-android-debug-short-path.ps1'), 'utf8');
const toolchain = fs.readFileSync(path.join(root, 'scripts', 'android-cmake-gradle-home.ps1'), 'utf8');

test('Android short-path build helper is fail-safe and non-destructive', () => {
  assert.match(script, /ResetCmakeCache/);
  assert.match(script, /NativeDriveLetter/);
  assert.match(script, /subst \$DriveLetter \$repoShort/);
  assert.match(script, /subst \$NativeDriveLetter \(Join-Path \$repoShort 'mobile\\node_modules'\)/);
  assert.match(script, /subst \$DriveLetter '\/d'/);
  assert.match(script, /subst \$NativeDriveLetter '\/d'/);
  assert.match(script, /ANDROID_USER_HOME/);
  assert.match(script, /KOTLIN_DAEMON_RUNFILES_PATH/);
  assert.match(script, /HAUSHALTSAPP_PHYSICAL_ROOT/);
  assert.match(script, /HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT/);
  assert.match(script, /app:assembleDebug/);
  assert.match(script, /kotlin\.compiler\.execution\.strategy=in-process/);
  assert.match(script, /Set-HaushaltsappAndroidGradleProperties -GradleUserHome \$GradleUserHome/);
  assert.match(toolchain, /'android\.cmakeVersion' = '3\.31\.6'/);
  assert.match(toolchain, /'expo\.android\.cmakeObjectPathMax' = '2048'/);
  assert.match(toolchain, /'org\.gradle\.jvmargs' = '-Xmx2048m -XX:MaxMetaspaceSize=1024m'/);
  assert.match(toolchain, /'org\.gradle\.parallel' = 'false'/);
  assert.match(toolchain, /conflicting \$name setting; refusing to override it/);
  assert.match(toolchain, /duplicate setting \$name/);
  assert.match(toolchain, /\[IO\.File\]::WriteAllLines\(\$propertiesPath, \[string\[\]\]\$properties/);
  assert.match(toolchain, /exact malformed two-line write produced by the previous/);
  assert.match(toolchain, /properties\.Length -eq 1/);
  assert.match(script, /Move-Item -LiteralPath \$cmakeCache/);
  assert.doesNotMatch(script, /Remove-Item\s+-Recurse|rd\s+\/s|rmdir\s+\/s/i);
});

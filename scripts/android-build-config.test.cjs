'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const buildGradle = fs.readFileSync(
  path.join(__dirname, '../mobile/android/app/build.gradle'),
  'utf8',
);
const appConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../mobile/app.json'), 'utf8'));
const nativeRunner = fs.readFileSync(path.join(__dirname, 'run-two-avd-native-ui.cjs'), 'utf8');
const signingPlugin = fs.readFileSync(
  path.join(__dirname, '../mobile/plugins/withProtectedAndroidSigning.js'),
  'utf8',
);
const svgPlugin = fs.readFileSync(
  path.join(__dirname, '../mobile/plugins/withReactNativeSvgAndroid.js'),
  'utf8',
);
const patchAndroidBuildGradle = require('../mobile/plugins/withProtectedAndroidSigning').patchAndroidBuildGradle;
const patchAndroidNativeBuildGradle = require('../mobile/plugins/withReactNativeSvgAndroid').patchAndroidBuildGradle;

test('Android debug configuration does not require protected release credentials', () => {
  assert.match(buildGradle, /def releaseTaskRequested = gradle\.startParameter\.taskNames\.any/);
  assert.match(buildGradle, /def taskBaseName = normalizedTaskName\.tokenize\('\:'\)\.last\(\)/);
  assert.match(buildGradle, /taskBaseName in \['assemble', 'build', 'bundle'\] \|\| taskBaseName\.contains\('release'\)/);
  assert.match(buildGradle, /if \(releaseTaskRequested\) \{\s*signingConfigs \{\s*testRelease \{/);
  assert.match(buildGradle, /Protected local test signing variables are required for a release task/);
  assert.match(buildGradle, /debug \{\s*signingConfig signingConfigs\.debug\s*\}/);
  assert.match(buildGradle, /debuggableVariants\s*=\s*\[\]/);
  assert.match(buildGradle, /HAUSHALTSAPP_PHYSICAL_ROOT/);
  assert.match(buildGradle, /release \{\s*if \(releaseTaskRequested\) \{\s*signingConfig signingConfigs\.testRelease/);
  assert.match(buildGradle, /if \(releaseTaskRequested\) \{\s*signingConfig signingConfigs\.testRelease\s*\} else \{[\s\S]*?signingConfig signingConfigs\.debug/);
  assert.doesNotMatch(buildGradle, /release \{[\s\S]*?signingConfig signingConfigs\.debug\s*def enableShrinkResources/);
  assert.match(signingPlugin, /module\.exports\.patchAndroidBuildGradle = patchAndroidBuildGradle/);
  assert.match(signingPlugin, /taskBaseName in \['assemble', 'build', 'bundle'\] \|\| taskBaseName\.contains\('release'\)/);
  assert.match(signingPlugin, /Protected local test signing variables are required for a release task/);
});

test('Android test package is consistent across Expo config, Gradle and native UI runner', () => {
  assert.equal(appConfig.expo.android.package, 'app.haushalt.planer.test');
  assert.match(buildGradle, /applicationId 'app\.haushalt\.planer\.test'/);
  assert.match(nativeRunner, /process\.env\.NATIVE_UI_PACKAGE \|\| 'app\.haushalt\.planer\.test'/);
  assert.match(nativeRunner, /process\.env\.NATIVE_UI_ACTIVITY \|\| 'app\.haushalt\.planer\.test\.MainActivity'/);
  assert.match(nativeRunner, /\$\{packageName\}\/\$\{activityName\}/);
});

test('versioned Android signing plugin reproduces protected release behavior', () => {
  const generatedGradle = `def enableMinifyInReleaseBuilds = false
android {
    signingConfigs {
        debug { }
    }
    buildTypes {
        debug { }
        release {
        }
    }
}
`;
  const patched = patchAndroidBuildGradle(generatedGradle);
  assert.match(patched, /taskBaseName in \['assemble', 'build', 'bundle'\] \|\| taskBaseName\.contains\('release'\)/);
  assert.match(patched, /Protected local test signing variables are required for a release task/);
  assert.match(patched, /signingConfig signingConfigs\.testRelease/);
  assert.match(patched, /if \(releaseTaskRequested\) \{\s*signingConfig signingConfigs\.testRelease\s*\} else \{\s*signingConfig signingConfigs\.debug/);
  assert.equal(patchAndroidBuildGradle(patched), patched, 'config plugin must be idempotent');
});

test('Android native build plugin embeds debug JS and supports the short CMake alias', () => {
  assert.match(svgPlugin, /module\.exports\.patchAndroidBuildGradle = patchAndroidBuildGradle/);
  assert.match(svgPlugin, /withMainApplication/);
  assert.match(svgPlugin, /haushaltsappBuildRoot/);
  assert.match(svgPlugin, /HAUSHALTSAPP_LONG_ROOT/);
  const generatedGradle = `apply plugin: "com.facebook.react"\nreact {\n    /* Folders */\n    /* Bundling */\n}\ndependencies {\n}\n`;
  const patched = patchAndroidNativeBuildGradle(generatedGradle);
  assert.match(patched, /debuggableVariants\s*=\s*\[\]/);
  assert.match(patched, /root\s*=\s*file\(projectRoot\)/);
  assert.match(patched, /HAUSHALTSAPP_PHYSICAL_ROOT/);
  assert.match(patched, /HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT/);
  assert.match(patched, /generateAutolinkingNewArchitectureFiles/);
  assert.match(patched, /outputs\.upToDateWhen \{ false \}/);
  assert.match(patched, /replaceAll\('\/\+\$'/);
  assert.equal(patchAndroidNativeBuildGradle(patched), patched, 'native build plugin must be idempotent');
});

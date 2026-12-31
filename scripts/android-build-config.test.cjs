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
const shortPathPlugin = fs.readFileSync(
  path.join(__dirname, '../mobile/plugins/withAndroidShortPath.js'),
  'utf8',
);
const patchAndroidBuildGradle = require('../mobile/plugins/withProtectedAndroidSigning').patchAndroidBuildGradle;
const patchAndroidNativeBuildGradle = require('../mobile/plugins/withAndroidShortPath').patchAndroidBuildGradle;
const releaseVerifier = fs.readFileSync(path.join(__dirname, 'verify-android-release-apk.cjs'), 'utf8');
const shortPathBuild = fs.readFileSync(path.join(__dirname, 'build-android-debug-short-path.ps1'), 'utf8');
const cmakeGradleHome = fs.readFileSync(path.join(__dirname, 'android-cmake-gradle-home.ps1'), 'utf8');
const protectedReleaseBuild = fs.readFileSync(path.join(__dirname, 'build-android-protected-release.ps1'), 'utf8');
const alternativeTestBuild = fs.readFileSync(path.join(__dirname, 'build-android-alternative-test.ps1'), 'utf8');

test('Android debug configuration does not require protected release credentials', () => {
  assert.match(buildGradle, /def releaseTaskRequested = \(findProperty\('haushaltsapp\.testRelease'\) \?: 'false'\)\.toBoolean\(\) \|\| gradle\.startParameter\.taskNames\.any/);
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
  assert.match(signingPlugin, /withAppBuildGradle\(config/);
  assert.doesNotMatch(signingPlugin, /withDangerousMod/);
  assert.match(signingPlugin, /findProperty\('haushaltsapp\.testRelease'\)/);
  assert.match(signingPlugin, /taskBaseName in \['assemble', 'build', 'bundle'\] \|\| taskBaseName\.contains\('release'\)/);
  assert.match(signingPlugin, /Protected local test signing variables are required for a release task/);
});

test('Android test package is consistent across Expo config, Gradle and native UI runner', () => {
  assert.equal(appConfig.expo.android.package, 'app.haushalt.planer.test');
  assert.match(buildGradle, /configuredApplicationId = findProperty\('android\.applicationId'\) \?: 'app\.haushalt\.planer\.test'/);
  assert.match(buildGradle, /applicationId configuredApplicationId/);
  assert.match(signingPlugin, /configuredVersionCode = \(findProperty\('android\.versionCode'\) \?: '1'\)\.toInteger\(\)/);
  assert.match(signingPlugin, /configuredVersionName = findProperty\('android\.versionName'\) \?: '0\.1\.0'/);
  assert.match(signingPlugin, /configuredApplicationId = findProperty\('android\.applicationId'\) \?: 'app\.haushalt\.planer\.test'/);
  assert.match(nativeRunner, /process\.env\.NATIVE_UI_PACKAGE \|\| 'app\.haushalt\.planer\.test'/);
  assert.match(nativeRunner, /process\.env\.NATIVE_UI_ACTIVITY \|\| 'app\.haushalt\.planer\.test\.MainActivity'/);
  assert.match(nativeRunner, /\$\{packageName\}\/\$\{activityName\}/);
});

test('versioned Android signing plugin reproduces protected release behavior', () => {
  const generatedGradle = `def enableMinifyInReleaseBuilds = false
android {
    defaultConfig {
        applicationId "app.haushalt.planer.test"
        versionCode 1
        versionName "0.1.0"
    }
    signingConfigs {
        debug { }
    }
    buildTypes {
        debug { }
        release {
            // Expo template fallback must not override the protected signer.
            signingConfig signingConfigs.debug
            def enableShrinkResources = false
            shrinkResources enableShrinkResources
        }
    }
}
`;
  const patched = patchAndroidBuildGradle(generatedGradle);
  assert.match(patched, /taskBaseName in \['assemble', 'build', 'bundle'\] \|\| taskBaseName\.contains\('release'\)/);
  assert.match(patched, /Protected local test signing variables are required for a release task/);
  assert.match(patched, /versionCode configuredVersionCode/);
  assert.match(patched, /versionName configuredVersionName/);
  assert.match(patched, /applicationId configuredApplicationId/);
  assert.match(patched, /Expo template fallback must not override the protected signer\.\s+def enableShrinkResources = false\s+shrinkResources enableShrinkResources/);
  assert.match(patched, /signingConfig signingConfigs\.testRelease/);
  assert.match(patched, /if \(releaseTaskRequested\) \{\s*signingConfig signingConfigs\.testRelease\s*\} else \{\s*signingConfig signingConfigs\.debug/);
  assert.equal((patched.match(/signingConfig signingConfigs\.debug/g) ?? []).length, 1, 'release must keep only the non-release debug fallback');
  assert.equal(patchAndroidBuildGradle(patched), patched, 'config plugin must be idempotent');
  const partiallyWrittenVersionConfig = patched.replace(
    /def configuredVersionCode[^\r\n]*/,
    "def configuredVersionCode = (findProperty('android.versionCode 1",
  );
  const repaired = patchAndroidBuildGradle(partiallyWrittenVersionConfig);
  assert.match(repaired, /def configuredVersionCode = \(findProperty\('android\.versionCode'\) \?: '1'\)\.toInteger\(\)/);
  assert.match(repaired, /versionCode configuredVersionCode/);
  assert.equal(patchAndroidBuildGradle(repaired), repaired, 'repaired config must be idempotent');
});

test('Android short-path build plugin embeds debug JS and supports the short CMake alias', () => {
  assert.match(shortPathPlugin, /module\.exports\.patchAndroidBuildGradle = patchAndroidBuildGradle/);
  assert.match(shortPathPlugin, /withAppBuildGradle\(config/);
  assert.doesNotMatch(shortPathPlugin, /readFileSync\(appGradlePath/);
  assert.doesNotMatch(shortPathPlugin, /SvgPackage|react-native-svg/);
  assert.match(shortPathPlugin, /haushaltsappBuildRoot/);
  assert.match(shortPathPlugin, /HAUSHALTSAPP_LONG_ROOT/);
  const generatedGradle = `apply plugin: "com.facebook.react"\nreact {\n    /* Folders */\n    /* Bundling */\n}\ndependencies {\n}\n`;
  const patched = patchAndroidNativeBuildGradle(generatedGradle);
  assert.match(patched, /debuggableVariants\s*=\s*\[\]/);
  assert.match(patched, /root\s*=\s*file\(projectRoot\)/);
  assert.match(patched, /HAUSHALTSAPP_PHYSICAL_ROOT/);
  assert.match(patched, /HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT/);
  assert.match(patched, /generateAutolinkingNewArchitectureFiles/);
  assert.match(patched, /outputs\.upToDateWhen \{ false \}/);
  assert.match(patched, /replaceAll\('\/\+\$'/);
  assert.match(patched, /generated\/autolinking\/src\/main\/jni\/Android-autolinking\.cmake/);
  assert.match(patched, /normalizedLongRoot/);
  assert.match(patched, /contents\.replace\(normalizedNodeModules, normalizedShortNodeModules\)/);
  assert.match(patched, /autolinkingCmake\.write\(rewritten, 'UTF-8'\)/);
  assert.equal(patchAndroidNativeBuildGradle(patched), patched, 'native build plugin must be idempotent');
});

test('protected Android update path verifies the original public certificate and monotonic version', () => {
  assert.match(releaseVerifier, /ORIGINAL_CERTIFICATE_SHA256/);
  assert.match(releaseVerifier, /52d984ebdd9958af7492bde3b7d58c5ef658fbe068f7d1ad2a80691c00002433/);
  assert.match(releaseVerifier, /keyAlgorithm !== 'RSA' \|\| keyBits !== 3072/);
  assert.match(releaseVerifier, /versionCode < minVersionCode/);
  assert.doesNotMatch(releaseVerifier, /KEYSTORE_PASSWORD|KEY_PASSWORD|storepass|keypass/i);
  assert.match(shortPathBuild, /ValidateSet\('app:assembleDebug', 'app:assembleRelease'\)/);
  assert.match(shortPathBuild, /VersionCode = 1/);
  assert.match(shortPathBuild, /VersionName = '0\.1\.0'/);
  assert.match(shortPathBuild, /-Pandroid\.versionCode=\$VersionCode/);
  assert.match(shortPathBuild, /-Pandroid\.versionName=\$VersionName/);
  assert.match(shortPathBuild, /ApplicationId = 'app\.haushalt\.planer\.test'/);
  assert.match(shortPathBuild, /-Pandroid\.applicationId=\$ApplicationId/);
  assert.match(shortPathBuild, /-Phaushaltsapp\.testRelease=true/);
  assert.match(shortPathBuild, /if \(\$GradleTask -eq 'app:assembleRelease'\)/);
  assert.match(shortPathBuild, /function Protect-AndroidBuildDiagnosticText/);
  assert.match(shortPathBuild, /\$safeText = \$safeText\.Replace\(\$secret, '\[REDACTED\]'\)/);
  assert.match(shortPathBuild, /gradlew\.bat' @gradleArgs 2>&1 \| ForEach-Object/);
});

test('shortpath Gradle settings are written as separate UTF-8 lines and repair the exact prior malformed file', () => {
  assert.match(cmakeGradleHome, /WriteAllLines\(\$propertiesPath,\s*\[string\[\]\]\$properties,\s*\[Text\.UTF8Encoding\]::new\(\$false\)\)/);
  assert.match(cmakeGradleHome, /\$properties\.Length -eq 1 -and \$properties\[0\] -ceq 'android\.cmakeVersion=3\.31\.6expo\.android\.cmakeObjectPathMax=2048'/);
  assert.match(cmakeGradleHome, /'android\.cmakeVersion=3\.31\.6', 'expo\.android\.cmakeObjectPathMax=2048'/);
  assert.match(cmakeGradleHome, /'org\.gradle\.jvmargs' = '-Xmx2048m -XX:MaxMetaspaceSize=1024m'/);
  assert.match(cmakeGradleHome, /'org\.gradle\.parallel' = 'false'/);
  assert.match(cmakeGradleHome, /duplicate setting/);
  assert.match(cmakeGradleHome, /conflicting \$name setting/);
});

test('release and alternative Android build wrappers keep secrets process-bound and packages separate', () => {
  assert.match(protectedReleaseBuild, /HAUSHALTSAPP_TEST_KEYSTORE_PATH/);
  assert.match(protectedReleaseBuild, /HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD/);
  assert.match(protectedReleaseBuild, /HAUSHALTSAPP_TEST_KEY_PASSWORD/);
  assert.match(protectedReleaseBuild, /app:assembleRelease/);
  assert.match(protectedReleaseBuild, /verify-android-release-apk\.cjs/);
  assert.doesNotMatch(protectedReleaseBuild, /-P(?:storePassword|keyPassword|storepass|keypass)/i);
  assert.match(protectedReleaseBuild, /StartsWith\(\$resolvedRepo \+ '\\'/);
  assert.match(alternativeTestBuild, /app\.haushalt\.planer\.alternative/);
  assert.match(alternativeTestBuild, /app:assembleDebug/);
  assert.doesNotMatch(alternativeTestBuild, /HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD/);
});

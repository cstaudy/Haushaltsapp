const { withAppBuildGradle } = require('@expo/config-plugins');

const RELEASE_TASK_BLOCK = `
def releaseTaskRequested = (findProperty('haushaltsapp.testRelease') ?: 'false').toBoolean() || gradle.startParameter.taskNames.any { taskName ->
    def normalizedTaskName = taskName.toLowerCase(Locale.ROOT)
    def taskBaseName = normalizedTaskName.tokenize(':').last()
    taskBaseName in ['assemble', 'build', 'bundle'] || taskBaseName.contains('release')
}
`;

const VERSIONED_ANDROID_CONFIG_BLOCK = `
def configuredVersionCode = (findProperty('android.versionCode') ?: '1').toInteger()
def configuredVersionName = findProperty('android.versionName') ?: '0.1.0'
def configuredApplicationId = findProperty('android.applicationId') ?: 'app.haushalt.planer.test'
`;

const PROTECTED_SIGNING_BLOCK = `
    if (releaseTaskRequested) {
        signingConfigs {
            testRelease {
                def testKeystorePath = System.getenv('HAUSHALTSAPP_TEST_KEYSTORE_PATH')
                def testKeystorePassword = System.getenv('HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD')
                def testKeyPassword = System.getenv('HAUSHALTSAPP_TEST_KEY_PASSWORD')
                def testKeyAlias = System.getenv('HAUSHALTSAPP_TEST_KEY_ALIAS') ?: 'haushaltsapp-test'
                if (!testKeystorePath || !testKeystorePassword || !testKeyPassword) {
                    throw new GradleException('Protected local test signing variables are required for a release task')
                }
                storeFile file(testKeystorePath)
                storePassword testKeystorePassword
                keyAlias testKeyAlias
                keyPassword testKeyPassword
            }
        }
    }
`;

function patchAndroidBuildGradle(appGradle) {
  const versionConfigIsValid = /^def configuredVersionCode = \(findProperty\('android\.versionCode'\) \?: '1'\)\.toInteger\(\)\r?\ndef configuredVersionName = findProperty\('android\.versionName'\) \?: '0\.1\.0'\r?\ndef configuredApplicationId = findProperty\('android\.applicationId'\) \?: 'app\.haushalt\.planer\.test'$/m.test(appGradle);
  if (!versionConfigIsValid) {
    appGradle = appGradle.replace(/^def configuredVersionCode[^\r\n]*(?:\r?\n|$)/m, '');
    appGradle = appGradle.replace(/^def configuredVersionName[^\r\n]*(?:\r?\n|$)/m, '');
    appGradle = appGradle.replace(/^def configuredApplicationId[^\r\n]*(?:\r?\n|$)/m, '');
    appGradle = appGradle.replace(
      /(def enableMinifyInReleaseBuilds[^\r\n]*\r?\n)/,
      `$1${VERSIONED_ANDROID_CONFIG_BLOCK}`,
    );
  }

  const defaultConfigMatch = appGradle.match(/(\r?\n    defaultConfig \{)([\s\S]*?)(\r?\n    \})/);
  if (defaultConfigMatch) {
    let defaultConfigBody = defaultConfigMatch[2];
    defaultConfigBody = defaultConfigBody.replace(
      /(\r?\n\s*)applicationId\s+["'][^"']+["']/,
      '$1applicationId configuredApplicationId',
    );
    defaultConfigBody = defaultConfigBody.replace(
      /(\r?\n\s*)versionCode\s+\d+/,
      '$1versionCode configuredVersionCode',
    );
    defaultConfigBody = defaultConfigBody.replace(
      /(\r?\n\s*)versionName\s+["'][^"']+["']/,
      '$1versionName configuredVersionName',
    );
    appGradle = appGradle.replace(
      defaultConfigMatch[0],
      `${defaultConfigMatch[1]}${defaultConfigBody}${defaultConfigMatch[3]}`,
    );
  }

  if (!appGradle.includes('def releaseTaskRequested')) {
    appGradle = appGradle.replace(
      /(def enableMinifyInReleaseBuilds[^\r\n]*\r?\n)/,
      `$1${RELEASE_TASK_BLOCK}`,
    );
  } else {
    appGradle = appGradle.replace(
      /def releaseTaskRequested = gradle\.startParameter\.taskNames\.any \{ taskName ->[\s\S]*?\n\}/,
      RELEASE_TASK_BLOCK.trim(),
    );
  }

  if (!appGradle.includes('Protected local test signing variables are required for a release task')) {
    appGradle = appGradle.replace(/(\r?\n    buildTypes \{)/, `${PROTECTED_SIGNING_BLOCK}$1`);
    appGradle = appGradle.replace(
      /(\r?\n        release \{\r?\n)/,
      '$1            if (releaseTaskRequested) {\n                signingConfig signingConfigs.testRelease\n            } else {\n                signingConfig signingConfigs.debug\n            }\n',
    );
  }

  // Expo's generated template may leave a later debug assignment in the
  // release block. That would silently override the protected test key.
  // Keep debug signing only for non-release Gradle invocations.
  const releaseBuildType = appGradle.match(/(\r?\n        release \{)([\s\S]*?)(\r?\n        \})/);
  if (releaseBuildType && releaseBuildType[2].includes('signingConfig signingConfigs.testRelease')) {
    let body = releaseBuildType[2];
    const shrinkSettingsStart = body.indexOf('def enableShrinkResources');
    const debugAssignments = [...body.matchAll(/^[ \t]*signingConfig signingConfigs\.debug[ \t]*$/gm)]
      .filter((match) => shrinkSettingsStart < 0 || match.index < shrinkSettingsStart);
    if (debugAssignments.length > 1) {
      const staleExpoDefault = debugAssignments[debugAssignments.length - 1];
      body = `${body.slice(0, staleExpoDefault.index)}${body.slice(staleExpoDefault.index + staleExpoDefault[0].length)}`;
      appGradle = appGradle.replace(releaseBuildType[0], `${releaseBuildType[1]}${body}${releaseBuildType[3]}`);
    }
  }

  return appGradle;
}

module.exports = function withProtectedAndroidSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    const patched = patchAndroidBuildGradle(modConfig.modResults.contents);
    modConfig.modResults.contents = patched;
    return modConfig;
  });
};

module.exports.patchAndroidBuildGradle = patchAndroidBuildGradle;

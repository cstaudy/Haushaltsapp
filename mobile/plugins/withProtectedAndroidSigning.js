const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('@expo/config-plugins');

const RELEASE_TASK_BLOCK = `
def releaseTaskRequested = gradle.startParameter.taskNames.any { taskName ->
    def normalizedTaskName = taskName.toLowerCase(Locale.ROOT)
    def taskBaseName = normalizedTaskName.tokenize(':').last()
    taskBaseName in ['assemble', 'build', 'bundle'] || taskBaseName.contains('release')
}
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
  appGradle = appGradle.replace(
    /(\r?\n        release \{\r?\n            if \(releaseTaskRequested\) \{\r?\n                signingConfig signingConfigs\.testRelease\r?\n            \}\r?\n)([\s\S]*?)(\r?\n            signingConfig signingConfigs\.debug\r?\n)/,
    '$1            } else {\n                signingConfig signingConfigs.debug\n            }\n',
  );

  return appGradle;
}

module.exports = function withProtectedAndroidSigning(config) {
  return withDangerousMod(config, ['android', async (modConfig) => {
    const appGradlePath = path.join(
      modConfig.modRequest.platformProjectRoot,
      'app',
      'build.gradle',
    );
    const original = fs.readFileSync(appGradlePath, 'utf8');
    const patched = patchAndroidBuildGradle(original);
    if (patched !== original) fs.writeFileSync(appGradlePath, patched);
    return modConfig;
  }]);
};

module.exports.patchAndroidBuildGradle = patchAndroidBuildGradle;

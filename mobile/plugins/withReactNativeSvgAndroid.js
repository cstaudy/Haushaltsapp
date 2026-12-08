const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod, withMainApplication } = require('@expo/config-plugins');

function patchAndroidBuildGradle(source) {
  let patched = source;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';

  if (!patched.includes('def haushaltsappBuildRoot')) {
    patched = patched.replace(
      /def projectRoot = (?:System\.getenv\('HAUSHALTSAPP_LONG_ROOT'\) \?: )?rootDir\.getAbsoluteFile\(\)\.getParentFile\(\)\.getAbsolutePath\(\)/,
      "def projectRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT') ?: rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()\ndef haushaltsappBuildRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT')\nif (haushaltsappBuildRoot) {\n    buildDir = new File(haushaltsappBuildRoot, 'android/app/build')\n}",
    );
  }

  if (!patched.includes('root = file(projectRoot)')) {
    patched = patched.replace(
      `${newline}react {`,
      `${newline}react {${newline}    root = file(projectRoot)`,
    );
  }

  patched = patched.replace(
    '.execute(null, rootDir).text.trim())',
    '.execute(null, new File(projectRoot)).text.trim())',
  );

  // The isolated native runner installs the debug APK without Metro. Make
  // the debug variant self-contained so a focused Activity cannot show an
  // empty React Native surface while waiting for a development server.
  if (!patched.includes('debuggableVariants = []')) {
    patched = patched.replace(
      new RegExp(`${newline}\\s*/\\* Bundling \\*/`),
      `${newline}    debuggableVariants = []${newline}    /* Bundling */`,
    );
  }

  // The short-path build helper can run Node resolution through a mapped
  // drive. Keep the entry-file resolution on the project root, but allow
  // native dependency/codegen resolution to use the mapped Node root.
  if (!patched.includes('def haushaltsappNodeRoot')) {
    patched = patched.replace(
      new RegExp(`${newline}react \\{`),
      `${newline}def haushaltsappNodeRoot = new File(System.getenv('HAUSHALTSAPP_PHYSICAL_ROOT') ?: rootDir.getParentFile().getAbsolutePath())${newline}react {`,
    );
  }
  if (!patched.includes('def haushaltsappResolutionRoot')) {
    const nodeResolution = [
      '',
      '    if (System.getenv(\'HAUSHALTSAPP_PHYSICAL_ROOT\')) {',
      '        def haushaltsappResolutionRoot = new File(System.getenv(\'HAUSHALTSAPP_LONG_ROOT\') ?: haushaltsappNodeRoot.getAbsolutePath())',
      '        reactNativeDir = new File(["node", "--print", "require.resolve(\'react-native/package.json\')"].execute(null, haushaltsappResolutionRoot).text.trim()).getParentFile().getAbsoluteFile()',
      '        hermesCommand = new File(["node", "--print", "require.resolve(\'hermes-compiler/package.json\', { paths: [require.resolve(\'react-native/package.json\')] })"].execute(null, haushaltsappResolutionRoot).text.trim()).getParentFile().getAbsolutePath() + "/hermesc/%OS-BIN%/hermesc"',
      '        def haushaltsappCodegenRoot = System.getenv(\'HAUSHALTSAPP_LONG_ROOT\')',
      '        codegenDir = haushaltsappCodegenRoot ? new File("${haushaltsappCodegenRoot}/node_modules/@react-native/codegen") : new File(["node", "--print", "require.resolve(\'@react-native/codegen/package.json\', { paths: [require.resolve(\'react-native/package.json\')] })"].execute(null, haushaltsappResolutionRoot).text.trim()).getParentFile().getAbsoluteFile()',
      '        cliFile = new File(["node", "--print", "require.resolve(\'@expo/cli\', { paths: [require.resolve(\'expo/package.json\')] })"].execute(null, haushaltsappResolutionRoot).text.trim())',
      '    }',
    ].join(newline);
    patched = patched.replace(
      new RegExp(`${newline}\\s*/\\* Folders \\*/`),
      `${nodeResolution}${newline}    /* Folders */`,
    );
  }

  // Expo autolinking can emit the physical checkout path into CMake even
  // when Gradle runs through a mapped drive. A second temporary alias points
  // directly at mobile/node_modules and keeps Ninja object paths below the
  // Windows MAX_PATH boundary. The block is inert unless the helper exports
  // both environment variables.
  if (!patched.includes('HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT')) {
    const shortPathBlock = [
      '',
      "def haushaltsappLongRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT')",
      "def haushaltsappShortNodeModulesRoot = System.getenv('HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT')",
      'if (haushaltsappLongRoot && haushaltsappShortNodeModulesRoot) {',
      "    tasks.matching { it.name == 'generateAutolinkingNewArchitectureFiles' }.configureEach {",
      '        // The generated CMake file contains the temporary node_modules alias.',
      '        // It must be rewritten on every short-path build, even when Gradle',
      '        // considers the upstream autolinking task up-to-date.',
      '        outputs.upToDateWhen { false }',
      '        doLast {',
      '            def autolinkingCmake = file("${buildDir}/generated/autolinking/src/main/jni/Android-autolinking.cmake")',
      '            if (autolinkingCmake.isFile()) {',
      "                def normalizedLongRoot = haushaltsappLongRoot.replace('\\\\', '/')",
      "                def normalizedNodeModules = \"${normalizedLongRoot}/node_modules\"",
      "                def normalizedShortNodeModules = haushaltsappShortNodeModulesRoot.replace('\\\\', '/').replaceAll('/+$', '')",
      "                def contents = autolinkingCmake.getText('UTF-8')",
      "                def rewritten = contents.replace(normalizedNodeModules, normalizedShortNodeModules)",
      "                if (rewritten != contents) autolinkingCmake.write(rewritten, 'UTF-8')",
      '            }',
      '        }',
      '    }',
      '}',
    ].join(newline);
    patched += `${newline}${shortPathBlock}${newline}`;
  }

  return patched;
}

// Expo SDK 58 can resolve react-native-svg through the JS autolinker while
// omitting it from the generated Android PackageList. Keep the fallback in a
// config plugin so every prebuild reproduces the same native registration.
module.exports = function withReactNativeSvgAndroid(config) {
  const withGradleFallback = withDangerousMod(config, ['android', async (modConfig) => {
    const root = modConfig.modRequest.platformProjectRoot;
    const settingsPath = path.join(root, 'settings.gradle');
    const appGradlePath = path.join(root, 'app', 'build.gradle');

    let settings = fs.readFileSync(settingsPath, 'utf8');
    if (!settings.includes("include ':react-native-svg'")) {
      settings += "\n// Explicit fallback for react-native-svg when Expo autolinking omits PackageList registration.\ndef haushaltsappNodeModulesRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT') ? new File(System.getenv('HAUSHALTSAPP_LONG_ROOT'), 'node_modules') : new File(rootProject.projectDir, '../node_modules')\ninclude ':react-native-svg'\nproject(':react-native-svg').projectDir = new File(haushaltsappNodeModulesRoot, 'react-native-svg/android')\n";
      fs.writeFileSync(settingsPath, settings);
    }

    const originalAppGradle = fs.readFileSync(appGradlePath, 'utf8');
    let appGradle = patchAndroidBuildGradle(originalAppGradle);
    if (!appGradle.includes("implementation project(':react-native-svg')")) {
      appGradle = appGradle.replace(/dependencies \{/, "dependencies {\n    implementation project(':react-native-svg')");
    }
    if (appGradle !== originalAppGradle) fs.writeFileSync(appGradlePath, appGradle);

    return modConfig;
  }]);

  // MainApplication is a generated base-mod file. Using withMainApplication
  // keeps this plugin compatible with a clean `expo prebuild`, where the
  // file is not guaranteed to exist when dangerous mods are evaluated.
  return withMainApplication(withGradleFallback, (modConfig) => {
    let application = modConfig.modResults.contents;
    if (!application.includes('import com.horcrux.svg.SvgPackage')) {
      application = application.replace('import expo.modules.ApplicationLifecycleDispatcher', 'import com.horcrux.svg.SvgPackage\n\nimport expo.modules.ApplicationLifecycleDispatcher');
    }
    if (!application.includes('add(SvgPackage())')) {
      application = application.replace('PackageList(this).packages.apply {', 'PackageList(this).packages.apply {\n          add(SvgPackage())');
    }
    modConfig.modResults.contents = application;
    return modConfig;
  });
};

module.exports.patchAndroidBuildGradle = patchAndroidBuildGradle;

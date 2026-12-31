const { withAppBuildGradle } = require('@expo/config-plugins');

function patchAndroidBuildGradle(source) {
  let patched = source;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  if (!patched.includes('def haushaltsappBuildRoot')) {
    patched = patched.replace(/def projectRoot = (?:System\.getenv\('HAUSHALTSAPP_LONG_ROOT'\) \?: )?rootDir\.getAbsoluteFile\(\)\.getParentFile\(\)\.getAbsolutePath\(\)/,
      "def projectRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT') ?: rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()\ndef haushaltsappBuildRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT')\nif (haushaltsappBuildRoot) {\n    buildDir = new File(haushaltsappBuildRoot, 'android/app/build')\n}");
  }
  if (!patched.includes('root = file(projectRoot)')) patched = patched.replace(`${newline}react {`, `${newline}react {${newline}    root = file(projectRoot)`);
  patched = patched.replace('.execute(null, rootDir).text.trim())', '.execute(null, new File(projectRoot)).text.trim())');
  if (!patched.includes('debuggableVariants = []')) patched = patched.replace(new RegExp(`${newline}\\s*/\\* Bundling \\*/`), `${newline}    debuggableVariants = []${newline}    /* Bundling */`);
  if (!patched.includes('def haushaltsappNodeRoot')) patched = patched.replace(new RegExp(`${newline}react \\{`), `${newline}def haushaltsappNodeRoot = new File(System.getenv('HAUSHALTSAPP_PHYSICAL_ROOT') ?: rootDir.getParentFile().getAbsolutePath())${newline}react {`);
  if (!patched.includes('def haushaltsappResolutionRoot')) {
    const nodeResolution = [
      '', '    if (System.getenv(\'HAUSHALTSAPP_PHYSICAL_ROOT\')) {',
      '        def haushaltsappResolutionRoot = new File(System.getenv(\'HAUSHALTSAPP_LONG_ROOT\') ?: haushaltsappNodeRoot.getAbsolutePath())',
      '        reactNativeDir = new File(["node", "--print", "require.resolve(\'react-native/package.json\')"].execute(null, haushaltsappResolutionRoot).text.trim()).getParentFile().getAbsoluteFile()',
      '        hermesCommand = new File(["node", "--print", "require.resolve(\'hermes-compiler/package.json\', { paths: [require.resolve(\'react-native/package.json\')] })"].execute(null, haushaltsappResolutionRoot).text.trim()).getParentFile().getAbsolutePath() + "/hermesc/%OS-BIN%/hermesc"',
      '        def haushaltsappCodegenRoot = System.getenv(\'HAUSHALTSAPP_LONG_ROOT\')',
      '        codegenDir = haushaltsappCodegenRoot ? new File("${haushaltsappCodegenRoot}/node_modules/@react-native/codegen") : new File(["node", "--print", "require.resolve(\'@react-native/codegen/package.json\', { paths: [require.resolve(\'react-native/package.json\')] })"].execute(null, haushaltsappResolutionRoot).text.trim()).getParentFile().getAbsoluteFile()',
      '        cliFile = new File(["node", "--print", "require.resolve(\'@expo/cli\', { paths: [require.resolve(\'expo/package.json\')] })"].execute(null, haushaltsappResolutionRoot).text.trim())',
      '    }',
    ].join(newline);
    patched = patched.replace(new RegExp(`${newline}\\s*/\\* Folders \\*/`), `${nodeResolution}${newline}    /* Folders */`);
  }
  const legacyShortPathBlock = patched.lastIndexOf("\ndef haushaltsappLongRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT')");
  if (legacyShortPathBlock >= 0 && !patched.includes('discoveredNodeModules')) {
    patched = patched.slice(0, legacyShortPathBlock).trimEnd();
  }
  if (!patched.includes('HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT')) {
    const shortPathBlock = [
      '', "def haushaltsappLongRoot = System.getenv('HAUSHALTSAPP_LONG_ROOT')", "def haushaltsappShortNodeModulesRoot = System.getenv('HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT')",
      'if (haushaltsappLongRoot && haushaltsappShortNodeModulesRoot) {', "    tasks.matching { it.name == 'generateAutolinkingNewArchitectureFiles' }.configureEach {", '        outputs.upToDateWhen { false }', '        doLast {',
      '            def autolinkingCmake = file("${buildDir}/generated/autolinking/src/main/jni/Android-autolinking.cmake")', '            if (autolinkingCmake.isFile()) {',
      "                def normalizedLongRoot = haushaltsappLongRoot.replace('\\\\', '/')", '                def normalizedNodeModules = "${normalizedLongRoot}/node_modules"',
      "                def normalizedShortNodeModules = haushaltsappShortNodeModulesRoot.replace('\\\\', '/').replaceAll('/+$', '')", "                def contents = autolinkingCmake.getText('UTF-8')",
      '                def autolinkingJson = new File(rootDir.parentFile, "build/generated/autolinking/autolinking.json")',
      '                def discoveredNodeModules = null', '                if (autolinkingJson.isFile()) {',
      "                    def autolinking = new groovy.json.JsonSlurper().parse(autolinkingJson)",
      '                    if (autolinking.reactNativePath) discoveredNodeModules = new File(autolinking.reactNativePath.toString()).parentFile.absolutePath.replace("\\\\", "/")',
      '                }', '                def rewritten = contents.replace(normalizedNodeModules, normalizedShortNodeModules)',
      '                if (discoveredNodeModules) rewritten = rewritten.replace(discoveredNodeModules, normalizedShortNodeModules)',
      "                if (rewritten != contents) autolinkingCmake.write(rewritten, 'UTF-8')",
      '                if (autolinkingJson.isFile() && discoveredNodeModules) {', "                    def jsonContents = autolinkingJson.getText('UTF-8')", String.raw`                    def escapedDiscoveredNodeModules = discoveredNodeModules.replace('/', '\\\\')`,
      '                    def rewrittenJson = jsonContents.replace(discoveredNodeModules, normalizedShortNodeModules).replace(escapedDiscoveredNodeModules, normalizedShortNodeModules)',
      "                    if (rewrittenJson != jsonContents) autolinkingJson.write(rewrittenJson, 'UTF-8')", '                }', '            }', '        }', '    }', '}',
    ].join(newline);
    patched += `${newline}${shortPathBlock}${newline}`;
  }
  return patched;
}

module.exports = function withAndroidBuildCompatibility(config) {
  return withAppBuildGradle(config, modConfig => {
    modConfig.modResults.contents = patchAndroidBuildGradle(modConfig.modResults.contents);
    return modConfig;
  });
};
module.exports.patchAndroidBuildGradle = patchAndroidBuildGradle;

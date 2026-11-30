const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('@expo/config-plugins');

// Expo SDK 58 can resolve react-native-svg through the JS autolinker while
// omitting it from the generated Android PackageList. Keep the fallback in a
// config plugin so every prebuild reproduces the same native registration.
module.exports = function withReactNativeSvgAndroid(config) {
  return withDangerousMod(config, ['android', async (modConfig) => {
    const root = modConfig.modRequest.platformProjectRoot;
    const settingsPath = path.join(root, 'settings.gradle');
    const appGradlePath = path.join(root, 'app', 'build.gradle');
    const applicationPath = path.join(root, 'app', 'src', 'main', 'java', 'app', 'haushalt', 'planer', 'MainApplication.kt');

    let settings = fs.readFileSync(settingsPath, 'utf8');
    if (!settings.includes("include ':react-native-svg'")) {
      settings += "\n// Explicit fallback for react-native-svg when Expo autolinking omits PackageList registration.\ninclude ':react-native-svg'\nproject(':react-native-svg').projectDir = new File(rootProject.projectDir, '../node_modules/react-native-svg/android')\n";
      fs.writeFileSync(settingsPath, settings);
    }

    let appGradle = fs.readFileSync(appGradlePath, 'utf8');
    if (!appGradle.includes("implementation project(':react-native-svg')")) {
      appGradle = appGradle.replace(/dependencies \{/, "dependencies {\n    implementation project(':react-native-svg')");
      fs.writeFileSync(appGradlePath, appGradle);
    }

    let application = fs.readFileSync(applicationPath, 'utf8');
    if (!application.includes('import com.horcrux.svg.SvgPackage')) {
      application = application.replace('import expo.modules.ApplicationLifecycleDispatcher', 'import com.horcrux.svg.SvgPackage\n\nimport expo.modules.ApplicationLifecycleDispatcher');
    }
    if (!application.includes('add(SvgPackage())')) {
      application = application.replace('PackageList(this).packages.apply {', 'PackageList(this).packages.apply {\n          add(SvgPackage())');
    }
    fs.writeFileSync(applicationPath, application);
    return modConfig;
  }]);
};

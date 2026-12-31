const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');
const exclusionList = require(path.join(path.dirname(require.resolve('metro-config')), 'defaults/exclusionList')).default;

const config = getDefaultConfig(__dirname);
const pathSeparatorPattern = path.sep === '\\' ? '\\\\' : '/';
const generatedDirectories = ['dist', '.expo', 'android/.gradle', 'android/build', 'android/app/build', 'ios/build'];
const generatedExclusions = generatedDirectories.map(relativePath => {
  const absolutePath = path.resolve(__dirname, relativePath);
  const escapedPath = absolutePath.split(path.sep).join(pathSeparatorPattern);
  return new RegExp('^' + escapedPath + pathSeparatorPattern + '.*$');
});
config.resolver.blockList = exclusionList(generatedExclusions);
if (!config.resolver.assetExts.includes('wasm')) config.resolver.assetExts.push('wasm');
config.resolver.sourceExts = config.resolver.sourceExts.filter(extension => extension !== 'wasm');
config.server.enhanceMiddleware = middleware => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;

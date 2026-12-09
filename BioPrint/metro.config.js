const { getDefaultConfig } = require('@expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Support .cjs module extensions used by Firebase
config.resolver.sourceExts.push('cjs');

// Disable package exports to force React Native-compatible module resolution
config.resolver.unstable_enablePackageExports = false;

// Force firebase/auth to resolve to its React Native-specific build on native.
// On web, explicitly resolve to the browser ESM build so browser-only APIs like
// signInWithPopup are always available.
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'firebase/auth' || moduleName === '@firebase/auth') {
    if (platform === 'web') {
      return {
        filePath: path.resolve(
          __dirname,
          'node_modules/@firebase/auth/dist/esm2017/index.js'
        ),
        type: 'sourceFile',
      };
    }
    if (moduleName === 'firebase/auth') {
      return {
        filePath: path.resolve(
          __dirname,
          'node_modules/@firebase/auth/dist/rn/index.js'
        ),
        type: 'sourceFile',
      };
    }
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;

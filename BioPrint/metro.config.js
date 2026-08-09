const { getDefaultConfig } = require('@expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Support .cjs module extensions used by Firebase
config.resolver.sourceExts.push('cjs');

// Disable package exports to force React Native-compatible module resolution
config.resolver.unstable_enablePackageExports = false;

// Force firebase/auth to resolve to its React Native-specific build.
// The default resolution can pick up the browser/ESM build which does not
// register the auth native component, causing:
// "Error: Component auth has not been registered yet"
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'firebase/auth') {
    return {
      filePath: path.resolve(
        __dirname,
        'node_modules/@firebase/auth/dist/rn/index.js'
      ),
      type: 'sourceFile',
    };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;

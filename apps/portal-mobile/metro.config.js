// Expo resolves the shared npm workspaces from the repository root.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The shared workspace packages (@careconnect/types, api-client) are consumed
// as TypeScript source and use ESM-style `./file.js` specifiers for `file.ts`,
// which the Node API needs. TypeScript resolves those; Metro doesn't, so retry
// a failed relative `.js` import without its extension.
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = resolveRequest ?? context.resolveRequest;
  if (
    moduleName === 'decode-uri-component' &&
    context.originModulePath.replaceAll('\\', '/').includes('/query-string/')
  ) {
    return { type: 'sourceFile', filePath: require.resolve('./decoder.cjs') };
  }
  try {
    return resolve(context, moduleName, platform);
  } catch (error) {
    if (moduleName.startsWith('.') && moduleName.endsWith('.js')) {
      return resolve(context, moduleName.slice(0, -3), platform);
    }
    throw error;
  }
};

const { withStorybook } = require('@storybook/react-native/metro/withStorybook');
module.exports = withStorybook(config, {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true',
  configPath: './.rnstorybook',
});

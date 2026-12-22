import type { StorybookConfig } from '@storybook/react-vite';
export default {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes', '@storybook/addon-designs'],
  viteFinal(config) {
    // Stories use local fixtures and never forward requests to the clinic.
    if (config.server) delete config.server.proxy;
    delete config.build?.rollupOptions;
    return config;
  },
} satisfies StorybookConfig;

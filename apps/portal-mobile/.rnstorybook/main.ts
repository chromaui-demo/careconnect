import type { StorybookConfig } from '@storybook/react-native';

// Share one on-device Storybook for the native components and portal screens.
const main: StorybookConfig = {
  stories: [
    {
      directory: '../../../packages/design-system-native/src',
      titlePrefix: 'Design System',
      files: '**/*.stories.?(ts|tsx)',
    },
    { directory: '../src/screens', titlePrefix: 'Screens', files: '**/*.stories.?(ts|tsx)' },
  ],
  deviceAddons: [],
};

export default main;

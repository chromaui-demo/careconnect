/// <reference types="vitest/config" />
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path, { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { fileURLToPath } from 'node:url';
import pkg from './package.json' with { type: 'json' };
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { chromaticPlugin } from '@chromatic-com/vitest/plugin';

const dirname = path.dirname(fileURLToPath(import.meta.url));

const externalDeps = Object.keys(pkg.dependencies ?? {});
const CSS_FILE = 'careconnect-design-system.css';

/**
 * Prepends the web-font @imports to the built stylesheet instead of letting the library build
 * inline every woff2 as base64. Consumers' bundlers resolve the imports and emit the fonts as
 * separate files.
 */
function externalFontImports(): Plugin {
  const fontImports = readFileSync(fileURLToPath(new URL('./src/styles/fonts.css', import.meta.url)), 'utf8')
    .split('\n')
    .filter((line) => line.startsWith('@import'))
    .join('\n');
  return {
    name: 'careconnect-external-font-imports',
    apply: 'build',
    writeBundle(options) {
      const file = join(options.dir ?? 'dist', CSS_FILE);
      // Storybook reuses this config but emits no library stylesheet.
      if (!existsSync(file)) return;
      const css = readFileSync(file, 'utf8');
      if (!css.startsWith(fontImports)) writeFileSync(file, `${fontImports}\n${css}`);
    },
  };
}

export default defineConfig({
  // Library build: there are no static assets to copy, and leaving publicDir on
  // ships public/.gitkeep into dist/ (and therefore into the tarball).
  // Storybook serves ../public itself via staticDirs.
  publicDir: false,
  define: {
    __DESIGN_SYSTEM_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    dts({
      include: ['src'],
      exclude: ['src/**/*.stories.tsx', 'src/**/*.test.{ts,tsx}', 'src/figma/**'],
      rollupTypes: false,
    }),
    externalFontImports(),
  ],
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'index.js',
      // Pinned: Vite otherwise derives the stylesheet name from the package
      // name, so renaming the package would silently move the `./styles`
      // export target out from under every consumer.
      cssFileName: 'careconnect-design-system',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', ...externalDeps.map((dep) => new RegExp(`^${dep}($|/)`))],
      output: {
        // One file per source module, so apps can tree-shake and code-split the library: chart
        // components (and recharts/echarts with them) only load on the routes that render charts.
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
      },
    },
  },
  test: {
    reporters: ['default', 'junit'],
    outputFile: './test-results/junit.xml',
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [...configDefaults.exclude, 'src/**/*.visual.test.tsx'],
        },
      },
      // Storybook Vitest integration — runs stories as tests.
      // See: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
      {
        extends: true,
        plugins: [
          storybookTest({
            configDir: path.join(dirname, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      // Visual tests — plain Vitest tests in a real browser. Chromatic's plugin
      // archives the DOM at the end of each test (and at every takeSnapshot()),
      // and `chromatic --vitest` uploads those archives as a separate Chromatic
      // project. See: https://www.chromatic.com/docs/vitest/
      {
        extends: true,
        // Reduced motion here and in the browser below, as in the Playwright
        // suite: the test browser settles animations before the DOM is
        // archived, and Chromatic renders the archive the same way.
        plugins: [chromaticPlugin({ turboSnap: true, prefersReducedMotion: 'reduce' })],
        // The plugin's browser runtime uses top-level await, which Vite 6's
        // dependency pre-bundler (ES2020 target) rejects; serve it as-is.
        optimizeDeps: { exclude: ['@chromatic-com/vitest'] },
        test: {
          name: 'visual',
          include: ['src/**/*.visual.test.tsx'],
          setupFiles: ['./vitest.visual.setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});

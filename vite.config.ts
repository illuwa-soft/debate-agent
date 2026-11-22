/// <reference types="vitest/config" />
import { readFile } from 'node:fs/promises'
import { reactRouter } from '@react-router/dev/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { flue, flueWorkerConfig } from '@flue/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
const dirname =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url))

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  plugins: [
    {
      name: 'skip-incomplete-dependency-sourcemaps',
      apply: 'serve',
      enforce: 'pre',
      load: {
        filter: {
          id: /\/node_modules\/(?:@modelcontextprotocol\/sdk|cron-schedule)\/.*\.js(?:\?.*)?$/,
        },
        async handler(id) {
          // These packages ship source maps without the referenced TS sources.
          const code = await readFile(id.replace(/\?.*$/, ''), 'utf8')
          return code.replace(/^\/\/# sourceMappingURL=.*$/gm, '')
        },
      },
    },
    flue(),
    cloudflare({
      config: flueWorkerConfig(),
      viteEnvironment: {
        name: 'ssr',
      },
    }),
    tailwindcss(),
    reactRouter(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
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
            instances: [
              {
                browser: 'chromium',
              },
            ],
          },
        },
      },
    ],
  },
})

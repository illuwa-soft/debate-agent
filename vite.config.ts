/// <reference types="vitest/config" />
import { readFile } from 'node:fs/promises'
import { reactRouter } from '@react-router/dev/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { flue, flueWorkerConfig } from '@flue/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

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
})

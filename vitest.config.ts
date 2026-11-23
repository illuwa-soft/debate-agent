import { defineConfig } from 'vitest/config'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [
          tailwindcss(),
          storybookTest({
            configDir: new URL('./.storybook', import.meta.url).pathname,
            initialGlobals: { locale: process.env.STORYBOOK_LOCALE ?? 'ko' },
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})

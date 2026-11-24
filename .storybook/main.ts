import type { StorybookConfig } from '@storybook/react-vite'
import type { PluginOption } from 'vite'

// 앱 런타임 전용 플러그인은 Storybook에서 빼고, Tailwind는 남깁니다.
// App-runtime plugins (React Router, Cloudflare, Flue) break the Storybook build; Tailwind stays.
const appOnly = /^(react-router|vite-plugin-cloudflare|flue)/

const withoutAppPlugins = (plugins: PluginOption[] = []): PluginOption[] =>
  plugins.flatMap((plugin) => {
    if (Array.isArray(plugin)) {
      return [withoutAppPlugins(plugin)]
    }

    if (plugin && 'name' in plugin && appOnly.test(plugin.name)) {
      return []
    }

    return [plugin]
  })

const config: StorybookConfig = {
  staticDirs: ['../public'],
  stories: ['../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@storybook/addon-a11y',
    '@chromatic-com/storybook',
    '@storybook/addon-vitest',
    '@storybook/addon-mcp',
  ],
  framework: '@storybook/react-vite',
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: withoutAppPlugins(viteConfig.plugins),
  }),
}

export default config

import { defineConfig } from '@flue/runtime/config'

export default defineConfig({
  target: 'cloudflare',
  app: './workers/app.ts',
  cloudflare: './cloudflare.ts',
  agents: 'workers/agents/**/*.ts',
  providers: [],
})

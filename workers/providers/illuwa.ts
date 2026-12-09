import { setProvider } from '@flue/runtime'
import { createLitellmFetch } from './litellmFetch'
import { createLitellmProvider } from './createLitellmProvider'

const litellmFetch = createLitellmFetch(async () => {
  const { env } = await import('cloudflare:workers')

  return { baseUrl: env.LITELLM_BASE_URL, apiKey: env.LITELLM_KEY_TALK }
})

setProvider(createLitellmProvider(litellmFetch))

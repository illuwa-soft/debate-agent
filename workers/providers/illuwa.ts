import { setProvider } from '@flue/runtime'
import { createAiBindingFetch } from './aiBindingFetch'
import { createAiBindingProvider } from './createAiBindingProvider'
import { getCloudflareContext } from '@flue/runtime/cloudflare'
import { requireGatewayMetadata } from '../identity/gatewayMetadata'

const bindingFetch = createAiBindingFetch(
  async (modelId, inputs, options) => {
    const { env } = await import('cloudflare:workers')

    return env.AI.run(modelId, inputs, options)
  },
  () => requireGatewayMetadata(getCloudflareContext().storage.sql),
)

setProvider(createAiBindingProvider(bindingFetch))

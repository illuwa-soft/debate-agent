import { createProvider, envApiKeyAuth } from '@earendil-works/pi-ai'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import { setProvider } from '@flue/runtime'

setProvider(
  createProvider({
    id: 'illuwa',
    auth: { apiKey: envApiKeyAuth('Illuwa', ['LLM_API_KEY']) },
    models: [
      {
        id: 'mix',
        name: 'Illuwa Mix',
        api: 'openai-completions',
        provider: 'illuwa',
        baseUrl: 'https://models.illuwa.click/v1',
        reasoning: false,
        input: ['text', 'image'],
        contextWindow: 1_048_576,
        maxTokens: 65_536,
        // Gateway pricing is unknown; these values do not imply free usage.
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      },
    ],
    api: openAICompletionsApi(),
  }),
)

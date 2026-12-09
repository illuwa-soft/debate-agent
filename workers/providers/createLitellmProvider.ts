import { createProvider } from '@earendil-works/pi-ai'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import { LITELLM_MODEL } from './litellmFetch.ts'

/** 앱 키를 붙이는 전송과 함께 등록합니다. / Registers the provider with the transport that adds the app key. */
export function createLitellmProvider(litellmFetch: typeof fetch) {
  const api = openAICompletionsApi()

  return createProvider({
    id: 'illuwa',
    auth: {
      apiKey: {
        name: 'LiteLLM app key',
        // pi-ai requires an explicit resolver. The real key is added by
        // litellmFetch from the Worker secret, never by the SDK.
        resolve: async () => ({
          auth: { apiKey: 'app-key' },
          source: 'LiteLLM app key',
        }),
      },
    },
    models: [
      {
        id: LITELLM_MODEL,
        name: 'LiteLLM Talk',
        api: 'openai-completions',
        provider: 'illuwa',
        // SDK placeholder only: litellmFetch sends to LITELLM_BASE_URL.
        baseUrl: 'https://litellm.invalid/v1',
        reasoning: false,
        input: ['text', 'image'],
        contextWindow: 1_048_576,
        maxTokens: 65_536,
        // Gateway pricing is unknown; these values do not imply free usage.
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      },
    ],
    api: {
      stream: (requestedModel, context, options) =>
        api.stream(requestedModel, context, {
          ...options,
          apiKey: 'app-key',
          fetch: litellmFetch,
        }),
      streamSimple: (requestedModel, context, options) =>
        api.streamSimple(requestedModel, context, {
          ...options,
          apiKey: 'app-key',
          fetch: litellmFetch,
        }),
    },
  })
}

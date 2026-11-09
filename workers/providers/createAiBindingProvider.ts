import { createProvider } from '@earendil-works/pi-ai'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'

/** 바인딩 인증과 SDK 전송을 함께 등록합니다. / Registers platform auth before the SDK transport is invoked. */
export function createAiBindingProvider(bindingFetch: typeof fetch) {
  const api = openAICompletionsApi()

  return createProvider({
    id: 'illuwa',
    auth: {
      apiKey: {
        name: 'Cloudflare AI binding',
        // pi-ai requires an explicit resolver even for keyless/ambient auth.
        // This is an SDK placeholder, not a Cloudflare API token.
        resolve: async () => ({
          auth: { apiKey: 'binding' },
          source: 'Cloudflare AI binding',
        }),
      },
    },
    models: [
      {
        id: 'dynamic/mix',
        name: 'Cloudflare AI Gateway Mix',
        api: 'openai-completions',
        provider: 'illuwa',
        // SDK placeholder only: bindingFetch handles requests without HTTP auth.
        baseUrl: 'https://ai-binding.invalid/v1',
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
          apiKey: 'binding',
          fetch: bindingFetch,
        }),
      streamSimple: (requestedModel, context, options) =>
        api.streamSimple(requestedModel, context, {
          ...options,
          apiKey: 'binding',
          fetch: bindingFetch,
        }),
    },
  })
}

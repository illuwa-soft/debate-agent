import type { GatewayMetadata } from '../identity/gatewayMetadata.ts'
import { isGatewayPolicyBlock, policyBlockResponse } from './gatewayPolicy.ts'

type RunModel = (
  modelId: string,
  inputs: Record<string, unknown>,
  options: {
    gateway: { id: string; metadata: GatewayMetadata }
    returnRawResponse: true
  },
) => Promise<unknown>

// Keep the SDK's request/stream handling while using the authenticated AI binding.
export function createAiBindingFetch(
  run: RunModel,
  metadata: () => GatewayMetadata,
): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init)
    request.signal.throwIfAborted()
    const payload: unknown = await request.json()

    if (!payload || typeof payload !== 'object' || !('model' in payload)) {
      throw new Error(
        'AI binding requires a chat completion request with a model',
      )
    }

    const { model: modelId, ...inputs } = payload

    if (modelId !== 'dynamic/mix') {
      throw new Error('AI binding only supports dynamic/mix')
    }

    let response: unknown
    try {
      response = await run(modelId, inputs, {
        gateway: { id: 'default', metadata: metadata() },
        returnRawResponse: true,
      })
    } catch (error) {
      request.signal.throwIfAborted()

      if (isGatewayPolicyBlock(error)) return policyBlockResponse()
      throw error
    }
    request.signal.throwIfAborted()

    if (!(response instanceof Response)) {
      throw new Error('AI binding did not return a raw response')
    }

    // 바인딩의 HTTP 성공 응답도 JSON 본문의 차단 신호를 확인합니다.
    // Check JSON error envelopes even when the binding reports HTTP success.
    if (
      !response.ok ||
      response.headers.get('content-type')?.includes('application/json')
    ) {
      const error = await response
        .clone()
        .json()
        .catch(() => undefined)

      if (isGatewayPolicyBlock(error)) return policyBlockResponse()
    }

    return response
  }
}

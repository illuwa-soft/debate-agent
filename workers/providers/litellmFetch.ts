import { isGatewayPolicyBlock, policyBlockResponse } from './gatewayPolicy.ts'

export const LITELLM_MODEL = 'talk'

export type LitellmConfig = { baseUrl?: string; apiKey?: string }

/** SDK의 채팅 요청을 앱 키로 LiteLLM 게이트웨이에 보냅니다. / Sends the SDK's chat completion to the LiteLLM gateway with the app key. */
export function createLitellmFetch(
  config: () => LitellmConfig | Promise<LitellmConfig>,
  send: typeof fetch = fetch,
): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init)
    request.signal.throwIfAborted()
    const body = await request.text()
    const payload: unknown = JSON.parse(body)

    if (
      !payload ||
      typeof payload !== 'object' ||
      !('model' in payload) ||
      payload.model !== LITELLM_MODEL
    ) {
      throw new Error(`LiteLLM gateway only supports ${LITELLM_MODEL}`)
    }

    const { baseUrl, apiKey } = await config()

    if (!baseUrl || !apiKey) {
      throw new Error('LiteLLM gateway is not configured')
    }

    const headers = new Headers(request.headers)
    headers.set('Authorization', `Bearer ${apiKey}`)
    const response = await send(
      `${baseUrl.replace(/\/+$/, '')}/chat/completions`,
      { method: 'POST', headers, body, signal: request.signal },
    )

    // 게이트웨이 가드레일 차단(400)만 안전 정책 응답으로 바꿉니다.
    // Only a gateway guardrail block (400) becomes the policy response.
    if (response.status === 400) {
      const error = await response
        .clone()
        .json()
        .catch(() => undefined)

      if (isGatewayPolicyBlock(error)) return policyBlockResponse()
    }

    return response
  }
}

export const SERVICE_POLICY_CODE = 'service_policy_blocked'

/** 확인된 차단 신호만 판별합니다: 앱의 정책 코드와 LiteLLM 가드레일의 `Content blocked:` 문구. / Recognizes policy errors, never arbitrary HTTP 400/403/429s or topic keywords. */
export function isGatewayPolicyBlock(error: unknown, depth = 0): boolean {
  if (depth > 4 || !error) return false

  if (typeof error === 'string') {
    if (
      /\bservice_policy_blocked\b/.test(error) ||
      /\bContent blocked: /.test(error)
    )
      return true

    try {
      return isGatewayPolicyBlock(JSON.parse(error), depth + 1)
    } catch {
      return false
    }
  }

  if (typeof error !== 'object') return false

  if ('code' in error && error.code === SERVICE_POLICY_CODE) return true

  if (Array.isArray(error))
    return error.some((entry) => isGatewayPolicyBlock(entry, depth + 1))

  return ['error', 'errors', 'cause', 'message'].some((key) =>
    isGatewayPolicyBlock((error as Record<string, unknown>)[key], depth + 1),
  )
}

/** SDK가 재시도 가능한 전송 장애로 오인하지 않도록 HTTP 오류로 전달합니다. / Keeps policy rejection non-retryable for the model SDK. */
export function policyBlockResponse(): Response {
  return Response.json(
    {
      error: {
        code: SERVICE_POLICY_CODE,
        type: SERVICE_POLICY_CODE,
        message: SERVICE_POLICY_CODE,
      },
    },
    { status: 403 },
  )
}

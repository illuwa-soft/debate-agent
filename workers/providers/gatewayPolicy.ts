export const SERVICE_POLICY_MESSAGE =
  '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.'
export const SERVICE_POLICY_CODE = 'service_policy_blocked'

/** 확인된 Gateway 차단 신호만 판별합니다. / Recognizes policy errors, never arbitrary HTTP 403/429s or topic keywords. */
export function isGatewayPolicyBlock(error: unknown, depth = 0): boolean {
  if (depth > 4 || !error) return false

  if (typeof error === 'string')
    return (
      error.includes(SERVICE_POLICY_MESSAGE) ||
      /\b(?:Prompt|Response) blocked due to security configurations\b/.test(
        error,
      )
    )

  if (typeof error !== 'object') return false

  if (
    'code' in error &&
    [2016, 2017, '2016', '2017', SERVICE_POLICY_CODE].includes(
      error.code as string | number,
    )
  )
    return true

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
        message: SERVICE_POLICY_MESSAGE,
      },
    },
    { status: 403 },
  )
}

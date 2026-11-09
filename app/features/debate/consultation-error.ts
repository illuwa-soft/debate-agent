/** SDK의 구조화된 접수 오류만 한도 안내로 판별합니다. / Never mistakes supplier/model 429s for a consultation quota. */
export function consultationRetryAt(cause: unknown): string | undefined {
  if (
    !cause ||
    typeof cause !== 'object' ||
    !('status' in cause) ||
    cause.status !== 429 ||
    !('body' in cause)
  )
    return
  const body = cause.body

  if (!body || typeof body !== 'object' || !('error' in body)) return
  const error = body.error

  if (
    !error ||
    typeof error !== 'object' ||
    !('code' in error) ||
    error.code !== 'consultation_limit' ||
    !('retryAt' in error)
  )
    return

  if (
    typeof error.retryAt === 'string' &&
    Number.isFinite(Date.parse(error.retryAt))
  )
    return error.retryAt
}

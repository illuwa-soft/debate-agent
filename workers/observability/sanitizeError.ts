/**
 * 로그용 오류 메시지에서 인증 정보와 URL을 가리고 길이를 제한합니다.
 * Redacts credentials and URLs from error messages and bounds their length for logging.
 */
export function sanitizeError(message: string): string {
  return (
    message
      .replace(/Bearer\s+[^\s"',;]+/gi, 'Bearer [REDACTED]')
      .replace(
        /((?:api[-_]?key|token|password|secret|authorization)["']?\s*[:=]\s*["']?)[^\s"',;}]+/gi,
        '$1[REDACTED]',
      )
      .replace(/https?:\/\/[^\s"'<>]+/gi, '[URL]')
      .slice(0, 1000) || '알 수 없는 오류'
  )
}

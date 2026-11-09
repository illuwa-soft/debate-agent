import { env } from 'cloudflare:workers'
import { resolveAnonymousVisitor } from '../workers/identity/anonymousVisitor'

/** 첫 HTML 응답에도 API와 같은 익명 쿠키를 발급합니다. / Seeds the browser cookie before agent connections start. */
export async function visitorResponseHeaders(
  request: Request,
): Promise<Headers> {
  const visitor = await resolveAnonymousVisitor(request, env.VISITOR_ID_SECRET)

  return visitor.headers
}

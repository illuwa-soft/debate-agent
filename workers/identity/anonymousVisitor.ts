import { createHmac } from 'node:crypto'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { parseSigned, serializeSigned } from 'hono/utils/cookie'
import * as v from 'valibot'

export type VisitorEnv = {
  Bindings: { VISITOR_ID_SECRET: string }
  Variables: { anonymousId: string }
}

const lifetimeSeconds = 30 * 24 * 60 * 60
const CookieValueSchema = v.object({
  id: v.pipe(v.string(), v.uuid()),
  expires: v.pipe(v.number(), v.integer()),
})

export function isLocalRequest(request: Request): boolean {
  const host = new URL(request.url).hostname

  return ['localhost', '127.0.0.1', '[::1]'].includes(host)
}

/** SSR과 API에서 동일한 쿠키 정책을 사용합니다. / Shares one signed-cookie policy between SSR and APIs. */
export async function resolveAnonymousVisitor(
  request: Request,
  secret: string,
) {
  if (!secret || secret.length < 32)
    throw new HTTPException(503, {
      message: 'Visitor identity is not configured.',
    })
  const local = isLocalRequest(request)
  let cookieName = '__Host-debate-anon'

  if (local) cookieName = 'debate-anon-dev'
  const cookieSecret = createHmac('sha256', secret)
    .update('debate:cookie:v1')
    .digest('hex')
  const cookies = await parseSigned(
    request.headers.get('cookie') ?? '',
    cookieSecret,
    cookieName,
  )
  const signed = cookies[cookieName]
  const headers = new Headers({ 'Cache-Control': 'private, no-store' })
  let id: string | undefined

  if (typeof signed === 'string') id = readAnonymousId(signed)

  if (!id) {
    id = crypto.randomUUID()
    const value = JSON.stringify({
      id,
      expires: Date.now() + lifetimeSeconds * 1000,
    })
    const cookie = await serializeSigned(cookieName, value, cookieSecret, {
      httpOnly: true,
      secure: !local,
      sameSite: 'Lax',
      path: '/',
      maxAge: lifetimeSeconds,
    })
    headers.set('Set-Cookie', cookie)
  }

  return { anonymousId: id, headers }
}

/** 서버에서 익명 식별 쿠키를 발급·검증합니다. / Issues and verifies a server-signed browser identity. */
export const anonymousVisitor = createMiddleware<VisitorEnv>(
  async (c, next) => {
    const visitor = await resolveAnonymousVisitor(
      c.req.raw,
      c.env.VISITOR_ID_SECRET,
    )
    c.set('anonymousId', visitor.anonymousId)
    await next()
    // Native/forwarded Responses do not inherit Hono's prepared headers.
    for (const [key, value] of visitor.headers) c.header(key, value)
  },
)

function readAnonymousId(value: string): string | undefined {
  try {
    const parsed = v.safeParse(CookieValueSchema, JSON.parse(value))

    if (parsed.success && parsed.output.expires > Date.now())
      return parsed.output.id
  } catch {
    // Malformed/old cookies are replaced, never trusted as an identity.
  }
}

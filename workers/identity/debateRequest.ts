import { HTTPException } from 'hono/http-exception'
import * as v from 'valibot'
import { isLocalRequest } from './anonymousVisitor.ts'
import { createNetworkId } from './networkIdentity.ts'
import type { GatewayMetadata } from './gatewayMetadata.ts'
import { locales } from '../../app/i18n/locale.ts'

export function clientNetworkId(request: Request, secret: string): string {
  // Local clients cannot select network buckets with a forged CF header.
  if (isLocalRequest(request)) return createNetworkId('127.0.0.1', secret)
  const ip = request.headers.get('CF-Connecting-IP')

  if (!ip)
    throw new HTTPException(400, {
      message: 'Cloudflare client IP is required.',
    })

  try {
    return createNetworkId(ip, secret)
  } catch {
    throw new HTTPException(400, { message: 'Invalid Cloudflare client IP.' })
  }
}

/** 검증된 생성 데이터와 소유자 범위를 부여합니다. / Seeds durable metadata and scopes every route to its browser owner. */
export async function prepareDebateRequest(
  request: Request,
  metadata: GatewayMetadata,
): Promise<Request> {
  const url = new URL(request.url)
  const match = /^\/agents\/debate\/([^/]+)(\/.*)?$/.exec(url.pathname)

  if (!match || !match[1].trim())
    throw new HTTPException(400, { message: 'Invalid conversation ID.' })
  url.pathname = `/agents/debate/${metadata.anonymous_id}.${match[1]}${match[2] ?? ''}`
  const scoped = new Request(url, request)

  if (request.method !== 'POST' || match[2]) return scoped
  let body: Record<string, unknown>

  try {
    body = v.parse(v.record(v.string(), v.unknown()), await request.json())
  } catch {
    throw new HTTPException(400, { message: 'Invalid message body.' })
  }
  delete body.initialData

  // A uid condition can only continue an existing instance; it cannot create one.
  if (typeof body.uid !== 'string') {
    const locale = v.safeParse(v.picklist(locales), body.locale)

    if (!locale.success)
      throw new HTTPException(400, { message: 'Invalid conversation locale.' })
    body.initialData = { ...metadata, locale: locale.output }
  }
  delete body.locale
  const headers = new Headers(scoped.headers)
  headers.delete('content-length')
  headers.delete('cf-aig-metadata')
  headers.set('content-type', 'application/json')

  return new Request(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: request.signal,
  })
}

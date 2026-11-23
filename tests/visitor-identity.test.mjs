import assert from 'node:assert/strict'
import test from 'node:test'
import { createHmac } from 'node:crypto'
import { Hono } from 'hono'
import { setSignedCookie } from 'hono/cookie'
import { anonymousVisitor } from '../workers/identity/anonymousVisitor.ts'
import {
  clientNetworkId,
  prepareDebateRequest,
} from '../workers/identity/debateRequest.ts'
import {
  createNetworkId,
  normalizeClientIp,
} from '../workers/identity/networkIdentity.ts'
import {
  bindGatewayMetadata,
  requireGatewayMetadata,
} from '../workers/identity/gatewayMetadata.ts'
import { createAiBindingFetch } from '../workers/providers/aiBindingFetch.ts'

const secret = 'test-only-secret-with-at-least-32-bytes'
const env = { VISITOR_ID_SECRET: secret }
const conversationId = '613f652c-5817-40c2-ab00-0b38308374a9'
const nextConversation = '958a7c38-2520-4bd9-9892-2b0e8d16281c'

function fixture() {
  const app = new Hono()
  app.use('*', anonymousVisitor)
  app.get('/', (c) => c.json({ anonymousId: c.get('anonymousId') }))
  app.all('/agents/debate/*', async (c) => {
    const metadata = {
      anonymous_id: c.get('anonymousId'),
      network_id: clientNetworkId(c.req.raw, c.env.VISITOR_ID_SECRET),
    }
    const forwarded = await prepareDebateRequest(c.req.raw, metadata)

    return c.json({
      path: new URL(forwarded.url).pathname,
      body: await forwarded.json(),
    })
  })

  return app
}

function cookieFrom(response) {
  return response.headers.get('set-cookie').split(';')[0]
}

test('native forwarded responses retain browser cookie and private no-store headers', async () => {
  const app = new Hono()
  app.use('*', anonymousVisitor)
  app.get('/', () =>
    Response.json({ error: { code: 'consultation_limit' } }, { status: 429 }),
  )
  const first = await app.request('https://talk.example/', {}, env)
  assert.equal(first.status, 429)
  assert.equal(first.headers.get('cache-control'), 'private, no-store')
  assert.match(first.headers.get('set-cookie'), /^__Host-debate-anon=/)
})

function send(
  app,
  cookie,
  id = conversationId,
  extra = {},
  ip = '203.0.113.10',
) {
  return app.request(
    `https://talk.example/agents/debate/${id}`,
    {
      method: 'POST',
      headers: {
        cookie,
        'CF-Connecting-IP': ip,
        'content-type': 'application/json',
        'cf-aig-metadata': '{"anonymous_id":"forged"}',
      },
      body: JSON.stringify({
        kind: 'user',
        body: 'hello',
        locale: 'ko',
        ...extra,
      }),
    },
    env,
  )
}

test('production issues a signed HttpOnly host cookie and preserves identity across refreshes', async () => {
  const app = fixture()
  const first = await app.request('https://talk.example/', {}, env)
  const cookie = cookieFrom(first)
  const header = first.headers.get('set-cookie')
  assert.match(header, /^__Host-debate-anon=/)
  assert.match(header, /HttpOnly/i)
  assert.match(header, /Secure/i)
  assert.match(header, /SameSite=Lax/i)
  assert.match(header, /Path=\//)
  assert.doesNotMatch(header, /Domain=/i)
  assert.equal(first.headers.get('cache-control'), 'private, no-store')
  const original = await first.json()
  const second = await app.request(
    'https://talk.example/',
    { headers: { cookie } },
    env,
  )
  assert.deepEqual(await second.json(), original)
  assert.equal(second.headers.get('set-cookie'), null)
})

test('forged and expired cookies are replaced rather than trusted', async () => {
  const app = fixture()
  const first = await app.request('https://talk.example/', {}, env)
  const original = await first.json()
  const forged = await app.request(
    'https://talk.example/',
    { headers: { cookie: cookieFrom(first) + 'tampered' } },
    env,
  )
  assert.notEqual((await forged.json()).anonymousId, original.anonymousId)

  const issuer = new Hono()
  issuer.get('/', async (c) => {
    const cookieKey = createHmac('sha256', secret)
      .update('debate:cookie:v1')
      .digest('hex')
    await setSignedCookie(
      c,
      '__Host-debate-anon',
      JSON.stringify({ id: conversationId, expires: Date.now() - 1 }),
      cookieKey,
      { secure: true, path: '/' },
    )
    return c.text('ok')
  })
  const expiredCookie = cookieFrom(
    await issuer.request('https://talk.example/'),
  )
  const renewed = await app.request(
    'https://talk.example/',
    { headers: { cookie: expiredCookie } },
    env,
  )
  assert.notEqual((await renewed.json()).anonymousId, conversationId)
})

test('server overwrites forged creation metadata and scopes conversations to the cookie owner', async () => {
  const app = fixture()
  const first = await app.request('https://talk.example/', {}, env)
  const cookie = cookieFrom(first)
  const { anonymousId } = await first.json()
  const response = await send(app, cookie, conversationId, {
    initialData: { anonymous_id: 'forged', network_id: 'forged' },
  })
  const forwarded = await response.json()
  assert.equal(response.status, 200)
  assert.equal(
    forwarded.path,
    `/agents/debate/${anonymousId}.${conversationId}`,
  )
  assert.deepEqual(forwarded.body.initialData, {
    anonymous_id: anonymousId,
    network_id: createNetworkId('203.0.113.10', secret),
    locale: 'ko',
  })
  const restarted = await (await send(app, cookie, nextConversation)).json()
  assert.deepEqual(restarted.body.initialData, forwarded.body.initialData)
  const other = await app.request('https://talk.example/', {}, env)
  const otherForwarded = await (await send(app, cookieFrom(other))).json()
  assert.notEqual(otherForwarded.path, forwarded.path)
  assert.notEqual(otherForwarded.body.initialData.anonymous_id, anonymousId)
  assert.equal(
    otherForwarded.body.initialData.network_id,
    forwarded.body.initialData.network_id,
  )
})

test('creation accepts only the five page locales and persists them with server identity', async () => {
  const app = fixture()
  const first = await app.request('https://talk.example/', {}, env)
  const cookie = cookieFrom(first)
  for (const locale of ['ko', 'en', 'ja', 'zh-Hant', 'zh-Hans']) {
    const response = await send(app, cookie, conversationId, {
      locale,
      initialData: { locale: 'ko', anonymous_id: 'forged' },
    })
    assert.equal(response.status, 200)
    assert.equal((await response.json()).body.initialData.locale, locale)
  }
  for (const locale of [undefined, null, '', 'fr', 'EN', 'zh-TW', 1]) {
    const response = await send(app, cookie, conversationId, { locale })
    assert.equal(response.status, 400)
  }
})

test('network identity is independent, canonical, and purpose-scoped', () => {
  assert.equal(normalizeClientIp('2001:0DB8:0000::1'), '2001:db8::1')
  assert.equal(normalizeClientIp('::ffff:192.0.2.1'), '192.0.2.1')
  assert.equal(
    createNetworkId('::ffff:c000:201', secret),
    createNetworkId('192.0.2.1', secret),
  )
  assert.equal(
    createNetworkId('2001:db8::1', secret),
    createNetworkId('2001:0db8:0:0:0:0:0:1', secret),
  )
  assert.notEqual(
    createNetworkId('203.0.113.10', secret),
    createNetworkId('203.0.113.11', secret),
  )
  assert.notEqual(
    createNetworkId('203.0.113.10', secret),
    createNetworkId('203.0.113.10', 'other-secret'),
  )
  assert.match(createNetworkId('203.0.113.10', secret), /^[a-f0-9]{64}$/)
  assert.throws(() => createNetworkId('invalid', secret), /Invalid client IP/)
})

test('missing production IP and invalid request shapes fail closed; local headers cannot choose network IDs', async () => {
  assert.throws(
    () => clientNetworkId(new Request('https://talk.example'), secret),
    /Cloudflare client IP/,
  )
  const local = new Request('http://localhost:5173', {
    headers: { 'CF-Connecting-IP': '203.0.113.9' },
  })
  assert.equal(
    clientNetworkId(local, secret),
    createNetworkId('127.0.0.1', secret),
  )
  const app = fixture()
  assert.equal((await app.request('https://talk.example/', {}, {})).status, 503)
  const first = await app.request('https://talk.example/', {}, env)
  assert.equal((await send(app, cookieFrom(first), '')).status, 400)
  assert.equal((await send(app, cookieFrom(first), 'debate-1')).status, 200)
  assert.equal(
    (await send(app, cookieFrom(first), conversationId, {}, 'not-an-ip'))
      .status,
    400,
  )
})

test('read/abort/download routes use the same owner scope; continue conditions never accept client initialData', async () => {
  const metadata = { anonymous_id: conversationId, network_id: 'a'.repeat(64) }
  for (const suffix of ['', '/abort', '/attachments/file-1']) {
    const response = await prepareDebateRequest(
      new Request(
        `https://talk.example/agents/debate/${nextConversation}${suffix}`,
      ),
      metadata,
    )
    assert.equal(
      new URL(response.url).pathname,
      `/agents/debate/${conversationId}.${nextConversation}${suffix}`,
    )
  }
  const request = new Request(
    `https://talk.example/agents/debate/${nextConversation}`,
    {
      method: 'POST',
      body: JSON.stringify({
        kind: 'user',
        body: 'continue',
        uid: 'existing-incarnation',
        locale: 'fr',
        initialData: { anonymous_id: 'forged' },
      }),
    },
  )
  const forwarded = await prepareDebateRequest(request, metadata)
  const body = await forwarded.json()
  assert.equal(body.uid, 'existing-incarnation')
  assert.equal(body.initialData, undefined)
  assert.equal(body.locale, undefined)
})

test('metadata is isolated by DO storage and restored from durable creation data', async () => {
  const storageA = {},
    storageB = {},
    recoveredStorage = {}
  const identityA = { anonymous_id: conversationId, network_id: 'a'.repeat(64) }
  const identityB = {
    anonymous_id: nextConversation,
    network_id: 'b'.repeat(64),
  }
  bindGatewayMetadata(storageA, identityA)
  bindGatewayMetadata(storageB, identityB)
  assert.throws(() => requireGatewayMetadata(recoveredStorage), /unavailable/)
  bindGatewayMetadata(recoveredStorage, JSON.parse(JSON.stringify(identityA)))
  assert.deepEqual(requireGatewayMetadata(recoveredStorage), identityA)
  await Promise.all(
    [storageA, storageB, recoveredStorage].map(async (storage) => {
      const expected = requireGatewayMetadata(storage)
      const bindingFetch = createAiBindingFetch(
        async (_model, inputs, options) => {
          await Promise.resolve()
          assert.deepEqual(options.gateway.metadata, expected)
          assert.equal(JSON.stringify(inputs).includes('anonymous_id'), false)
          return new Response('data: [DONE]\n\n')
        },
        () => requireGatewayMetadata(storage),
      )
      await bindingFetch(
        new Request('https://ai-binding.invalid/v1/chat/completions', {
          method: 'POST',
          body: JSON.stringify({ model: 'dynamic/mix', messages: [] }),
        }),
      )
    }),
  )
  assert.throws(() =>
    bindGatewayMetadata({}, { ...identityA, ip: '203.0.113.10' }),
  )
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { ConsultationLedger } from '../workers/consultations/ledger.ts'
import { CONSULTATION_WINDOW_MS } from '../app/consultation.ts'
import { admitConsultation } from '../workers/consultations/admission.ts'

function fixture() {
  const db = new DatabaseSync(':memory:')
  const sql = {
    exec(query, ...bindings) {
      const statement = db.prepare(query)
      const rows = statement.columns().length
        ? statement.all(...bindings)
        : (statement.run(...bindings), [])
      return { toArray: () => rows }
    },
  }
  const ledger = new ConsultationLedger(sql)
  const quota = Object.fromEntries(
    ['reserve', 'accept', 'reject'].map((method) => [
      method,
      async (...args) => ledger[method](...args),
    ]),
  )
  return { ledger, quota, sql }
}

const input = (id) => ({
  id,
  fingerprint: id,
  payload: JSON.stringify({ body: id }),
})
const request = (id, extra = {}) =>
  new Request(`https://talk.example/agents/debate/owner.${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'user',
      body: id,
      initialData: { anonymous_id: 'owner', network_id: 'network' },
      ...extra,
    }),
  })
const accepted = () => Response.json({ submissionId: 'sub-1' }, { status: 202 })

test('sliding hour admits two; reset is exact, and accepted replays never spend another slot', () => {
  const { ledger, sql } = fixture()
  assert.equal(ledger.reserve(input('a'), 1000).status, 'reserved')
  ledger.accept('a')
  ledger.reserve(input('b'), 2000)
  ledger.accept('b')
  assert.deepEqual(ledger.reserve(input('c'), 3000), {
    status: 'limited',
    retryAt: new Date(1000 + CONSULTATION_WINDOW_MS).toISOString(),
  })
  assert.equal(
    new ConsultationLedger(sql).reserve(input('a'), 3000).status,
    'reserved',
  )
  assert.equal(
    ledger.reserve({ ...input('a'), fingerprint: 'different' }, 3000).status,
    'conflict',
  )
  assert.equal(
    ledger.reserve(input('c'), 1000 + CONSULTATION_WINDOW_MS).status,
    'reserved',
  )
  ledger.accept('c')
  assert.equal(
    ledger.reserve(input('d'), 1001 + CONSULTATION_WINDOW_MS).status,
    'limited',
  )
})

test('failed admissions refund; accepted and uncertain parallel admissions cannot be refunded by another rejection', () => {
  const { ledger } = fixture()
  ledger.reserve(input('a'), 1000)
  ledger.reserve(input('a'), 1000)
  ledger.reject('a')
  ledger.reserve(input('b'), 1000)
  assert.equal(ledger.reserve(input('c'), 1000).status, 'limited')
  ledger.accept('a')
  ledger.reject('a')
  assert.equal(ledger.reserve(input('c'), 1000).status, 'limited')
  ledger.reject('b')
  assert.equal(ledger.reserve(input('c'), 1000).status, 'reserved')
})

test('expired uncertain reservations require capacity again; old payload is kept for Flue deduplication', () => {
  const { ledger } = fixture()
  ledger.reserve(input('a'), 1000)
  ledger.reserve(input('b'), 1001 + CONSULTATION_WINDOW_MS)
  ledger.reserve(input('c'), 1001 + CONSULTATION_WINDOW_MS)
  assert.equal(
    ledger.reserve(input('a'), 1001 + CONSULTATION_WINDOW_MS).status,
    'limited',
  )
  const renewed = ledger.reserve(
    { ...input('a'), payload: 'changed-network' },
    1001 + 2 * CONSULTATION_WINDOW_MS,
  )
  assert.equal(renewed.payload, input('a').payload)
})

test('parallel tabs only dispatch two consultations; third returns 429 with retry contract', async () => {
  const { quota } = fixture()
  let calls = 0
  const responses = await Promise.all(
    ['a', 'b', 'c'].map((id) =>
      admitConsultation(request(id), quota, async () => {
        calls++
        return accepted()
      }),
    ),
  )
  assert.deepEqual(
    responses.map((r) => r.status),
    [202, 202, 429],
  )
  assert.equal(calls, 2)
  const limited = responses[2]
  assert.ok(Number(limited.headers.get('Retry-After')) > 0)
  const { error } = await limited.json()
  assert.equal(error.code, 'consultation_limit')
  assert.ok(Number.isFinite(Date.parse(error.retryAt)))
  assert.equal(
    (
      await admitConsultation(request('d'), fixture().quota, async () =>
        accepted(),
      )
    ).status,
    202,
  )
})

test('replays force a stable Flue key and payload; different messages cannot reuse an admitted conversation', async () => {
  const { quota } = fixture()
  const payloads = []
  const forward = async (req) => {
    payloads.push(await req.json())
    return accepted()
  }
  await admitConsultation(
    request('a', { idempotencyKey: 'forged' }),
    quota,
    forward,
  )
  await admitConsultation(
    request('a', {
      idempotencyKey: 'another',
      uid: 'new',
      initialData: { network_id: 'changed' },
    }),
    quota,
    forward,
  )
  assert.deepEqual(payloads[0], payloads[1])
  assert.equal(payloads[0].idempotencyKey, 'consultation')
  assert.equal(
    (
      await admitConsultation(
        request('a', { body: 'different' }),
        quota,
        forward,
      )
    ).status,
    409,
  )
  assert.equal(payloads.length, 2)
  await admitConsultation(request('b'), quota, forward)
  assert.equal(
    (await admitConsultation(request('c'), quota, forward)).status,
    429,
  )
})

test('invalid input never reserves; definite rejection refunds; ambiguous failures retain quota for safe retry', async () => {
  const { quota } = fixture()
  const noForward = async () => assert.fail('must not execute')
  for (const extra of [
    { body: '' },
    { body: 'a'.repeat(2001) },
    { kind: 'signal' },
  ])
    assert.equal(
      (await admitConsultation(request('invalid', extra), quota, noForward))
        .status,
      400,
    )
  assert.equal(
    (
      await admitConsultation(
        request('rejected'),
        quota,
        async () => new Response('', { status: 400 }),
      )
    ).status,
    400,
  )
  await assert.rejects(
    admitConsultation(request('uncertain'), quota, async () => {
      throw new Error('lost response')
    }),
    /lost response/,
  )
  await admitConsultation(
    request('server-error'),
    quota,
    async () => new Response('', { status: 500 }),
  )
  assert.equal(
    (await admitConsultation(request('third'), quota, noForward)).status,
    429,
  )
  assert.equal(
    (
      await admitConsultation(request('uncertain'), quota, async () =>
        accepted(),
      )
    ).status,
    202,
  )
})

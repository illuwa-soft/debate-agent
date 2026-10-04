import assert from 'node:assert/strict'
import test from 'node:test'
import * as v from 'valibot'
import {
  createProgressReporter,
  ProgressEventSchema,
} from '../workers/agents/ProgressReporter.ts'
import { createProgressReader } from '../workers/agents/client.ts'
import { debateProgressAdapter } from '../workers/agents/debateProgress.ts'

const DeploymentEventSchema = v.object({
  ...ProgressEventSchema.entries,
  actor: v.literal('deployer'),
  stage: v.picklist(['build', 'upload']),
  artifactId: v.string(),
})
const meta = {
  runId: 'deployment-1',
  stage: 'upload',
  actor: 'deployer',
  status: 'completed',
  runStatus: 'published',
  tool: 'upload_artifact',
  artifactId: 'artifact-42',
}
const deploymentAdapter = {
  eventSchema: DeploymentEventSchema,
  resolveProgress: (fields) => fields,
  toFailure(error) {
    throw error
  },
}

function fixture(options = {}) {
  const events = [],
    logs = [],
    runtimeLogs = []
  const ctx = {
    toolCallId: 'upload-1',
    log: {
      info(label, attributes) {
        runtimeLogs.push({ level: 'info', label, attributes })
      },
      error(label, attributes) {
        runtimeLogs.push({ level: 'error', label, attributes })
      },
    },
  }
  const reporter = createProgressReporter({
    adapter: deploymentAdapter,
    publish: (event) => events.push(event),
    logger: {
      info: (line) => logs.push({ level: 'info', data: JSON.parse(line) }),
      error: (line) => logs.push({ level: 'error', data: JSON.parse(line) }),
    },
    ...options,
  })
  return { reporter, ctx, events, logs, runtimeLogs }
}

test('reporter supports another domain without knowing its output statuses or stages', async () => {
  const f = fixture({ logLabel: ' deployment.progress ' })
  const output = { status: 'needs_evidence', arbitrary: ['domain-owned'] }
  const record = await f.reporter.recordResult(f.ctx, meta, () => output)
  assert.equal(record.event.actor, 'deployer')
  assert.equal(record.event.artifactId, 'artifact-42')
  assert.equal(record.event.runStatus, 'published')
  assert.ok(record.event.durationMs >= 0)
  assert.equal(
    f.events.length,
    0,
    'creating a checkpoint record must have no publishing effects',
  )
  assert.equal(f.logs.length, 0)
  assert.equal(f.runtimeLogs.length, 0)
  assert.equal(f.reporter.publishResult(f.ctx, record).output, output)
  assert.deepEqual(f.events, [record.event])
  assert.equal(f.logs[0].data.event, 'deployment.progress')
  assert.equal(f.logs[0].data.stage, 'upload')
  assert.equal(f.runtimeLogs[0].label, 'deployment.progress')
})

test('replayed records publish the same event identity and timestamp without recomputing them', async () => {
  const f = fixture()
  const record = await f.reporter.recordResult(f.ctx, meta, () => ({
    ok: true,
  }))
  f.reporter.publishResult(f.ctx, record)
  f.reporter.publishResult(f.ctx, JSON.parse(JSON.stringify(record)))
  assert.deepEqual(f.events[0], f.events[1])
  assert.equal(f.logs[0].data.event, 'agent.progress')
})

test('schema validation and cancellation prevent every output side effect', async () => {
  const f = fixture()
  const record = await f.reporter.recordResult(f.ctx, meta, () => ({
    ok: true,
  }))
  assert.throws(
    () => f.reporter.reportProgress(f.ctx, { ...record.event, actor: 'A' }),
    v.ValiError,
  )
  const controller = new AbortController()
  controller.abort()
  assert.throws(
    () =>
      f.reporter.publishResult({ ...f.ctx, signal: controller.signal }, record),
    { name: 'AbortError' },
  )
  assert.equal(f.events.length, 0)
  assert.equal(f.logs.length, 0)
  assert.equal(f.runtimeLogs.length, 0)
})

test('failure levels are shared by Flue and JSON logs; sink errors are not swallowed', async () => {
  const f = fixture()
  const record = await f.reporter.recordResult(
    f.ctx,
    { ...meta, status: 'failed', code: 'UPLOAD_ERROR' },
    () => ({ ok: false }),
  )
  f.reporter.publishResult(f.ctx, record)
  assert.equal(f.logs[0].level, 'error')
  assert.equal(f.runtimeLogs[0].level, 'error')
  const error = new Error('publisher unavailable')
  const broken = fixture({
    publish() {
      throw error
    },
  })
  assert.throws(
    () => broken.reporter.publishResult(broken.ctx, record),
    (failure) => failure === error,
  )
  assert.throws(() => fixture({ logLabel: ' ' }), /logLabel/)
})

test('configured reader accepts both Flue representations while rejecting other channels and invalid domain data', async () => {
  const f = fixture()
  const { event } = await f.reporter.recordResult(f.ctx, meta, () => 'done')
  const data = { version: 1, events: [event] }
  const read = createProgressReader({
    dataPartName: 'deployment-progress',
    eventSchema: DeploymentEventSchema,
  })
  assert.deepEqual(
    read({
      type: 'data-part',
      name: 'deployment-progress-upload-deployer',
      data,
    }),
    [event],
  )
  assert.deepEqual(read({ type: 'data-deployment-progress', data }), [event])
  assert.equal(read({ type: 'data-debate-progress', data }), undefined)
  assert.equal(read({ type: 'data-deployment-progressive', data }), undefined)
  assert.equal(
    read({
      type: 'data-deployment-progress',
      data: { version: 1, events: [{ ...event, actor: 'A' }] },
    }),
    undefined,
  )
  assert.equal(read(null), undefined)
  assert.throws(
    () =>
      createProgressReader({
        dataPartName: '',
        eventSchema: DeploymentEventSchema,
      }),
    /dataPartName/,
  )
})

test('debate adapter retains business mappings without converting cancellation into a domain failure', async () => {
  const f = fixture({ adapter: debateProgressAdapter })
  const debateMeta = {
    runId: 'debate-1',
    stage: 'validation',
    actor: 'main',
    status: 'completed',
    runStatus: 'search',
    tool: 'validate',
  }
  const waiting = await f.reporter.recordResult(f.ctx, debateMeta, () => ({
    status: 'needs_evidence',
  }))
  assert.equal(waiting.event.stage, 'search')
  assert.equal(waiting.event.status, 'waiting')
  const invalid = await f.reporter.recordResult(f.ctx, debateMeta, () =>
    v.parse(v.string(), 42),
  )
  assert.equal(invalid.output.code, 'INVALID_OUTPUT')
  assert.equal(invalid.event.status, 'failed')
  for (const name of ['AbortError', 'TimeoutError']) {
    await assert.rejects(
      () =>
        f.reporter.recordResult(f.ctx, debateMeta, () => {
          throw new DOMException('interrupted', name)
        }),
      { name },
    )
  }
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(
    () =>
      f.reporter.recordResult(
        { ...f.ctx, signal: controller.signal },
        debateMeta,
        () => {
          assert.fail('cancelled computation must not run')
        },
      ),
    { name: 'AbortError' },
  )
})

test('reporter requires a complete adapter, including for JavaScript callers', () => {
  assert.throws(() => fixture({ adapter: undefined }), /eventSchema/)
  assert.throws(
    () => fixture({ adapter: { eventSchema: DeploymentEventSchema } }),
    /resolveProgress/,
  )
  assert.throws(
    () =>
      fixture({
        adapter: {
          eventSchema: DeploymentEventSchema,
          resolveProgress: (fields) => fields,
        },
      }),
    /toFailure/,
  )
  assert.throws(
    () =>
      createProgressReporter({
        eventSchema: DeploymentEventSchema,
        publish() {},
      }),
    /eventSchema/,
  )
})

test('one reporter owns compute, error conversion, resolution, and event validation in that order', async () => {
  const calls = []
  const failure = { kind: 'upload-failed', reason: 'offline' }
  const f = fixture({
    adapter: {
      eventSchema: DeploymentEventSchema,
      toFailure(error) {
        calls.push('convert')
        assert.equal(error.message, 'offline')
        return failure
      },
      resolveProgress(fields, output) {
        calls.push('resolve')
        assert.equal(output, failure)
        return {
          ...fields,
          status: 'failed',
          runStatus: 'rejected',
          code: 'UPLOAD_ERROR',
        }
      },
    },
  })
  const record = await f.reporter.recordResult(f.ctx, meta, () => {
    calls.push('compute')
    throw new Error('offline')
  })
  assert.deepEqual(calls, ['compute', 'convert', 'resolve'])
  assert.equal(record.output, failure)
  assert.equal(record.event.status, 'failed')
  assert.equal(f.events.length, 0)
  f.reporter.publishResult(f.ctx, record)
  assert.equal(f.logs[0].level, 'error')
})

test('adapter bugs and execution interruptions never loop back through toFailure', async () => {
  const conversions = []
  const f = fixture({
    adapter: {
      ...deploymentAdapter,
      toFailure(error) {
        conversions.push(error)
        return { failed: true }
      },
      resolveProgress(fields) {
        return { ...fields, actor: 'invalid-actor' }
      },
    },
  })
  await assert.rejects(
    () => f.reporter.recordResult(f.ctx, meta, () => 'ok'),
    v.ValiError,
  )
  assert.equal(conversions.length, 0)
  for (const name of ['AbortError', 'TimeoutError']) {
    await assert.rejects(
      () =>
        f.reporter.recordResult(f.ctx, meta, () => {
          throw new DOMException('interrupted', name)
        }),
      { name },
    )
  }
  const controller = new AbortController()
  const reason = new Error('stop now')
  await assert.rejects(
    () =>
      f.reporter.recordResult(
        { ...f.ctx, signal: controller.signal },
        meta,
        () => {
          controller.abort(reason)
          throw new Error('domain error after cancellation')
        },
      ),
    (error) => error === reason,
  )
  assert.equal(conversions.length, 0)
})

test('async callback is fully awaited before resolution and duration includes the wait', async (t) => {
  const clock = { now: 1000 }
  t.mock.method(Date, 'now', () => clock.now)
  const resolved = []
  const f = fixture({
    adapter: {
      ...deploymentAdapter,
      resolveProgress(fields, output) {
        resolved.push(output)
        return fields
      },
    },
  })
  const gate = Promise.withResolvers()
  const output = { artifact: 'uploaded' }
  const pending = f.reporter.recordResult(f.ctx, meta, async () => {
    await gate.promise
    return output
  })
  assert.equal(resolved.length, 0)
  assert.equal(f.events.length, 0)
  assert.equal(f.logs.length, 0)
  clock.now = 1750
  gate.resolve()
  const record = await pending
  assert.deepEqual(resolved, [output])
  assert.equal(record.output, output)
  assert.equal(record.event.durationMs, 750)
  assert.equal(record.event.timestamp, new Date(1000).toISOString())
  assert.deepEqual(
    JSON.parse(JSON.stringify(record)).output,
    output,
    'checkpoint contains data rather than a Promise',
  )
  assert.equal(f.events.length, 0)
  f.reporter.publishResult(f.ctx, record)
  assert.deepEqual(f.events, [record.event])
})

test('asynchronous rejection is converted once before the adapter resolves progress', async () => {
  const calls = []
  const failure = { kind: 'failed', reason: 'offline' }
  const f = fixture({
    adapter: {
      eventSchema: DeploymentEventSchema,
      toFailure(error) {
        calls.push('convert')
        assert.equal(error.message, 'offline')
        return failure
      },
      resolveProgress(fields, output) {
        calls.push('resolve')
        assert.equal(output, failure)
        return { ...fields, status: 'failed' }
      },
    },
  })
  const record = await f.reporter.recordResult(f.ctx, meta, async () => {
    calls.push('start')
    await Promise.resolve()
    calls.push('reject')
    throw new Error('offline')
  })
  assert.deepEqual(calls, ['start', 'reject', 'convert', 'resolve'])
  assert.equal(record.output, failure)
  assert.equal(record.event.status, 'failed')
  const unhandled = new Error('unhandled')
  const passthrough = fixture()
  await assert.rejects(
    passthrough.reporter.recordResult(passthrough.ctx, meta, async () => {
      throw unhandled
    }),
    (error) => error === unhandled,
  )
})

test('cancellation during async work prevents late success or failure from reaching the adapter', async () => {
  for (const settlement of ['resolve', 'reject']) {
    const calls = []
    const f = fixture({
      adapter: {
        ...deploymentAdapter,
        toFailure(error) {
          calls.push('convert')
          return { error }
        },
        resolveProgress(fields) {
          calls.push('resolve')
          return fields
        },
      },
    })
    const controller = new AbortController()
    const gate = Promise.withResolvers()
    const reason = new Error('cancelled while pending')
    const pending = f.reporter.recordResult(
      { ...f.ctx, signal: controller.signal },
      meta,
      () => gate.promise,
    )
    const rejected = assert.rejects(pending, (error) => error === reason)
    controller.abort(reason)
    if (settlement === 'resolve') gate.resolve({ late: true })
    if (settlement === 'reject') gate.reject(new Error('late domain error'))
    await rejected
    assert.deepEqual(calls, [])
    assert.equal(f.events.length, 0)
    assert.equal(f.logs.length, 0)
  }
})

test('thenables are resolved and asynchronous interruption errors bypass toFailure', async () => {
  const f = fixture({
    adapter: {
      ...deploymentAdapter,
      toFailure() {
        assert.fail('interruptions must propagate')
      },
    },
  })
  const output = { artifact: 'thenable' }
  const record = await f.reporter.recordResult(f.ctx, meta, () => ({
    then(resolve) {
      resolve(output)
    },
  }))
  assert.equal(record.output, output)
  for (const name of ['AbortError', 'TimeoutError']) {
    await assert.rejects(
      f.reporter.recordResult(f.ctx, meta, async () => {
        await Promise.resolve()
        throw new DOMException('interrupted asynchronously', name)
      }),
      { name },
    )
  }
})

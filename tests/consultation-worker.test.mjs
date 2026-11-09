import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { unstable_dev } from 'wrangler'

test('real Worker RPC/SQLite admits two, deduplicates retries, rejects third, and isolates browsers', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'consultation-test-'))
  let worker
  try {
    const config = join(directory, 'wrangler.json')
    await writeFile(
      config,
      JSON.stringify({
        name: 'consultation-quota-test',
        compatibility_date: '2026-10-01',
        compatibility_flags: ['nodejs_compat'],
        durable_objects: {
          bindings: [
            { name: 'CONSULTATION_QUOTA', class_name: 'ConsultationQuota' },
          ],
        },
        migrations: [{ tag: 'v1', new_sqlite_classes: ['ConsultationQuota'] }],
      }),
    )
    worker = await unstable_dev(
      resolve('tests/fixtures/consultation-worker.ts'),
      {
        config,
        local: true,
        persist: false,
        port: 0,
        inspectorPort: 0,
        logLevel: 'error',
        experimental: {
          disableExperimentalWarning: true,
          disableDevRegistry: true,
          watch: false,
        },
      },
    )
    const send = (id, owner = 'browser-a', body = id) =>
      worker.fetch(`/agents/debate/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'test-owner': owner },
        body: JSON.stringify({ kind: 'user', body }),
      })
    const results = await Promise.all(['a', 'b', 'c'].map((id) => send(id)))
    assert.deepEqual(results.map((r) => r.status).sort(), [202, 202, 429])
    const admittedId = ['a', 'b', 'c'][
      results.findIndex((r) => r.status === 202)
    ]
    assert.equal((await send(admittedId)).status, 202)
    assert.equal((await send(admittedId, 'browser-a', 'changed')).status, 409)
    assert.equal((await send('new')).status, 429)
    assert.equal((await send('new', 'browser-b')).status, 202)
  } finally {
    await worker?.stop()
    await rm(directory, { recursive: true, force: true })
  }
})

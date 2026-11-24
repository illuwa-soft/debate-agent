import assert from 'node:assert/strict'
import test from 'node:test'
import { fork } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function launch(args) {
  const child = fork(
    new URL('./fixtures/debate-recovery.mjs', import.meta.url),
    args,
    { silent: true },
  )
  const messages = [],
    pending = new Map()
  let diagnostics = ''
  child.stdout.on('data', (bytes) => {
    diagnostics += bytes
  })
  child.stderr.on('data', (bytes) => {
    diagnostics += bytes
  })
  child.on('message', (message) => {
    messages.push(message)
    pending.get(message.type)?.resolve(message)
    pending.delete(message.type)
  })
  const exited = new Promise((resolve) =>
    child.once('exit', (code, signal) => {
      for (const waiter of pending.values())
        waiter.reject(
          new Error(`child exited ${code}/${signal}: ${diagnostics}`),
        )
      pending.clear()
      resolve({ code, signal })
    }),
  )
  child.on('error', (error) => {
    for (const waiter of pending.values()) waiter.reject(error)
    pending.clear()
  })
  return {
    child,
    messages,
    exited,
    wait(type) {
      const existing = messages.find((message) => message.type === type)
      if (existing) return Promise.resolve(existing)
      return new Promise((resolve, reject) =>
        pending.set(type, { resolve, reject }),
      )
    },
  }
}

for (const [target, crashAfterRepair] of [
  ['root', false],
  ['root', true],
  ['nested', false],
]) {
  test(
    `SIGKILL after ${target} step.do commit${crashAfterRepair ? ' and repaired batch commit' : ''} resumes without recomputing and restores data`,
    { timeout: crashAfterRepair ? 150_000 : 90_000 },
    async (t) => {
      const dir = await mkdtemp(join(tmpdir(), 'flue-debate-recovery-'))
      const processes = []
      t.after(async () => {
        for (const process of processes) {
          if (
            process.child.exitCode === null &&
            process.child.signalCode === null
          )
            process.child.kill('SIGKILL')
          await process.exited
        }
        await rm(dir, { recursive: true, force: true })
      })
      const database = join(dir, 'test.sqlite')
      const first = launch([database, 'crash', '', target])
      processes.push(first)
      const [{ receipt }, { record }] = await Promise.all([
        first.wait('receipt'),
        first.wait('checkpoint'),
      ])
      assert.equal(
        first.messages.filter((message) => message.type === 'computed').length,
        1,
      )
      first.child.kill('SIGKILL')
      assert.equal((await first.exited).signal, 'SIGKILL')

      if (crashAfterRepair) {
        const repair = launch([
          database,
          'repair-crash',
          receipt.submissionId,
          target,
        ])
        processes.push(repair)
        await repair.wait('repaired')
        assert.ok(
          repair.messages.some((message) => message.type === 'replayed'),
        )
        assert.equal(
          repair.messages.filter((message) => message.type === 'computed')
            .length,
          0,
        )
        repair.child.kill('SIGKILL')
        assert.equal((await repair.exited).signal, 'SIGKILL')
      }

      const second = launch([database, 'resume', receipt.submissionId, target])
      processes.push(second)
      const { reply } = await second.wait('reply')
      assert.equal((await second.exited).code, 0)
      assert.equal(
        second.messages.filter((message) => message.type === 'computed').length,
        0,
      )
      assert.equal(
        second.messages.some((message) => message.type === 'replayed'),
        !crashAfterRepair,
      )
      assert.deepEqual(JSON.parse(reply.text), record.output)
      if (target === 'root')
        assert.equal(
          second.messages.find((message) => message.type === 'inspected')
            ?.runId,
          record.output.runId,
          'root state is applied outside the replayed checkpoint',
        )
      else
        assert.equal(
          reply.metadata.savedRunId,
          null,
          'child recovery has no dependency on root business state',
        )
      assert.deepEqual(reply.data['debate-progress'].at(-1).events, [
        record.event,
      ])
    },
  )
}

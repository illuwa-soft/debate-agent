import assert from 'node:assert/strict'
import test from 'node:test'
import {
  initialAnnouncements,
  reduceAnnouncements,
} from '../app/features/debate/announcements.ts'

const copy = {
  phase: (phase) => phase,
  advice: (side) => `${side} advice arrived`,
  takeaway: 'Next small step arrived',
  summary: ({ phase, arrived, complete }) =>
    `Now ${phase}; advice ${arrived.join(',')}; step ${complete}`,
  heartbeat: (minutes) => `Still looking; ${minutes} minutes`,
}
const snapshot = (values = {}, now = 0) => ({
  type: 'snapshot',
  now,
  snapshot: {
    phase: 'research',
    arrived: [],
    complete: false,
    busy: true,
    startedAt: 0,
    ...values,
  },
})
const reduce = (state, action) => reduceAnnouncements(state, action, copy)
const tick = (state, now) => reduce(state, { type: 'tick', now })

test('restored consultation counts elapsed minutes from its first observed snapshot when start is unavailable', () => {
  let state = tick(
    reduce(initialAnnouncements(), snapshot({ startedAt: undefined }, 100000)),
    101000,
  )
  state = tick(state, 161000)
  assert.equal(state.text, 'Still looking; 1 minutes')
  state = tick(state, 221000)
  assert.equal(state.text, 'Still looking; 2 minutes')
})

test('a caught-up connection generation summarizes even if React batches the connecting transition', () => {
  let state = tick(
    reduce(initialAnnouncements(), snapshot({ connectionId: 0 })),
    1000,
  )
  state = reduce(state, snapshot({ connectionId: 0, arrived: ['A'] }, 1500))
  state = tick(
    reduce(
      state,
      snapshot(
        { connectionId: 1, phase: 'judging', arrived: ['A', 'B'] },
        2000,
      ),
    ),
    3000,
  )
  assert.equal(state.text, 'Now judging; advice A,B; step false')
  assert.equal(
    reduce(
      state,
      snapshot(
        { connectionId: 1, phase: 'judging', arrived: ['A', 'B'] },
        4000,
      ),
    ).queue.length,
    0,
  )
})

test('reconnection discards old events and summarizes the caught-up snapshot once', () => {
  let state = tick(reduce(initialAnnouncements(), snapshot()), 1000)
  state = reduce(state, snapshot({ arrived: ['A'] }, 2000))
  state = reduce(state, snapshot({ connecting: true, arrived: ['A'] }, 3000))
  assert.deepEqual(state.queue, [])
  assert.equal(state.text, '')
  state = tick(state, 65000)
  assert.equal(state.text, '')
  state = reduce(
    state,
    snapshot({ connecting: true, arrived: ['A', 'B'] }, 66000),
  )
  assert.deepEqual(state.queue, [])
  state = reduce(
    state,
    snapshot({ phase: 'judging', arrived: ['A', 'B'] }, 67000),
  )
  state = tick(state, 68000)
  assert.equal(state.text, 'Now judging; advice A,B; step false')
  state = reduce(
    state,
    snapshot({ phase: 'judging', arrived: ['A', 'B'] }, 69000),
  )
  assert.deepEqual(state.queue, [])
  state = tick(
    reduce(
      state,
      snapshot({ phase: 'validation', arrived: ['A', 'B'] }, 70000),
    ),
    71000,
  )
  assert.equal(state.text, 'validation')
})

test('heartbeat waits 60 seconds after publication, resets on events and stops at completion', () => {
  let state = tick(reduce(initialAnnouncements(), snapshot()), 1000)
  assert.equal(tick(state, 60999), state)
  state = tick(state, 61000)
  assert.equal(state.text, 'Still looking; 1 minutes')
  state = reduce(state, snapshot({ arrived: ['A'] }, 90000))
  state = tick(state, 91000)
  assert.equal(state.text, 'A advice arrived')
  assert.equal(tick(state, 150999), state)
  state = tick(state, 151000)
  assert.equal(state.text, 'Still looking; 2 minutes')
  state = tick(
    reduce(
      state,
      snapshot(
        { phase: 'complete', complete: true, busy: false, arrived: ['A'] },
        160000,
      ),
    ),
    161000,
  )
  assert.equal(tick(state, 300000), state)
})

test('errors discard queued progress and clear the polite region without speaking an error', () => {
  let state = tick(reduce(initialAnnouncements(), snapshot()), 1000)
  state = reduce(state, snapshot({ arrived: ['A'] }, 2000))
  assert.equal(state.queue.length, 1)
  state = reduce(state, snapshot({ phase: 'error', error: true }, 2100))
  assert.deepEqual(state.queue, [])
  assert.equal(state.text, '')
  state = tick(state, 120000)
  assert.equal(state.text, '')
  state = reduce(state, snapshot({ phase: 'research', error: true }, 130000))
  assert.deepEqual(state.queue, [])
})

test('idle is silent and a normal consultation announces the five phases, two advisors and one step', () => {
  let state = reduce(
    initialAnnouncements(),
    snapshot({ phase: 'idle', busy: false }),
  )
  assert.deepEqual(state.queue, [])
  const heard = []
  for (const phase of ['planning', 'search', 'research']) {
    state = tick(reduce(state, snapshot({ phase })), 1000)
    heard.push(state.text)
  }
  for (const arrived of [['A'], ['A', 'B']]) {
    state = tick(reduce(state, snapshot({ arrived })), 2000)
    heard.push(state.text)
  }
  for (const phase of ['judging', 'validation', 'complete']) {
    state = tick(
      reduce(
        state,
        snapshot({
          phase,
          arrived: ['A', 'B'],
          complete: phase === 'complete',
        }),
      ),
      3000,
    )
    heard.push(state.text)
  }
  assert.deepEqual(heard, [
    'planning',
    'search',
    'research',
    'A advice arrived',
    'B advice arrived',
    'judging',
    'validation',
    'Next small step arrived',
  ])
})

test('the first snapshot summarizes once; new phase and advice arrive in order without content', () => {
  let state = reduce(initialAnnouncements(), snapshot({ arrived: ['A'] }))
  state = tick(state, 1000)
  assert.equal(state.text, 'Now research; advice A; step false')
  state = reduce(state, snapshot({ arrived: ['A'], focus: 'new issue' }, 2000))
  assert.deepEqual(state.queue, [])
  state = reduce(
    state,
    snapshot({ phase: 'judging', arrived: ['A', 'B'] }, 3000),
  )
  state = tick(state, 4000)
  assert.equal(state.text, 'judging B advice arrived')
  state = reduce(
    state,
    snapshot({ phase: 'validation', arrived: ['A', 'B'] }, 5000),
  )
  state = tick(state, 6000)
  assert.equal(state.text, 'validation')
  state = reduce(
    state,
    snapshot(
      { phase: 'complete', arrived: ['A', 'B'], complete: true, busy: false },
      7000,
    ),
  )
  state = tick(state, 8000)
  assert.equal(state.text, 'Next small step arrived')
  state = reduce(
    state,
    snapshot(
      { phase: 'complete', arrived: ['A', 'B'], complete: true, busy: false },
      9000,
    ),
  )
  assert.deepEqual(state.queue, [])
})

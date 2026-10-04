import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createRuntimeTelemetryObserver,
  summarizeRuntimeEvent,
} from '../workers/agents/telemetry.ts'

function capture(options = {}) {
  const entries = []
  const logger = {
    info(line) {
      entries.push({ level: 'info', data: JSON.parse(line) })
    },
    error(line) {
      entries.push({ level: 'error', data: JSON.parse(line) })
    },
  }
  return {
    entries,
    handle: createRuntimeTelemetryObserver({ ...options, logger }),
  }
}

const toolEvent = (agentName = 'AnyAgent') => ({
  type: 'tool',
  agentName,
  toolName: 'lookup',
  toolCallId: 'call-1',
  durationMs: 12,
  isError: false,
})

test('defaults accept every agent with the agent.runtime label and omit sensitive event types', () => {
  const { entries, handle } = capture()
  handle(toolEvent('Advisor'))
  handle(toolEvent('Subagents'))
  handle({
    type: 'thinking_delta',
    agentName: 'Advisor',
    delta: 'private reasoning',
  })
  handle({
    type: 'turn_request',
    agentName: 'Advisor',
    request: { input: 'private prompt' },
  })
  assert.deepEqual(
    entries.map((entry) => entry.data.agentName),
    ['Advisor', 'Subagents'],
  )
  assert.ok(entries.every((entry) => entry.data.event === 'agent.runtime'))
  assert.ok(entries.every((entry) => entry.data.type === 'tool'))
})

test('logLabel changes the output label independently from agent and event filters', () => {
  const { entries, handle } = capture({
    logLabel: ' payments.runtime ',
    agents: ['Billing'],
    eventTypes: ['tool'],
  })
  handle(toolEvent('Billing'))
  handle(toolEvent('Advisor'))
  handle({ ...toolEvent('Billing'), type: 'tool_start' })
  handle({ ...toolEvent('Billing'), agentName: undefined })
  assert.equal(entries.length, 1)
  assert.equal(entries[0].data.event, 'payments.runtime')
  assert.equal(entries[0].data.type, 'tool')
  assert.equal(entries[0].data.tool, 'lookup')
})

test('empty filters select nothing and later mutation of configuration arrays cannot change a subscription', () => {
  const noAgents = capture({ agents: [] })
  const noEvents = capture({ eventTypes: [] })
  noAgents.handle(toolEvent())
  noEvents.handle(toolEvent())
  assert.equal(noAgents.entries.length, 0)
  assert.equal(noEvents.entries.length, 0)
  const agents = ['Billing'],
    eventTypes = ['tool']
  const { entries, handle } = capture({ agents, eventTypes })
  agents.push('Advisor')
  eventTypes.push('tool_start')
  handle(toolEvent('Advisor'))
  handle({ ...toolEvent('Billing'), type: 'tool_start' })
  assert.equal(entries.length, 0)
})

test('custom logger receives failures and aborted settlements at error level', () => {
  const { entries, handle } = capture()
  handle({ ...toolEvent(), isError: true })
  handle({ type: 'submission_settled', outcome: 'aborted' })
  handle({ type: 'submission_settled', outcome: 'failed' })
  handle({ type: 'submission_settled', outcome: 'completed' })
  assert.deepEqual(
    entries.map((entry) => entry.level),
    ['error', 'error', 'error', 'info'],
  )
})

test('model diagnostics preserve error precedence and sanitize fallback settlement errors', () => {
  const summary = summarizeRuntimeEvent(
    {
      type: 'turn',
      turnId: 'turn-1',
      durationMs: 5,
      isError: true,
      request: { requestedModel: 'model', providerId: 'provider' },
      response: {
        usage: { totalTokens: 15 },
        finishReason: 'error',
        error: { message: 'fallback' },
      },
      errorInfo: {
        type: 'provider_error',
        message: 'failed Bearer secret-token',
      },
      args: { private: true },
      effectiveResult: 'private result',
    },
    'custom.runtime',
  )
  assert.equal(summary.model, 'model')
  assert.equal(summary.usage.totalTokens, 15)
  assert.equal(summary.error.type, 'provider_error')
  assert.doesNotMatch(JSON.stringify(summary), /fallback|secret-token|private/)
  const settlement = summarizeRuntimeEvent({
    type: 'submission_settled',
    outcome: 'failed',
    error: { name: 'Failure', message: 'password=secret https://private.test' },
  })
  assert.equal(settlement.error.name, 'Failure')
  assert.doesNotMatch(settlement.error.message, /secret|private\.test/)
  assert.throws(
    () => createRuntimeTelemetryObserver({ logLabel: '  ' }),
    /logLabel/,
  )
})

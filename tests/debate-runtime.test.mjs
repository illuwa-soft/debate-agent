import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createAssistantMessageEventStream,
  createProvider,
  getCurrentTools,
  getCurrentSystemPrompt,
} from '@earendil-works/pi-ai'
import { init, observe, useModel } from '@flue/runtime'
import { start } from '@flue/runtime/node'
import { useDebate } from '../workers/agents/delegation.ts'
import { registerRuntimeTelemetry } from '../workers/agents/telemetry.ts'
import { bindConversationData } from '../workers/identity/conversationData.ts'

const plan = {
  topic: 'PM2 vs Docker',
  stances: ['PM2가 간편하다', 'Docker가 간편하다'],
}
const finding = (stance) => ({
  stance,
  opening: '서론',
  closing: '결론',
  arguments: [1, 2, 3].map((n) => ({
    point: `${stance} ${n}`,
    reasoning: '검증용 논거',
  })),
})
const verdict = {
  winner: 'A',
  decisiveArgument: 1,
  opposingArgument: 2,
  explanation: '운영 복잡도 비교',
  summaryA: 'PM2 요약',
  summaryB: 'Docker 요약',
  limitations: '검증용 근거',
}

function TestAdvisor() {
  useModel('debate-test/model')
  const storage = {}
  bindConversationData(storage, {
    anonymous_id: '613f652c-5817-40c2-ab00-0b38308374a9',
    network_id: 'a'.repeat(64),
  })
  useDebate(storage)
  return 'Integration test root'
}

function scriptedProvider(scenario, requests) {
  let serial = 0
  const tool = (name, args = {}) => ({
    type: 'toolCall',
    id: `call-${++serial}`,
    name,
    arguments: args,
  })
  const text = (value) => [{ type: 'text', text: JSON.stringify(value) }]
  function choose(context) {
    const names = getCurrentTools(context.messages).map((tool) => tool.name)
    requests.push(names)
    assert.ok(!names.includes('research_position'))
    const results = context.messages.filter(
      (message) => message.role === 'toolResult',
    )
    const last = results.at(-1)
    const decode = (message) => {
      const raw = message.content.find((part) => part.type === 'text').text
      try {
        return JSON.parse(raw)
      } catch {
        return { runtimeError: raw }
      }
    }
    const data = last ? decode(last) : undefined
    if (names.includes('submit_debate_finding')) {
      if (!last) return [tool('start_debate_research')]
      if (last.toolName === 'start_debate_research') {
        if (scenario === 'provider-error' && data.stance === plan.stances[0])
          throw new Error('upstream refused (400)')
        return [
          tool('report_research_progress', {
            focus: `${data.stance}의 운영 복잡도를 검토합니다.`,
            sourceIds: [],
          }),
        ]
      }
      if (last.toolName === 'report_research_progress') {
        return [
          tool(
            'submit_debate_finding',
            finding(
              scenario === 'stance-error' && data.stance === plan.stances[0]
                ? '잘못된 입장'
                : data.stance,
            ),
          ),
        ]
      }
      return text(data)
    }
    if (names.includes('submit_debate_plan')) {
      if (!last)
        return [
          tool('submit_debate_plan', {
            plan,
            queries: scenario === 'skip' ? [] : ['PM2', 'Docker'],
          }),
        ]
      return text(data)
    }
    if (names.includes('submit_debate_verdict')) {
      if (!last) {
        const input = JSON.parse(
          getCurrentSystemPrompt(context.messages)
            .split('입력: ')[1]
            .split('\n')[0],
        )
        return ['A', 'B'].map((side) =>
          tool('task', {
            agent: 'debate_researcher',
            prompt: JSON.stringify({ runId: input.runId, side }),
            description: `대변인 ${side}`,
          }),
        )
      }
      const failedTask = results.find(
        (result) => result.toolName === 'task' && result.isError,
      )
      if (
        failedTask &&
        !results.some((result) => result.toolName === 'report_debate_failure')
      ) {
        return [
          tool('report_debate_failure', {
            stage: 'research',
            actor: 'A',
            code: 'MODEL_ERROR',
            message: decode(failedTask).runtimeError,
          }),
        ]
      }
      if (data?.status === 'error') return text(data)
      const findings = results
        .filter((result) => result.toolName === 'task')
        .map(decode)
      const failed = findings.find((result) => result.status === 'error')
      if (failed) return text(failed)
      if (last.toolName === 'task')
        return [tool('prepare_debate_judgment', { findings })]
      if (last.toolName === 'prepare_debate_judgment')
        return [tool('submit_debate_verdict', { findings, verdict })]
      return text(data)
    }
    if (!last)
      return [
        tool('begin_debate', {
          topic: plan.topic,
          search: scenario === 'skip' ? 'skip' : 'request',
        }),
      ]
    if (
      last.toolName === 'begin_debate' ||
      last.toolName === 'provide_debate_evidence'
    ) {
      return [
        tool('task', {
          agent: 'debate_orchestrator',
          prompt: JSON.stringify(data),
          description: '토론',
        }),
      ]
    }
    if (last.toolName === 'task')
      return [
        tool('validate_debate_result', {
          runId: data.runId,
          result: JSON.stringify(data),
        }),
      ]
    if (
      last.toolName === 'validate_debate_result' &&
      data.status === 'needs_evidence'
    ) {
      return [
        tool('provide_debate_evidence', {
          runId: data.runId,
          evidence: data.queries.map((query) => ({
            query,
            status: 'empty',
            sources: [],
          })),
        }),
      ]
    }
    if (last.toolName === 'validate_debate_result' && data.status === 'ready') {
      return [
        tool('task', {
          agent: 'debate_orchestrator',
          prompt: JSON.stringify({ mode: 'debate', ...data }),
          description: '토론',
        }),
      ]
    }
    return text(data)
  }
  function stream(model, context) {
    const events = createAssistantMessageEventStream()
    queueMicrotask(() => {
      try {
        const content = choose(context)
        const message = {
          role: 'assistant',
          api: 'openai-completions',
          provider: 'debate-test',
          model: model.id,
          content,
          timestamp: Date.now(),
          stopReason: content.some((item) => item.type === 'toolCall')
            ? 'toolUse'
            : 'stop',
          usage: {
            input: 1,
            output: 1,
            cacheRead: 0,
            cacheWrite: 0,
            totalTokens: 2,
            cost: {
              input: 0,
              output: 0,
              cacheRead: 0,
              cacheWrite: 0,
              total: 0,
            },
          },
        }
        events.push({ type: 'start', partial: message })
        for (const [contentIndex, part] of content.entries()) {
          if (part.type === 'toolCall') {
            events.push({
              type: 'toolcall_start',
              contentIndex,
              partial: message,
            })
            events.push({
              type: 'toolcall_end',
              contentIndex,
              toolCall: part,
              partial: message,
            })
          } else {
            events.push({ type: 'text_start', contentIndex, partial: message })
            events.push({
              type: 'text_delta',
              contentIndex,
              delta: part.text,
              partial: message,
            })
            events.push({
              type: 'text_end',
              contentIndex,
              content: part.text,
              partial: message,
            })
          }
        }
        events.push({ type: 'done', reason: message.stopReason, message })
        events.end(message)
      } catch (error) {
        const message = {
          role: 'assistant',
          content: [],
          api: 'openai-completions',
          provider: 'debate-test',
          model: model.id,
          timestamp: Date.now(),
          stopReason: 'error',
          errorMessage: String(error),
          usage: {
            input: 0,
            output: 0,
            cacheRead: 0,
            cacheWrite: 0,
            totalTokens: 0,
            cost: {
              input: 0,
              output: 0,
              cacheRead: 0,
              cacheWrite: 0,
              total: 0,
            },
          },
        }
        events.push({ type: 'error', reason: 'error', error: message })
        events.end(message)
      }
    })
    return events
  }
  return createProvider({
    id: 'debate-test',
    auth: { apiKey: { name: 'offline', resolve: async () => ({ auth: {} }) } },
    models: [
      {
        id: 'model',
        name: 'model',
        api: 'openai-completions',
        provider: 'debate-test',
        baseUrl: 'https://unused.invalid',
        reasoning: false,
        input: ['text'],
        contextWindow: 128000,
        maxTokens: 8000,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      },
    ],
    api: { stream, streamSimple: stream },
  })
}

for (const scenario of ['success', 'skip', 'stance-error', 'provider-error']) {
  test(
    `real Flue nested tasks publish durable root data and logs (${scenario})`,
    { timeout: 30_000 },
    async (t) => {
      const failA = scenario === 'stance-error' || scenario === 'provider-error'
      const requests = [],
        observations = [],
        chunks = [],
        consoleLogs = [],
        runtimeLogs = []
      t.mock.method(console, 'info', (line) => consoleLogs.push(line))
      t.mock.method(console, 'error', (line) => consoleLogs.push(line))
      const runtime = await start({
        agents: [TestAdvisor],
        providers: [scriptedProvider(scenario, requests)],
      })
      const unsubscribe = observe((event) => observations.push(event))
      const unsubscribeTelemetry = registerRuntimeTelemetry({
        logLabel: 'test.runtime',
        agents: ['TestAdvisor'],
        eventTypes: ['tool', 'turn'],
        logger: {
          info: (line) => runtimeLogs.push(JSON.parse(line)),
          error: (line) => runtimeLogs.push(JSON.parse(line)),
        },
      })
      try {
        const agent = init(TestAdvisor)
        const receipt = await agent.dispatch('PM2 vs Docker')
        const reply = await agent.read(receipt, {
          onEvent: (chunk) => chunks.push(chunk),
          signal: AbortSignal.timeout(20_000),
        })
        const result = JSON.parse(reply.text)
        assert.equal(result.status, failA ? 'error' : 'complete')
        if (!failA) {
          const publicResult = chunks.findIndex(
            (chunk) =>
              chunk.type === 'data-part' &&
              chunk.name === 'debate-result' &&
              chunk.data.result?.status === 'complete',
          )
          assert.ok(
            publicResult >= 0,
            'root-approved result is published for the browser',
          )
          for (const side of ['A', 'B']) {
            const partial = chunks.findIndex(
              (chunk) =>
                chunk.type === 'data-part' &&
                chunk.name === `debate-finding-${side}`,
            )
            assert.ok(
              partial >= 0 && partial < publicResult,
              'advocate finding reaches the root before the verdict',
            )
            assert.equal(chunks[partial].data.side, side)
            for (const step of ['received', 'reviewing', 'submitted']) {
              const key = `debate-progress-research-${side}-${step}`
              assert.ok(
                reply.data[key]?.length,
                `${key} survives history reads`,
              )
              assert.equal(reply.data[key].at(-1).events[0].activity.step, step)
            }
          }
        }
        if (failA) {
          assert.equal(
            result.code,
            scenario === 'stance-error' ? 'STANCE_MISMATCH' : 'MODEL_ERROR',
          )
          assert.equal(result.actor, 'A')
          assert.equal(result.stage, 'research')
        }
        const snapshots = reply.data['debate-progress']
        assert.ok(
          snapshots?.length,
          'child tools must write data to the root response',
        )
        const events = Object.values(reply.data).flatMap((parts) =>
          parts.flatMap((part) => part.events ?? []),
        )
        assert.ok(events.some((event) => event.actor === 'A'))
        assert.ok(events.some((event) => event.actor === 'B'))
        if (scenario !== 'skip')
          assert.ok(
            chunks.some(
              (chunk) =>
                chunk.type === 'data-part' &&
                chunk.data.events?.some(
                  (event) =>
                    event.stage === 'search' && event.status === 'waiting',
                ),
            ),
          )
        assert.ok(
          events.some(
            (event) => event.status === (failA ? 'failed' : 'completed'),
          ),
        )
        assert.ok(
          chunks.some(
            (chunk) =>
              chunk.type === 'data-part' && chunk.name === 'debate-progress',
          ),
          'live client stream includes progress',
        )
        assert.ok(
          observations.some(
            (event) =>
              event.type === 'log' && event.message === 'debate.progress',
          ),
        )
        assert.ok(
          observations.some(
            (event) =>
              event.type === 'log' &&
              event.message.includes('validated-finding'),
          ),
          'native Flue step.do records are exercised',
        )
        assert.ok(
          consoleLogs.some((line) => String(line).includes(result.runId)),
        )
        assert.ok(reply.metadata.debateTelemetry.durationMs >= 0)
        assert.ok(reply.metadata.debateTelemetry.usage.totalTokens > 0)
        assert.ok(
          !observations.some(
            (event) =>
              event.type === 'tool' &&
              event.isError &&
              event.toolName !== 'task',
          ),
          'no recursive or input-schema tool errors',
        )
        if (scenario === 'provider-error')
          assert.ok(
            observations.some(
              (event) => event.type === 'turn' && event.isError,
            ),
          )
        const reread = await agent.read(receipt)
        assert.deepEqual(
          reread.data,
          reply.data,
          'progress survives re-reading the durable response',
        )
        assert.ok(
          requests.length > 10,
          'actual root and nested model loops ran',
        )
        assert.ok(runtimeLogs.some((entry) => entry.type === 'turn'))
        assert.ok(
          runtimeLogs.every(
            (entry) =>
              entry.event === 'test.runtime' &&
              entry.agentName === 'TestAdvisor',
          ),
        )
        const logged = runtimeLogs.length
        unsubscribeTelemetry()
        const next = await agent.dispatch('Confirm the previous result')
        await agent.read(next, { signal: AbortSignal.timeout(20_000) })
        assert.equal(
          runtimeLogs.length,
          logged,
          'unsubscribe stops logging subsequent model turns',
        )
      } finally {
        unsubscribeTelemetry()
        unsubscribe()
        await runtime.stop()
      }
    },
  )
}

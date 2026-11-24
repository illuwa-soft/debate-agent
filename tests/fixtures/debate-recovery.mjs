// Separate process: the parent test kills this after a real Flue step checkpoint commits.
import {
  createAssistantMessageEventStream,
  createProvider,
  getCurrentTools,
} from '@earendil-works/pi-ai'
import {
  defineSubagent,
  init,
  observe,
  useDataWriter,
  useModel,
  usePersistentState,
  useResponseFinish,
  useSubagent,
  useTool,
} from '@flue/runtime'
import { sqlite, start } from '@flue/runtime/node'
import { createMainDebateTools } from '../../workers/agents/delegation.ts'
import { createResearchTools } from '../../workers/agents/Researcher.ts'
import * as v from 'valibot'

const [database, mode, submissionId, target = 'root'] = process.argv.slice(2)
const debate = {
  mode: 'debate',
  runId: 'nested-run',
  plan: { topic: 'PM2 vs Docker', stances: ['PM2', 'Docker'] },
  evidence: [],
}

function RecoveryAgent() {
  useModel('recovery/model')
  const [state, save] = usePersistentState('debate-v3', null)
  useTool({
    name: 'inspect_saved_run',
    description: 'Read restored root state through a normal tool invocation.',
    input: v.object({}),
    run() {
      const runId = state?.task.runId ?? null
      process.send({ type: 'inspected', runId })
      return { output: { runId } }
    },
  })
  const write = useDataWriter('debate-progress')
  useResponseFinish(() => ({ savedRunId: state?.task.runId ?? null }))
  const publish = (event) => write({ version: 1, events: [event] })
  if (target === 'nested')
    useSubagent(
      defineSubagent({
        name: 'debate_researcher',
        description: '대변인 체크포인트 복구 테스트',
        agent() {
          for (const tool of createResearchTools(debate, 'A', publish))
            mount(tool)
          return 'Submit a PM2 finding and return the tool result.'
        },
      }),
    )
  else
    for (const tool of createMainDebateTools(state, save, publish)) mount(tool)
  return 'Start one debate and return the tool result.'
}

function mount(tool) {
  useTool({
    ...tool,
    async run(ctx) {
      return tool.run({
        ...ctx,
        step: {
          async do(name, fn) {
            const record = await ctx.step.do(name, async () => {
              process.send({ type: 'computed', name })
              return fn()
            })
            if (
              mode === 'crash' &&
              name ===
                (target === 'nested' ? 'validated-finding' : 'planning-task')
            ) {
              process.send({ type: 'checkpoint', record })
              await new Promise(() => {})
            }
            return record
          },
        },
      })
    },
  })
}
RecoveryAgent.durability = { maxAttempts: 3, timeoutMs: 120_000 }

function stream(model, context) {
  const events = createAssistantMessageEventStream()
  const result = context.messages.find(
    (message) =>
      message.role === 'toolResult' && message.toolName !== 'inspect_saved_run',
  )
  const inspection = context.messages.find(
    (message) =>
      message.role === 'toolResult' && message.toolName === 'inspect_saved_run',
  )
  if (mode === 'repair-crash' && result && !inspection) {
    process.send({ type: 'repaired' })
    return events
  }
  const call =
    target === 'root'
      ? {
          name: 'begin_debate',
          arguments: { topic: 'PM2 vs Docker', search: 'skip' },
        }
      : getCurrentTools(context.messages).some(
            (tool) => tool.name === 'submit_debate_finding',
          )
        ? {
            name: 'submit_debate_finding',
            arguments: {
              stance: 'PM2',
              opening: '서론',
              closing: '결론',
              arguments: [1, 2, 3].map((n) => ({
                point: `논거 ${n}`,
                reasoning: '근거',
              })),
            },
          }
        : {
            name: 'task',
            arguments: {
              agent: 'debate_researcher',
              prompt: JSON.stringify({ runId: debate.runId, side: 'A' }),
              description: '대변인',
            },
          }
  const content =
    target === 'root' && result && !inspection
      ? [
          {
            type: 'toolCall',
            id: 'inspect-state',
            name: 'inspect_saved_run',
            arguments: {},
          },
        ]
      : result
        ? [
            {
              type: 'text',
              text: result.content.find((part) => part.type === 'text').text,
            },
          ]
        : [{ type: 'toolCall', id: 'begin-once', ...call }]
  const message = {
    role: 'assistant',
    api: 'openai-completions',
    provider: 'recovery',
    model: model.id,
    content,
    timestamp: Date.now(),
    stopReason: content[0].type === 'toolCall' ? 'toolUse' : 'stop',
    usage: {
      input: 1,
      output: 1,
      cacheRead: 0,
      cacheWrite: 0,
      totalTokens: 2,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
    },
  }
  queueMicrotask(() => {
    events.push({ type: 'start', partial: message })
    if (content[0].type === 'text') {
      events.push({ type: 'text_start', contentIndex: 0, partial: message })
      events.push({
        type: 'text_delta',
        contentIndex: 0,
        delta: content[0].text,
        partial: message,
      })
      events.push({
        type: 'text_end',
        contentIndex: 0,
        content: content[0].text,
        partial: message,
      })
    } else {
      events.push({ type: 'toolcall_start', contentIndex: 0, partial: message })
      events.push({
        type: 'toolcall_end',
        contentIndex: 0,
        toolCall: content[0],
        partial: message,
      })
    }
    events.push({ type: 'done', reason: message.stopReason, message })
    events.end(message)
  })
  return events
}

const provider = createProvider({
  id: 'recovery',
  auth: { apiKey: { name: 'offline', resolve: async () => ({ auth: {} }) } },
  models: [
    {
      id: 'model',
      name: 'model',
      api: 'openai-completions',
      provider: 'recovery',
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
const stopObserving = observe((event) => {
  if (event.type === 'log' && event.message.includes('replayed'))
    process.send({ type: 'replayed', message: event.message })
})
const runtime = await start({
  agents: [RecoveryAgent],
  db: sqlite(database),
  providers: [provider],
})
try {
  const agent = init(RecoveryAgent, { id: 'recovery-test' })
  const receipt =
    mode === 'crash' ? await agent.dispatch('Start a debate') : submissionId
  if (mode === 'crash') process.send({ type: 'receipt', receipt })
  const reply = await agent.read(receipt, {
    signal: AbortSignal.timeout(75_000),
  })
  process.send({ type: 'reply', reply })
} finally {
  stopObserving()
  await runtime.stop()
  process.disconnect()
}

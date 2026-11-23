import { useState } from 'react'
import type { Decorator } from '@storybook/react-vite'
import { DebateProvider } from '../app/features/debate/DebateProvider'
import { createDebateStore } from '../app/features/debate/debate-store'
import { deriveDebateView } from '../app/features/debate/debate-view'
import {
  completedParts,
  evidence,
  findingPart,
  messages,
  plan,
  progressPart,
  settled,
  viewPart,
} from '../tests/fixtures/debate-ui.mjs'

export type Scenario =
  | 'idle'
  | 'draft'
  | 'planning'
  | 'search'
  | 'research'
  | 'advice'
  | 'complete'
  | 'source'
  | 'limit'
  | 'policy'
  | 'conflict'
  | 'error'

const planned = viewPart('plan', { plan, queries: ['근거'] })
const researched = viewPart('evidence', { plan, evidence })
const scenarios: Record<
  Scenario,
  {
    parts?: typeof completedParts
    settlements?: typeof settled
    started?: boolean
    error?: string
    input?: string
    quotaRetryAt?: string
    sourceId?: string
  }
> = {
  idle: {},
  draft: { input: plan.topic },
  planning: { started: true },
  search: { parts: [planned], started: true },
  research: { parts: [planned, researched, progressPart()], started: true },
  advice: {
    parts: [planned, researched, findingPart('A'), findingPart('B')],
    started: true,
  },
  complete: { parts: completedParts, settlements: settled, started: true },
  source: {
    parts: completedParts,
    settlements: settled,
    started: true,
    sourceId: 'source-1',
  },
  limit: {
    error: 'consultation_limit',
    quotaRetryAt: '2026-11-23T12:00:00Z',
  },
  policy: { error: 'service_policy_blocked' },
  conflict: { error: 'consultation_conflict' },
  error: { error: 'offline' },
}

function fixture(scenario: Scenario) {
  const store = createDebateStore('storybook')
  const data = scenarios[scenario]
  const view = deriveDebateView(
    messages(data.parts ?? []),
    data.settlements ?? [],
  )
  let startedAt
  let agentStatus = 'idle'

  if (data.started) startedAt = Date.now() - 72_000

  if (data.started && !data.settlements?.length) agentStatus = 'streaming'
  store.setState({
    input: data.input ?? '',
    topic: plan.topic,
    startedAt,
    quotaRetryAt: data.quotaRetryAt,
    submitError: data.error,
  })
  store.getState().sync({
    conversationId: 'storybook',
    view,
    status: agentStatus,
  })

  if (data.sourceId) store.getState().openSource(data.sourceId)

  return store
}

export const withDebate: Decorator = (Story, context) => {
  const [store] = useState(() => fixture(context.parameters.scenario ?? 'idle'))

  return (
    <DebateProvider conversationId="storybook" store={store}>
      <Story />
    </DebateProvider>
  )
}

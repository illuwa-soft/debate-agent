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

function fixture(scenario: Scenario) {
  const store = createDebateStore('storybook')
  const planned = viewPart('plan', { plan, queries: ['근거'] })
  const researched = viewPart('evidence', { plan, evidence })
  const parts = {
    idle: [],
    draft: [],
    planning: [],
    search: [planned],
    research: [planned, researched, progressPart()],
    advice: [planned, researched, findingPart('A'), findingPart('B')],
    complete: completedParts,
    source: completedParts,
    limit: [],
    policy: [],
    conflict: [],
    error: [],
  }[scenario]
  let settlements: typeof settled = []

  if (['complete', 'source'].includes(scenario)) settlements = settled
  const view = deriveDebateView(messages(parts), settlements)
  const started = [
    'planning',
    'search',
    'research',
    'advice',
    'complete',
    'source',
  ].includes(scenario)
  const errors: Partial<Record<Scenario, string>> = {
    limit: 'consultation_limit',
    policy: 'service_policy_blocked',
    conflict: 'consultation_conflict',
    error: 'offline',
  }
  let input = ''
  let startedAt
  let quotaRetryAt
  let agentStatus = 'idle'

  if (scenario === 'draft') input = plan.topic

  if (started) startedAt = Date.now() - 72_000

  if (scenario === 'limit') quotaRetryAt = '2026-11-23T12:00:00Z'

  if (started && !['complete', 'source'].includes(scenario))
    agentStatus = 'streaming'
  store.setState({
    input,
    topic: plan.topic,
    startedAt,
    quotaRetryAt,
    submitError: errors[scenario],
  })
  store.getState().sync({
    conversationId: 'storybook',
    view,
    status: agentStatus,
  })

  if (scenario === 'source') store.getState().openSource('source-1')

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

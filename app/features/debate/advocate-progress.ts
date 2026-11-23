import type { Side } from '../../../workers/agents/contracts'
import type { ArenaView } from './debate-view'

/** 역할별 최신 작업과 이력을 재연결 가능한 스냅샷에서 읽습니다. / Reads per-side activity from durable milestone snapshots. */
export function advocateProgress(view: ArenaView, side: Side) {
  const events = view.events
    .filter((entry) => entry.actor === side && entry.stage === 'research')
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  const activity = events.filter((entry) => entry.activity).at(-1)?.activity
  const ownFailure = events.find((entry) => entry.status === 'failed')
  const finding = view.findings[side]
  const context = { events, activity, finding }

  if (ownFailure || view.phase === 'error')
    return {
      ...context,
      label: 'progress.paused.label',
      active: false,
      message: 'progress.paused.message',
    } as const

  if (finding && view.phase === 'complete')
    return {
      ...context,
      label: 'progress.complete.label',
      active: false,
      message: 'progress.complete.message',
    } as const

  if (finding)
    return {
      ...context,
      label: 'progress.submitted.label',
      active: false,
      message: 'progress.submitted.message',
    } as const

  if (activity?.step === 'reviewing')
    return {
      ...context,
      label: 'progress.reviewing.label',
      active: true,
      message: 'progress.reviewing.message',
    } as const

  if (activity || events.some((entry) => entry.status === 'started'))
    return {
      ...context,
      label: 'progress.received.label',
      active: true,
      message: 'progress.received.message',
    } as const

  if (view.phase === 'search')
    return {
      ...context,
      label: 'progress.search.label',
      active: true,
      message: 'progress.search.message',
    } as const

  if (view.plan)
    return {
      ...context,
      label: 'progress.planned.label',
      active: true,
      message: 'progress.planned.message',
    } as const

  return {
    ...context,
    label: 'progress.waiting.label',
    active: false,
    message: 'progress.waiting.message',
  } as const
}

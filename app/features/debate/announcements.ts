import type { ArenaPhase } from './debate-view'
import type { Side } from '../../../workers/agents/contracts'

export type AnnouncementSnapshot = {
  phase: ArenaPhase
  arrived: Side[]
  complete: boolean
  busy: boolean
  startedAt?: number
  connecting?: boolean
  connectionId?: number
  error?: boolean
}
export type AnnouncementCopy = {
  phase: (phase: ArenaPhase) => string
  advice: (side: Side) => string
  takeaway: string
  summary: (snapshot: AnnouncementSnapshot) => string
  heartbeat: (minutes: number) => string
}
export type AnnouncementState = {
  previous?: AnnouncementSnapshot
  queue: string[]
  text: string
  revision: number
  lastSpokenAt: number
}
export type AnnouncementAction =
  | { type: 'snapshot'; snapshot: AnnouncementSnapshot; now: number }
  | { type: 'tick'; now: number }

export function initialAnnouncements(): AnnouncementState {
  return { queue: [], text: '', revision: 0, lastSpokenAt: 0 }
}

/** Stream snapshots queue only public milestones; a clock signal publishes one batch. */
export function reduceAnnouncements(
  state: AnnouncementState,
  action: AnnouncementAction,
  copy: AnnouncementCopy,
): AnnouncementState {
  if (action.type === 'tick') {
    const pending = [...state.queue]
    const snapshot = state.previous

    if (
      !pending.length &&
      snapshot?.busy &&
      !snapshot.error &&
      !snapshot.connecting &&
      !['idle', 'complete', 'error'].includes(snapshot.phase) &&
      action.now - state.lastSpokenAt >= 60000
    )
      pending.push(
        copy.heartbeat(
          Math.max(
            0,
            Math.floor(
              (action.now - (snapshot.startedAt ?? state.lastSpokenAt)) / 60000,
            ),
          ),
        ),
      )

    if (!pending.length) return state

    return {
      ...state,
      queue: [],
      text: pending.join(' '),
      revision: state.revision + 1,
      lastSpokenAt: action.now,
    }
  }
  const next = {
    ...action.snapshot,
    startedAt:
      action.snapshot.startedAt ?? state.previous?.startedAt ?? action.now,
  }

  if (next.error || next.phase === 'error' || next.connecting)
    return { ...state, previous: next, queue: [], text: '' }

  const previous = state.previous
  const queue = [...state.queue]

  if (
    !previous ||
    previous.connecting ||
    previous.connectionId !== next.connectionId
  ) {
    queue.length = 0

    if (next.phase !== 'idle') queue.push(copy.summary(next))

    return { ...state, previous: next, queue, text: '' }
  }

  if (
    previous.phase !== next.phase &&
    !['idle', 'complete', 'error'].includes(next.phase)
  )
    queue.push(copy.phase(next.phase))

  queue.push(
    ...next.arrived
      .filter((side) => !previous.arrived.includes(side))
      .map(copy.advice),
  )

  if (next.complete && !previous.complete) queue.push(copy.takeaway)

  return { ...state, previous: next, queue }
}

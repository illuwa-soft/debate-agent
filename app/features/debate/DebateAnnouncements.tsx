import { useContext, useEffect, useReducer } from 'react'
import { useTranslation } from 'react-i18next'
import { DebateContext } from './debate-context'
import { counselorName } from './Counselor'
import {
  initialAnnouncements,
  reduceAnnouncements,
  type AnnouncementAction,
  type AnnouncementCopy,
  type AnnouncementState,
} from './announcements'
import type { DebateStore } from './debate-store'
import type { Side } from '../../../workers/agents/contracts'

const stops = { A: 'arena.capybara', B: 'arena.otter' } as const
const sides: Side[] = ['A', 'B']

/** One permanently mounted live region; stream updates never move focus. */
export function DebateAnnouncements() {
  const { t } = useTranslation()
  const store = useContext(DebateContext)
  const copy: AnnouncementCopy = {
    phase: (phase) => t(`phase.${phase}.label`),
    advice: (side) =>
      t('announcements.advice', {
        advisor: t(counselorName[side]),
        stop: t(stops[side]),
      }),
    takeaway: t('announcements.takeaway'),
    summary: (snapshot) =>
      t('announcements.summary', {
        phase: t(`phase.${snapshot.phase}.label`),
        advice: snapshot.arrived.join('') || 'none',
        step: String(snapshot.complete),
        advisorA: t(counselorName.A),
        advisorB: t(counselorName.B),
      }),
    heartbeat: (minutes) => t('announcements.heartbeat', { minutes }),
  }
  const [state, dispatch] = useReducer(
    (current: AnnouncementState, action: AnnouncementAction) =>
      reduceAnnouncements(current, action, copy),
    undefined,
    initialAnnouncements,
  )

  useEffect(() => {
    if (!store) return
    const update = (current: DebateStore) => {
      const firstEvent = current.board.events.at(0)
      let startedAt = current.startedAt

      if (startedAt === undefined && firstEvent)
        startedAt = Date.parse(firstEvent.timestamp)

      dispatch({
        type: 'snapshot',
        now: Date.now(),
        snapshot: {
          phase: current.board.phase,
          arrived: sides.filter((side) =>
            Boolean(current.board.findings[side]),
          ),
          complete:
            current.board.phase === 'complete' && Boolean(current.board.result),
          busy: current.busy,
          startedAt,
          error: Boolean(current.error),
          connecting: current.announcementConnecting,
          connectionId: current.announcementConnectionId,
        },
      })
    }
    update(store.getState())

    return store.subscribe(update)
  }, [store])

  useEffect(() => {
    const timer = window.setInterval(() => {
      dispatch({ type: 'tick', now: Date.now() })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  return (
    <div
      className="sr-only"
      aria-live="polite"
      aria-atomic="true"
      aria-relevant="additions text"
    >
      <span key={state.revision}>{state.text}</span>
    </div>
  )
}

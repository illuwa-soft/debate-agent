import type { Side } from '../../../workers/agents/contracts'
import { Trans, useTranslation } from 'react-i18next'
import { counselorName } from './Counselor'
import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'
import { advocateProgress } from './advocate-progress'
import { Icon } from '../../components/ui/Icon'

/** 각 패널이 자신의 작업 내역을 직접 구독합니다. / Each panel subscribes directly to its own public work. */
export const AdvocateProgress = ({ side }: { side: Side }) => {
  const { t } = useTranslation()
  const view = useDebateStore((state) => state.board)
  const started = useDebateStore((state) => Boolean(state.startedAt))
  const work = advocateProgress(view, side)
  const sharedSearch = view.phase === 'search' && !work.activity
  const milestones = work.events.filter((entry) => entry.activity)
  const reviewing = work.activity?.step === 'reviewing' && !work.finding

  if (!started) {
    return null
  }

  return (
    <div data-side={side} className="text-side-stance">
      {!work.finding && (
        <>
          {work.active && (
            <>
              <span
                className="thinking-dots mt-[4cqw] flex gap-[1.6cqw]"
                aria-hidden="true"
              >
                <i className="size-[2.7cqw]" />
                <i className="size-[2.7cqw]" />
                <i className="size-[2.7cqw]" />
              </span>
              <span className="sr-only">
                {t('counselor.thinking', { name: t(counselorName[side]) })}
              </span>
            </>
          )}
          <p
            role="status"
            className="mt-[2.6cqw] text-[max(15px,4.4cqw)] leading-[1.45] text-ink"
          >
            {reviewing && (
              <Trans
                i18nKey="counselor.focus"
                values={{ focus: work.activity?.focus }}
                components={{
                  focus: (
                    <strong className="block font-extrabold text-current" />
                  ),
                }}
              />
            )}
            {!reviewing && t(work.message)}
          </p>
          {reviewing && (work.activity?.sourceCount ?? 0) > 0 && (
            <p className="mt-[1.4cqw] text-label text-ink-soft">
              <Trans
                i18nKey="sources.citedCount"
                values={{ n: work.activity?.sourceCount }}
                components={{
                  citations: (
                    <CitationMarks sourceIds={work.activity?.sourceIds} />
                  ),
                }}
              />
            </p>
          )}
          {sharedSearch && view.queries.length > 0 && (
            <div className="mt-[2.6cqw] text-body text-ink">
              <p className="font-bold">{t('counselor.questions')}</p>
              <ul className="mt-[1cqw] grid gap-[1cqw] leading-relaxed text-ink-soft">
                {view.queries.map((query) => (
                  <li key={query}>{query}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {milestones.length > 0 && (
        <details className="mt-[2.6cqw] text-label text-ink-soft">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-[1.4cqw] py-[2cqw] font-bold [&::-webkit-details-marker]:hidden">
            <Icon
              name="chevron"
              strokeWidth={2.6}
              className="size-[1.1em] transition-transform [[open]>summary>&]:rotate-90"
            />
            {t('counselor.history')}
          </summary>
          <ol className="grid gap-[2cqw] border-l-2 border-dashed border-current/30 pl-[3cqw]">
            {milestones.map((entry) => (
              <li key={entry.eventId} className="leading-relaxed">
                <p className="font-bold text-ink">
                  {entry.activity &&
                    t(`counselor.steps.${entry.activity.step}`)}
                </p>
                <p className="mt-[0.6cqw]">{entry.activity?.focus}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}

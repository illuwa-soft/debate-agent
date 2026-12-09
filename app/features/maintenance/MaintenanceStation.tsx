import { useTranslation } from 'react-i18next'
import { ArenaHeader } from '../debate/ArenaEditorial'
import { CounselorFigure, CounselorTag } from '../debate/Counselor'

/** 정비 중인 정류장: 안내기 램프는 꺼지고, 문 앞에 쪽지가 붙습니다. / The closed stop: lamps off, a note taped to the glass. */
export const MaintenanceStation = () => {
  const { t } = useTranslation()

  return (
    <div className="station" data-started="false" data-motion-paused="true">
      <div className="station-scene" aria-hidden="true" />
      <div className="station-column">
        <ArenaHeader resting />
        <main className="lightbox mt-[3.8cqw] flex flex-col justify-center pt-[8.4cqw] pb-[10cqw]">
          <div className="taped-slip mx-[8.4cqw] rounded-[3px] px-[5.2cqw] pt-[6.4cqw] pb-[5.6cqw]">
            <h1 className="text-[1.60875rem] leading-[1.3] font-extrabold tracking-[-0.02em] text-balance text-ink">
              {t('maintenance.heading')}
            </h1>
            <p className="mt-[3cqw] text-reading leading-relaxed text-pretty text-ink">
              {t('maintenance.description')}
            </p>
            <p className="mt-[3cqw] text-body leading-relaxed text-ink-soft">
              {t('maintenance.reopen')}
            </p>
          </div>
          <ul
            className="mx-inset mt-[7cqw] grid grid-cols-2 gap-[3cqw]"
            aria-label={t('topicForm.advisors')}
          >
            {(['A', 'B'] as const).map((side) => (
              <li key={side} className="flex flex-col items-center text-center">
                <CounselorFigure side={side} className="block size-[26cqw]" />
                <CounselorTag side={side} />
                <span className="mt-[1.6cqw] text-[0.8125rem] leading-snug text-ink-soft">
                  {t('board.resting')}
                </span>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  )
}

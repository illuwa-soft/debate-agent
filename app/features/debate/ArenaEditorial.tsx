import type { Side } from '../../../workers/agents/contracts'
import { counselorName } from './Counselor'
import { useDebateStore } from './debate-context'
import { advocateProgress } from './advocate-progress'
import { Elapsed } from './ProgressStrip'

/** 안내판 한 줄의 짧은 상태입니다. / Short arrival-board status for one counselor. */
const boardStatus = (
  board: Parameters<typeof advocateProgress>[0],
  side: Side,
  started: boolean,
) => {
  const work = advocateProgress(board, side)

  if (board.phase === 'error') {
    return { label: '잠시 멈춤', state: 'idle' }
  }

  if (work.finding) {
    return { label: '조언 도착', state: 'done' }
  }

  if (work.active) {
    return { label: '생각하는 중', state: 'active' }
  }

  if (started) {
    return { label: '준비 중', state: 'active' }
  }

  return { label: '기다리는 중', state: 'idle' }
}

const BoardRow = ({ side }: { side: Side }) => {
  const board = useDebateStore((state) => state.board)
  const started = useDebateStore((state) => Boolean(state.startedAt))
  const lamp = boardStatus(board, side, started)

  return (
    <li className="led-row grid grid-cols-[9.4cqw_43cqw_1fr] items-center py-[1.2cqw]">
      <span
        aria-hidden="true"
        data-state={lamp.state}
        className="led-lamp ml-[3.4cqw] size-[2.4cqw]"
      />
      <span className="led-text text-[6.9cqw] leading-none">
        {counselorName[side]}
      </span>
      <span className="led-text text-[6.9cqw] leading-none">{lamp.label}</span>
    </li>
  )
}

/** 정류장 LED 도착 안내기가 서비스 이름과 실제 진행을 보여줍니다. / The arrival board carries the name and live progress. */
export const ArenaHeader = () => {
  return (
    <header className="led-board rounded-[3px] px-[2.6cqw] pt-[3.1cqw] pb-[2.4cqw]">
      <div className="flex items-center justify-between gap-[2cqw] pr-[1cqw] pb-[2.2cqw]">
        <a
          href="/"
          className="flex items-center gap-[4.6cqw] rounded-sm"
          aria-label="고민 상담소 처음으로"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="led-text ml-[0.8cqw] size-[8.2cqw]"
            fill="currentColor"
          >
            <path d="M6 2h12a3 3 0 0 1 3 3v12a2 2 0 0 1-1.5 1.94V21a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-2H8v2a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1v-2.06A2 2 0 0 1 3 17V5a3 3 0 0 1 3-3Zm-.5 4v5h13V6h-13Zm1.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" />
          </svg>
          <span className="led-text text-[8cqw] leading-none">고민 상담소</span>
        </a>
        <span className="led-text text-[7.8cqw] leading-none">
          <Elapsed />
        </span>
      </div>
      <ul className="grid gap-[1.6cqw]" aria-label="두 상담사의 상태">
        <BoardRow side="A" />
        <BoardRow side="B" />
      </ul>
    </header>
  )
}

/** 자료와 해석의 차이를 명시합니다. / Separates source availability from factual verification. */
export const ArenaFooter = () => {
  return (
    <footer className="mx-[3.9cqw] mt-[5cqw] border-t border-black/10 pt-[3cqw] text-[max(13px,2.9cqw)] leading-relaxed text-ink-soft">
      <p>
        두 AI 상담사가 서로 다른 관점에서 건네는 참고용 조언이에요. 당신에게
        맞는 부분을 골라보세요. 참고한 자료는 조언 옆{' '}
        <span className="font-bold text-route underline decoration-route/40 underline-offset-4">
          [1]
        </span>{' '}
        같은 표시를 눌러 확인할 수 있어요.
      </p>
    </footer>
  )
}

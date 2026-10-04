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
      label: '잠시 멈춤',
      active: false,
      message:
        '지금은 이야기를 더 이어가기 어려워요. 정리한 의견은 이곳에 남겨둘게요.',
    }

  if (finding && view.phase === 'complete')
    return {
      ...context,
      label: '조언을 정리했어요',
      active: false,
      message:
        '제 조언에서 지금 마음에 닿는 부분을 골라보세요. 모두 따를 필요는 없어요.',
    }

  if (finding)
    return {
      ...context,
      label: '조언을 건넸어요',
      active: false,
      message:
        '저는 이렇게 생각해봤어요. 다른 상담사의 조언과 함께 천천히 읽어보세요.',
    }

  if (activity?.step === 'reviewing')
    return {
      ...context,
      label: '조언을 다듬고 있어요',
      active: true,
      message:
        '이 관점이 지금 당신의 고민에 어떤 도움이 될지 조금 더 살펴볼게요.',
    }

  if (activity || events.some((entry) => entry.status === 'started'))
    return {
      ...context,
      label: '자료를 살펴보고 있어요',
      active: true,
      message: '들려주신 이야기에서 놓치고 싶지 않은 부분부터 짚어볼게요.',
    }

  if (view.phase === 'search')
    return {
      ...context,
      label: '참고할 자료를 기다려요',
      active: true,
      message:
        '참고할 이야기를 조금 더 찾아보고, 당신의 상황과 함께 생각해볼게요.',
    }

  if (view.plan)
    return {
      ...context,
      label: '당신의 고민을 생각해요',
      active: true,
      message:
        '저는 조금 다른 쪽에서 이야기를 건네볼게요. 놓치기 쉬운 마음도 함께 살펴볼게요.',
    }

  return {
    ...context,
    label: '관점 준비 중',
    active: false,
    message: '질문을 건네주시면, 저만의 시선으로 살펴볼게요.',
  }
}

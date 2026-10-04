import type { ArenaPhase } from './debate-view'

export const phaseCopy: Record<ArenaPhase, { label: string; message: string }> =
  {
    idle: {
      label: '이야기를 기다려요',
      message: '잘 정리되지 않은 고민도 괜찮아요. 함께 생각해볼게요.',
    },
    planning: {
      label: '고민을 읽고 있어요',
      message: '지금 어떤 마음과 선택 사이에 있는지 천천히 살펴볼게요.',
    },
    search: {
      label: '참고할 자료를 살펴봐요',
      message: '조언에 도움이 될 만한 사례와 자료를 함께 살펴볼게요.',
    },
    research: {
      label: '두 상담사가 생각하고 있어요',
      message: '서로 다른 시선으로, 지금 당신에게 도움이 될 말을 찾고 있어요.',
    },
    judging: {
      label: '두 조언을 함께 읽어요',
      message: '두 조언에서 지금의 당신에게 맞는 부분을 함께 짚어볼게요.',
    },
    validation: {
      label: '마지막 정리 중',
      message: '부담 없이 생각해볼 다음 한 걸음을 정리하고 있어요.',
    },
    complete: {
      label: '조언이 도착했어요',
      message: '두 이야기가 모였어요. 지금 마음에 닿는 부분부터 읽어보세요.',
    },
    error: {
      label: '상담이 잠시 멈췄어요',
      message:
        '이야기가 잠시 멈췄어요. 지금까지의 의견은 함께 살펴볼 수 있어요.',
    },
  }

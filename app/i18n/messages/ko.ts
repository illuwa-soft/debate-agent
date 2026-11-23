const ko = {
  motion: { pause: '움직임 멈추기' },
  ledBoard: { home: '처음으로' },
  error: {
    policy: {
      heading: '상담을 진행할 수 없어요.',
      description: '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.',
    },
    limit: {
      allowance:
        '익명으로, {hours, plural, other {#시간}}에 {count, plural, other {#건}}까지',
      heading: '이번 시간의 상담을 모두 이용했어요.',
      description:
        '최근 {hours, plural, other {#시간}} 동안 상담 {count, plural, other {#건}}까지 이용할 수 있어요. 작성한 고민은 그대로 남겨둘게요.',
      retryAt: '<time>{retryAt, time, short}</time>부터 다시 상담할 수 있어요.',
    },
    conflict: {
      heading: '새 상담에서 이야기를 나눠주세요.',
      description: '다른 고민은 새 상담으로 제출해 주세요.',
    },
    general: {
      heading: '이야기가 잠시 멈췄어요.',
      description:
        '조언을 준비하는 중 문제가 생겼어요. 지금까지 도착한 이야기는 그대로 남겨둘게요.',
    },
    retry: '잠시 후 다시 이야기를 나눠주세요.',
    notFound: {
      heading: '페이지를 찾을 수 없어요.',
      description: '주소가 맞는지 확인해 주세요.',
    },
    unexpected: {
      heading: '문제가 생겼어요.',
      description: '잠시 후 다시 방문해 주세요.',
    },
  },
  service: {
    name: '고민 상담소',
  },
  metadata: {
    subtitle: '잠시 멈춰, 다음 한 걸음',
    description:
      '서로 다른 관점을 가진 두 AI 상담사가 고민을 함께 살펴봐요. 두 조언 사이에서 지금 나에게 맞는 다음 한 걸음을 찾아보세요.',
  },
}

export default ko
export type Messages = typeof ko

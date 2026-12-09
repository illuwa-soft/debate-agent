const ko = {
  announcements: {
    advice:
      '{advisor}의 조언이 도착했어요. 노선도에서 {stop} 정류장을 열면 읽을 수 있어요.',
    takeaway:
      '두 상담사가 함께 정리한 다음 한 걸음이 도착했어요. 노선도에서 한 걸음 정류장을 열면 읽을 수 있어요.',
    heartbeat: '아직 살펴보고 있어요. {minutes, plural, other {#분}} 지났어요.',
    summary:
      '{phase}. {advice, select, A {{advisorA}의 조언이 도착해 있어요.} B {{advisorB}의 조언이 도착해 있어요.} AB {두 상담사의 조언이 도착해 있어요.} other {조언을 기다리고 있어요.}} {step, select, true {다음 한 걸음도 도착해 있어요.} other {}}',
  },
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
  elapsed: {
    before: '상담 전',
    seconds: '경과 {seconds, plural, other {#초}}',
    minutes:
      '경과 {minutes, plural, other {#분}} {seconds, plural, other {#초}}',
  },
  topicForm: {
    advisors: '두 상담사',
    waiting: '이야기를 기다려요',
    title: '내가 적은 고민',
    question: '어떤 고민이 마음에 남아 있나요?',
    placeholder:
      '예: 요즘 이직을 고민하고 있어요.\n새로운 일을 해보고 싶지만, 지금의 안정감을 놓치기가 두려워요.',
    submit: '두 사람에게 털어놓기',
    examplesTitle: '이런 고민도 괜찮아요',
    examples: {
      jobChange: {
        label: '이직 고민',
        text: '이직하고 싶은데 안정적인 직장을 떠나기가 두려워요.',
      },
      friendship: {
        label: '서운한 마음',
        text: '친구에게 서운한 마음을 솔직히 말해도 될까요? 관계가 어색해질까 걱정이에요.',
      },
      rest: {
        label: '잠시 쉬어가기',
        text: '쉬고 싶은데 뒤처질까 봐 마음이 조급해요. 잠시 쉬어가도 괜찮을까요?',
      },
    },
  },
  counselor: {
    capybara: '카피바라 선생',
    otter: '수달 선생',
    capybaraAlt: '파란 우산을 쓴 카피바라 선생',
    otterAlt: '초록 우산을 쓴 수달 선생',
    waiting: '당신의 이야기를 기다리고 있어요',
    adviceCount: '{name}의 조언 {n, plural, other {#가지}}',
    progress: '{name}의 진행',
    thinking: '{name}이 조언을 다듬는 중',
    focus: '여기에 주목하고 있어요: <focus>{focus}</focus>',
    questions: '이런 질문을 살펴볼게요',
    history: '조언을 다듬은 과정',
    steps: {
      received: '나의 관점',
      reviewing: '살펴보는 쟁점',
      submitted: '건네고 싶은 조언',
    },
  },
  maintenance: {
    heading: '정류장을 잠시 정비하고 있어요',
    description:
      '두 상담사가 더 차분히 이야기를 들을 수 있도록 손보는 중이에요. 지금은 새 고민을 받을 수 없어요.',
    reopen: '다시 문을 열면 이 주소에서 기다릴게요.',
  },
  board: {
    home: '처음으로',
    advisors: '두 상담사의 상태',
    paused: '잠시 멈춤',
    arrived: '조언 도착',
    thinking: '생각하는 중',
    preparing: '준비 중',
    waiting: '기다리는 중',
    resting: '쉬는 중',
  },
  arena: {
    restart: '다른 고민 나누기',
    waiting:
      '두 상담사의 조언이 모두 도착하면, 이 정류장에서 함께 다음 한 걸음을 정리해요.',
    nextStop: '다음 정류장',
    advice: '두 상담사의 조언',
    stops: '정류장',
    arrived: '{name}, 도착',
    topic: '고민',
    capybara: '카피바라',
    otter: '수달',
    step: '한 걸음',
    skip: '고민 입력으로 건너뛰기',
    skipAdvice: '상담 내용으로 건너뛰기',
    footer:
      '두 AI 상담사가 서로 다른 관점에서 건네는 참고용 조언이에요. 당신에게 맞는 부분을 골라보세요. 참고한 자료는 조언 옆 <citation>[1]</citation> 같은 표시를 눌러 확인할 수 있어요.',
  },
  argument: { heading: '{n, number}번째 조언: ', fresh: '새로 도착한 조언' },
  sources: {
    title: '참고한 자료',
    count: '참고 자료 {n, plural, other {#개}}',
    citedCount: '참고 자료 {n, plural, other {#개}} <citations></citations>',
    open: '출처 {n, number}: {title} 보기',
    note: '[{n, number}] 근거 노트',
    close: '출처 패널 닫기',
    excerpt: '검색 자료의 발췌',
    question: '어떤 질문으로 찾았나요?',
    context: '조언에 참고한 자료예요. 원문의 맥락도 함께 살펴보세요.',
    original: '원문에서 확인하기',
    others: '다른 출처 보기',
    openNumber: '출처 {n, number} 보기',
  },
  moderator: {
    questions: '함께 살펴보는 질문',
    notes: '상담 참고 메모',
    title: '함께 생각하는 시간',
  },
  phase: {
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
      label: '함께 정리',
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
  },
  progress: {
    paused: {
      label: '잠시 멈춤',
      message:
        '지금은 이야기를 더 이어가기 어려워요. 정리한 의견은 이곳에 남겨둘게요.',
    },
    complete: {
      label: '조언을 정리했어요',
      message:
        '제 조언에서 지금 마음에 닿는 부분을 골라보세요. 모두 따를 필요는 없어요.',
    },
    submitted: {
      label: '조언을 건넸어요',
      message:
        '저는 이렇게 생각해봤어요. 다른 상담사의 조언과 함께 천천히 읽어보세요.',
    },
    reviewing: {
      label: '조언을 다듬고 있어요',
      message:
        '이 관점이 지금 당신의 고민에 어떤 도움이 될지 조금 더 살펴볼게요.',
    },
    received: {
      label: '자료를 살펴보고 있어요',
      message: '들려주신 이야기에서 놓치고 싶지 않은 부분부터 짚어볼게요.',
    },
    search: {
      label: '참고할 자료를 기다려요',
      message:
        '참고할 이야기를 조금 더 찾아보고, 당신의 상황과 함께 생각해볼게요.',
    },
    planned: {
      label: '당신의 고민을 생각해요',
      message:
        '저는 조금 다른 쪽에서 이야기를 건네볼게요. 놓치기 쉬운 마음도 함께 살펴볼게요.',
    },
    waiting: {
      label: '관점 준비 중',
      message: '질문을 건네주시면, 저만의 시선으로 살펴볼게요.',
    },
  },
  takeaway: {
    title: '다음 한 걸음',
    introduction: '두 상담사가 함께 건네는, 먼저 생각해볼 방향이에요.',
    suggestion: '먼저 생각해볼 제안',
    quote: '“{point}”',
    other: '함께 기억하면 좋을 다른 조언',
    together: '함께 정리',
    from: '{name}이 건네는 말',
    limitations: '조금 더 알아가면 좋을 점',
  },
  searchReport: {
    unavailable: '자료를 살펴보는 데 잠시 어려움이 있어요.',
    empty: '이 질문에 답할 만한 자료를 아직 찾지 못했어요.',
    unauthorized:
      '지금은 자료에 접근하기 어려워요. 확인할 수 있는 근거가 제한적이에요.',
    failed: '자료를 가져오는 데 잠시 문제가 생겼어요.',
    found: '참고할 만한 자료 {n, plural, other {#개}}를 찾았어요.',
    reviewing: '이 질문과 관련된 내용을 살펴보고 있어요.',
  },
  metadata: {
    subtitle: '잠시 멈춰, 다음 한 걸음',
    description:
      '서로 다른 관점을 가진 두 AI 상담사가 고민을 함께 살펴봐요. 두 조언 사이에서 지금 나에게 맞는 다음 한 걸음을 찾아보세요.',
  },
}

export default ko
export type Messages = typeof ko

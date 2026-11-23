// Offline UI fixtures only. These excerpts are deliberately test data, not live search results.
import { identifyEvidence } from '../../workers/agents/contracts.ts'

export const plan = {
  topic: '주 4일제, 지금 도입해야 할까?',
  stances: [
    '더 적게 일하고, 더 잘 일할 수 있다',
    '시간을 줄이기 전에, 일하는 구조부터 바꿔야 한다',
  ],
}
export const evidence = identifyEvidence([
  {
    query: '주 4일 근무제 생산성 및 도입 한계',
    status: 'found',
    sources: [
      {
        title: '주 4일제 시범 운영 결과 — 화면 검증용 자료',
        url: 'https://example.com/four-day-week',
        excerpt:
          '이 문장은 UI 검증용 발췌입니다. 근무 시간 단축과 생산성의 관계를 설명하는 긴 원문 발췌가 패널 안에서 어떻게 표시되는지 확인합니다.',
      },
      {
        title: '산업별 근무 시간의 차이 — 화면 검증용 자료',
        url: 'https://example.org/working-time',
        excerpt:
          '이 문장은 UI 검증용 발췌입니다. 고객 대응, 교대 근무, 인력 구성에 따라 같은 제도의 효과가 다를 수 있다는 조건을 표현합니다.',
      },
    ],
  },
])

/** @param {'A' | 'B'} side */
export const finding = (side) => ({
  stance: plan.stances[{ A: 0, B: 1 }[side]],
  opening:
    '일하는 시간의 길이보다 중요한 것은 그 시간에 무엇을 만들어내는가입니다. 질문의 전제를 먼저 살펴보겠습니다.',
  arguments: [
    {
      point: '집중할 수 있는 시간이 더 좋은 성과를 만든다.',
      reasoning:
        '불필요한 회의를 줄이고 업무를 재설계한다면, 근무 시간의 감소가 곧바로 성과의 감소를 의미하지는 않습니다. 다만 어떤 업무에서 가능한지 구분해야 합니다.',
      sourceIds: ['source-1'],
    },
    {
      point: '모든 업종에 같은 해답을 적용할 수는 없다.',
      reasoning:
        '연속적인 서비스가 필요한 현장에서는 근무 일수뿐 아니라 교대 인력과 비용까지 함께 검토해야 합니다.',
      sourceIds: ['source-2'],
    },
    {
      point: '작은 실험으로 실제 조건을 확인해야 한다.',
      reasoning:
        '전체 도입에 앞서 팀 단위의 실험으로 성과와 구성원의 경험을 비교하는 방식이 합리적이라는 추론입니다.',
      sourceIds: [],
    },
  ],
  closing:
    '이 주장의 핵심은 하나의 제도를 정답으로 보는 대신, 근거와 조건을 함께 살피자는 것입니다.',
})

export const result = {
  status: 'complete',
  runId: 'run-1',
  plan,
  evidence,
  findings: [finding('A'), finding('B')],
  verdict: {
    winner: 'A',
    decisiveArgument: 1,
    opposingArgument: 2,
    explanation:
      'A는 근무 시간과 성과를 구분하며 논의를 생산성의 재설계로 확장했습니다. B의 업종별 제약도 중요한 조건입니다. 따라서 일률적인 도입보다 측정 가능한 시범 운영을 전제로 A의 논거가 더 설득력 있습니다.',
    summaryA:
      '집중도와 업무 방식의 변화가 생산성 개선으로 이어질 수 있다는 관점입니다.',
    summaryB: '업종과 서비스 구조의 차이를 먼저 해결해야 한다는 관점입니다.',
    limitations:
      '화면 검증용 결과입니다. 실제 모델의 판정이나 외부 자료 검증을 의미하지 않습니다.',
  },
  winningStance: plan.stances[0],
  decisivePoint: finding('A').arguments[0].point,
  opposingPoint: finding('B').arguments[1].point,
}

/**
 * @param {string} kind
 * @returns {import('@flue/sdk').FlueConversationPart}
 */
export const viewPart = (kind, extra = {}, runId = 'run-1') => ({
  type: `data-debate-${kind}`,
  data: { version: 1, runId, kind, ...extra },
})
/**
 * @param {'A' | 'B'} side
 * @returns {import('@flue/sdk').FlueConversationPart}
 */
export const findingPart = (side) => ({
  type: `data-debate-finding-${side}`,
  data: {
    version: 1,
    kind: 'finding',
    runId: 'run-1',
    side,
    finding: finding(side),
  },
})
/** @returns {import('@flue/sdk').FlueConversationPart} */
export const progressPart = (overrides = {}) => ({
  type: 'data-debate-progress-research-A',
  data: {
    version: 1,
    events: [
      {
        version: 1,
        eventId: 'event-1',
        runId: 'run-1',
        timestamp: '2026-10-04T10:00:00.000Z',
        stage: 'research',
        actor: 'A',
        status: 'started',
        runStatus: 'research',
        tool: 'start_debate_research',
        toolCallId: 'call-1',
        durationMs: 1,
        ...overrides,
      },
    ],
  },
})
/**
 * @param {import('@flue/sdk').FlueConversationMessage['parts']} parts
 * @returns {import('@flue/sdk').FlueConversationMessage[]}
 */
export const messages = (parts, submissionId = 'submission-1') => [
  {
    id: `user-${submissionId}`,
    role: 'user',
    purpose: 'user',
    display: 'visible',
    submissionId,
    parts: [{ type: 'text', text: plan.topic, state: 'done' }],
  },
  {
    id: `reply-${submissionId}`,
    role: 'assistant',
    purpose: 'assistant',
    display: 'visible',
    submissionId,
    parts,
  },
]
/** @type {import('@flue/sdk').FlueConversationSettlement[]} */
export const settled = [{ submissionId: 'submission-1', outcome: 'completed' }]
export const completedParts = [
  viewPart('plan', { plan, queries: ['근거'] }),
  viewPart('evidence', { plan, evidence }),
  findingPart('B'),
  findingPart('A'),
  viewPart('result', { result }),
]

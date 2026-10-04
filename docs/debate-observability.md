# 토론 진행 상황과 오류 추적

## Cloudflare 관측 설정

`wrangler.jsonc`에서 Workers Logs와 Traces를 각각 활성화하고 샘플링을 `1`(100%)로
설정합니다. Invocation 로그와 애플리케이션 로그를 저장하며, 트레이스도 Cloudflare에
보관합니다. Workers Issues는 지원되는 실행 오류를 그룹화합니다. 소스맵 업로드는
활성화되어 있습니다. 설정은 다음 Worker 배포부터 적용됩니다.

## FE에 전달되는 데이터

`/agents/debate/:id` 대화 스트림을 사용한다.
별도 폴링 API가 필요하지 않다. 현재 채팅 화면은 텍스트를 렌더링하며,
진행 패널은 아래 데이터 파트를 사용해 연결할 수 있다.

| 표면                           | 형식                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| 원시 Flue 스트림               | `{type: "data-part", name: "debate-progress[-<stage>-<actor>]", data: {version: 1, events: [event]}}` |
| SDK/React가 복원한 메시지 파트 | `{type: "data-debate-progress[-<stage>-<actor>]", data: {version: 1, events: [event]}}`               |
| 서버 `AgentReply`              | `reply.data['debate-progress']`                                                                       |
| 응답 메타데이터                | `message.metadata.debateTelemetry`: 시작 시각, 총 소요 시간, 사용량, 실패 도구                        |

`debate-progress`는 전체 최신 이벤트다. `debate-progress-research-A`처럼 **단계·담당자별 파트**도
동시에 보낸다. 각 파트는 그 단계의 최신 이벤트 하나를 보관한다. FE는 모든 관련 파트를 모으고
`eventId`로 중복 제거한 뒤 `runId`별로 묶는다. 같은 단계의 start→complete는 같은 파트에서 갱신된다.
Flue SDK의 history/observe가 재연결을 처리한다. 전체 세부 이력은 원시 대화 기록과 서버 로그에서 조회한다.

별도의 200개 이벤트 상태 배열은 유지하지 않는다. 자식이 부모 상태를 수정하면 체크포인트와
부모 tool batch의 커밋 경계가 달라질 수 있어, 자식은 공식 data writer로만 진행 정보를 발행한다.
durable step 복구 시 같은 이벤트가 다시 발행될 수 있지만 eventId와 시각은 체크포인트 값을 재사용한다.

`workers/agents/client.ts`의 `createProgressReader()`에 토론 이름과 스키마를 전달하면
원시 스트림과 복원된 메시지 파트 양쪽을 검사한다. 잘못된 데이터는 `undefined`로 반환한다.
이 모듈은 브라우저에서 사용할 수 있다. 공통 보고기 API는 [범용 Progress Reporter](./progress-reporter.md)를 참고한다.

```tsx
// 기존 useFlueAgent()의 agent.messages를 사용한다.
// createProgressReader와 DebateEventSchema를 FE 프로젝트에 공유하거나 같은 계약으로 구현한다.
const readDebateProgress = createProgressReader({
  dataPartName: 'debate-progress',
  eventSchema: DebateEventSchema,
})
const byId = new Map()
for (const message of agent.messages) {
  for (const part of message.parts) {
    for (const event of readDebateProgress(part) ?? [])
      byId.set(event.eventId, event)
  }
}

return (
  <ol aria-live="polite">
    {[...byId.values()].map((event) => (
      <li key={event.eventId}>
        {event.actor} / {event.stage}: {event.status} ({event.durationMs}ms)
        {event.code && (
          <strong>
            {' '}
            [{event.code}] {event.message}
          </strong>
        )}
        <small>
          {' '}
          실행: {event.runId} / 도구 호출: {event.toolCallId}
        </small>
      </li>
    ))}
  </ol>
)
```

이벤트 예시:

```json
{
  "version": 1,
  "eventId": "call-123:research:A:failed",
  "runId": "debate-call-start",
  "timestamp": "2026-10-04T03:00:00.000Z",
  "stage": "research",
  "actor": "A",
  "status": "failed",
  "runStatus": "error",
  "tool": "submit_debate_finding",
  "toolCallId": "call-123",
  "durationMs": 1520,
  "code": "STANCE_MISMATCH",
  "message": "배정된 입장과 제출한 입장이 다릅니다."
}
```

- `stage`: `planning`, `search`, `research`, `judging`, `validation`, `orchestration`.
- `actor`: `main`, `orchestrator`, `A`, `B`.
- `status`: 개별 단계의 `started`, `waiting`, `completed`, `failed`, `ignored`.
- `runStatus`: 토론 전체 상태. FE의 전체 성공/실패 배지는 이 값을 사용한다.
  예를 들어 오류 JSON 검증의 `completed`는 토론 성공을 뜻하지 않는다.
- `durationMs`: 해당 도구의 체크포인트 계산 시간. LLM 분석·task 전체 시간은 `debate.runtime`의
  `turn`/`task` 소요 시간과 응답 메타데이터를 사용한다.
- `ignored` 및 `searchSummary`는 이전 기록과의 형식 호환을 위해 허용되지만 새 도구에서는 발행하지 않는다.
- 병렬 대변인 한쪽이 실패해도 다른 쪽의 완료 이벤트가 나중에 올 수 있다.
  FE는 같은 runId의 실패를 후속 research 이벤트로 덮어쓰지 말고 최종 메인 결과와 settlement를 함께 확인한다.

모델의 비공개 추론이나 프롬프트를 진행 이벤트에 넣지 않는다. 이 패널은 실제 도구 단계와 결과 상태를 보여준다.

## 오류와 취소 UI

1. `failed` 이벤트는 `stage`, `actor`, `code`, `message`를 표시한다.
2. 자식 task 자체의 실패는 부모가 `report_debate_failure` 또는
   `report_debate_dispatch_failure`로 기록한다. 실제 런타임 오류는 서버 로그에도 독립적으로 남는다.
3. 모델이 실패 보고를 생략하고 종료하면 루트 종료 훅이 `INCOMPLETE`를 기록한다.
4. 강제 취소/프로세스 실패로 코드가 더 실행되지 못하는 경우 새 진행 이벤트가 없을 수 있다.
   **Flue의 `failed`/`aborted` settlement와 오류 advisory도 반드시 렌더링한다.**
   연결 해제 자체를 실행 취소로 해석하지 않는다. `started`만 남은 실행도 settlement가 종료면 중단된 실행이다.

## 서버 로그에서 원인 찾기

`wrangler.jsonc`에서 Workers Logs와 invocation logs를 활성화했다. 로컬에서는 개발 서버 콘솔,
배포 후에는 Workers Logs에서 다음 두 이벤트를 조회한다.

### `debate.progress`

FE와 같은 업무 이벤트다. `runId`로 필터링하면 어느 대변인의 어느 단계가 실패했는지 보인다.
Flue `ctx.log`로도 발행하지만 이 로그 인터페이스 자체는 live-only다.
지속 기록은 FE 데이터 파트/대화 기록과 Workers Logs가 담당한다.

### `debate.runtime`

범용 `registerRuntimeTelemetry()`를 `delegation.ts`에서 `logLabel: 'debate.runtime'`,
`agents: ['Debate']`로 명시적으로 등록한다. 필터·출력 대상 설정은 [범용 런타임 로그](./runtime-telemetry.md)를 참고한다.

`Debate`의 모델 턴, task, 도구 호출 시작/종료, submission settlement를 기록한다.
`conversationId`, `submissionId`, `taskId`, `operationId`, `toolCallId` 등 가능한 식별자,
소요 시간, 모델/제공자, 토큰 사용량, 실패 유형과 정제된 오류 메시지를 포함한다.
도구 입력 검증처럼 `run()` 이전에 실패해도 런타임 관측자가 기록한다.
프롬프트·근거 본문·전체 도구 인자/결과·추론 내용은 로그에 포함하지 않는다.

추적 순서:

1. FE에서 `runId`와 실패 `toolCallId`를 복사한다.
2. `debate.progress`에서 첫 `failed` 이벤트를 찾는다.
3. 같은 `toolCallId`의 `debate.runtime`에서 실제 오류·연결된 task/conversation ID를 확인한다.
4. 해당 task의 모델 `turn` 실패와 최상위 `submission_settled`를 확인한다.
   도구 오류가 복구된 경우도 있으므로 중간 `isError`와 최종 settlement를 구분한다.

`debateTelemetry.failedTools`도 도구 실행 수준의 오류 목록이다. 데이터 계약 실패는
정상적인 도구 결과 `{status: "error", ...}`로 전달될 수 있으므로 업무 실패 여부는 `runStatus`와 함께 확인한다.

## 검증 범위

`tests/debate-runtime.test.mjs`는 실제 Flue Node 런타임·SQLite·중첩 task·durable tool·데이터 writer를 실행한다.
스크립트 모델로 정상 완료, 검색 생략, 대변인의 잘못된 입장, 모델 제공자 오류를 재현한다.
자식의 진행 데이터가 부모 스트림에 도착하고, 응답을 다시 읽어도 복원되며,
오류의 단계/대변인/코드가 부모까지 유지되는지 검사한다. 외부 API를 호출하지 않는다.

`tests/debate-recovery.test.mjs`는 체크포인트 기록 직후 프로세스를 SIGKILL한다.
동일 SQLite로 재시작해 공식 `step.do()` replay, 루트 상태 재적용, 자식 task 재개와 진행 데이터 복원을 검사한다.
외부 검색 API의 중복 실행 방지나 실제 Cloudflare eviction 복구까지 검증하는 테스트는 아니다.

## 토론 화면 스냅샷과 인용

### 대변인별 조사 진행

진행 이벤트의 선택 필드 `activity`는 `step`(`received`, `reviewing`, `submitted`),
공개 검토 범위 `focus`, 제공 자료의 `sourceIds`, `sourceCount`를 전달합니다.
`debateProgress.ts`가 검증된 도구 결과에서 이 정보를 구성합니다.

- `start_debate_research`: 배정 입장과 실제 전달받은 자료 수를 공개합니다.
- `report_research_progress`: 대변인이 검토할 쟁점과 사용할 출처를 한 번 짧게 보고합니다.
  존재하지 않는 출처는 거부하며 내부 사고과정이나 미확인 결론은 보고하지 않습니다.
- `submit_debate_finding`: 검증된 논거와 인용 출처의 제출 완료를 공개합니다.

`debate-progress-research-<A|B>-<received|reviewing|submitted>`에 단계별 스냅샷을
독립적으로 보존합니다. 완료 이벤트가 시작·검토 기록을 덮어쓰지 않으므로 재연결해도
각 버블의 조사 기록을 복원할 수 있습니다. 동일한 `eventId`는 중복 표시하지 않습니다.

아직 대변인이 시작하지 않은 공동 검색 구간에는 두 버블에 실제 계획 검색어와 메인
MCP `dynamic-tool` 파트의 요청/응답 상태를 표시합니다. 이는 공유 도구 호출 현황이며
대변인별 독립 검색이나 검색 성공 건수를 뜻하지 않습니다. 진행을 꾸미는 타이머나
추가 검색 루프는 사용하지 않습니다.

### 공개 결과

MODERATOR는 메인의 공개 `text` 진행 메모와 실제 `dynamic-tool` 결과를
질문별 자료 메모로 표현합니다. 같은 질문의 반복 요청은 최신 내용으로 합치고,
호출 횟수·작업 번호·시각·오류 코드 같은 실행 로그는 화면에 표시하지 않습니다.
`reasoning` 파트, 사용자 입력, 도구 코드,
JSON 제어 패킷은 진행 메모로 표시하지 않습니다. Code Mode의 JSON 배열에 있는
`query/error/results`만 제한적으로 읽어 검색어별 빈 결과·오류·결과 수를 표시하며,
인식하지 못하는 응답에서 결과 수를 추측하지 않습니다.

메인은 각 기존 도구 호출과 같은 모델 응답에서 짧은 공개 진행 메모를 작성합니다.
메모는 쟁점과 근거를 설명하는 자연스러운 해요체를 사용하며 토론 실행의 내부 구현
용어를 피합니다. 기술적 오류 원문은 서버 로그와 내부 상태에 유지하고, 화면에서는
자료 부족이나 이야기의 중단을 독자가 이해할 수 있는 표현으로 안내합니다.
중재 단계의 `prepare_debate_judgment`도 선택적인 `focus` 필드로 비교할 논거와 기준을
공개할 수 있습니다. 이 두 경로는 메모를 위한 별도의 모델 턴을 추가하지 않습니다.

`debate-progress` 및 단계별 진행 채널은 기존 형식을 유지합니다. 브라우저는
`useFlueAgent().messages`의 `data-*` 파트에서 아래 공개 스냅샷도 읽습니다.

| 파트 이름                              | 공개하는 데이터                        |
| -------------------------------------- | -------------------------------------- |
| `debate-plan`                          | 루트가 수락한 주제·입장·검색어         |
| `debate-evidence`                      | 수락된 검색 결과와 안정적인 `sourceId` |
| `debate-finding-A`, `debate-finding-B` | 각 대변인이 검증을 마친 논거 묶음      |
| `debate-result`                        | 루트 검증을 거친 최종 결과 또는 실패   |

모든 봉투는 `version: 1`, `runId`, `kind`와 해당 payload를 가집니다.
writer는 루트가 소유하며 자식의 콜백은 `step.do` 밖에서 결과를 발행합니다.
각 역할은 독립된 파트에 기록하므로 A/B가 서로의 스냅샷을 덮어쓰지 않습니다.
부분 논거는 판정 전에 공개되지만, 완료 판정의 기준은 루트의 `status: complete`
결과와 해당 `submissionId`의 완료 settlement입니다.

화면 상태는 대화별 Zustand vanilla store에 둡니다. Flue가 원본 스트림을 소유하고,
스토어는 현재 대화의 화면 투영·입력·출처 선택만 관리합니다. 이전 대화의 늦은
스냅샷은 거부하며 SSR 요청 사이에 모듈 전역 상태를 공유하지 않습니다.

검색 근거를 수락할 때 같은 URL은 같은 `sourceId`를 받습니다. 논거의 `sourceIds`는
해당 근거에 존재하는 ID만 허용합니다. `[n]` 번호는 자료의 수락 순서로 결정되며
대변인 도착 순서와 무관합니다. 예전 기록에서 인용 필드가 없으면 인용을 추측하지
않습니다. ID 검증은 출처 연결의 무결성만 보장하며 사실성 검증을 의미하지 않습니다.

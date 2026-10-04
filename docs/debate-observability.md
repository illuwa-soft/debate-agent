# 토론 진행 상황과 오류 추적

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

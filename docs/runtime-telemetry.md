# 범용 Flue 런타임 로그

`workers/agents/telemetry.ts`는 토론 모듈에 의존하지 않는 Flue 로그 등록 API를 제공한다.
이 파일을 import하는 것만으로 구독이 등록되지는 않는다.

```ts
import { registerRuntimeTelemetry } from './agents/telemetry.ts'

// app.ts 등 시작 모듈에서 한 번 등록한다. 에이전트 렌더 함수 안에 넣지 않는다.
const unsubscribe = registerRuntimeTelemetry({
  logLabel: 'agent.runtime',
  agents: ['Debate'],
  eventTypes: ['tool', 'task', 'turn', 'submission_settled'],
})

// 필요 시 구독 해제
unsubscribe()
```

## 옵션

| 옵션         | 의미                                                    | 기본값                           |
| ------------ | ------------------------------------------------------- | -------------------------------- |
| `logLabel`   | 출력 JSON의 `event` 값. 실제 이벤트 종류 필터가 아니다. | `agent.runtime`                  |
| `agents`     | Flue 이벤트의 `agentName` 기준 필터                     | 생략하면 전체, `[]`이면 없음     |
| `eventTypes` | 기록할 실제 Flue 이벤트 종류                            | 지원되는 7종 전체, `[]`이면 없음 |
| `logger`     | JSON 문자열을 받는 `info()` / `error()` 출력 대상       | `console`                        |

지원 이벤트: `tool_start`, `tool`, `task_start`, `task`, `turn_start`, `turn`, `submission_settled`.
`agents`는 루트 에이전트 이름 필터이며, task 이벤트의 위임 대상 이름인 `agent`와 구분한다.
프롬프트·추론·전체 도구 인자와 결과는 로그에 포함하지 않는다.

```json
{
  "event": "agent.runtime",
  "type": "tool",
  "agentName": "Debate",
  "tool": "begin_debate",
  "durationMs": 12,
  "isError": false
}
```

`event`는 `logLabel`에서 지정한 애플리케이션 로그 분류, `type`은 Flue의 실제 이벤트 종류다.

## 출력 대상 교체

```ts
registerRuntimeTelemetry({
  logLabel: 'billing.runtime',
  agents: ['Billing'],
  logger: {
    info: (line) => myLogger.info(JSON.parse(line)),
    error: (line) => myLogger.error(JSON.parse(line)),
  },
})
```

`createRuntimeTelemetryObserver(options)`는 같은 필터·정제·출력 처리를 하는 콜백만 생성한다.
기존 `observe()` 구독에 결합하거나 테스트에서 사용할 수 있다.
`summarizeRuntimeEvent(event, logLabel)`은 출력 부작용 없이 허용된 필드만 추출한다.
오류 정제는 공통 유틸리티인 `workers/observability/sanitizeError.ts`를 사용한다.

## 현재 앱 연결

`workers/agents/delegation.ts`가 모듈 수준에서 다음 설정으로 명시적으로 등록한다.

```ts
registerRuntimeTelemetry({ logLabel: 'debate.runtime', agents: ['Debate'] })
```

이는 기존 토론 로그 이름과 대상 범위를 유지하기 위한 앱 설정이다. 범용 모듈의 기본값은 아니다.
앱 전체를 공통 등록으로 바꾸려면 이 등록을 옮기거나 제거해 겹치는 구독의 중복 출력을 방지한다.
등록 호출마다 독립된 구독이 생기며, 해제 함수는 해당 구독만 제거한다.
구독은 프로세스/Cloudflare isolate별 live-only이며, 과거 이벤트 재생이나 FE 전송을 담당하지 않는다.

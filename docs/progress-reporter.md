# 범용 Progress Reporter

`workers/agents/ProgressReporter.ts`는 필수 `ProgressAdapter` 규약을 정의하고
계산·오류 변환·상태 해석·이벤트 검증·발행의 공통 순서를 담당한다.
업무별 결과 해석과 오류 변환은 어댑터에 위임한다. 상태 저장, 에이전트 실행과 재시도는 담당하지 않는다.
import하거나 보고기를 생성하는 것만으로 로그나 이벤트가 발행되지 않는다.

## 기본 사용

```ts
import * as v from 'valibot'
import {
  createProgressReporter,
  ProgressEventSchema,
  type ProgressAdapter,
} from '../workers/agents/ProgressReporter.ts'

const DeploymentEventSchema = v.object({
  ...ProgressEventSchema.entries,
  stage: v.picklist(['build', 'upload']),
  actor: v.literal('deployer'),
  artifactId: v.string(),
})

const deploymentProgressAdapter = {
  eventSchema: DeploymentEventSchema,
  resolveProgress: (meta) => meta,
  toFailure(error): never {
    // 이 업무는 예외를 실패 값으로 바꾸지 않고 호출자에게 전파한다.
    throw error
  },
} satisfies ProgressAdapter<typeof DeploymentEventSchema, never>

const reporter = createProgressReporter({
  adapter: deploymentProgressAdapter,
  logLabel: 'deployment.progress',
  publish: (event) => writeProgress({ version: 1, events: [event] }),
  // logger: {info: line => appLogger.info(line), error: line => appLogger.error(line)},
})
```

`writeProgress`는 루트 에이전트가 `useDataWriter()`로 만든 함수 또는 다른 전송 함수다.
기본 JSON 로그 대상은 `console`이며, `ctx.log`에도 같은 레벨로 이벤트를 기록한다.
`logLabel`은 로그 JSON의 `event` 값이다. FE 데이터 이름은 writer와 reader에서 별도로 설정한다.

## 강제되는 어댑터 규약

`ProgressAdapter<Schema, Failure>`는 세 항목을 필수로 요구한다.

| 항목                            | 계약                                                  |
| ------------------------------- | ----------------------------------------------------- |
| `eventSchema`                   | 해당 업무의 이벤트 스키마                             |
| `resolveProgress(meta, output)` | 결과를 스키마에 맞는 진행 필드로 해석                 |
| `toFailure(error, ctx, meta)`   | 업무 오류를 선언한 Failure 타입으로 변환하거나 재발생 |

`createProgressReporter()`는 `adapter` 없이 생성할 수 없다. 스키마만 직접 주입하는 API는 제거됐다.
TypeScript의 `satisfies`/인터페이스 검사에 더해, JavaScript 호출자도 필수 항목이 없으면 생성 시점에 오류가 난다.
어댑터가 반환한 진행 필드 역시 reporter가 실제 스키마로 검증한다.

## 체크포인트 안과 밖

도구의 `run(ctx)`에서 다음처럼 사용한다.

```ts
const record = await ctx.step.do('validated-artifact', () =>
  reporter.recordResult(
    ctx,
    {
      runId,
      stage: 'upload',
      actor: 'deployer',
      status: 'completed',
      runStatus: 'published',
      tool: 'validate_artifact',
      artifactId,
    },
    async () => {
      const artifact = await loadArtifact(ctx.data, { signal: ctx.signal })
      return validateArtifact(artifact)
    },
  ),
)

return reporter.publishResult(ctx, record)
```

- `recordResult()`는 동기 값, Promise, PromiseLike를 반환하는 콜백을 받고 완료까지 기다린다.
  실패 시 `adapter.toFailure()`로 변환하며,
  `adapter.resolveProgress()`로 진행 상태를 구한 뒤 이벤트를 검증한다.
  `Promise<{output, event}>`를 반환하며 저장·로그·전송을 하지 않는다.
  동기 콜백을 넘겨도 직접 호출할 때는 `await reporter.recordResult(...)`가 필요하다.
  `step.do()`에 반환하는 Promise는 Flue가 기다리므로 위처럼 반환해도 된다.
- `durationMs`는 비동기 콜백의 대기 시간을 포함한다. 진행 상태 해석은 완료된 값으로 수행하며
  Promise 자체가 체크포인트의 `output`에 들어가지 않는다.
- `publishResult()`는 취소를 확인하고 저장된 이벤트를 재검증한 뒤 로그와 `publish`로 전달한다.
  모델에 전달할 반환값은 `{output: record.output}`이며 업무 결과를 수정하지 않는다.
- `reportProgress(ctx, event)`로 결과 반환 없이 이벤트만 발행할 수도 있다.
- 공통 보고기는 `needs_evidence` 같은 업무 상태를 직접 해석하지 않는다.
  취소·시간 초과와 어댑터 자체의 오류·이벤트 스키마 오류·로그/발행 오류는 업무 오류 변환기로 넘기지 않고 전파한다.
- 콜백 전과 완료 후, 진행 상태 해석 전에 취소 여부를 확인한다. 실행 중 취소됐다면 뒤늦은 결과를 발행하지 않는다.
  네트워크/장시간 작업은 `ctx.signal`을 전달해야 실제 작업도 중단된다.
  취소 신호를 무시하는 콜백의 Promise를 보고기가 강제로 끝내지는 않는다. Flue의 도구 취소 처리는 별도로 적용된다.
- 비동기 지원 대상은 업무 계산 콜백이다. 어댑터의 상태 해석·오류 변환과 `publish`/`logger`는 기존 동기 계약을 유지한다.
- 체크포인트 안의 `output`은 Flue가 저장할 수 있는 JSON 값이어야 한다.
- 복구 시 발행이 반복될 수 있다. eventId와 시각은 체크포인트 값을 재사용하고 FE는 eventId로 중복 제거한다.

## FE 파서

```ts
import { createProgressReader } from '../workers/agents/client.ts'

const readDeploymentProgress = createProgressReader({
  dataPartName: 'deployment-progress',
  eventSchema: DeploymentEventSchema,
})

const events = readDeploymentProgress(part) // 검증 성공 시 이벤트 배열, 그 외 undefined
```

원시 `{type: 'data-part', name, data}`와 복원된 `{type: 'data-<name>', data}`를 모두 읽는다.
정확한 데이터 이름과 `<name>-<stage>-<actor>` 하위 이름을 지원한다.
`createProgressSchema(eventSchema)`로 writer에 사용할 `{version: 1, events: [...]}` 봉투 스키마도 만들 수 있다.

## 토론 연결

- `contracts.ts`: `DebateEventSchema`, `DebateProgressSchema`와 토론 제약.
- `debateProgress.ts`: 규약을 만족하는 `debateProgressAdapter` 하나를 구현 진입점으로 export한다.
  오류 분류·상태 해석 함수는 내부 구현이며, 별도 `recordResult()`나 reporter 생성 래퍼를 export하지 않는다.
- `delegation.ts`: 기존 `debate-progress`와 단계별 `useDataWriter` 연결.
- `Orchestrator.ts` / `Researcher.ts`: `createProgressReporter({adapter: debateProgressAdapter, logLabel: 'debate.progress', publish})`
  하나를 생성하고 `reporter.recordResult()` / `reporter.publishResult()`로 통일해서 호출한다.

기존 `readDebateProgress` 고정 파서 대신 다음 설정으로 같은 데이터를 읽는다.

```ts
const readDebateProgress = createProgressReader({
  dataPartName: 'debate-progress',
  eventSchema: DebateEventSchema,
})
```

기존 토론 로그 이름·FE 데이터 이름·이벤트 필드는 유지된다. 이벤트 ID는 생성 당시의 최종 단계·담당자·상태로
구성되며, 이전 체크포인트에서 복원한 이벤트 ID는 변경하지 않는다.

## 규약 검증

`tests/progress-adapter.types.ts`는 누락된 어댑터 메서드, 잘못된 실패 반환 타입,
잘못된 이벤트 필드, 어댑터 없는 생성을 컴파일 오류로 확인한다. `pnpm typecheck`에 포함된다.
런타임 테스트는 JavaScript 호출의 필수 항목 검사, 처리 순서, 오류·취소 전파도 확인한다.

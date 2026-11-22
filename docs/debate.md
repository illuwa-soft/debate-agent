# 두 상담사의 고민상담 — Flue native durability

제품은 서로 다른 우선순위와 접근법을 가진 두 AI 상담사의 조언을 제공합니다.
양쪽이 모두 사용자의 편이며, 공감 → 세 가지 구체적인 조언 → 부담 없는 다음 한 걸음으로
이야기를 구성합니다. 기본 검색 정책은 `skip`이고 자료 요청·사실 확인이 필요할 때 `request`를 선택합니다.

실행 계약의 `winner`는 지금 먼저 생각해볼 조언 방향을 식별합니다. 화면에서는 승자나
패자를 표시하지 않고, 해당 제안과 다른 관점에서 기억할 점을 함께 보여줍니다.
`winningStance`, `decisivePoint`, `opposingPoint` 등의 기존 필드는 전달 계약으로 유지됩니다.

`workers/agents/debate.ts`의 `Debate()`가 `useDebate()`로 메인 도구와 오케스트레이터를 등록한다.
자체 Workflow 클래스나 재시도 엔진은 없다. 복구 책임은 다음처럼 나눈다.

| 작업                           | 복구 담당                                   |
| ------------------------------ | ------------------------------------------- |
| 메인 요청 및 모델 호출         | Flue submission/turn 복구                   |
| 오케스트레이터와 대변인 위임   | Flue `task`의 자식 대화 복구                |
| 도구의 검증 결과·입력 패킷     | `defineTool({durable: true})` + `step.do()` |
| 메인의 현재 위임과 수락한 결과 | `usePersistentState('debate-v3')`           |
| FE 진행 상황                   | `useDataWriter()`의 durable data parts      |

## 실행 순서

1. `begin_debate({topic, search: "request" | "skip"})`가 계획 task 패킷을 반환한다.
   `{mode: "plan", runId, topic, search}` 전체를 `debate_orchestrator`에 전달한다.
2. 오케스트레이터는 직접 계획을 작성하고 `submit_debate_plan({plan, queries})`으로 검증한다.
   검색 필요 시 `needs_evidence`, 생략 시 `ready`를 반환한다.
3. 메인은 `validate_debate_result({runId, result})`로 계획 결과를 검증·저장한다.
4. 검색 필요 시 메인이 `web_search`(Brave Search API)로 검색하고 `provide_debate_evidence({runId, evidence})`에 제출한다.
   각 요청 검색어에 `found`, `empty`, `error`, `not_allowed` 결과를 정확히 하나씩 보존한다.
5. 메인은 `{mode: "debate", runId, plan, evidence}` 전체를 새 오케스트레이터 task에 전달한다.
6. 오케스트레이터는 A/B 대변인을 같은 배치에서 호출한다. 각 대변인은 자기 입장과 공유 근거만 받는다.
7. 대변인은 자료를 받은 뒤 `report_research_progress({focus, sourceIds})`로 공개할 검토 범위를
   한 번 짧게 보고하고 논거를 작성한다. `submit_debate_finding`이 세 논거와 입장 일치를 검증하고
   `{status: "finding", runId, side, finding}`을 체크포인트한다.
8. 오케스트레이터는 두 task 패킷을 `prepare_debate_judgment`로 검증한다.
   직접 판정한 뒤 같은 패킷과 판정을 `submit_debate_verdict`에 제출한다.
9. 메인은 최종 반환값을 검증한다. 실행 ID·위임한 계획·근거·논거 개수·입장·인용이 일치해야 한다.

자식이 부모의 업무 상태를 직접 변경하지 않는다. 필요한 입력은 task 프롬프트에 명시적으로 전달하고,
업무 결과는 task 반환값으로 전달한다. 별도로 루트가 제공한 writer 콜백을 통해
검증된 A/B 논거를 브라우저에 즉시 공개한다. 자식의 완료된 transcript와 durable step은 Flue가 복구한다.
논거의 사실성, 모델이 task 결과를 충실히 전달하는지, 병렬 위임 선택은 모델 품질에 의존한다.

## 도구 체크포인트의 경계

각 도구는 다음 구조를 사용한다.

```ts
const record = await ctx.step.do('validated-result', () => {
  // 검증·패킷 구성: JSON으로 직렬화 가능한 {output, event} 반환
})

// 체크포인트 밖: 중단으로 tool batch가 롤백되면 복구 시 다시 적용해야 한다.
saveRootState(record.output) // 메인 도구에서만 수행
publishProgress(record.event)
return { output: record.output }
```

- `step.do()` 안에서는 부모 상태나 FE writer를 변경하지 않는다.
- 같은 도구 호출의 복구에서는 기록된 계산 결과·시각·이벤트 ID를 재사용한다.
- 상태 갱신은 tool batch와 함께 커밋된다. 체크포인트만 남고 batch가 중단돼도 재실행이 상태 갱신을 다시 적용한다.
- 로그와 데이터 이벤트는 재발행될 수 있다. FE는 `eventId`로 중복 제거한다.
- 도구 안에서 `harness.prompt()`를 호출하지 않아 기존의 자기 도구 재귀 호출 경로가 없다.
- Flue 단계 보장은 exactly-once-recorded / at-least-once-executed다. 현재 체크포인트 내부 작업은 검증·패킷 생성뿐이다.
- **웹 검색 실행 자체는 이 체크포인트 밖**이다. 현재 체크포인트는 검색 후 제출한 근거 패킷을 보존한다.
  중단된 검색 호출의 처리에는 Flue의 일반 도구 복구 규칙이 적용된다.
- `durable: true`는 임의의 예외를 자동 재시도하는 설정이 아니다. 입력/모델 실패는 오류 결과로 전달한다.

메인이 미완료 상태로 응답을 끝내면 종료 훅의 Flue 체크포인트에서 `INCOMPLETE`를 기록한다.
강제 취소/프로세스 종료에는 submission settlement를 함께 확인한다. 실행 시간 제한은 Flue submission 설정을 따른다.

## 관측·검증

- `ProgressReporter.ts`와 `client.ts`는 스키마·이름을 설정하는 공통 모듈이다.
  `ProgressReporter.ts`의 필수 `ProgressAdapter` 인터페이스를 `debateProgress.ts`의
  `debateProgressAdapter`가 구현한다. 호출자는 reporter의 `recordResult()`와 `publishResult()`만 사용한다.
  토론 진행 스키마는 `contracts.ts`에 두며, 로그 이름과 발행 대상은 호출부에서 설정한다.
  사용법은 [범용 진행 보고기](./progress-reporter.md)를 참고한다.
- FE: 전체 최신 이벤트 `data-debate-progress`와 단계·담당자별 `data-debate-progress-<stage>-<actor>`.
- 서버: `debate.progress`, `debate.runtime`. 자세한 FE 연결은 [관측 문서](./debate-observability.md).
- `pnpm test`: 계약·리플레이·실제 Flue 중첩 task 통합 테스트.
- `tests/debate-recovery.test.mjs`: 실제 SQLite에 체크포인트가 저장된 직후 자식 Node 프로세스를 SIGKILL하고
  재시작해 루트 도구와 중첩 자식 도구의 네이티브 복구를 검사한다. Node lease 만료 때문에 약 1분 소요된다.
- `pnpm typecheck`, `pnpm build`: 타입·Worker 번들 검증.

진행 중인 구버전 `{runId}` task는 새 계약과 다르다. 변경 후 새 요청부터 사용한다.
새 버전은 `debate-v3` 상태를 사용하며 이전 대화 기록은 유지된다.

## 논거별 웹 인용

`provide_debate_evidence`가 수락한 출처에는 재실행해도 같은 `sourceId`를 부여한다.
대변인은 각 논거의 `sourceIds`에 실제로 사용한 제공 출처만 넣고, 외부 근거가 없는
추론에는 빈 배열을 사용한다. child 제출·오케스트레이터·루트 검증 모두 존재하지 않는
출처 참조를 거부한다. 이전 기록의 누락된 `sourceIds`는 인용 없는 논거로 읽는다.

프런트엔드는 수락된 자료 순서에 따라 `[1]` 번호를 부여하며, 번호를 누르면 제목·주소·
검색어·발췌문과 원문 링크가 있는 출처 패널을 연다. 인용 번호는 대변인 도착 순서와
무관하며, 출처 ID 검증은 사실성이나 해석의 정확성을 보증하지 않는다.

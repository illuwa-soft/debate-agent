# Flue 2.2.2 복구 패치

관련 이슈: [#39](https://github.com/illuwa-soft/debate-agent/issues/39)

`pnpm-workspace.yaml`의 `patchedDependencies`가 설치 시
`@flue/runtime@2.2.2`에 이 패치를 적용한다.

## 원인

`begin_debate`는 `step.do` 밖에서 상태를 다시 저장한다. 그러나 Flue의
`repairTrailingPartialToolBatch`는 일반 `turn_end` 경로와 달리 다음 두
작업을 빠뜨린다.

- 복구한 도구 결과 배치와 `usePersistentState` 쓰기를 함께 커밋하기
- 복구 후 첫 모델 호출 전에 다시 렌더링하여 도구의 상태 스냅샷 갱신하기

따라서 복구 직후 `inspect_saved_run`은 오래된 `null`을 읽는다. 렌더링만
고쳐도 배치 복구 직후 다시 프로세스가 종료되면 미커밋 상태가 사라진다.
이는 외부 모델·인증·네트워크 문제가 아니라 로컬 런타임 코드 문제다.

## 수정과 검증

복구 경로에서만 상태 쓰기를 전달하여 `tool_results_committed`와 원자적으로
저장하고, 컨텍스트 복원 후 기존 `prepareRerenderTurn`을 호출한다.
같은 배치 저장 함수를 사용하는 중단 정리 경로에는 상태 쓰기를 추가하지 않는다.

`tests/debate-recovery.test.mjs`는 실제 SQLite와 별도 프로세스로 다음을 검사한다.

1. 루트 체크포인트 커밋 후 SIGKILL: 재계산 없이 다음 도구가 복구 상태를 읽는다.
2. 위 복구 배치 커밋 직후 다시 SIGKILL: 세 번째 프로세스도 상태를 읽고,
   이미 커밋된 도구는 다시 재생하지 않는다.
3. 중첩 도구 체크포인트 커밋 후 SIGKILL: 루트 상태 의존 없이 결과·진행 데이터를 복구한다.

원본 패키지에서 1번 실패를 재현했고, 재렌더링만 적용한 대조 실험에서 2번이
실패하여 상태 커밋 누락도 확인했다. 기존 검증 조건을 완화하지 않는다.

의존성을 올릴 때 위 세 검사를 패치 없이 통과하는지 확인한 뒤 패치 파일과
`patchedDependencies` 항목을 함께 제거하고 lockfile을 갱신한다.

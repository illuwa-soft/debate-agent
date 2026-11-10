# 익명 사용자와 Gateway 메타데이터

## 외부 계약

상담 접수 한도는 앱의 Durable Object에서, 모델 라우팅·사용량 관측은 Gateway에서 관리한다. 앱은 아래 두 키를 서버에서 생성해
`AI.run()`의 `gateway.metadata`로 전달한다. HTTP Gateway의 `cf-aig-metadata`와 같은 용도다.

| 키             | 의미                                         | 규칙 참조               |
| -------------- | -------------------------------------------- | ----------------------- |
| `anonymous_id` | 서버가 발급한 브라우저별 UUID                | `metadata.anonymous_id` |
| `network_id`   | 정규화한 IP의 HMAC-SHA256, 소문자 64자리 hex | `metadata.network_id`   |

두 값은 독립적이다. 같은 IP의 다른 브라우저는 다른 `anonymous_id`와 같은 `network_id`를 갖는다.
쿠키를 지워도 동일 IP의 `network_id`는 바뀌지 않는다. 실제 사람의 신원을 보증하지 않는다.

## 시크릿과 쿠키

`VISITOR_ID_SECRET`에는 최소 32자의 충분히 무작위인 값을 설정한다.
로컬과 배포는 각각 안전한 값을 사용하며 모든 운영 인스턴스는 같은 운영 값을 사용한다.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

출력값은 `.env`의 `VISITOR_ID_SECRET`에 넣고 커밋하지 않는다. 배포 시 기존 시크릿 업로드 절차를 사용한다.
시크릿이 누락되거나 너무 짧으면 보호된 요청은 503으로 실패한다. 임의의 기본값은 사용하지 않는다.

운영 쿠키는 `__Host-debate-anon`이며 `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`를 사용한다.
`Domain`은 지정하지 않는다. 쿠키와 서명된 본문의 수명은 30일이며 요청마다 만료를 연장하지 않는다.
쿠키 서명용 키와 네트워크 해시 입력은 용도별로 분리한다. 시크릿 교체는 기존 쿠키와 네트워크 ID를 무효화한다.
HTML과 보호된 API 응답은 `private, no-store`로 공유 캐시 재사용을 방지한다.

localhost 개발에서는 HTTP/Safari 호환을 위해 `debate-anon-dev` 쿠키를 사용한다.
네트워크 ID는 고정 루프백 IP에서 계산하며 로컬 요청의 임의 CF 헤더는 무시한다.
운영에서는 Cloudflare가 전달한 `CF-Connecting-IP`가 필수다. 원본 IP는 Gateway로 전달하거나 따로 저장하지 않는다.
IPv6 축약/대소문자와 IPv4-mapped IPv6를 정규화한다. IPv6 주소 교체나 VPN/네트워크 변경을 동일인으로 합치지는 않는다.

## Durable 실행 경계

1. React Router 서버 loader가 첫 HTML 응답에서 쿠키를 발급하고, Hono가 API 요청의 쿠키를 검증해 네트워크 ID를 만든다.
2. 모든 대화 경로를 내부적으로 `<anonymous_id>.<conversationId>`로 구분한다.
   다른 브라우저가 같은 대화 ID를 입력해도 같은 Durable Object에 접근하지 못한다.
3. POST 본문의 클라이언트 `initialData`는 제거하고 서버 메타데이터로 대체한다.
   `uid`가 지정된 기존 인스턴스 재개 요청에는 새 생성 데이터를 넣지 않는다.
4. Flue가 메타데이터를 대화의 `initialData`로 영속화한다. 모델 프롬프트나 도구 인자에는 넣지 않는다.
5. 루트 `Debate` 렌더가 생성 데이터를 검증하고 현재 DO의 SQL 저장소 객체를 키로 한 WeakMap에 복원한다.
6. 메인·하위 작업·복구 후 모델 호출은 Flue의 Cloudflare 컨텍스트에서 같은 저장소 키로 메타데이터를 조회한다.
   전역 `currentUser` 변수나 HTTP 요청의 일시적인 컨텍스트에 의존하지 않는다.

`network_id`는 해당 대화를 처음 생성한 접속 기준으로 고정된다.
기존 대화 중 IP가 변경되어도 진행 중인 작업의 제한 키는 바뀌지 않으며, 새 대화는 새 IP를 반영한다.
서명/쿠키 전체는 Gateway에 보내지 않는다. 가명 식별자는 Flue 대화 기록과 Gateway 로그에 남으므로
해당 저장소의 보존·삭제 정책에 따른다. 30일 쿠키 만료가 대화 기록 삭제를 뜻하지는 않는다.

이 변경 전 대화는 브라우저 소유 범위와 생성 데이터가 없으므로 새 대화를 시작해야 한다.
기존 데이터를 삭제하거나 마이그레이션하지 않는다. 일반 Node CLI는 원래대로 AI 바인딩을 사용할 수 없다.

## 제한 규칙과 FE

`CONSULTATION_QUOTA`는 `anonymous_id`별 SQLite Durable Object다. 최근 3,600초의 새 상담을
최대 2건 접수한다. 고정된 정각 단위가 아닌 이동 시간 창이며, 여러 탭도 같은 원장에서 검사한다.
새 상담은 POST 접수 전에 예약한다. 같은 대화의 다른 고민은 409로 거절하고 새 대화를 요구한다.
`network_id`는 관측·별도 남용 방지용으로 유지하며 공유 IP의 상담 횟수를 합산하지 않는다.

- 내부 모델·도구·Gemini → GPT 폴백 호출, 조회·새로고침·스트림 재연결·복구는 추가 차감하지 않는다.
- 같은 고민의 재전송에는 서버가 고정한 Flue `idempotencyKey: consultation`과 최초 접수 본문을 사용한다.
  접속 IP·클라이언트 키·uid 변경으로 새로운 모델 실행을 만들지 않는다. 실패로 끝난 실행도 같은 키로 재실행하지 않는다.
- 입력 검증 실패는 예약하지 않는다. Flue의 명확한 4xx 접수 거절은 예약을 환불한다.
  202로 접수된 상담은 이후 실행이 실패하거나 중단되어도 1건이다.
- 응답 유실·전송 오류·5xx는 접수 여부가 불명확하므로 예약을 유지한다. 같은 대화·고민을 재전송해
  Flue의 기존 접수로 수렴시킨다. 미확정 예약도 1시간 한도에 포함하며, 만료 후 재시도에는 가용 한도를 다시 검사한다.
  새로고침이 자동으로 재제출을 뜻하지는 않는다. 현재 UI에서 새 상담을 시작하면 새 대화 ID를 사용한다.
- 세 번째 새 상담은 Flue 실행 전에 HTTP 429로 거절한다. 응답은
  `{ error: { code: 'consultation_limit', message, retryAt: '<ISO timestamp>' } }`와
  초 단위 `Retry-After`를 포함한다. FE는 이를 구조적으로 판별해 브라우저 현지 시각의 재이용 시간을
  `role="alert"`로 표시하고, 작성한 고민을 보존한다.

접수 원장의 최초 본문과 메타데이터는 중복 방지를 위해 DO에 영속화한다. 시간 창이 만료되어도
접수된 대화의 중복 방지 기록은 삭제하지 않는다. 상담 한 건의 기존 실행·턴 제한은 유지한다.

Gateway 429 응답의 상태·본문·`Retry-After`는 보존한다. 공급자 `model_cooldown`을
익명 사용자 한도 초과로 임의 변환하지 않는다. Flue의 비동기 실행 오류는 기존 오류 상태와
FE의 `DebateError`(`role="alert"`) 경로를 사용한다. POST의 202 접수가 이후 모델 성공을 의미하지는 않는다.

Gateway 가드레일의 입력 차단 `2016`과 응답 차단 `2017`은 공통 오류
`service_policy_blocked`로 변환한다. AI 바인딩의 예외와 JSON 오류 응답을 모두 처리하고,
HTTP 200의 JSON 오류 본문도 검사하며, 모델 SDK에는 재시도하지 않는 HTTP 403 오류로 전달한다.
문자열로 직렬화된 JSON 차단 코드와 `service_policy_blocked` 식별자도 인식한다. 정상 스트리밍 응답은 그대로 전달한다.
Flue 종료 오류·하위 작업 실패에도
정책 차단 안내가 유지되며 FE에는 **“서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.”**만
표시한다. 원본 오류·세부 차단 분류는 노출하지 않고, “잠시 후 다시 시도” 안내도 표시하지 않는다.
일반 403·공급자 429·정치 관련 입력 단어만으로 정책 차단을 추정하지 않는다.
Gateway의 실제 차단 규칙과 이미 접수된 상담의 횟수 집계 정책은 변경하지 않는다.
차단 코드 출처: [Cloudflare Guardrails 오류 처리](https://developers.cloudflare.com/ai-gateway/features/guardrails/set-up-guardrail/#error-handling-and-blocked-requests).

### 운영 전환 순서

1. `cloudflare.ts`의 추가 DO export, `CONSULTATION_QUOTA` 바인딩과 `v2` SQLite 마이그레이션을 포함해 앱을 배포한다.
2. 앱 접수 한도가 적용되었는지 확인한다.
3. `cf`로 Gateway `default / mix`의 최신 라우트를 다시 읽고, 기존 모델·폴백 변경을 보존하면서
   `anonymous-hourly-limit` 모델 요청 2회 노드만 제거한 새 버전을 배포한다.

앱 배포 전에는 Gateway 제한을 먼저 제거하지 않는다. 제거 전에는 로컬 개발도 같은 Gateway의
모델 요청 2회 제한에 걸릴 수 있다. 이 코드 변경만으로 Gateway의 운영 구성은 바뀌지 않는다.

### 운영 전환 기록 — 2026-11-09

- 앱: `talk.illuwa.click`, 최종 Worker 버전 `5df73067-b84d-4768-ae48-859d4d658507`.
- `CONSULTATION_QUOTA`와 `FLUE_DEBATE_AGENT` 바인딩을 포함해 배포했다.
  기존 운영 시크릿을 유지하기 위해 `wrangler deploy --config build/server/wrangler.json`을 사용했고,
  `.env`를 다시 업로드하지 않았다.
- 별도 테스트 브라우저 쿠키로 새 상담 `202 / 202`, 세 번째 `429`, 동일 제출의 같은
  `submissionId` 반환, 다른 메시지의 기존 대화 재사용 `409`를 확인했다. 접수 검증용 상담은 중단했다.
- Gateway `default / mix`의 최신 구성을 백업하고 `anonymous-hourly-limit`만 제거했다.
  Gemini `gemini-3.8-flash-high` → GPT `gpt-6.1-terra` 폴백은 변경하지 않았다.
  활성 라우트 버전은 `eb563685-7c61-4d0d-957d-5b4df627d66f`,
  배포 ID는 `772dfaf9-92a2-42be-ba89-bbe82deebabc`다.
- 전환 후 별도 테스트 상담이 스트리밍과 최종 `debate-result` 생성까지 완료되는 것을 확인했다.
- 일반 `Response` 전달 시 쿠키·캐시 제어 헤더가 누락되는 문제도 회귀 테스트로 재현해 수정했다.
  재배포 후 운영 API에서 익명 쿠키 발급·재사용과 `Cache-Control: private, no-store`를 확인했다.
  이 헤더 검증에는 모델을 호출하지 않았다.
- 최종 관련 테스트 28개와 타입·빌드·린트·포맷 검사는 통과했다.
  최초 전체 테스트는 76개 중 75개 통과했으며, 기존 `tests/debate-recovery.test.mjs:99`의
  루트 복구 테스트 실패는 이번 작업에서 수정하지 않았다.

## 검증

```bash
node --test tests/consultation-quota.test.mjs tests/consultation-worker.test.mjs tests/debate-store.test.mjs tests/visitor-identity.test.mjs tests/ai-binding.test.mjs tests/ai-binding-provider.test.mjs
pnpm typecheck
pnpm lint:check
pnpm build
```

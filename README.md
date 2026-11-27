# 고민 상담소

서로 다른 관점을 가진 두 AI 상담사가 사용자의 고민을 살펴보고 조언합니다.
진로·관계·일상의 선택에서 두 조언을 나란히 읽고, 지금 먼저 생각해볼 선택과
더 알아야 할 조건을 함께 정리합니다. 승패를 가리거나 선택을 강요하지 않습니다.

Flue + Hono + React Router로 구성한 Cloudflare Workers 앱입니다.
모델은 `workers/providers/illuwa.ts`에 등록된 `illuwa/dynamic/mix`를 사용합니다.
Workers의 `AI` 바인딩으로 AI Gateway `default`의 동적 라우트 `dynamic/mix`를 호출합니다.
개인적인 고민은 기본적으로 외부 검색 없이 살펴보고, 자료 요청이나 객관적인 사실
확인이 필요한 경우에 웹 검색을 사용합니다. 참고한 자료는 조언 옆 `[숫자]`에서 확인합니다.

## 로컬 실행

Node.js 22.19 이상과 pnpm을 사용합니다.

```bash
pnpm install
```

프로젝트 루트 `.env`에 웹 검색용 `BRAVE_API_KEY`(Brave Search API)와 익명 식별용 `VISITOR_ID_SECRET`(최소 32자의 무작위 값)을 설정합니다. 변수 이름은 `.env.example`을 참고하세요.
AI 호출용 API 키나 계정 ID는 필요하지 않습니다. Worker와 같은 계정의 AI Gateway
`default`에 `mix` 동적 라우트를 구성하고, 라우트가 사용할 BYOK 또는 통합 결제를 설정해야 합니다.
로컬 개발에서도 AI 바인딩 호출은 실제 Cloudflare 서비스에 전달되므로 로그인과 사용 요금에 주의하세요.
모델 호출(`workers/providers/aiBindingFetch.ts`)의 AI 바인딩·Gateway 인증과
웹 검색(`workers/agents/webSearch.ts`)의 인증은 별개입니다. 웹 검색은 `BRAVE_API_KEY`로
Brave API를 직접 호출하므로, 실제 상담 응답을 받았다는 사실만으로 검색 성공이 검증되지는 않습니다.

실제 검색 검증에 비밀 저장소를 사용한다면, 먼저 승인된 `BRAVE_API_KEY`의 정확한
folder/name selector를 확인하세요. `rbw` 환경에서는 `rbw list --help`와 설치된
`rbw-env` 소스를 확인하고 메타데이터만 조회해 해당 항목을 식별합니다.
조회 성공 후 항목 없음, 잠금·권한 등으로 조회 불가, 실제 요청의 HTTP 인증 실패를
구분해 기록하세요. `AI_GATEWAY_TOKEN` 확인이나 경로 미확인은 Brave 키 부재의 근거가 아닙니다.
승인된 항목 하나만 메모리에서 읽어 검증 프로세스의 `BRAVE_API_KEY`에 주입하고,
값을 로그·명령 인자·파일에 남기지 않습니다. `rbw-env show`는 값을 stdout에 출력하고
폴더 모드는 전체 키를 주입하므로 단일 키 검증에 그대로 사용하지 않습니다.
selector는 환경별 승인 정보이며, 경로가 미확정이면 담당자에게 확인합니다.

익명 브라우저별로 최근 1시간에 새 상담 2건을 접수하며, 상담 내부의 모델·도구·폴백 호출은
추가 차감하지 않습니다. 한도 초과 시 접수 단계에서 429와 재이용 가능 시각을 안내합니다.
키는 서버에서만 사용됩니다. Cloudflare 개발 서버는 `.dev.vars`가 있으면 `.env` 대신 그 파일을 사용합니다.

```bash
pnpm dev
```

`http://localhost:5173`에서 메시지를 보내면 응답이 스트리밍됩니다.
화면을 새로 열거나 새로고침하면 새 대화 ID를 사용합니다.

## HTTP API

토론 구현은 `illuwa-agent`에서 이전했습니다. 메인은 `workers/agents/debate.ts`,
하위 토론 오케스트레이터와 대변인은 각각 `workers/agents/Orchestrator.ts`,
`workers/agents/Researcher.ts`입니다. 검증 스키마와 보고 모듈도 `workers/agents`에 있습니다.
웹 검색은 메인이 수행하며 자식은 제공된 근거로 토론합니다.

- [토론 실행과 Flue 내구성](docs/debate.md)
- [FE 진행 데이터와 오류 추적](docs/debate-observability.md)
- [범용 진행 보고기](docs/progress-reporter.md)
- [런타임 로그](docs/runtime-telemetry.md)
- [익명 사용자 식별과 Gateway 메타데이터](docs/anonymous-identity.md)

```bash
pnpm test
```

테스트는 외부 모델 대신 스크립트 제공자를 사용합니다. 프로세스 강제 종료 복구 검사로 약 1분이 추가됩니다.

`workers/app.ts`의 Hono 앱이 `/agents/debate`에 Flue 라우터를 마운트하고,
나머지 화면 요청을 React Router에 전달합니다.
같은 ID를 사용하면 같은 대화를 이어갑니다.

```bash
curl -X POST http://localhost:5173/agents/debate/debate-1 \
  -H 'Content-Type: application/json' \
  -d '{"kind":"user","body":"안녕! 짧게 인사해 줘."}'

curl 'http://localhost:5173/agents/debate/debate-1?view=history'
```

POST는 메시지 접수 시 `202`를 반환합니다. 모델 응답은 비동기로 생성되므로,
완료된 응답은 잠시 후 history에서 확인할 수 있습니다.

AI 제공자는 Workers의 `AI` 바인딩이 필요하므로 일반 Node.js의 `flue run` 대신
`pnpm dev`의 HTTP API를 사용합니다. HTTP 대화는 Cloudflare Durable Object에 저장됩니다.

## 검사와 배포

ESLint는 TypeScript·React Hooks 규칙을 검사하고, Prettier는 포맷을 담당합니다.
TypeScript 코드에는 위키의 코드 스타일 규칙도 적용합니다: `interface` 대신
`type` 사용, 삼항연산자·`switch`·`else`·IIFE 금지, 중첩 깊이 최대 2단계,
`return`·`if`·함수 선언 주변 빈줄, 변수 이름 가림 금지입니다.
포맷 기준은 세미콜론 생략, 작은따옴표, 공백 2칸, LF입니다.
VSCode에서는 권장 확장을 설치하면 저장 시 같은 프로젝트 설정을 사용합니다.

```bash
pnpm lint:check
pnpm lint          # 자동 수정
pnpm format:check
pnpm format        # 포맷 적용
```

ESLint 캐시는 `node_modules/.cache/eslint`에 저장됩니다.
생성 파일과 빌드 산출물은 검사·포맷 대상에서 제외합니다.

```bash
pnpm typecheck
pnpm build
pnpm preview
```

`flue.config.ts`가 HTTP 앱 경로와 에이전트 탐색 경로를 지정합니다.
`flueWorkerConfig()`는 Worker 진입점과 Durable Object 바인딩을 생성하고,
`wrangler.jsonc`는 `FlueDebateAgent`와 상담 접수 한도용 `ConsultationQuota`의 SQLite 마이그레이션을 선언합니다.

일반 재배포는 빌드 후 코드만 배포합니다. 원격 시크릿을 업로드하지 않으므로
`.env`가 없는 작업 워크트리에서도 사용할 수 있습니다.

```bash
pnpm run deploy:code
```

새 Worker를 처음 배포할 때는 승인된 배포용 루트 `.env`에 `BRAVE_API_KEY`와
`VISITOR_ID_SECRET`을 준비한 뒤 코드와 시크릿을 함께 배포합니다.
`deploy:with-secrets`는 빌드 후 `wrangler deploy --secrets-file .env`를 실행하며,
이후 실행에서도 `.env`에 포함된 시크릿의 원격 값을 갱신합니다.
기존 `LLM_API_KEY`는 더 이상 사용하지 않으므로 `.env`에서 제거할 수 있습니다.
배포용 `.env`에는 업로드할 시크릿만 넣으세요.

```bash
pnpm run deploy:with-secrets
```

Worker가 생성된 뒤 시크릿 하나를 의도적으로 갱신하려면 다음 명령을 사용합니다.
`BRAVE_API_KEY` 대신 변경할 시크릿 이름을 지정합니다.
기존 `pnpm run upload:secret`은 `.env` 전체를 일괄 업로드하므로 코드 재배포에는 사용하지 않습니다.

```bash
pnpm exec wrangler secret put BRAVE_API_KEY
```

# Hello World Agent

Flue + Hono + React Router로 구성한 Cloudflare Workers용 Hello World 에이전트입니다.
모델은 `workers/providers/illuwa.ts`에 등록된 `illuwa/mix`를 사용합니다.

## 로컬 실행

Node.js 22.19 이상과 pnpm을 사용합니다.

```bash
pnpm install
```

프로젝트 루트 `.env`에 `LLM_API_KEY`를 설정합니다. 변수 이름은 `.env.example`을 참고하세요.
키는 서버에서만 사용됩니다. Cloudflare 개발 서버는 `.dev.vars`가 있으면 `.env` 대신 그 파일을 사용합니다.

```bash
pnpm dev
```

`http://localhost:5173`에서 메시지를 보내면 응답이 스트리밍됩니다.
화면을 새로 열거나 새로고침하면 새 대화 ID를 사용합니다.

## HTTP API

`workers/app.ts`의 Hono 앱이 `/agents/hello`에 Flue 라우터를 마운트하고,
나머지 화면 요청을 React Router에 전달합니다.
같은 ID를 사용하면 같은 대화를 이어갑니다.

```bash
curl -X POST http://localhost:5173/agents/hello/hello-1 \
  -H 'Content-Type: application/json' \
  -d '{"kind":"user","body":"안녕! 짧게 인사해 줘."}'

curl 'http://localhost:5173/agents/hello/hello-1?view=history'
```

POST는 메시지 접수 시 `202`를 반환합니다. 모델 응답은 비동기로 생성되므로,
완료된 응답은 잠시 후 history에서 확인할 수 있습니다.

CLI에서도 동일한 에이전트와 제공자를 실행할 수 있습니다.

```bash
pnpm exec flue run workers/agents/hello.ts --message "안녕! 짧게 인사해 줘."
```

CLI 대화는 로컬 SQLite에, HTTP 대화는 Cloudflare Durable Object에 저장됩니다.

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
`wrangler.jsonc`는 `FlueHelloAgent`의 SQLite 마이그레이션을 선언합니다.

배포 환경에는 API 키를 Worker secret으로 등록합니다.

```bash
pnpm exec wrangler secret put LLM_API_KEY
pnpm deploy
```

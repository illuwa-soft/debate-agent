# React Router 8 SSR + Cloudflare Workers i18n 방식 조사

- 티켓: https://github.com/illuwa-soft/debate-agent/issues/2
- 조사일: 2026-11-22
- 시작 커밋: `origin/main` = `aa1560df01b4b37592a14b9e388b6b4f6284396c`
- 성격: 사실 조사다. 방식은 여기서 정하지 않고 트레이드오프만 정리한다.

## 1. 현재 앱의 전제 (저장소 기준)

- `react-router` / `@react-router/dev` `^8.4.0`, `react-router.config.ts`에서 `ssr: true`. 공식 문서의 최신 버전 표기는 `latest (8.5.2)`이다.
- Workers 진입점은 `workers/app.ts`(Hono)다. `/agents/debate/*`를 처리한 뒤 나머지 요청은 `createRequestHandler(() => import('virtual:react-router/server-build'))`로 넘긴다.
- `app/entry.server.tsx`와 `app/entry.client.tsx`가 없어서 React Router 기본 entry를 쓴다.
- `wrangler.jsonc`: `compatibility_date: "2026-10-01"`, `compatibility_flags: ["nodejs_compat"]`.
- 라우트는 `index('routes/home.tsx')` 하나다. `app/root.tsx`에는 `<html lang="ko">`가 하드코딩되어 있다.
- UI 문구는 `app/features/debate/debate-copy.ts`(38줄)와 `debate-error-copy.ts`(29줄)에 있다. 모두 합쳐 수십 개 정도이고 복수형이나 변수 보간은 거의 없다. 평이한 문자열 위주다.

## 2. 요구사항별 공통 사실

### 2.1 로캘 접두사 라우트 (`/:lang`)
- React Router 라우트 설정에서는 `prefix(":lang", [...])`나 `route(":lang", ...)`로 접두사를 붙일 수 있다. Paraglide 공식 React Router 가이드는 `prefix(":locale?", [...])`처럼 선택 세그먼트를 쓴다.
  출처: https://paraglidejs.com/react-router
- Paraglide 가이드에 따르면 React Router 미들웨어는 재작성한 request를 `next()`에 넘길 수 없다. 그래서 로캘 접두사는 라우트 정의에 그대로 남겨야 한다. 이 제약은 다른 방식에도 똑같이 적용된다.
- `/`에서 Accept-Language를 보고 리다이렉트하는 일은 라이브러리마다 감지 유틸을 제공한다. remix-i18next는 `LanguageDetector`, Paraglide는 `preferredLanguage` 전략을 쓴다. 리다이렉트 응답은 어느 방식이든 앱 쪽(루트 loader, 미들웨어, Hono)에서 직접 만든다.

### 2.2 서버 렌더링 시 번역 주입
- React Router 8의 미들웨어는 Framework/Data 모드에서 문서화되어 있다. 실험 표시(🧪)는 없다. 라우트 모듈에서 `export const middleware: Route.MiddlewareFunction[]`로 내보내고, 요청 범위 값은 `createContext`와 `context.set/get`으로 다룬다.
  출처: https://reactrouter.com/how-to/middleware (8.5.2 문서)
- 공식 문서에서 v8의 future flag 요구 여부는 확인하지 못했다. Paraglide 가이드는 v7 기준이라 `future: { v8_middleware: true }`를 적고 있다. v8에서는 이 플래그가 필요 없을 가능성이 높지만 **미확인**이다.

### 2.3 하이드레이션 불일치 방지
- 핵심은 서버와 클라이언트가 **같은 로캘과 같은 메시지**로 첫 렌더를 하는 것이다. 로캘을 URL(`/:lang`)에서 정하면 양쪽이 같은 값을 얻는다. remix-i18next README는 클라이언트에서 `<html lang>`을 기준으로 삼으라고 안내하고, Paraglide 문서는 클라이언트 런타임이 하이드레이션 때 URL이나 쿠키에서 로캘을 읽는다고 설명한다.
  출처: remix-i18next 8.0.0 README, https://paraglidejs.com/server-side-rendering
- 날짜와 숫자 포맷은 서버 런타임의 시간대가 기본값으로 쓰인다(next-intl 문서). 서버와 브라우저의 시간대가 다르면 불일치가 생길 수 있으니 `timeZone`/`now`를 명시해 고정하는 방법이 안내되어 있다.
  출처: https://next-intl.dev/docs/usage/configuration
  다만 현재 앱 문구에는 날짜/숫자 포맷이 거의 없어 영향은 작을 것으로 본다(추정).

### 2.4 Workers 런타임 관련
- Workers의 `AsyncLocalStorage`는 `nodejs_compat`로 켠다. compatibility date가 `2026-08-04` 이후면 기본으로 켜진다. `enterWith()`/`disable()`은 지원하지 않는다.
  출처: https://developers.cloudflare.com/workers/runtime-apis/nodejs/asynclocalstorage/
  이 저장소는 이미 `nodejs_compat`를 켜 두었다.

## 3. 후보별 사실

버전과 크기는 2026-11-22에 npm 레지스트리(`npm view`)와 bundlephobia API로 조회했다. bundlephobia 수치는 패키지 전체를 번들했을 때의 min / min+gzip이며 트리셰이킹 효과는 반영하지 않는다.

### 3.1 remix-i18next (+ i18next + react-i18next)
- 버전: `remix-i18next@8.0.0`(2026-06-25). README에는 "v8 is for React Router v8"라고 되어 있다. peer는 `react-router ^8.0.0`, `i18next ^24 || ^25 || ^26`.
- **버전 충돌 주의**: 최신 `i18next@27.2.3`(27.0.0은 2026-11-07)는 remix-i18next 8.0.0의 peer 범위 밖이다. 최신 `react-i18next@18.0.3`은 peer로 `i18next >= 27.0.1`을 요구한다. 지금 조합하려면 `i18next@26.x`(최신 26.7.2)와 `react-i18next@17.x`(최신 17.1.13, peer `i18next >= 26.2.0`)에 고정해야 한다.
- 구조(소스 `src/index.ts` 확인): `createI18nextMiddleware`가 `[middleware, getLocale, getInstance]`를 돌려준다. 요청마다 `createInstance()`로 i18next 인스턴스를 만들어 RR `createContext`에 저장하므로 요청 간 상태가 격리된다. `AsyncLocalStorage`는 쓰지 않는다.
- URL 로캘: README Advanced 절의 `detection.findLocale({ request })`로 경로 첫 세그먼트를 읽는다. 값이 `supportedLanguages`에 없으면 `fallbackLanguage`로 떨어진다.
- 필요한 배선: 루트 `middleware` export, 루트 loader에서 locale 반환, **custom `entry.server.tsx`**(`I18nextProvider`로 감싸기), **custom `entry.client.tsx`**(클라이언트 i18next 초기화 후 `hydrateRoot`). 클라이언트 번역은 `i18next-fetch-backend`와 `/api/locales/:lng/:ns` 라우트로 받는 예시가 나온다. 이 앱은 지금 기본 entry를 쓰므로 두 파일을 새로 만들어야 한다.
- README 예시 중 일부는 `process.env.NODE_ENV`를 쓴다. 라이브러리 소스에는 Node 전용 API가 없다(grep 확인).
- 번들(min+gzip): `i18next` 15.9KB, `react-i18next` 10.5KB, `remix-i18next` 1.7KB(서버 위주). ICU를 쓰려면 `i18next-icu` 3.3KB와 `intl-messageformat` 10.0KB가 더 든다.
- 메시지 포맷: 기본은 i18next 자체 형식(`{{var}}`, 접미사 `_one`/`_other` 방식의 복수형)이다. ICU는 `i18next-icu` 플러그인(2.7.1, peer `intl-messageformat >=10.3.3 <13`)으로 쓴다.
- 타입 안전성: `declare module "i18next" { interface CustomTypeOptions { resources: ... } }`로 키 자동완성과 검사를 받는다(README). 번역 파일을 `satisfies typeof import(...en...)`로 구조를 맞추는 패턴도 README에 있다.
- 출처: https://github.com/sergiodxa/remix-i18next , https://unpkg.com/remix-i18next@8.0.0/README.md , 예제 https://github.com/sergiodxa/react-router-i18next-example

### 3.2 Lingui
- 버전: `@lingui/core`, `@lingui/react`, `@lingui/cli`, `@lingui/vite-plugin` 모두 `6.12.0`(2026-11-03). vite-plugin peer는 `vite ^6.3.0 || ^7 || ^8`.
- Vite 8(Rolldown)에서는 `lingui({ macroTransform: true })` 네이티브 변환을 권장한다. 이 경우 Babel/SWC 매크로 플러그인을 따로 둘 필요가 없다. 대안은 `@rolldown/plugin-babel` + `linguiTransformerBabelPreset()`, `@lingui/swc-plugin`이다. `@lingui/native-tools`는 prebuilt 바이너리만 있고 WASM fallback은 없다.
  출처: https://lingui.dev/ref/vite-plugin
- 카탈로그는 `import(\`./locales/${locale}.po\`)`로 로캘별 동적 import 한 뒤 `i18n.load()`와 `i18n.activate()`를 호출한다.
- 런타임 컴파일러: `@lingui/core@6.12.0`의 `dist/index.mjs`를 보면 `setMessagesCompiler(compileMessage)`가 `process.env.NODE_ENV !== "production"`일 때만 설정된다. 프로덕션에서는 미리 컴파일된 카탈로그(`lingui compile` 또는 vite-plugin)를 쓴다는 전제다. 따라서 런타임에 ICU 파서가 들어가지 않는다(소스로 확인).
- 번들(min+gzip): `@lingui/core` 2.5KB, `@lingui/react` 1.8KB.
- 메시지 포맷: ICU MessageFormat(plural, select, selectOrdinal, offset)을 지원한다. 출처: https://lingui.dev/guides/message-format
- 타입 안전성: 매크로(`` t`...` ``, `<Trans>`)가 소스 문장을 ID로 쓰는 구조라 "키 오타" 문제는 구조적으로 작다. `lingui compile --typescript`는 `.ts` 카탈로그를 만든다. `--strict`는 번역 누락이 있으면 실패한다. 메시지 파라미터의 타입 검사 수준은 문서에서 확인하지 못했다(**미확인**).
- React Router 연동: 커뮤니티 패키지 `lingui-react-router@1.1.2`가 있지만 peer가 `react-router ^7.9.3`, `@lingui/core ^5.5.0`이라 **RR8 / Lingui 6과는 맞지 않는다**. Lingui 공식 문서에서 React Router 전용 SSR 가이드는 찾지 못했다. 따라서 요청별 `setupI18n()` 인스턴스, 미들웨어, Provider 배선은 직접 해야 한다(추정).
- 워크플로: `lingui extract` → 번역(.po) → compile. AI 번역 산출물은 .po 또는 JSON(`?lingui`) 카탈로그에 채워 넣는 형태가 된다.

### 3.3 Paraglide JS (inlang)
- 버전: `@inlang/paraglide-js@3.2.2`(2026-11-10). peer는 `vite >=5.0.0`. 의존성에 `@inlang/sdk`, `urlpattern-polyfill` 등이 있다(빌드 도구 쪽).
- 컴파일러 방식이다. 메시지마다 타입이 붙은 ESM 함수가 생성되고(`m.key({ ... })`), 쓰지 않는 메시지는 번들러가 제거한다. Vite 플러그인의 `emitTsDeclarations`로 타입 선언을 만든다. 키와 파라미터의 오타는 컴파일 오류가 된다.
  출처: https://paraglidejs.com/
- **번들 주의**: 기본 출력은 사용된 메시지마다 *설정된 모든 로캘*의 문자열을 포함한다. 로캘별 빌드는 "experimental"로 표시되어 있다. 로캘이 5개라면 사용된 문구가 5벌씩 클라이언트에 실린다. 공식 페이지의 "40KB → ~2KB" 수치는 개인 사례이며 일반화할 수 없다고 문서가 스스로 밝힌다.
  출처: https://paraglidejs.com/compiling-messages#experimental-per-locale-builds , https://paraglidejs.com/benchmark
- SSR: `paraglideMiddleware(request, ...)`가 로캘 감지, URL delocalize, 요청 격리를 맡는다. 요청 격리는 `AsyncLocalStorage`로 한다. 문서는 Cloudflare Workers에서 "Node.js 호환이 있을 때" 기본 설정을 권장하며, 이 저장소는 `nodejs_compat`가 켜져 있다. React Router 가이드의 예시는 루트 `middleware`에서 `paraglideMiddleware(ctx.request, () => next())`를 호출하고, 라우트는 `prefix(":locale?", ...)`로 감싼다.
  출처: https://paraglidejs.com/server-side-rendering , https://paraglidejs.com/react-router
- React Router `meta` 함수는 클라이언트에서 별도 컨텍스트로 실행된다. 그래서 `meta` 안에서 loaderData로 `overwriteGetLocale`을 호출해야 한다고 가이드에 적혀 있다.
- 전략: `url`, `cookie`, `preferredLanguage`(서버에서는 Accept-Language를 읽고, 정확히 일치하는 로캘을 먼저 찾은 뒤 기본 언어 코드로 매칭), `baseLocale`, `localStorage`(브라우저 전용), `globalVariable`(서버에서는 요청 간 오염 위험). `urlPatterns`는 URLPattern 표준을 따른다.
  출처: https://paraglidejs.com/strategy
- 메시지 포맷: 기본은 inlang 메시지 포맷이고 variants로 복수형을 표현한다(`Intl.PluralRules`). ICU MessageFormat 1은 플러그인으로 지원한다(https://inlang.com/m/p7c8m1d2/plugin-inlang-icu-messageformat-1).
- 공식 React Router 가이드는 v7 표기(`v8_middleware` future flag)를 쓰고 버전 명시가 없다. RR8에서 그대로 동작하는지는 **미검증**이다.

### 3.4 use-intl (next-intl의 코어, 참고 후보)
- `use-intl@4.15.1`. Next.js 밖의 React에서는 `IntlProvider`(`locale`, `messages`)를 쓰고, 서버/비React 코드에서는 `use-intl/core`의 `createTranslator`를 쓴다. 전역 설정에 의존하지 않는다.
  출처: https://next-intl.dev/docs/environments/core-library
- ICU 스타일 메시지(`{name}`, plural/select, `{d, date, short}`)를 쓴다. 번들은 min+gzip 13.0KB(bundlephobia, 파서 포함).
- `timeZone`/`now`를 명시해 서버와 클라이언트 포맷을 일치시키는 설정이 있다. 타입 안전성은 `AppConfig` 모듈 보강으로 한다(문서 페이지에서 직접 확인하지 못함, **미확인**).

### 3.5 자체 구현
- 구성 예: `locales/{ko,en,ja,zh-Hant,zh-Hans}.ts` 사전을 두고 `ko`를 원본으로 삼는다. 다른 로캘은 `satisfies typeof ko`로 구조를 강제한다. 루트 라우트를 `prefix(':lang', ...)`로 감싸고, 루트 loader(또는 미들웨어)에서 `params.lang`을 검증한 뒤 해당 로캘 사전을 loaderData로 내려준다. 이후 React context로 공급한다.
- 하이드레이션: 사전이 loaderData로 직렬화되어 클라이언트에 그대로 전달된다. 따라서 별도의 클라이언트 초기화나 fetch backend 없이 서버와 같은 메시지로 하이드레이션된다(React Router loaderData 동작 기반 추론).
- 번들: 추가 의존성이 없다. 현재 로캘 사전 하나만 HTML payload에 실린다. 사전을 정적으로 import 하면 서버 번들에는 5개 로캘이 모두 들어간다.
- 복수형과 포맷은 플랫폼 `Intl.PluralRules`, `Intl.NumberFormat`, `Intl.DateTimeFormat`으로 처리한다. ICU 문법을 쓰려면 `intl-messageformat@12.2.0`(min+gzip 10.0KB)을 붙인다.
- 타입 안전성: TypeScript `satisfies`와 키 타입으로 확보한다. 번역 누락은 컴파일 오류가 된다.
- 단점: 추출 도구, 누락 리포트, 번역 워크플로 도구가 없다. 문구가 늘어나면 유지 비용이 커진다.

## 4. 비교 요약

| 기준 | remix-i18next | Lingui 6 | Paraglide 3 | use-intl 4 | 자체 구현 |
|---|---|---|---|---|---|
| RR8 공식 대응 | 예 (v8 = RR8) | 전용 통합 없음 (커뮤니티 패키지는 RR7) | 가이드는 v7 표기, RR8 미검증 | 프레임워크 무관, 배선 직접 | 해당 없음 |
| Workers 호환 | 요청별 인스턴스, ALS 불필요 | 순수 JS, 요청별 `setupI18n` 직접 | ALS 필요 (`nodejs_compat` 있음) | 순수 JS | 순수 JS |
| 클라이언트 런타임 (min+gzip) | ~26KB (+ICU 시 ~13KB) | ~4.3KB (사전 컴파일) | 런타임 작음, 단 메시지당 전 로캘 포함 | ~13KB | 0KB (+ICU 시 ~10KB) |
| 타입 안전성 | `CustomTypeOptions` 키 타입 | 소스 문장 ID, 파라미터 타입 미확인 | 키와 파라미터 컴파일 오류 | `AppConfig` (미확인) | `satisfies`로 키와 누락 검사 |
| ICU | 플러그인 (`i18next-icu`) | 기본 | 플러그인 (MF1) | 기본 | 선택 (`intl-messageformat`) |
| 추가 배선 | custom entry.server/client, locales 라우트 | Vite 플러그인, 추출/컴파일 단계, Provider | Vite 플러그인, inlang 프로젝트, 루트 미들웨어 | Provider와 loader | loader와 context |
| 위험 요소 | i18next 27 / react-i18next 18과 peer 충돌 → 26/17 고정 필요 | RR 통합 사례 부족 | 메시지당 5로캘 번들, experimental 로캘별 빌드 | 키 타입 설정 확인 필요 | 도구 부재 |

## 5. 트레이드오프 메모 (결정 아님)

- 문구 수가 적고(수십 개) 수동 언어 전환기가 없으며, 로캘을 URL로만 정한다. 이 조건에서는 "loaderData로 현재 로캘 사전 전달"만으로 SSR 주입과 하이드레이션 일치를 함께 해결할 수 있다. 라이브러리가 주는 가치는 주로 ICU 복수형, 추출과 누락 검사 도구, 생태계 쪽에 있다.
- 번역을 AI가 만든다면 단일 원본(ko)과 스키마 강제(`satisfies` 또는 `--strict`)로 누락을 기계적으로 잡는 장치가 중요하다. Lingui의 `--strict`, Paraglide의 타입 생성, 자체 구현의 `satisfies`가 이 역할을 한다.
- 로캘 5개를 한 번에 싣는 비용은 Paraglide 기본 출력에서 특히 두드러진다. remix-i18next는 fetch backend로, 자체 구현은 loaderData로 현재 로캘만 보낸다.

## 6. 미확인 / 후속 확인 필요

- RR8에서 `v8_middleware` future flag가 아직 필요한지(공식 문서에 명시 없음).
- Paraglide React Router 가이드가 RR8에서 그대로 동작하는지.
- Lingui의 메시지 파라미터 타입 검사 수준.
- remix-i18next가 i18next 27을 지원하는 버전을 낼지(2026-11-22 기준 8.0.0이 최신).
- bundlephobia 수치는 트리셰이킹 전 전체 번들 기준이다. 실제 앱 번들 영향은 빌드해서 측정해야 한다.

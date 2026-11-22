# Lingui 6이란 무엇인가 (debate-agent i18n 도구 판단용)

- 조사일: 2026-11-22
- 기준 버전: `@lingui/*` 6.12.0 (2026-11-03 배포)
- 선행 조사: `origin/research/i18n-rr8-approach:research/i18n-rr8-approach.md` 3.2절. 이 문서는 그 절을 보강하고, 그 절에 남은 Lingui 관련 미확인 항목을 정리한다.
- 출처 원칙: lingui.dev 문서, github.com/lingui/js-lingui 소스·CHANGELOG·PR, npm 레지스트리(`npm view`, `npm pack`으로 받은 배포 tarball)만 사용했다. 근거가 없는 항목은 **미확인**으로 표시했다.

## 0. 요약

- Lingui는 소스 코드에 원문을 그대로 쓰는 JS/React i18n 라이브러리다. 빌드 타임 매크로가 원문을 ICU MessageFormat 메시지로 바꾸고, CLI가 카탈로그(.po 기본)로 추출하며, 컴파일된 카탈로그만 런타임에 싣는다.
- v6(2026-04-22)은 ESM 전용 배포, Node 22.19 이상 요구, deprecated API 제거를 담은 정리 릴리스다. Vite 네이티브 매크로 변환(`macroTransform`)은 6.0이 아니라 **6.9.0**(2026-10-01)에 들어왔다.
- 프로덕션 런타임(`@lingui/core` + `@lingui/react`, react 제외)을 직접 번들해 보니 min+gzip 약 **4.4KB**였고, ICU 파서는 들어가지 않았다. 개발 빌드는 약 11.4KB였고 파서가 포함됐다.
- 메시지 파라미터의 타입 검사는 없다(`Values = Record<string, unknown>`). 6.2.0부터 **메시지 ID** 타입 검사(`Register.messageIds`)를 opt-in으로 쓸 수 있다. 다만 매크로를 쓰면 값이 소스 표현식에서 생성되므로 파라미터 불일치가 구조적으로 생기기 어렵다.
- React Router 공식 통합은 없다. `lingui-react-router@1.1.2`는 RR7 / Lingui 5 peer라서 쓸 수 없다. 요청마다 `setupI18n()` 인스턴스를 만들고 `I18nProvider`로 내려주는 배선을 직접 해야 한다.

## 1. Lingui의 핵심 개념

### 1.1 매크로

- 매크로는 컴파일러 플러그인이 필요하다. 빌드 없이 실행되는 코드에는 experimental runtime macro가 따로 있다. 출처: https://lingui.dev/ref/macro (source: https://github.com/lingui/js-lingui/blob/main/website/docs/ref/macro.mdx)
- Core(JS) 매크로(`t`, `plural`, `select`, `selectOrdinal`, `msg`)는 `@lingui/core/macro`에서 가져온다. 모든 JS 매크로는 Message Descriptor를 감싼 `i18n._(...)` 호출로 변환된다. 출처: 위 macro 문서 26행
- JSX 매크로(`<Trans>`, `<Plural>` 등)와 `useLingui` 매크로는 `@lingui/react/macro`에서 가져온다. `@lingui/macro` 패키지는 유지보수되지 않으며 5.9.5에서 멈췄다. 출처: https://lingui.dev/releases/migration-6, `npm view @lingui/macro version` → `5.9.5`
- `msg`(별칭 `defineMessage`)는 번역하지 않고 descriptor만 만든다. 모듈 상수처럼 지연 번역이 필요한 곳에 쓴다. 출처: https://lingui.dev/guides/lazy-translations
- `t` 매크로는 기본적으로 **전역 `i18n` 인스턴스**를 쓴다. 문서는 SSR에서는 이것이 최선이 아닐 수 있다고 하고, `useLingui()` 매크로처럼 컨텍스트에 묶인 인스턴스를 쓰라고 권한다. 출처: https://lingui.dev/ref/macro#global-i18n-instance (macro.mdx 945-961행)
- `useLingui` React 매크로는 React context의 로컬 `i18n`에 묶인 `t`를 돌려준다. 출처: macro.mdx 881-899행

### 1.2 메시지 ID: 원문 기반 생성 vs 명시

- 명시 ID: `<Trans id="index.header.title">Lingui example</Trans>`처럼 개발자가 ID를 정한다. 생성 ID: `<Trans>Lingui example</Trans>`처럼 원문과 context로 ID를 만든다. 출처: https://lingui.dev/guides/explicit-vs-generated-ids
- v6에서는 생성 ID가 URL-safe Base64로 바뀌었다. PO 형식과 번들러 로더를 쓰면 할 일이 없다. JSON/CSV/PO-Gettext 형식은 ID를 수동으로 바꿔야 한다(신규 도입이면 해당 없음). 출처: https://lingui.dev/releases/migration-6
- 해시 구현은 `@lingui/message-utils` 의존성 `@noble/hashes`에 있다. 출처: `npm view @lingui/message-utils@6.12.0 dependencies`

### 1.3 카탈로그 형식

- PO가 기본 형식이다. v6에서는 `format: "po"` 문자열 설정이 없어졌고, `@lingui/format-po`, `@lingui/format-po-gettext`, `@lingui/format-json`, `@lingui/format-csv` 포매터를 import해서 넘긴다. 출처: https://lingui.dev/releases/migration-6
- YAML 설정(`.linguirc.yaml`)은 제거됐다. 설정 파일로는 `lingui.config.ts`/`.js`, JSON `.linguirc`, `package.json`의 `lingui` 키를 쓴다. 출처: 같은 문서

### 1.4 extract → translate → compile

- `lingui extract`: 소스에서 메시지를 뽑아 카탈로그에 병합하고 기존 번역은 보존한다. `--clean`은 소스에 없는 obsolete 메시지를 지우고, `--overwrite`는 sourceLocale 번역을 원문으로 덮어쓴다. 출처: https://lingui.dev/ref/cli
- `lingui compile`: 카탈로그를 런타임용 JS/TS로 컴파일한다. Vite 플러그인을 쓰면 `import(\`./locales/${locale}.po\`)` 시점에 즉석으로 컴파일하므로 별도 compile 단계가 없어도 된다. JSON 같은 다른 확장자는 `?lingui` 접미사를 붙인다. 출처: https://lingui.dev/ref/vite-plugin
- `lingui check sync`는 카탈로그가 소스와 동기화됐는지, `lingui check missing`은 번역 누락이 있는지 검사한다. 둘 다 컴파일 없이 CI에서 실패시키는 용도이며 6.8.0에서 추가됐다. 출처: https://lingui.dev/ref/cli#check, CHANGELOG 6.8.0 (#2515)

### 1.5 런타임

- `@lingui/core`는 전역 `i18n` 인스턴스와 `setupI18n()`을 제공한다. 직접 만든 인스턴스를 매크로와 함께 쓰려면 `runtimeConfigModule`을 설정하거나 인스턴스를 `t`에 넘긴다. 출처: https://lingui.dev/ref/core (core.md 18, 40, 389행), macro.mdx 120행
- 주요 API는 `i18n.load(locale, messages)`, `i18n.activate(locale)`, `loadAndActivate({ locale, locales, messages })`, `i18n._(id | descriptor, values?)`이다. 출처: `@lingui/core@6.12.0` `dist/index.mjs`, `dist/shared/core.*.d.mts`
- `@lingui/react`의 `I18nProvider`가 인스턴스를 context로 공급하고, `useLingui()`로 꺼내 쓴다. 6.6.0부터 Provider가 `useSyncExternalStore`를 쓴다. 출처: https://lingui.dev/ref/react, CHANGELOG 6.6.0 (#2612), `npm view @lingui/react dependencies` → `use-sync-external-store`
- v6에서 `i18n.date` / `i18n.number`는 deprecated다. 대신 `new Intl.DateTimeFormat(i18n.locale, ...)`를 쓴다. 출처: https://lingui.dev/releases/migration-6

## 2. v5 대비 v6 변경점

| 항목 | 내용 | 출처 |
|---|---|---|
| 배포일 | 6.0.0 2026-04-22, 6.12.0 2026-11-03 | `npm view @lingui/core time` |
| Node | 모든 패키지 `engines.node >=22.19.0` (v5는 `>=20.0.0`) | `npm view @lingui/core engines`, `npm view @lingui/macro@5.9.5 engines` |
| 모듈 형식 | ESM 전용(`@lingui/metro-transformer`만 CJS). `@lingui/core` exports는 `.mjs`만 | migration-6, core `package.json` |
| Vite | `@lingui/vite-plugin` peer `vite ^6.3.0 \|\| ^7 \|\| ^8`. Vite 5 이하는 미지원 | migration-6, `npm view @lingui/vite-plugin peerDependencies` |
| React | `@lingui/react` peer `react ^16.14 \|\| ^17 \|\| ^18 \|\| ^19` | `npm view @lingui/react peerDependencies` |
| TypeScript 최소 버전 | 문서에 없음 (**미확인**) | migration-6 |
| 설정 | `format` 문자열과 `formatOptions` 제거, YAML 설정 제거, `extract`/`stripMessageField` 대신 `descriptorFields`(`auto`/`all`/`id-only`/`message`) | migration-6 |
| 매크로 | `@lingui/macro` 유지보수 중단, `babel-plugin-macros` deprecated | migration-6 |
| API 제거 | `localeData`/`loadLocaleData()` 제거, `i18n.date`/`i18n.number` deprecated | migration-6 |
| 타입 | `strictNullChecks` 활성, 옵션 값에 `null` 대신 `undefined` | migration-6 |
| ID 해시 | URL-safe Base64 | migration-6 |

v6 마이너에서 추가된 기능 중 이 저장소와 관련된 것(CHANGELOG https://github.com/lingui/js-lingui/blob/main/CHANGELOG.md 기준):

- 6.2.0: typed message IDs (#2503), `pofile-ts` 통합
- 6.5.0: experimental extractor의 bundler 인터페이스, rolldown 지원
- 6.6.0: 중첩 `msg`/`t`, Babel 8 지원, Provider의 sync external store 전환
- 6.8.0: `lingui check sync | missing`
- 6.9.0: **vite-plugin 네이티브 매크로 변환(#2686)**, experimental extractor가 네이티브 변환기 사용
- 6.10.0: i18n 인스턴스의 기본 전역 변수, runtime core macro
- 6.12.0: custom ICU formatter 지원
- 6.7.0, 6.11.0: `__proto__` 로캘 키를 이용한 prototype pollution 방지 등 own property 조회 보안 수정

### 2.1 Vite 플러그인 `macroTransform`과 native tools

- `lingui({ macroTransform: true })`를 켜면 `@lingui/native-tools`(Rust + SWC)로 매크로를 변환한다. 이때 `linguiTransformerBabelPreset`, `@lingui/babel-plugin-lingui-macro`, `@lingui/swc-plugin`이 필요 없다. 기본값은 `false`이고 다음 메이저에서 기본값이 될 예정이다. 출처: https://lingui.dev/ref/vite-plugin
- 문서는 SWC + Lingui 플러그인보다 최대 2.5배, Babel보다 최대 29배 빠르다고 적는다(벤치마크 조건은 문서에 없다). 출처: 같은 문서
- prebuilt 바이너리는 macOS, Linux, Windows, Android용이 있다. WASM fallback은 없다. 바이너리는 `macroTransform`을 켤 때만 지연 로드된다. 출처: 같은 문서
- `pre` 단계에서 Lingui 매크로를 import하는 파일만 처리한다. 문서가 호환을 명시한 대상은 `@vitejs/plugin-react`, `@vitejs/plugin-react-swc`, Vite 8+ Rolldown이다. 출처: 같은 문서
- 프로덕션 빌드는 id만 남긴 descriptor를 내보내고, 개발 빌드는 `message`를 유지한다(`descriptorFields: "auto"`). 출처: 같은 문서, migration-6
- `lingui extract`는 기본적으로 여전히 Babel을 쓴다. `@lingui/cli@6.12.0` 의존성에 `@babel/core`, `@babel/parser`, `@lingui/native-tools ^0.2.0`이 있고, peer로 `esbuild ^0.28.1`, `rolldown ^1.0.0`이 있다. 출처: vite-plugin 문서, `npm view @lingui/cli`
- 빌드 실패 옵션: `failOnMissing`(`true`/`"resolved"`/`"catalog"`/`false`), `failOnCompileError`. 출처: vite-plugin 문서

## 3. SSR 사용법

### 3.1 요청별 인스턴스

- 공식 문서에서 React Router 전용 SSR 가이드는 찾지 못했다. lingui 저장소 `website/docs` 트리에 있는 튜토리얼은 javascript, react, react-native, react-rsc, solid, vue다. 출처: `gh api repos/lingui/js-lingui/git/trees/main?recursive=1`
- SSR 관련 공식 지침은 두 가지다.
  1. 전역 `i18n`을 쓰는 `t` 매크로는 SSR에 적합하지 않을 수 있으니 컨텍스트 인스턴스(`useLingui`)를 쓴다. 출처: macro.mdx 945행
  2. RSC 튜토리얼은 요청의 `lang`으로 I18n 인스턴스를 만들고, 서버 컴포넌트에서는 `@lingui/react/server`의 `setI18n`(내부적으로 `React.cache`)에 넣고, 클라이언트 컴포넌트에는 Provider로 내려준다. 출처: https://lingui.dev/tutorials/react-rsc, `@lingui/react@6.12.0` `dist/server.mjs`
- 이 저장소는 RSC가 아니라 일반 SSR이다. 그래서 2번의 `setI18n`은 해당하지 않고, `setupI18n()` + `I18nProvider` 조합을 직접 짜야 한다(추정). 구성 예: 루트 loader(또는 미들웨어)에서 `params.lang` 검증 → 해당 로캘 `.po`를 동적 import → loaderData로 messages 전달 → 서버와 클라이언트 양쪽에서 `setupI18n({ locale, messages: { [locale]: messages } })`로 인스턴스를 만들어 `I18nProvider`에 넣는다. 이 배선은 공식 예제가 아니라 문서의 API 조합에서 추론한 것이다.

### 3.2 React Router 8 통합 패키지

- `lingui-react-router@1.1.2`(마지막 수정 2025-11-17)의 peer는 `react-router ^7.9.3`, `@react-router/dev ^7.9.3`, `@lingui/core|react|conf ^5.5.0`, `react ^19.1.1`이다. 따라서 **RR8 / Lingui 6과는 peer가 맞지 않는다(확인)**. 출처: `npm view lingui-react-router peerDependencies`
- `@react-router/dev`의 `reactRouter()` Vite 플러그인과 `lingui({ macroTransform: true })`가 함께 동작하는지는 문서의 호환 목록(`@vitejs/plugin-react` 등)에 없다(**미확인**). 플러그인이 `pre` 단계에서 import 기준으로 동작하므로 함께 동작할 가능성은 높지만, 실제 빌드로 확인해야 한다.

### 3.3 Cloudflare Workers 호환성

- `@lingui/core@6.12.0`과 `@lingui/react@6.12.0` 배포 파일(`dist/*.mjs`)에는 `node:` import, `require`, `Buffer`, `AsyncLocalStorage`가 없다. 외부 import는 `@lingui/message-utils/compileMessage`, `react`, `react/jsx-runtime`, `use-sync-external-store/shim`뿐이다. 출처: `npm pack`한 tarball을 grep한 결과
- 런타임이 참조하는 Node 전역은 `process.env.NODE_ENV` 하나다(개발 경고와 개발용 메시지 컴파일러 설정에 쓰인다). 이 저장소의 `wrangler.jsonc`에는 `compatibility_flags: ["nodejs_compat"]`가 있으므로 `process`가 치환되지 않더라도 참조 오류는 나지 않을 것이다. Workers SSR 번들에서 Vite나 `@cloudflare/vite-plugin`이 `process.env.NODE_ENV`를 정적으로 치환하는지는 **미확인**이다. 치환되지 않으면 서버 번들에 개발용 ICU 컴파일러가 남을 수 있다(정확성 문제가 아니라 크기 문제).
- `@lingui/native-tools`, `@lingui/cli`(Babel, chokidar, tinypool 등)는 빌드 타임 devDependency이며 Worker 번들에 들어가지 않는다. 출처: `npm view @lingui/cli dependencies`, vite-plugin 문서

## 4. 타입 안전성

- **메시지 파라미터 타입 검사는 없다(확인).** `@lingui/core` 타입 정의에서 `type Values = Record<string, unknown>`이고, `i18n._(id: MessageId, values?: Values, options?)`이다. 출처: `@lingui/core@6.12.0` `dist/shared/core.*.d.mts` 74, 179행
- 다만 매크로를 쓰면 `` t`Hello ${name}` ``나 `<Trans>Hello {name}</Trans>`의 값이 소스 표현식에서 생성된다. 그래서 키와 값의 불일치는 구조적으로 생기기 어렵다. 위험한 쪽은 **번역문**이 `{name}` 같은 placeholder를 빠뜨리거나 바꾸는 경우다. 이 경우는 TypeScript로 잡을 수 없다. `failOnCompileError` / `--strict`는 컴파일 오류(ICU 문법 오류)를 잡지만, placeholder 집합이 원문과 같은지 검사하는지는 문서에서 확인하지 못했다(**미확인**).
- **Typed message IDs (6.2.0+, opt-in)**: `declare module "@lingui/core" { interface Register { messageIds: keyof typeof enMessages } }`로 선언하면 `i18n._()`, `i18n.t()`, `<Trans>`, 매크로 descriptor의 `id`가 그 유니온으로 좁혀진다. 검사 대상은 ID뿐이고 값은 검사하지 않는다. 타입은 CLI가 만들어 주지 않으며, 사용자가 컴파일된 카탈로그 JSON 등에서 직접 유도한다. 문서 예시는 명시 ID만 다루고, 생성 ID 매크로(`` t`...` ``)와의 관계는 설명이 없다. 출처: https://lingui.dev/guides/typed-message-ids, PR https://github.com/lingui/js-lingui/pull/2503, `@lingui/core/macro` `index.d.mts` (`id: MessageId`)
- `lingui compile --typescript`: `compileNamespace: "ts"`와 같다. `{compiledFile}.ts`를 만들고 export 객체에 TS 타입을 붙인다. 이것은 카탈로그 파일을 TS로 내보내는 기능이지, 메시지 파라미터를 타입으로 만들어 주는 기능은 아니다. 출처: https://lingui.dev/ref/cli#compile-typescript
- `lingui compile --strict`: `fallbackLocales`를 적용한 뒤에도 번역이 비어 있거나 메시지 컴파일 오류가 있으면 실패한다. strict 검증에 실패한 로캘의 카탈로그는 출력되지 않을 수 있다. Vite 플러그인에서는 `failOnMissing` / `failOnCompileError`가 같은 역할을 한다. `lingui check missing`(기본 `resolved` 모드)은 `--strict`와 같은 기준으로, 컴파일 없이 검사한다. 출처: cli 문서, vite-plugin 문서

선행 조사의 미확인 항목 "Lingui의 메시지 파라미터 타입 검사 수준"은 이 절에서 해소했다. 파라미터는 타입 검사되지 않고, ID는 6.2.0부터 opt-in으로 검사된다.

## 5. 프로덕션 런타임 크기와 ICU 파서

- `@lingui/core` 생성자는 `process.env.NODE_ENV !== "production"`일 때만 `setMessagesCompiler(compileMessage)`를 호출한다. 프로덕션에서는 미리 컴파일된 메시지를 전제로 한다. 패키지는 `sideEffects: false`다. 출처: `@lingui/core@6.12.0` `dist/index.mjs` 276-277, 342-353행, `package.json`
- ICU 파서는 `@lingui/message-utils`가 의존하는 `@messageformat/parser ^5.0.0`이다. 출처: `npm view @lingui/message-utils dependencies`
- 직접 측정: 진입 파일에서 `setupI18n`, `I18nProvider`, `useLingui`, `Trans`를 import하고 esbuild 0.28.2로 `--bundle --minify --format=esm --platform=browser`, `react` / `react/jsx-runtime`은 external로 빌드했다.
  - `NODE_ENV="production"`: 10,681B, gzip -9 **4,467B**. 파서 식별자(`parseBody`, `parseSelect`, `Unexpected`)는 없었다.
  - `NODE_ENV="development"`: 31,712B, gzip 11,661B. 파서 포함.
  - 따라서 **프로덕션 클라이언트에는 ICU 파서가 실리지 않는다(확인)**. 선행 조사의 bundlephobia 수치(core 2.5KB + react 1.8KB)와 거의 같다. 이 값에는 `use-sync-external-store/shim`도 들어 있다.
- 이 수치에 카탈로그는 들어 있지 않다. 카탈로그는 로캘별 동적 import 청크로 따로 나뉜다. 컴파일된 메시지는 함수가 아니라 문자열이나 배열 형태의 데이터이며, 크기는 문자열 수에 비례한다(형태는 vite-plugin 문서의 "compiles catalogs on the fly" 설명과 core 런타임 코드에서 추론).

## 6. 이 저장소와의 적합성 메모 (판단이 아닌 사실)

- 저장소 스택(`package.json`): `react-router ^8.4.0`, `@react-router/dev ^8.4.0`, `vite ^8.0.3`, `@cloudflare/vite-plugin ^1.62.5`, `react ^19.2.8`, `@types/node ^22`, `typescript ^5.9.3`. `wrangler.jsonc`에는 `nodejs_compat`가 있다.
- 버전 조건: Lingui 6의 Vite peer(`^8`)와 React peer(`^19`)는 충족된다. 개발 및 CI의 Node는 **22.19 이상**이어야 한다(저장소의 실제 Node 버전 고정 여부는 확인하지 않았다).
- 문자열 규모: 약 100-150개의 평문 한국어 문자열이면 생성 ID(원문 기반) 방식으로 키 설계가 필요 없다. 복수형 같은 ICU 기능이 필요 없다면 Lingui 런타임의 장점(plural, select)은 거의 쓰이지 않는다.
- 소스 로캘: 원문이 한국어면 `sourceLocale: "ko"`와 `locales: ["ko","en","ja","zh-Hant","zh-Hans"]`로 설정한다. 프로덕션 빌드는 descriptor에서 `message`를 제거하므로(id-only) `ko` 카탈로그도 반드시 로드해야 한다(`descriptorFields` 동작에서 추론).
- AI 번역 흐름: `lingui extract`가 만든 `.po`의 빈 `msgstr`을 AI가 채우고, `lingui check missing` / `failOnMissing`으로 누락을 CI에서 막는 구성이 가능하다. placeholder 보존 검사는 별도 장치가 필요할 수 있다(4절 미확인 참조).
- 로캘 결정: URL 접두사 기반, 언어 전환 UI 없음 조건에서는 요청당 로캘이 하나로 고정된다. 따라서 Provider의 동적 locale 전환 기능은 필요 없고, 루트 loader에서 받은 로캘 하나로 서버와 클라이언트 인스턴스를 만들면 된다. `@lingui/detect-locale`에 `fromPath`가 있지만(CHANGELOG 6.11.0), React Router의 `params.lang`으로 충분하다.
- 추가되는 구성 요소: devDependency `@lingui/cli`, `@lingui/vite-plugin`(+ native-tools 바이너리), runtime dependency `@lingui/core`, `@lingui/react`, `lingui.config.ts`, `locales/*.po`, `package.json`의 extract 스크립트.
- 통합 위험: RR8 전용 통합과 사례가 없고, `reactRouter()` 플러그인과 `macroTransform`의 조합도 검증되지 않았다(3.2절).

## 7. 미확인 / 후속 확인 필요

1. `@react-router/dev`(RR8)의 `reactRouter()` Vite 플러그인과 `lingui({ macroTransform: true })`가 함께 동작하는지. 문서 호환 목록에 없으므로 실제 빌드로 확인해야 한다.
2. Workers SSR 번들에서 `process.env.NODE_ENV`가 `"production"`으로 정적 치환되는지. 치환되지 않으면 서버 번들에 개발용 ICU 컴파일러가 남는다(크기 문제일 뿐 동작 문제는 아니다).
3. `failOnCompileError` / `--strict`가 번역문의 placeholder 누락이나 이름 변경을 잡는지.
4. Typed message IDs가 생성 ID 매크로(`` t`...` ``, `<Trans>원문</Trans>`)에도 의미가 있는지. 문서 예시는 명시 ID만 다룬다.
5. Lingui 6의 TypeScript 최소 버전.
6. 6.0.0 GitHub Release 노트(https://github.com/lingui/js-lingui/releases/tag/v6.0.0)는 "a few new features"라고만 적고 기능을 나열하지 않는다. v6.0 고유 신기능 목록은 migration 가이드와 CHANGELOG로만 재구성했다.

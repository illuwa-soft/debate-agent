# `Accept-Language` 매칭과 중국어 변형 매핑 조사

- 티켓: https://github.com/illuwa-soft/debate-agent/issues/3
- 시작 기준: `origin/main` `aa1560df01b4b37592a14b9e388b6b4f6284396c`
- 조사일: 2026-11-22
- 범위: 사실 조사만 했다. 결정은 내리지 않았고, 선택지별 장단점만 정리했다.
- 전제(확정): 지원 로캘은 `ko`, `en`, `ja`, `zh-Hant`, `zh-Hans`다. `Accept-Language`를 q값 순서로 훑어 처음 지원되는 로캘을 고르고, 하나도 없으면 `en`을 쓴다.

## 요약

1. RFC 9110은 q값의 문법과 의미(기본값 1, `q=0`은 "수용 불가")만 정한다. 매칭 방식은 RFC 4647의 세 방식 가운데 구현이 고르도록 열어 둔다.
2. RFC 4647 Lookup(끝에서부터 잘라 나가는 방식)만 쓰면 `zh-TW`, `zh-HK`, `zh-CN`, `zh`는 `zh-Hant`나 `zh-Hans`에 **닿지 않는다**. 이 태그들에는 스크립트 서브태그가 없기 때문이다. 먼저 CLDR likely subtags로 스크립트를 채워야 한다. 방법은 `Intl.Locale.prototype.maximize()`를 쓰거나 매핑 표를 직접 두는 것이다.
3. CLDR 관례는 다음과 같다. `zh`, `zh-CN`, `zh-SG` → `zh-Hans`. `zh-TW`, `zh-HK`, `zh-MO` → `zh-Hant`. `zh-Hans-*`, `zh-Hant-*`는 명시된 스크립트를 그대로 따른다. CLDR 상속에서 `zh-Hant`의 부모는 `zh`가 아니라 `root`다. `zh-Hant-MO`의 부모는 `zh-Hant-HK`다.
4. Workers(workerd)에는 `Intl.Locale.maximize()`가 있고 CLDR 데이터를 쓴다. `Intl.LocaleMatcher`는 아직 TC39 Stage 1이라 런타임에 없다(`typeof Intl.LocaleMatcher === "undefined"`). 대안인 `@formatjs/intl-localematcher@0.10.1`은 Workers에서 그대로 동작한다. 이 패키지는 HTTP 헤더를 파싱하지 않고, 잘못된 태그가 들어오면 `RangeError`를 던진다.
5. Googlebot은 `Accept-Language` 없이 요청을 보낸다. 따라서 헤더가 없을 때 쓰는 기본값과 로캘별 URL/hreflang 구조가 크롤링 결과를 결정한다.

## 1. 표준: RFC 9110 `Accept-Language`와 q값

출처: [RFC 9110 §12.4.2 Quality Values](https://www.rfc-editor.org/rfc/rfc9110#section-12.4.2), [§12.5.4 Accept-Language](https://www.rfc-editor.org/rfc/rfc9110#section-12.5.4)

- 문법:
  ```
  Accept-Language = #( language-range [ weight ] )
  weight = OWS ";" OWS "q=" qvalue
  qvalue = ( "0" [ "." 0*3DIGIT ] ) / ( "1" [ "." 0*3("0") ] )
  ```
- 원문: "0.001 is the least preferred and 1 is the most preferred; a value of 0 means "not acceptable". If no "q" parameter is present, the default weight is 1."
- 파라미터 이름 `q`는 대소문자를 구분하지 않는다. 송신자는 소수점 아래 네 자리 이상을 만들면 안 된다(MUST NOT). 그래도 수신 측은 비정상 값을 받을 수 있다고 보고 방어해야 한다(추론).
- 순서 규칙: "some recipients treat the order in which language tags are listed as an indication of descending priority, particularly for tags that are assigned equal quality values ... However, this behavior cannot be relied upon." 실제로는 q값을 내림차순으로 정렬하되, **q가 같으면 원래 순서를 유지하는 안정 정렬**을 쓰는 것이 일반적인 해석이다(추론).
- 매칭: "For matching, Section 3 of [RFC4647] defines several matching schemes. Implementations can offer the most appropriate matching scheme for their requirements." 이전 HTTP(RFC 2616 §14.4)의 매칭은 RFC 4647 Basic Filtering과 같다.
- `*` 와일드카드: §12.4.3, MDN은 "Any language not matched by any other language present in the `Accept-Language` field"로 설명한다. 지원 로캘 중 하나를 골라야 하는 상황에서는 기본값(`en`)과 사실상 같다.
- 캐시: 협상 결과로 응답이 달라지면 `Vary: accept-language`를 고려해야 한다([§12.5.5](https://www.rfc-editor.org/rfc/rfc9110#section-12.5.5)).

### 파서 구현 시 확인할 사실(원문 근거 + 관찰)

- 항목 구분자는 `,`, 파라미터 구분자는 `;`, 공백은 OWS다.
- `q=0` 항목은 "수용 불가"이므로 후보에서 빼야 한다.
- 언어 태그 문법(RFC 4647 §2.1 `language-range`)에 맞지 않는 값도 실제로 들어온다. 예: `zh_TW`(밑줄). `new Intl.Locale("zh_TW")`, `new Intl.Locale("*")`, `new Intl.Locale("x-foo")`, `new Intl.Locale("i-default")`는 모두 `RangeError`를 던진다(로컬 Node 26.5 / ICU 78.3 / CLDR 48과 workerd 1.20260730.1에서 관찰). `@formatjs/intl-localematcher`의 `match()`도 `zh_TW`를 받으면 `RangeError`를 던진다. 항목별 try/catch나 사전 필터가 필요하다.
- 소문자 입력(`zh-hant-tw`)은 `Intl.Locale`이 `zh-Hant-TW`로 정규화한다.

## 2. 표준: RFC 4647 매칭 방식

출처: [RFC 4647](https://www.rfc-editor.org/rfc/rfc4647)

| 방식 | 절 | 결과 | 동작 |
| --- | --- | --- | --- |
| Basic Filtering | §3.3.1 | 0개 이상의 태그 | range가 태그와 같거나, 하이픈 경계에서 태그의 접두사이면 매치. 예: `de-de`는 `de-DE-1996`과 매치하지만 `de-Latn-DE`와는 매치하지 않는다 |
| Extended Filtering | §3.3.2 | 0개 이상의 태그 | 서브태그 단위로 비교하고 와일드카드를 허용한다 |
| Lookup | §3.4 | 태그 1개 | range를 "progressively truncated from the end until a matching language tag is located". 싱글톤(`-x-`, `-u-` 등)은 바로 뒤 서브태그와 함께 제거한다. 우선순위 목록을 끝까지 처리한 뒤에만 기본값을 쓴다(§3.4.1) |

- q값 목록의 문법은 RFC 4647이 정하지 않는다. "defining such a syntax is the responsibility of the protocol"(§2.3)이며, HTTP에서는 RFC 9110이 그 역할을 맡는다.
- "best fit"이라는 용어는 RFC 4647에 없다. 이 말은 ECMA-402(`localeMatcher: "best fit"`)에서 온 것으로, 구현이 정의하는 매칭을 뜻한다. 실제 구현은 대개 CLDR의 `languageMatching` 거리 데이터를 쓴다.
- 확정 전제("q 순서로 훑어 처음 지원되는 것")는 RFC 4647 Lookup의 "우선순위 순으로 처리하고, 매치가 없을 때만 기본값" 구조와 같다.

### 중국어에 Lookup만 쓰면 생기는 문제(관찰)

지원 목록 `['ko','en','ja','zh-Hant','zh-Hans']`, 기본값 `en`, `@formatjs/intl-localematcher` `algorithm: 'lookup'` 기준:

| 요청 | Lookup 결과 | 이유 |
| --- | --- | --- |
| `zh-TW` | `en` | `zh-TW` → `zh`로 잘라도 `zh-Hant`와 같지 않다 |
| `zh-HK`, `zh-MO`, `zh-CN`, `zh-SG`, `zh` | `en` | 같은 이유 |
| `zh-Hant-TW`, `zh-Hant-HK` | `zh-Hant` | `zh-Hant-TW` → `zh-Hant`로 잘린다 |
| `zh-Hans-CN`, `zh-Hans-HK` | `zh-Hans` | 같은 원리 |

스크립트 없는 태그를 처리하려면 Lookup 전에 `maximize()`로 스크립트를 채워야 한다. 예를 들어 `zh-TW` → `zh-Hant-TW`가 되고, 이것을 잘라 `zh-Hant`에 닿는다. 다른 방법은 명시적 매핑 표다.

## 3. CLDR 관례: likely subtags와 parent locales

출처(CLDR `main` 브랜치 HEAD `267bae66b10db620caca6d5df88c1719fc0fd457` 기준, 최신 릴리스 `release-49`, 2026-10-21):
- [common/supplemental/likelySubtags.xml](https://github.com/unicode-org/cldr/blob/main/common/supplemental/likelySubtags.xml)
- [common/supplemental/supplementalData.xml `<parentLocales>`](https://github.com/unicode-org/cldr/blob/main/common/supplemental/supplementalData.xml)
- [common/supplemental/languageInfo.xml `<languageMatching>`](https://github.com/unicode-org/cldr/blob/main/common/supplemental/languageInfo.xml)
- [UTS #35 Part 1 §Likely Subtags / §Inheritance](https://www.unicode.org/reports/tr35/)

### likely subtags(원문 발췌)

```xml
<likelySubtag from="zh"      to="zh_Hans_CN"/>
<likelySubtag from="zh_HK"   to="zh_Hant_HK"/>
<likelySubtag from="zh_MO"   to="zh_Hant_MO"/>
<likelySubtag from="zh_TW"   to="zh_Hant_TW"/>
<likelySubtag from="zh_Hant" to="zh_Hant_TW"/>
<likelySubtag from="und_Hans" to="zh_Hans_CN"/>
<likelySubtag from="und_Hant" to="zh_Hant_TW"/>
```

- `zh_SG`는 따로 항목이 없다. `zh` 규칙이 적용되고 지역은 유지되어 `zh-Hans-SG`가 된다. `zh-MY`도 같다.
- 주의: CLDR은 `zh_US`, `zh_AU`, `zh_GB`, `zh_ID`, `zh_PH`, `zh_TH`, `zh_VN`, `zh_PA` 등을 `zh_Hant_*`로 최대화한다. 해외 화교권에서 번체 사용 비율이 높다는 데이터를 반영한 것이다. 그래서 `zh-US`는 `zh-Hant`로 간다.

### `Intl.Locale.prototype.maximize()` 관찰 결과

로컬 Node 26.5.0(ICU 78.3, CLDR 48.0)과 workerd `1.20260730.1`(miniflare `4.20260730.0`)에서 같은 결과가 나왔다.

| 입력 | `maximize()` | 스크립트 기준 귀결 |
| --- | --- | --- |
| `zh` | `zh-Hans-CN` | zh-Hans |
| `zh-CN` | `zh-Hans-CN` | zh-Hans |
| `zh-SG` | `zh-Hans-SG` | zh-Hans |
| `zh-MY` | `zh-Hans-MY` | zh-Hans |
| `zh-TW` | `zh-Hant-TW` | zh-Hant |
| `zh-HK` | `zh-Hant-HK` | zh-Hant |
| `zh-MO` | `zh-Hant-MO` | zh-Hant |
| `zh-US` | `zh-Hant-US` | zh-Hant (CLDR 데이터) |
| `zh-Hans-HK` | `zh-Hans-HK` | zh-Hans (명시된 스크립트 우선) |
| `zh-Hant-CN` | `zh-Hant-CN` | zh-Hant (명시된 스크립트 우선) |
| `yue`, `yue-HK` | `yue-Hant-HK` | 언어가 다르다. Lookup으로는 매치되지 않고 best-fit에서는 `zh-Hant` |

### parent locales(상속 체인)

```xml
<parentLocale parent="root" localeRules="nonlikelyScript" locales="... zh_Hant"/>
<parentLocale parent="zh_Hant_HK" locales="zh_Hant_MO"/>
```

- `zh_Hant`의 부모는 `root`다. CLDR 상속에서 `zh_Hant`는 `zh`(= 간체)를 상속하지 **않는다**. 번체와 간체는 별개의 트리다.
- `zh_Hant_MO` → `zh_Hant_HK` → `zh_Hant` → `root` 순서로 상속한다. 홍콩·마카오는 대만과 어휘와 표기가 다르다. 그래서 CLDR은 이 둘을 대만 기준(`zh_Hant_TW`)과 다른 하위 트리로 묶는다. 이 프로젝트처럼 `zh-Hant` 하나만 지원하면 HK/MO/TW가 모두 같은 번역을 받는다.
- 이 상속 체인은 리소스 폴백(번역 누락 시 어디로 갈지)에 관한 것이다. 요청 매칭과는 별개다. 번역 누락 시 `zh-Hant`를 `zh-Hans`로 폴백하지 않는 것이 CLDR 구조와 일치한다(사실 + 해석).

### languageMatching(best-fit 거리)

- `desired="*_*" supported="*_*" distance="50"`: 같은 언어 안에서 스크립트가 다르면 거리 50이다(Hans↔Hant 포함).
- `zh_Hant_$cnsar` ↔ `zh_Hant_$cnsar`는 거리 4이고, `$cnsar` = `HK+MO`다. `zh_Hant_*`끼리는 거리 5다.
- `@formatjs/intl-localematcher`의 기본 임계값은 `matchingData.defaults[1]` = 50이다. 관찰: 지원 목록이 `['en','zh-Hans']`뿐일 때 `zh-TW`를 요청하면 `en`이 나온다. 반대로 `['en','zh-Hant']`에 `zh-CN`을 요청해도 `en`이 나온다. 즉 best-fit은 간체와 번체를 서로의 대체로 보지 않는다.

## 4. Workers에서 쓸 수 있는 구현

### 런타임 내장

- Cloudflare 문서는 Workers 런타임이 "updated at least once a week, to at least the version of V8 that is currently used by Google Chrome's stable release"라고 한다. `Intl`은 "format dates, times, numbers, and more"로만 설명하며 ICU/CLDR 버전은 명시하지 않는다([Web standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/)).
- workerd에서 직접 확인한 것: `Intl.Locale`과 `maximize()`가 동작하고, `Intl.getCanonicalLocales`가 있다. `Intl.LocaleMatcher`는 `undefined`다.
- `Intl.LocaleMatcher`: [TC39 proposal](https://github.com/tc39/proposal-intl-localematcher)은 **Stage 1**이다(2021-01 진입). README에 따르면 "HTTP parsing, message fallback, weights, scores ... stay outside this draft". 표준화되어도 헤더 파싱은 직접 해야 한다.
- 우회 방법: `Intl.DateTimeFormat.supportedLocalesOf(list, { localeMatcher: 'lookup' })`는 **ICU가 지원하는** 로캘을 기준으로 판단한다. 앱의 지원 목록을 넣을 수 없으므로 이 용도에는 맞지 않는다(관찰: `['zh-TW']` → `['zh-TW']`).

### `@formatjs/intl-localematcher`

- 버전 `0.10.1`, 의존성은 `@formatjs/fast-memoize`뿐이다. 서명은 `match(requestedLocales: readonly string[], availableLocales: readonly string[], defaultLocale: string, opts?: { algorithm: "lookup" | "best fit" }): string`이고, 기본값은 `"best fit"`이다.
- 구현은 ECMA-402 `ResolveLocale`/`LookupMatcher`/`BestFitMatcher`를 따른다. best-fit은 CLDR `languageMatching` 데이터를 번들에 넣고, 런타임에서 `new Intl.Locale(tag).maximize()`를 호출한다. 즉 Workers의 `Intl.Locale`에 의존한다.
- 크기: 이 패키지만 esbuild로 묶은 테스트 번들은 53,458 B, gzip 13,089 B였다.
- README가 밝히듯 FormatJS ponyfill은 제안의 **옛 stateless API**를 구현한다.
- 헤더 파싱과 q 정렬은 하지 않는다. 호출자가 q로 정렬한 배열을 넘겨야 한다.

관찰 결과(지원 `['ko','en','ja','zh-Hant','zh-Hans']`, 기본값 `en`, Node와 workerd에서 동일):

| 요청 목록 | best fit | lookup |
| --- | --- | --- |
| `['zh-TW']`, `['zh-HK']`, `['zh-MO']` | `zh-Hant` | `en` |
| `['zh']`, `['zh-CN']`, `['zh-SG']` | `zh-Hans` | `en` |
| `['zh-Hant-TW']` | `zh-Hant` | `zh-Hant` |
| `['fr','zh-HK','ja']` | `zh-Hant` | `ja` |
| `['en-GB','ja']` | `en` | `en` |

### 구현 선택지(결정 아님)

| 선택지 | 장점 | 단점 |
| --- | --- | --- |
| A. 직접 파싱 + `maximize()` 후 RFC 4647 Lookup | 의존성 없음. "q 순서로 처음 지원되는 것" 규칙과 그대로 일치. 중국어는 CLDR 데이터를 따른다 | 파서와 예외 처리를 직접 작성해야 한다. 어떤 태그를 `maximize()`할지 정해야 한다(예: `en-GB` → `en-Latn-GB`는 잘라 나가면 `en-Latn` → `en`이 된다. 모든 언어에 일괄 적용해도 동작하지만, 중간 단계에 `-Latn` 같은 서브태그가 생긴다) |
| B. 직접 파싱 + 명시적 중국어 매핑 표 + Lookup | 동작이 표에 그대로 보인다. 런타임 CLDR 버전과 무관 | `zh-US`, `zh-MY` 같은 경우를 직접 정해야 한다. CLDR 관례와 어긋날 수 있다 |
| C. 직접 파싱 + `@formatjs/intl-localematcher` best fit | CLDR 거리 기반이라 `yue` → `zh-Hant` 같은 경우도 처리한다 | 의존성과 약 13 KB(gzip)가 늘어난다. 거리 계산 때문에 "목록에서 처음 지원되는 것"과 결과가 다를 수 있다. 예: `['fr','zh-HK','ja']`에서 best fit은 `zh-Hant`, lookup은 `ja`. 입력 검증이 따로 필요하다 |

## 5. 브라우저가 실제로 보내는 값

- **Chromium**: `HttpUtil::GenerateAcceptLanguageHeader`([net/http/http_util.cc](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/net/http/http_util.cc), main `d411dbd1402b40d7d28a0c1720c777e85ec71c36`)는 첫 항목에 q를 붙이지 않고, 이후 항목마다 q를 0.1씩 내린다. 최저값은 0.1이다(`kQvalueDecrement10 = 1`). 언어 목록은 사용자 설정에서 온다. Chrome UI의 중국어 로캘 코드는 `zh-CN`/`zh-TW`이고, `l10n_util.cc`는 표시할 때 이를 `zh-Hans`/`zh-Hant`로 바꾼다. 그래서 Chrome 헤더에는 **스크립트 없는 `zh-TW`, `zh-CN`, `zh-HK`, `zh`** 가 주로 나온다(코드 + MDN 근거. 실제 기기 표본은 수집하지 않았다).
- MDN: "Some browsers, like Chrome and Safari, add language-only fallback tags in `Accept-Language`. For example, `en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7`" 그리고 "in Safari (always) and Chrome's incognito mode, only one language is listed."([MDN Accept-Language](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language), 2025-07-04 수정본)
- **Chrome Accept-Language Reduction**: [Intent to Ship (HTTP-only)](https://groups.google.com/a/chromium.org/g/blink-dev/c/NBEBB81RjaI)은 가장 선호하는 언어 하나만 보내는 안이다. 지역이 붙은 경우 기본 언어를 낮은 q로 덧붙인다(예: `en-US, en;q=0.9`). M136 롤아웃을 목표로 했다. 실제로 출시됐는지는 이번 조사에서 확인하지 못했다. 출시됐다면 헤더 두 번째 이후의 언어에 기대는 매칭은 효과가 줄어든다.
- **Safari / WebKit (macOS, iOS)**: `navigator.language` 계열은 `CFLocaleCopyPreferredLanguages()`의 시스템 언어(예: `zh-Hant-TW`, `zh-Hans-CN`, `zh-Hant-HK`)를 `CFLocaleCreateCanonicalLanguageIdentifierFromString`으로 정규화해서 쓴다. 지문 수집을 줄이려고 `NSLocale minimizedLanguagesFromLanguages:`로 최소화하기도 한다([Source/WTF/wtf/cf/LanguageCF.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WTF/wtf/cf/LanguageCF.cpp), [LanguageCocoa.mm](https://github.com/WebKit/WebKit/blob/main/Source/WTF/wtf/cocoa/LanguageCocoa.mm)). 다만 같은 파일 주석에 "This should probably match what is sent by the network layer as Accept-Language, but currently, that's implemented separately."라고 적혀 있다. HTTP 헤더는 CFNetwork가 따로 만들며, 그 코드는 공개되어 있지 않다. [WebKit bug 146121](https://bugs.webkit.org/show_bug.cgi?id=146121)(2015-06, 회귀 버그)의 보고에 따르면 시스템 언어가 번체(홍콩·대만)일 때 `navigator.language`가 `zh-hant`(지역 없음)를 반환했다. 그 전에는 둘 다 `zh-tw`를 반환했다. 결론: Safari는 `zh-Hant-TW`, `zh-Hant`, `zh-TW`, `zh-HK` 같은 형태를 모두 보낼 수 있다. 정확한 형태는 OS 버전과 최소화 정책에 따라 달라질 수 있다. 실제 기기 표본 확인이 필요하다(미확인).
- 함의(추론): 스크립트가 있는 형태(`zh-Hant-*`)와 없는 형태(`zh-TW` 등)가 모두 들어온다. Lookup만 쓰면 Chrome 계열 중국어 사용자 대부분이 `en`으로 떨어진다.

## 6. 크롤러

- **Googlebot**: "the crawler sends HTTP requests without setting `Accept-Language` in the request header." 기본 IP는 미국 기반이다. Google은 "separate locale URL configurations and annotating them with rel="alternate" hreflang annotations"를 권장한다([Locale-adaptive pages](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages)). 2015년 블로그는 locale-aware crawling(헤더를 붙여 크롤링)을 예고했다. 하지만 현행 문서에는 헤더를 보내지 않는다고 적혀 있다.
- 그 밖의 크롤러(Bing, 소셜 미리보기 봇 등)가 어떤 헤더를 보내는지는 이번에 1차 출처로 확인하지 못했다.
- 함의(사실 기반): 헤더가 없는 요청은 기본값(`en`)을 받는다. 로캘별 콘텐츠를 색인시키려면 헤더 협상과 별개로 로캘을 URL로 구분할 수 있어야 한다. 이 결정은 다른 티켓의 범위일 수 있다.

## 7. 중국어 변형 매핑: 관례 정리

| 요청 태그 | CLDR 관례 귀결 | 근거 |
| --- | --- | --- |
| `zh` | zh-Hans | likely `zh → zh_Hans_CN` |
| `zh-CN` | zh-Hans | `zh` 규칙 → `zh-Hans-CN` |
| `zh-SG` | zh-Hans | `zh` 규칙 → `zh-Hans-SG` |
| `zh-TW` | zh-Hant | likely `zh_TW → zh_Hant_TW` |
| `zh-HK` | zh-Hant | likely `zh_HK → zh_Hant_HK` |
| `zh-MO` | zh-Hant | likely `zh_MO → zh_Hant_MO`, 상속 부모 `zh_Hant_HK` |
| `zh-Hans-*` | zh-Hans | 명시된 스크립트 |
| `zh-Hant-*` | zh-Hant | 명시된 스크립트 |
| (참고) `zh-US`, `zh-AU`, `zh-MY` | zh-Hant, zh-Hant, zh-Hans | CLDR likely subtags. 직접 매핑 표를 만든다면 판단할 지점 |

## 8. 남은 불확실성

- 실제 Safari/iOS와 Chrome/macOS가 보내는 중국어 `Accept-Language` 표본(실제 기기 기준)은 수집하지 못했다.
- Chrome Accept-Language Reduction이 기본으로 출시됐는지, 출시됐다면 어느 마일스톤부터인지 확인하지 못했다.
- 배포된 Cloudflare 런타임의 ICU/CLDR 버전은 문서에 없다. 로컬 workerd 결과로 추정했다.

## 출처

- RFC 9110: https://www.rfc-editor.org/rfc/rfc9110
- RFC 4647: https://www.rfc-editor.org/rfc/rfc4647
- CLDR likelySubtags.xml: https://github.com/unicode-org/cldr/blob/main/common/supplemental/likelySubtags.xml
- CLDR supplementalData.xml: https://github.com/unicode-org/cldr/blob/main/common/supplemental/supplementalData.xml
- CLDR languageInfo.xml: https://github.com/unicode-org/cldr/blob/main/common/supplemental/languageInfo.xml
- UTS #35: https://www.unicode.org/reports/tr35/
- Cloudflare Workers Web standards: https://developers.cloudflare.com/workers/runtime-apis/web-standards/
- TC39 Intl.LocaleMatcher: https://github.com/tc39/proposal-intl-localematcher
- `@formatjs/intl-localematcher`: https://www.npmjs.com/package/@formatjs/intl-localematcher , https://formatjs.github.io/docs/polyfills/intl-localematcher/
- Chromium http_util.cc: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/net/http/http_util.cc
- Chromium l10n_util.cc: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/ui/base/l10n/l10n_util.cc
- Chrome Accept-Language Reduction intent: https://groups.google.com/a/chromium.org/g/blink-dev/c/NBEBB81RjaI
- WebKit LanguageCF.cpp: https://github.com/WebKit/WebKit/blob/main/Source/WTF/wtf/cf/LanguageCF.cpp
- WebKit bug 146121: https://bugs.webkit.org/show_bug.cgi?id=146121
- MDN Accept-Language: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language
- Google locale-adaptive pages: https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages

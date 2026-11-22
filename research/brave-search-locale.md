# Brave Search API 언어·지역 매개변수와 다섯 로캘 대응 조사

- 티켓: https://github.com/illuwa-soft/debate-agent/issues/16
- 시작 기준: `origin/main` `b756940e064b21a92b4ba54a9423252103329435`
- 조사일: 2026-11-23
- 범위: 사실 조사만 했다. 앱이 어떤 값을 쓸지는 정하지 않았다. 그 결정은 issue 17 "근거 검색어와 결과의 언어"에서 한다.
- 방법: Brave 공식 문서 페이지를 `curl`로 받아 서버 렌더링된 HTML과 페이지에 내장된 OpenAPI 스키마를 읽었다. Brave API를 직접 호출하지 않았고 `BRAVE_API_KEY`도 쓰지 않았다. 그래서 실제 응답 동작은 관찰하지 못했다.
- 현재 코드: `workers/agents/webSearch.ts`는 `https://api.search.brave.com/res/v1/web/search`에 `q`, `count=5`, `extra_snippets=true`만 보낸다. 언어·지역 매개변수는 보내지 않는다.

## 1차 출처

- [API reference: Web search `GET /v1/web/search`](https://api-dashboard.search.brave.com/api-reference/web/search/get): 매개변수 표, 그리고 페이지에 내장된 OpenAPI 스키마(`Language-Input`, `MarketCodes` 등)를 봤다. 아래에서 "레퍼런스"라고 부른다.
- [Web Search 서비스 문서](https://api-dashboard.search.brave.com/documentation/services/web-search): "Country and Language Targeting" 절을 봤다. 아래에서 "가이드"라고 부른다. 예전 주소 `https://api-dashboard.search.brave.com/app/documentation/web-search/query`와 `.../web-search/codes`도 같은 내용을 돌려준다(HTTP 200, `<title>Web Search - Brave Search API`).
- [Search operators 문서](https://api-dashboard.search.brave.com/documentation/resources/search-operators): `lang:`, `loc:` 연산자를 봤다.

## 요약

1. 웹 검색의 언어·지역 매개변수는 query 매개변수 `country`, `search_lang`, `ui_lang` 세 개다. 생략하면 기본값이 적용된다. 기본값은 `country="US"`, `search_lang="en"`, `ui_lang="en-US"`다(레퍼런스).
2. 거르는지, 순위만 조정하는지에 대한 문서 표현은 이렇다. `search_lang`는 가이드에 "Filter results by content language"라고 적혀 있다. `country`는 "Target results from specific countries"와 "The 2 character country code where the search results come from"이라고만 적혀 있다. `ui_lang`는 "Set the preferred language for response metadata"다. 엄격하게 거르는 필터인지, 순위 가중치인지는 어느 매개변수에 대해서도 명시되어 있지 않다(**미확인**).
3. `search_lang`의 중국어는 `zh-hans`(간체)와 `zh-hant`(번체) 두 값으로 나뉜다. 일본어는 `ja`와 `jp`가 **둘 다** 허용 목록에 있다. 두 값이 어떻게 다른지는 문서에 없다(**미확인**). 한국어는 `ko`, 영어는 `en` 또는 `en-gb`다.
4. `ui_lang`는 `<language>-<COUNTRY>` 형식의 마켓 코드다. 스크립트 서브태그(`Hans`/`Hant`)는 없다. 중국어는 `zh-CN`, `zh-HK`, `zh-TW`, 일본어는 `ja-JP`, 한국어는 `ko-KR`이다.
5. 검색어 언어와 매개변수가 서로 다를 때의 동작은 문서에 없다(**미문서화**). 다만 응답에 감지된 검색어 언어 `query.language.main`이 들어 있다(레퍼런스).

## 1. 매개변수별 의미

### `country`

- 레퍼런스 원문: "The 2 character country code where the search results come from." 타입은 `enum<string>`, 기본값은 `"US"`다.
- 가이드 원문: "**Country**: Target results from specific countries using 2-character country codes"
- 허용값 전체(레퍼런스 원문 순서): `AR`, `AU`, `AT`, `BE`, `BR`, `CA`, `CL`, `DK`, `FI`, `FR`, `DE`, `GR`, `HK`, `IN`, `ID`, `IT`, `JP`, `KR`, `MY`, `MX`, `NL`, `NZ`, `NO`, `CN`, `PL`, `PT`, `PH`, `RU`, `SA`, `ZA`, `ES`, `SE`, `CH`, `TW`, `TR`, `GB`, `US`, `ALL`
- `ALL`이 무엇을 뜻하는지는 레퍼런스에 설명이 없다(**미확인**). 국가를 지정하지 않는 값으로 보이지만 추론일 뿐이다.
- 결과를 해당 국가로 제한하는지, 해당 국가 결과를 우대하는지는 문서에 없다(**미확인**).

### `search_lang`

- 레퍼런스 원문: "The 2 or more character language code for which the search results are provided." 타입은 `enum<string>`(스키마 이름 `Language-Input`, 제목 "Search language"), 기본값은 `"en"`이다.
- 가이드 원문: "**Search Language**: Filter results by content language"
- 허용값 전체(레퍼런스 원문 순서, 52개): `ar`, `eu`, `bn`, `bg`, `ca`, `zh-hans`, `zh-hant`, `hr`, `cs`, `da`, `nl`, `en`, `en-gb`, `et`, `fi`, `fr`, `gl`, `de`, `el`, `gu`, `he`, `hi`, `hu`, `is`, `it`, `ja`, `jp`, `kn`, `ko`, `lv`, `lt`, `ms`, `ml`, `mr`, `nb`, `pl`, `pt-br`, `pt-pt`, `pa`, `ro`, `ru`, `sr`, `sk`, `sl`, `es`, `sv`, `ta`, `te`, `th`, `tr`, `uk`, `vi`
- 값은 모두 소문자이고 BCP 47 표기와 다르다. 예를 들어 `zh-Hans`가 아니라 `zh-hans`다. 대소문자를 구분해 검사하는지는 문서에 없다(**미확인**).
- 스크립트 없는 `zh`는 허용 목록에 **없다**.
- 가이드는 "Filter"라는 낱말을 쓴다. 하지만 지정 언어가 아닌 문서가 완전히 빠지는지는 문서로 확인되지 않는다(**미확인**).

### `ui_lang`

- 레퍼런스 원문: "User interface language preferred in response. Usually of the format `<language_code>-<country_code>`. For more, see [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#name-accept-language)." 타입은 `enum<string>`(스키마 이름 `MarketCodes`), 기본값은 `"en-US"`다.
- 가이드 원문: "**UI Language**: Set the preferred language for response metadata"
- 허용값 전체(레퍼런스 원문 순서, 39개): `es-AR`, `en-AU`, `de-AT`, `nl-BE`, `fr-BE`, `pt-BR`, `en-CA`, `fr-CA`, `es-CL`, `da-DK`, `fi-FI`, `fr-FR`, `de-DE`, `el-GR`, `zh-HK`, `en-IN`, `en-ID`, `it-IT`, `ja-JP`, `ko-KR`, `en-MY`, `es-MX`, `nl-NL`, `en-NZ`, `no-NO`, `zh-CN`, `pl-PL`, `en-PH`, `ru-RU`, `en-ZA`, `es-ES`, `sv-SE`, `fr-CH`, `de-CH`, `zh-TW`, `tr-TR`, `en-GB`, `en-US`, `es-US`
- 가이드 표현으로 보면 결과 집합이 아니라 응답 메타데이터의 언어에 관한 값이다. "response metadata"가 정확히 어떤 필드를 가리키는지는 문서에 없다(**미확인**).

### 그 밖의 언어·지역 관련 입력

- 위치 헤더(레퍼런스): `x-loc-lat`, `x-loc-long`("to provide relevant local results"), `x-loc-timezone`, `x-loc-city`, `x-loc-state`, `x-loc-state-name`, `x-loc-country`("The two letter country code for the client's country", ISO 3166-1 alpha-2, 249개 값), `x-loc-postal-code`. 이 헤더들은 클라이언트 위치를 알려 지역 결과에 쓰이는 값이다. 언어 매개변수가 아니다.
- 검색 연산자(Search operators 문서): `q` 안에 `lang:` / `language:`, `loc:` / `location:`을 쓸 수 있다.
  - `lang:` 원문: "Returns web pages written in the specified language. The language code must be in ISO 639-1 two-letter format." 문서가 예로 든 흔한 코드는 `en`, `es`, `fr`, `de`, `ja`, `zh`다. 이 연산자의 중국어 코드는 `zh` 하나뿐이고, 번체와 간체를 구분하는 방법은 문서에 없다(**미확인**).
  - `loc:` 원문: "Returns web pages from a specific country or region. The country code must be in ISO 3166-1 alpha-2 format."
  - 레퍼런스의 `operators` 매개변수("Whether to apply search operators", 기본값 `true`)와 `operators_fallback` 매개변수("Whether to try relaxed operator matching first, falling back to the original results if no matches succeed", 기본값 `false`)가 연산자 적용을 제어한다.
- Local POIs 엔드포인트(`/local/pois`, 웹 검색과 다른 엔드포인트)에도 `search_lang`("Search language preference (ISO 639-1, default: `en`)")와 `ui_lang`("UI language for response (e.g., `en-US`)")이 있다(가이드). 이 조사의 대상 엔드포인트는 아니다.

## 2. 다섯 로캘과 허용값의 대응(문서상 존재 여부만)

허용 목록에 같은 언어의 값이 있는지만 표로 정리했다. 어떤 값을 고를지는 issue 17에서 정한다.

| 앱 로캘 | `search_lang` 후보 | `ui_lang` 후보 | `country` 후보 |
| --- | --- | --- | --- |
| `ko` | `ko` | `ko-KR` | `KR` |
| `en` | `en`, `en-gb` | `en-US`, `en-GB`, `en-AU`, `en-CA`, `en-IN`, `en-ID`, `en-MY`, `en-NZ`, `en-PH`, `en-ZA` | `US`, `GB` 등 |
| `ja` | `ja`, `jp`(둘 다 목록에 있음, 차이는 미확인) | `ja-JP` | `JP` |
| `zh-Hant` | `zh-hant` | `zh-TW`, `zh-HK` | `TW`, `HK` |
| `zh-Hans` | `zh-hans` | `zh-CN` | `CN` |

- `search_lang`만 스크립트로 번체와 간체를 구분한다. `ui_lang`과 `country`는 지역으로 구분하고, 스크립트 값은 따로 없다.
- `ui_lang`에 `zh-SG`, `zh-MO`, 스크립트 없는 `zh`는 없다. `country`에 `SG`, `MO`도 없다.

## 3. 생략했을 때의 기본 동작

- 레퍼런스에 따르면 세 매개변수 모두 필수가 아니다. 생략하면 다음 기본값이 적용된다.
  - `country`: `"US"`
  - `search_lang`: `"en"`
  - `ui_lang`: `"en-US"`
- 따라서 현재 코드(`q`, `count`, `extra_snippets`만 보냄)는 문서상 `country=US`, `search_lang=en`, `ui_lang=en-US`로 요청한 것과 같다. 서버가 생략된 값을 기본값으로 처리하는지, 아니면 검색어 언어 감지 등으로 다르게 처리하는지는 문서에 없다(**미확인**). API를 호출해 관찰하지 않았다.

## 4. 검색어 언어와 매개변수가 어긋날 때

- **미문서화.** 예를 들어 한국어 검색어에 `search_lang=en`을 주는 경우처럼, 검색어 언어와 `search_lang`, `country`가 서로 다를 때 결과가 어떻게 되는지 다룬 문장을 레퍼런스, 가이드, Search operators 문서 어디에서도 찾지 못했다.
- 관련된 문서상 사실은 다음과 같다(레퍼런스 응답 스키마).
  - `query.language`: "The detected language of the query." 하위 필드 `query.language.main`은 "The main language seen in the string."이다.
  - `query.country`: "The country code for the query."
  - `query.header_country`: "The country from request headers."
  - `query.should_fallback`: "Whether to fallback to alternative ranking."
  - 이 필드들이 어긋남을 어떻게 처리하는지 설명한 문장은 없다.

## 미확인 항목 모음

- `search_lang`, `country`가 엄격한 필터인지 순위 가중치인지. 가이드는 `search_lang`에 "Filter"라는 낱말을 쓰지만 동작을 정의하지 않는다.
- `search_lang`의 `ja`와 `jp` 차이.
- `country=ALL`의 의미.
- 허용 목록 밖의 값(예: `search_lang=zh`, `ui_lang=zh-SG`)이나 대소문자가 다른 값(`zh-Hant`)을 보냈을 때의 동작. 오류인지, 무시되는지, 기본값으로 바뀌는지.
- 매개변수를 생략했을 때 서버가 실제로 기본값을 쓰는지.
- `ui_lang`이 영향을 주는 "response metadata"의 범위.
- 검색어 언어와 매개변수가 어긋날 때의 결과.
- `lang:` 연산자로 중국어 번체와 간체를 구분하는 방법.

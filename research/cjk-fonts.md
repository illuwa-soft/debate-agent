# 일본어·중국어 폰트 조사

- 티켓: https://github.com/illuwa-soft/debate-agent/issues/4
- 시작 기준: `origin/main` `aa1560df01b4b37592a14b9e388b6b4f6284396c`
- 조사일: 2026-11-22
- 성격: 사실 조사. 폰트를 고르는 결정은 하지 않고 트레이드오프만 정리한다.

## 질문

현재 폰트(Do Hyeon, Gothic A1)는 한글 중심이다. ja, zh-Hant, zh-Hans 화면에 맞는 폰트 후보는 무엇인가? 후보별로 fontsource 제공 여부, 유니코드 범위별 분할, 시스템 폰트 스택을 확인하고, 로캘별 전송량과 렌더링에 주는 영향을 본다.

## 현재 상태 (repo 근거)

- `package.json`: `@fontsource/do-hyeon@^5.3.0`, `@fontsource/gothic-a1@^5.3.0`
- `app/app.css`
  - `@import '@fontsource/gothic-a1/400.css'`, `700.css`, `800.css`, `@import '@fontsource/do-hyeon/400.css'`
  - `--font-sans: 'Gothic A1', 'Apple SD Gothic Neo', sans-serif;`
  - `--font-led: 'Do Hyeon', 'Gothic A1', sans-serif;`
- `DESIGN.md` Typography
  - Display: Do Hyeon. LED 안내기 전용(Board Title, Board Row)이다.
  - Body: Gothic A1 400/700/800.
- 앞으로 화면 언어가 ko, en, ja, zh-Hant, zh-Hans 다섯 개가 된다. 전송량 판단에는 다음 조건이 걸린다.
  - 화면은 SSR on Cloudflare Workers다.
  - 모바일 우선이다.

## 측정 방법

- npm tarball을 `npm pack`으로 받아 설치 스크립트 없이 압축만 풀었다(`/tmp`). 측정에 쓴 정보는 두 가지다.
  - CSS의 `unicode-range`
  - woff2 파일의 실제 `cmap`(fontTools로 읽음)
- "샘플 전송량"은 로캘마다 UI 문장 하나를 정해 계산한 값이다(약 30~40자, 예: `お悩み相談所 相談員A 助言が届きました …`).
  - 그 문장의 글자가 걸리는 `unicode-range` 슬라이스 파일의 크기를 합산했다.
  - 실제 화면에서는 본문(사용자 고민·조언)에 따라 슬라이스가 더 늘어난다. 그래서 이 값은 **하한 추정**이다.
  - HTTP 압축과 캐시는 반영하지 않았다. woff2는 이미 압축된 형식이다.
- 버전: fontsource `5.3.x`. 패키지별 정확한 버전은 아래 표에 적었다.

## 1. Do Hyeon / Gothic A1의 커버리지

fontsource CSS의 `unicode-range`와 실제 글리프(`cmap`)가 서로 다르다. 이번 조사에서 가장 중요한 발견이다.

| 폰트            | CSS `unicode-range`가 선언한 범위                                    | 실제 글리프(cmap)                                                                                       |
| --------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Do Hyeon 5.3.0  | Latin 100%, Hangul 100%, Hiragana 97%, Katakana 96%, CJK 통합한자 2% | Hangul 2,437/11,172, ASCII 95/95, Latin-1 19/96, **Hiragana 0, Katakana 0, 한자 0**                     |
| Gothic A1 5.3.0 | Latin 100%, Hangul 100%, Kana 약 96%, CJK 통합한자 2%                | Hangul 11,172/11,172, ASCII·Latin-1 전부, **Hiragana 83/86, Katakana 86/90, 한자 0**, `々`(U+3005) 없음 |

정리하면 다음과 같다.

- **Latin(en)**: 둘 다 ASCII를 모두 커버한다. 다만 Do Hyeon은 Latin-1 보충 문자가 19자뿐이다(악센트 문자 대부분이 없음).
- **Kana(ja)**: Gothic A1은 대부분 커버한다. Do Hyeon에는 Kana가 없다.
- **Han(ja·zh 공통)**: 둘 다 한자가 0자다. ja·zh 화면의 한자는 전부 fallback 폰트로 그려진다.
- **Do Hyeon 한글도 2,437자뿐이다**(KS X 1001 수준). 지금 ko 화면에서도 드문 음절은 Gothic A1으로 fallback될 수 있다.
- **헛다운로드**: Do Hyeon CSS는 Kana를 포함한 범위를 선언하지만 해당 파일에는 Kana 글리프가 없다.
  - MDN은 "If the page doesn't use any character in this range, the font is not downloaded; if it uses at least one, the whole font is downloaded."라고 설명한다. 다운로드 여부는 글리프 유무가 아니라 `unicode-range`로 정해진다는 뜻이다.
  - 측정 결과, ja 샘플을 `--font-led`로 그리면 Do Hyeon 슬라이스 10개(약 77KB)를 받는다. 그런데 그 안에서 쓸 글리프는 Latin과 숫자 정도다.
  - zh 샘플은 Do Hyeon 7~8개 파일(53~60KB)을 받고, 23~25자가 커버되지 않는다.
- **글꼴 혼용**: 현재 스택을 ja에 그대로 쓰면 글자 종류마다 다른 폰트가 섞인다.
  - Kana는 Gothic A1(한국 폰트의 가나 디자인)으로 그려진다.
  - 한자는 `Apple SD Gothic Neo`나 브라우저 기본 `sans-serif` fallback으로 그려진다.

## 2. Han unification: ja / zh-Hant / zh-Hans가 서로 다른 폰트를 써야 하는 이유

- Unicode는 지역마다 모양이 다른 한자를 같은 코드포인트로 통합했다(Han unification). Unicode FAQ의 설명은 다음과 같다.
  - "This is a font issue, not a character encoding issue."
  - 일본 환경에서는 "should use a font designed explicitly for Japanese rather than a generic Unihan font".
  - Noto Sans CJK / Source Han Sans 같은 Pan-CJK 폰트는 "more than one glyph per code point"를 갖는다.
  - 출처: https://www.unicode.org/faq/han_cjk.html
- W3C clreq도 같은 점을 짚는다.
  - "Different glyphs are used in different regions."
  - 조판 규칙은 간체/번체가 아니라 "region" 기준으로 구분하라고 권한다.
  - 문장부호에 대해서는 "we use typefaces corresponding to the locale of the written text"라고 쓴다.
  - 출처: https://www.w3.org/TR/clreq/
- 직접 측정: fontsource 가변 폰트 Noto Sans JP/SC/TC에서 같은 코드포인트의 글리프 윤곽을 해시로 비교했다.

  | 글자      | JP       | SC       | TC       | 결과              |
  | --------- | -------- | -------- | -------- | ----------------- |
  | 骨 U+9AA8 | 56815b08 | e946e1d6 | 166b025b | 세 지역 모두 다름 |
  | 誤 U+8AA4 | cf70a786 | d5011fd2 | 7d9fa334 | 세 지역 모두 다름 |
  | 直 U+76F4 | f4bc1c7e | c8985572 | c8985572 | JP만 다름         |
  | 説 U+8AAC | 1ee01c9b | ff9d537e | ff9d537e | JP만 다름         |
  | 角 U+89D2 | 191bf47d | f6904b55 | 191bf47d | SC만 다름         |
  | 温 U+6E29 | 동일     | 동일     | 동일     | 같음              |
  - 해시가 다르다는 것은 윤곽 데이터가 다르다는 뜻일 뿐, 반드시 눈에 띄게 다르다는 뜻은 아니다. 다만 骨·直·角은 지역 자형 차이를 보여 줄 때 널리 쓰이는 예다.
  - **영향**: 한 폰트로 세 로캘을 모두 그리면 둘 중 한 로캘 이상에서 "다른 나라 자형"이 나온다. 예를 들어 SC 폰트를 zh-Hant에 쓰면 骨·誤가 대륙 자형으로 보인다.

- Noto CJK 저장소는 지역별 Subset OTF(China, Taiwan, Hong Kong, Japan, Korea)를 따로 배포한다. 한 폰트 안에서 다른 지역 자형을 쓰려면 "language tagging and the OpenType 'locl' GSUB feature"가 필요하다고 적혀 있다.
  - 출처: https://github.com/notofonts/noto-cjk/blob/main/Sans/README.md
  - fontsource와 Google Fonts는 Noto Sans JP/SC/TC/HK를 **별도 패밀리**로 제공한다. 지역 자형이 기본값으로 박혀 있는 형태다.

## 3. 후보와 fontsource 제공 여부

라이선스는 모두 fontsource API/패키지 `license` 필드 기준이며 전부 `OFL-1.1`이다. "400 슬라이스 합계"는 400 굵기 woff2 파일 전체(모든 언어 서브셋)의 합이다. 실제로는 `unicode-range` 덕분에 이 중 일부만 받는다.

| 후보                | fontsource 패키지                                                                 | 대상          | 굵기                    | 가변         | 400 슬라이스 수 / 합계 | 비고                                                                                             |
| ------------------- | --------------------------------------------------------------------------------- | ------------- | ----------------------- | ------------ | ---------------------- | ------------------------------------------------------------------------------------------------ |
| Noto Sans JP        | `@fontsource/noto-sans-jp` 5.3.1, `@fontsource-variable/noto-sans-jp`             | ja            | 100–900                 | O            | 124 / 4.0MB            | Kana·한자 12,747자                                                                               |
| Noto Sans TC        | `@fontsource/noto-sans-tc` 5.3.1, `-variable`                                     | zh-Hant(대만) | 100–900                 | O            | 108 / 3.3MB            | 한자 10,869자, Bopomofo 43                                                                       |
| Noto Sans SC        | `@fontsource/noto-sans-sc` 5.3.1, `-variable`                                     | zh-Hans       | 100–900                 | O            | 101 / 3.5MB            | 한자 12,242자                                                                                    |
| Noto Sans HK        | `@fontsource/noto-sans-hk` 5.3.1                                                  | zh-Hant-HK    | 100–900                 | O            | 109 / 4.1MB            | 홍콩 자형                                                                                        |
| LINE Seed JP        | `@fontsource/line-seed-jp` 5.3.2                                                  | ja            | 100, 400, 700, 800      | X            | 124 / 3.5MB            | 한글 없음                                                                                        |
| M PLUS 1p           | `@fontsource/m-plus-1p` 5.3.0                                                     | ja            | 100–900(7단계)          | X            | 126 / 1.7MB            | Pretendard JP의 가나 기반                                                                        |
| M PLUS Rounded 1c   | `@fontsource/m-plus-rounded-1c` 5.3.0                                             | ja            | 7단계                   | X            | 126 / 2.5MB            | 둥근 꼴                                                                                          |
| Zen Kaku Gothic New | `@fontsource/zen-kaku-gothic-new` 5.3.1                                           | ja            | 300, 400, 500, 700, 900 | X            | 121 / 2.4MB            | 800 없음                                                                                         |
| DotGothic16         | `@fontsource/dotgothic16` 5.3.1                                                   | ja (display)  | 400                     | X            | 123 / 1.1MB            | 도트 꼴. LED 역할 후보로 참고용. 한자 61% 범위 선언                                              |
| Noto Sans KR        | `@fontsource/noto-sans-kr` 5.3.1                                                  | (비교용)      | 100–900                 | O            | 124 / 2.4MB            | 한국 자형 한자 4,619자. ja·zh용으로는 부적합                                                     |
| Pretendard JP       | **fontsource에 없음**(`@fontsource/pretendard-jp` 404). npm `pretendard-jp` 1.3.9 | ja            | 9단계                   | O(가변 제공) | 미측정                 | OFL. README에 따르면 가나는 M PLUS 1p 기반이고 dynamic subset CSS를 제공한다. 중국어 언급은 없다 |

참고 사항은 다음과 같다.

- DESIGN.md는 본문에 400/700/800을 쓴다. 800이 없는 후보(Zen Kaku Gothic New)는 900으로 대체하거나 합성 굵기가 필요하다.
- zh용 Do Hyeon 대응(LED 역할)을 하는 fontsource 패키지는 이번 조사 범위에서 찾지 못했다. ja용으로는 DotGothic16 정도다.
- 출처
  - https://fontsource.org/fonts/noto-sans-jp
  - https://api.fontsource.org/v1/fonts/noto-sans-jp (`subsets`, `weights`, `license`, `variable` 필드. 다른 패키지도 같은 경로)
  - https://github.com/orioncactus/pretendard

## 4. 유니코드 범위별 분할 방식

- fontsource 기본 CSS는 `unicode-range`로 슬라이스를 나눈다. fontsource 문서의 설명은 다음과 같다.
  - "The default CSS utilises the `unicode-range` property to only load the characters that are used on the page"
  - 개별 subset import는 "We do not recommend using this method unless you have a specific reason to do so."
  - 출처: https://fontsource.org/docs/getting-started/subsets
- 측정해 보니 CJK 패키지는 Google Fonts와 같은 구조로 쪼개져 있다(fontsource API `type: google`).
  - 번호 슬라이스 약 100~120개(`noto-sans-jp-0-400-normal.woff2` … `-119-`)
  - 이름 슬라이스(`latin`, `latin-ext`, `cyrillic` 등)
- Google Fonts는 사용 빈도를 학습해 슬라이스를 나눈다. 일본어 출시 글의 설명은 다음과 같다.
  - "the first 3,000 characters into 20 slices"
  - 전체 폰트를 보내는 방식보다 다운로드가 약 80% 줄었다.
  - 출처: https://developers.googleblog.com/en/google-fonts-launches-japanese-support/ , 한국어: https://developers.googleblog.com/en/google-fonts-launches-korean-support/
- 이름 서브셋 파일(`japanese`, `chinese-traditional` 등)을 통째로 쓰면 크기가 크다. 기본 CSS와 달리 MB 단위를 한 번에 받는다.

  | 파일                                                | 크기   |
  | --------------------------------------------------- | ------ |
  | `noto-sans-jp-japanese-400-normal.woff2`            | 1.13MB |
  | `noto-sans-sc-chinese-simplified-400-normal.woff2`  | 1.14MB |
  | `noto-sans-tc-chinese-traditional-400-normal.woff2` | 1.00MB |

- 모든 fontsource CSS에는 `font-display: swap`이 들어 있다.

## 5. 로캘별 샘플 전송량 (측정값, 하한 추정)

UI 샘플 문장 하나(30~40자)를 기준으로, 브라우저가 받을 슬라이스를 합산했다.

| 로캘 / 스택                            | 파일 수 | 전송량 |
| -------------------------------------- | ------- | ------ |
| ko: Gothic A1 400+700+800 (현재)       | 18      | 194KB  |
| ko: Do Hyeon 400 (현재)                | 6       | 57KB   |
| ja: Noto Sans JP 정적 400+700+800      | 42      | 520KB  |
| ja: Noto Sans JP **가변**(`wght.css`)  | 14      | 312KB  |
| ja: LINE Seed JP 400+700+800           | 42      | 755KB  |
| ja: M PLUS 1p 400+700+800              | 42      | 367KB  |
| ja: Zen Kaku Gothic New 400+700+900    | 42      | 371KB  |
| ja: DotGothic16 400 (display)          | 14      | 78KB   |
| zh-Hant: Noto Sans TC 정적 400+700+800 | 27      | 879KB  |
| zh-Hant: Noto Sans TC 가변             | 9       | 542KB  |
| zh-Hans: Noto Sans SC 정적 400+700+800 | 27      | 777KB  |
| zh-Hans: Noto Sans SC 가변             | 9       | 477KB  |

관찰한 점은 다음과 같다.

- 같은 UI 문장이라도 ja·zh는 ko보다 2~4배 크다. 중국어 슬라이스는 파일 하나가 30~60KB 수준이라 조각당 크기가 크다.
- 굵기 3개를 정적 폰트로 쓰면 파일 수와 전송량이 굵기 수만큼 곱해진다. 가변 폰트는 축 하나로 묶여 약 40% 줄었다(JP 520KB에서 312KB, TC 879KB에서 542KB).
- `unicode-range`는 해당 글자가 실제로 쓰일 때만 받는다. 그래서 `:lang()`으로 폰트를 분리하지 않아도 ko 화면이 JP/SC/TC 파일을 받지는 않는다.
  - 예외가 있다. 한자나 가나, 전각 문자가 나오면 그 범위를 선언한 모든 패밀리의 슬라이스를 받는다. 1절의 Do Hyeon 사례가 그렇다.
  - 스택에 CJK 패밀리를 여러 개 나열하면, 앞 폰트가 해당 글자를 커버하지 않는 경우 뒤 폰트의 슬라이스까지 추가로 받을 수 있다.
- 실제 대화 본문(LLM 응답)은 글자 수가 많고 글자 종류가 다양하다. 그래서 위 수치보다 슬라이스 수가 늘어난다. 상한은 해당 CSS 집합의 슬라이스 전부다.

  | CSS 집합          | 슬라이스 전부 |
  | ----------------- | ------------- |
  | Noto Sans JP 가변 | 5.2MB         |
  | Noto Sans TC 가변 | 4.1MB         |
  | Noto Sans SC 가변 | 4.3MB         |

## 6. 시스템 폰트 스택 (웹폰트를 받지 않는 선택지)

| 플랫폼                             | ja                                  | zh-Hant(대만)                         | zh-Hans                            | 출처                       |
| ---------------------------------- | ----------------------------------- | ------------------------------------- | ---------------------------------- | -------------------------- |
| iOS/macOS 권장(Apple Pages 도움말) | Hiragino Sans                       | PingFang TC (HK·마카오는 PingFang HK) | PingFang SC                        | Apple Pages 도움말         |
| Windows 11 기본 설치               | Yu Gothic / Yu Gothic UI, MS Gothic | Microsoft JhengHei (UI)               | Microsoft YaHei (UI), SimSun       | Windows 11 font list       |
| Windows 11 선택 설치(FOD)          | Meiryo, BIZ UDGothic, Yu Mincho 등  | PMingLiU, MingLiU, DFKai-SB           | DengXian, SimHei, KaiTi, FangSong  | Windows 11 font list       |
| Android(AOSP)                      | (clreq 표에 ja 없음)                | Noto Sans CJK TC (system fallback)    | Noto Sans CJK SC (system fallback) | clreq system font mappings |

출처는 다음과 같다.

- Apple Pages 도움말: https://support.apple.com/guide/pages-iphone/format-chinese-japanese-or-korean-text-tanfbd4156e/ios
- Windows 11 font list: https://learn.microsoft.com/en-us/typography/fonts/windows_11_font_list
  - 참고로 Meiryo는 Windows 11에서 기본 목록이 아니라 Japanese Supplemental Fonts(FOD) 쪽에 올라 있다.
- clreq system font mappings: https://w3c.github.io/clreq/others/system-font-mappings.html (Last verified 2026-09-03)

플랫폼별 주의점은 다음과 같다.

- W3C clreq 매핑 페이지는 iOS/iPadOS의 중국어 패밀리(PingFang SC/TC 등)를 "Downloadable"로 분류한다. 그리고 "not tagged as an iOS system font"라서 이름으로 존재를 가정하지 말라고 경고한다. macOS에서도 PingFang SC/TC를 Downloadable로 적고 있다.
  - 반면 Apple 도움말은 PingFang을 권장 폰트로 소개한다.
  - 두 출처의 분류가 다르다. `font-family: "PingFang TC"`처럼 이름을 지정했을 때 실제로 잡히는지는 기기에서 확인해야 한다.
- iOS 18에서 PingFang 파일 위치와 형식이 바뀌었다는 개발자 포럼 보고가 있다(`PingFangUI.ttc`). 웹 CSS에 주는 영향은 확인하지 못했다.
  - https://developer.apple.com/forums/thread/758189
- CSS Fonts 4는 generic family(`sans-serif` 등)가 "the content language of the containing element"에 따라 서체를 고를 수 있다고 적는다. 즉 시스템 스택에서는 `lang` 속성이 fallback 자형을 좌우할 수 있다.
  - 동시에 `system-ui`에서는 lang이 표시 폰트에 영향을 주지 않을 수 있다고 적는다.
  - 출처: https://www.w3.org/TR/css-fonts-4/
- 트레이드오프는 다음과 같다.
  - 전송량: 0KB다.
  - 일관성: 플랫폼마다 모양이 달라 디자인 일관성이 떨어진다.
  - 굵기: 800 굵기가 없는 시스템 폰트가 많다(Yu Gothic은 Bold까지, Microsoft JhengHei/YaHei는 Light/Regular/Bold).
  - LED 역할: Do Hyeon을 대체할 display 성격의 시스템 폰트는 없다.

## 7. `lang` 기반 폰트 전환

- `:lang()`은 상위 요소에서 선언한 언어까지 인식한다. W3C는 이렇게 설명한다.
  - "This is the ideal way to style language fragments."
  - "recognizes the language of the content of an element even if the language is declared outside the element in question"
  - `[lang|="zh"]` 같은 속성 선택자는 "will only work for elements which carry a lang attribute."
  - 출처: https://www.w3.org/International/questions/qa-css-lang
- MDN에 따르면 `:lang()`은 암묵적 접두 매칭을 한다(`:lang(de-DE)`가 `de-Latn-DE`에도 매칭). 대소문자도 구분하지 않는다. 언어는 `lang` 속성, `<meta>`, HTTP 헤더를 조합해 정해진다.
  - 출처: https://developer.mozilla.org/en-US/docs/Web/CSS/:lang
  - 접두 규칙에 따르면 `:lang(zh)`도 `zh-Hant`에 매칭될 것으로 보이지만, MDN에 이 예시가 직접 나오지는 않는다.
- 적용 형태(예시, 결정 아님)
  - `<html lang="ja">` 등을 SSR에서 내보낸다.
  - `:lang(ja) { --font-sans: …; --font-led: …; }`처럼 CSS 변수를 로캘별로 덮어쓴다.
  - `--font-sans`/`--font-led` 토큰은 이미 있으므로 덮어쓰는 지점만 늘어난다.
- `lang` 값은 폰트 선택 말고도 다음에 영향을 준다.
  - generic fallback의 자형(6절)
  - 줄바꿈 규칙(`line-break`, `word-break`)
  - Pan-CJK 폰트의 `locl` 기능
- 폰트를 로캘별로 분리하지 않더라도 정확한 `lang`(특히 `zh-Hant`와 `zh-Hans` 구분)이 있어야 시스템 fallback이 맞는 자형을 고를 가능성이 생긴다.

## 8. 렌더링 영향

- `font-display: swap`(fontsource 기본) 상태에서는 시스템 폰트로 먼저 그린 뒤 웹폰트가 도착하면 바뀐다. 이때 FOUT와 레이아웃 이동이 생길 수 있다.
  - CJK는 슬라이스가 여러 개라서 글자별로 도착 시점이 달라진다. 그러면 한 줄 안에서 폰트가 부분적으로 바뀌는 현상이 생길 수 있다.
  - 이 현상은 브라우저 동작에 따른 추정이며, 실측하지는 않았다.
- `--font-led`는 Board Title/Row(8cqw, 6.9cqw)에 쓰인다. Do Hyeon이 ja·zh 글자를 갖고 있지 않으므로 LED 안내기 문구는 다음 둘 중 하나로 그려진다.
  - Gothic A1(Kana)
  - 시스템 fallback(한자)
  - 이렇게 되면 DESIGN.md가 정한 "점 격자 마스크" 인상이 Do Hyeon 기준으로 맞춰져 있어 시각 톤이 달라진다.
- 한국 폰트(Gothic A1)를 ja에 쓰면 Kana는 한국식 가나 디자인이 되고, 한자는 다른 폰트로 그려진다. 한 단어 안에서 디자인과 굵기가 섞이는 셈이다. 굵기는 Gothic A1 800과 시스템 Bold가 섞인다.

## 9. 라이선스

- 위 fontsource 후보는 전부 `OFL-1.1`이다(fontsource API `license` 필드와 각 `package.json`).
  - Do Hyeon과 Gothic A1도 OFL-1.1이다.
- Pretendard JP는 OFL이다. README의 설명은 "글꼴 단독 판매를 제외한 모든 상업적 행위 및 수정, 재배포가 가능합니다."이다.
  - 출처: https://github.com/orioncactus/pretendard
- 시스템 폰트는 앱이 배포하지 않으므로 웹 배포 라이선스 문제가 없다. 반대로, 각 OS 폰트 파일을 웹폰트로 재배포하는 것은 별개 문제이며 이 조사의 범위 밖이다.

## 트레이드오프 요약 (결정 아님)

| 선택지                                                   | 장점                                             | 단점                                                                                                                  |
| -------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| A. 로캘별 웹폰트(Noto Sans JP/TC/SC 가변)                | 지역 자형이 맞다. 굵기 100–900. 플랫폼 간 일관성 | UI 샘플 기준 300~550KB 이상이고, 본문에 따라 MB 단위까지 늘 수 있다. 패키지 의존성 3개 추가                           |
| B. 로캘별 정적 웹폰트(LINE Seed JP, M PLUS 1p 등, ja만)  | 개성 있는 일본어 디자인                          | zh 쪽 대응 후보가 따로 필요하다. 정적 굵기라 전송량이 곱해진다                                                        |
| C. 시스템 폰트 스택 + 정확한 `lang`                      | 전송량 0. 지역 자형은 OS가 처리                  | 플랫폼별로 모양이 다르다. 800 굵기와 LED 톤을 재현할 수 없다. iOS/macOS PingFang 존재를 가정하기 어렵다는 W3C 경고    |
| D. 혼합: 본문은 시스템, LED만 웹폰트(ja: DotGothic16 등) | 전송량이 작다(ja display 78KB)                   | zh용 LED 후보를 찾지 못했다. 디자인 검증이 필요하다                                                                   |
| 공통                                                     | —                                                | `--font-led`의 Do Hyeon이 ja·zh에서 글리프 없이 슬라이스만 받는 현상(약 50~77KB)은 어느 선택지에서도 따로 다뤄야 한다 |

## 미확인·한계

- 실기기(iOS Safari, Android Chrome, Windows Edge) 렌더링은 확인하지 않았다. 대상은 `lang`별 fallback 자형과 PingFang 이름 매칭이다.
- 샘플 전송량은 짧은 UI 문장 기준이다. 실제 LLM 응답 본문으로는 측정하지 않았다.
- Pretendard JP의 슬라이스 크기와 커버 문자 수는 측정하지 않았다.
- zh-Hant-HK(홍콩) 대응이 필요한지는 이 티켓의 범위 밖이다. Noto Sans HK가 fontsource에 있다는 사실만 기록한다.

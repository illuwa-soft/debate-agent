# 중국어 동적 서브셋

Adobe Source Han Sans의 SC·TC 자형과 가변 굵기를 유지한 자체 호스팅 파생 폰트입니다.
OFL의 Reserved Font Name 조건에 따라 파생 폰트 이름은 **Debate Han SC/TC**로 바꿨습니다.
원본 저작권과 배포 조건은 [LICENSE.txt](LICENSE.txt)에 있습니다.

## 원본과 재생성

- SC: `@fontpkg/source-han-sans-sc-vf@2.5.3`의 WOFF2, 원본 폰트 버전 2.003
- TC: `@fontpkg/source-han-sans-tc-vf@2.5.2`의 WOFF2, 원본 폰트 버전 2.005
- 라이선스 원문: <https://github.com/adobe-fonts/source-han-sans/blob/release/LICENSE.txt>

저장소 루트에서 실행합니다. Python/uv는 재생성할 때만 필요하며 앱 빌드에는 필요하지 않습니다.

```sh
pnpm install --frozen-lockfile
uv run --with 'fonttools[woff]==4.61.1' scripts/subset-chinese-fonts.py
pnpm exec prettier app/source-han-subsets.css --write
uv run --with 'fonttools[woff]==4.61.1' scripts/check-chinese-font-assets.py
```

각 로캘의 번역 파일에 쓰인 글자와 ASCII를 `ui` 서브셋으로 묶습니다.
나머지는 [고정 상용 등급 목록](../../../scripts/font-data/README.md)에 따라
간체는 通用规范汉字表 1·2·3급, 번체는 Big5 상용·차상용 순서로 나눕니다.
각 등급 안에서만 코드 포인트 순서로 최대 4,096개씩 분리하고,
목록 밖 문자는 마지막 `rare` 청크에 보존합니다.
범위는 서로 겹치지 않으며, AI 응답이나 사용자가 입력한 글자도 원본이 지원하면 누락하지 않습니다.
드문 글자가 처음 나오면 해당 추가 청크를 내려받으므로 임의의 긴 응답까지 첫 화면 예산을 보장하지는 않습니다.
번역을 수정해도 기존 범위가 글자를 지원하지만 첫 화면 전송량을 유지하려면 다시 생성해야 합니다.

## 브라우저 검사

```sh
VISITOR_ID_SECRET="$(openssl rand -hex 32)" pnpm dev --host 127.0.0.1 --port 5135
# 별도 터미널
node scripts/check-chinese-fonts.mjs
```

위 임시 서명 키는 로컬 검사용이며 저장하거나 운영에 사용하지 않습니다.
새 Chromium 컨텍스트로 각 로캘을 열고 HTTP 200·입력 폼, 실제 본문 `font-family`, 지역 폰트 요청,
전체 WOFF2 응답 본문 크기 1MB 미만을 검사합니다.
`FONT_TEST_URL`로 빌드 미리보기 주소도 검사할 수 있습니다.
`FONT_BASELINE=1`은 변경 전 커밋의 전체 폰트 전송량 기록용이며 예산 검사를 생략합니다.

또한 고정된 일반 중국어 본문(간체·번체 각각)을 실제 본문 요소에 넣고,
UI 포함 전체 WOFF2 응답 본문 합계가 4MB 미만인지 확인합니다.
CDP로 본문 전체가 해당 지역의 웹폰트로 렌더되었는지도 확인하므로
시스템 폰트 fallback으로 전송량을 줄이는 것은 허용하지 않습니다.
`FONT_PARAGRAPH_BASELINE=1`은 기존 동적 서브셋과 비교할 때 본문 예산 검사만 생략합니다.
이 값 없이 실행한 결과가 회귀 검사의 기준입니다.

### 사용 빈도 등급 분할 실측

2026-11-25 KST, macOS, Chromium `159.0.8154.6`, Playwright `1.65.1`,
로컬 앱 `http://127.0.0.1:5146`에서 측정했습니다.
변경 전은 `cd7e2ece625df32858fe5537d03669c313da7eed`의 자산입니다.
각 로캘마다 새 브라우저 컨텍스트로 첫 화면을 연 뒤, 검사 스크립트에 고정된
일반 상담 문단 93자를 `main p`에 넣고 `document.fonts.ready`를 기다렸습니다.
실제 AI 요청은 하지 않았으며, 문단은 폰트 생성 목록에 사용하지 않았습니다.

| 로캘    | UI 포함 본문 WOFF2 응답 본문: 변경 전 → 후 | 감소율 | 요청 수: 전 → 후 | 첫 화면: 전 → 후        |
| ------- | ------------------------------------------ | ------ | ---------------- | ----------------------- |
| zh-Hans | 10,113,768 → 1,649,996바이트               | 83.69% | 6 → 2개          | 161,316 → 161,344바이트 |
| zh-Hant | 10,089,924 → 3,290,720바이트               | 67.39% | 6 → 3개          | 194,676 → 194,512바이트 |

위 합계는 `PerformanceResourceTiming.encodedBodySize`입니다.
헤더를 포함하는 `transferSize` 합계도 SC는 10,115,568 → 1,650,596바이트,
TC는 10,091,724 → 3,291,620바이트였습니다.
CDP가 두 문단 모두 해당 지역의 custom font로 93개 glyph를 렌더했음을 확인했습니다.
변경 후 SC는 `ui`와 `common-1-0`, TC는 `ui`와 `common-1-0`·`common-1-1`만 요청했습니다.
첫 화면 요청은 전후 모두 `ui` 1개입니다.

4MB 예산은 이 고정 문단의 회귀 기준이지 임의의 중국어 텍스트에 대한 보장은 아닙니다.
낮은 빈도 등급이나 목록 밖 글자를 쓰면 추가 청크를 받습니다.

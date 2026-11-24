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
나머지 원본 cmap은 코드 포인트 순서로 최대 4,096개씩 분리합니다.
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

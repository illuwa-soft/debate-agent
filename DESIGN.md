---
name: 고민 상담소
description: 비 오는 밤 서울 버스 정류장에서, 두 상담사가 버스처럼 도착하는 조언 화면
colors:
  led-amber: '#ffb21a'
  led-dim: '#6b4a0b'
  board-black: '#0a0b0d'
  board-row: '#121317'
  night: '#0d141a'
  lightbox-face: '#f8f8f6'
  ink: '#141414'
  ink-soft: '#5d5d58'
  slip-paper: '#fbfaf6'
  tape: '#e9e4d6'
  route-blue: '#2c74ed'
  route-blue-soft: '#8aa7d5'
  panel-a: '#eaf2fb'
  tag-a: '#2f6fe4'
  stance-a: '#0a2d6b'
  panel-b: '#ecf6f0'
  tag-b: '#2f7f50'
  stance-b: '#1f6644'
  note-highlight: '#fcf7da'
  note-edge: '#f1cf45'
  numeral-yellow: '#f6c10a'
  amber: '#ffb21a'
  amber-deep: '#e89a00'
  alert: '#b3261e'
typography:
  board-title:
    fontFamily: "'Do Hyeon', 'Gothic A1', sans-serif"
    fontSize: '8cqw'
    fontWeight: 400
    lineHeight: 1
  board-row:
    fontFamily: "'Do Hyeon', 'Gothic A1', sans-serif"
    fontSize: '6.9cqw'
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(24px, 6.6cqw)'
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: '-0.02em'
  title:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(17px, 4.7cqw)'
    fontWeight: 800
    lineHeight: 1.38
    letterSpacing: '-0.03em'
  slip:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(16px, 5.1cqw)'
    fontWeight: 400
    lineHeight: 1.4
  body-lead:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(15px, 4.1cqw)'
    fontWeight: 400
    lineHeight: 1.5
  reading:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(15px, 3.9cqw)'
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(14px, 3.4cqw)'
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(13px, 3.1cqw)'
    fontWeight: 700
    lineHeight: 1.5
  button:
    fontFamily: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif"
    fontSize: 'max(17px, 4.4cqw)'
    fontWeight: 800
    lineHeight: 1.5
rounded:
  board: '3px'
  lightbox: '4px'
  note: '2.4cqw'
  button: '2.6cqw'
  panel: '3cqw'
  pill: '9999px'
spacing:
  panel-inset: '3.9cqw'
  note-gap: '5cqw'
  panel-gap: '4.8cqw'
  section-gap: '6cqw'
  lightbox-top: '6.3cqw'
components:
  button-primary:
    backgroundColor: '{colors.amber}'
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.button}'
    padding: '3.2cqw 0'
    height: '52px'
  button-primary-hover:
    backgroundColor: '{colors.amber-deep}'
  chip-suggestion:
    backgroundColor: '#ffffff'
    textColor: '{colors.ink}'
    rounded: '{rounded.pill}'
    padding: '0 3.6cqw'
    height: '44px'
  chip-suggestion-hover:
    textColor: '{colors.route-blue}'
  input-worry:
    backgroundColor: '#ffffff'
    textColor: '{colors.ink}'
    rounded: '{rounded.note}'
    padding: '2.8cqw 3.4cqw'
  counselor-tag-a:
    backgroundColor: '{colors.tag-a}'
    textColor: '#ffffff'
    rounded: '{rounded.pill}'
    padding: '0 3.4cqw'
    height: '7.9cqw'
  counselor-tag-b:
    backgroundColor: '{colors.tag-b}'
    textColor: '#ffffff'
    rounded: '{rounded.pill}'
    padding: '0 3.4cqw'
    height: '7.9cqw'
  counselor-panel-a:
    backgroundColor: '{colors.panel-a}'
    textColor: '{colors.stance-a}'
    rounded: '{rounded.panel}'
  counselor-panel-b:
    backgroundColor: '{colors.panel-b}'
    textColor: '{colors.stance-b}'
    rounded: '{rounded.panel}'
  advice-note:
    backgroundColor: '#ffffff'
    textColor: '{colors.ink}'
    rounded: '{rounded.note}'
    padding: '3.6cqw 2.6cqw'
    width: '100%'
  advice-note-fresh:
    backgroundColor: '{colors.note-highlight}'
  taped-slip:
    backgroundColor: '{colors.slip-paper}'
    textColor: '{colors.ink}'
    typography: '{typography.slip}'
    rounded: '{rounded.board}'
    padding: '4.4cqw 3.8cqw'
  led-board:
    backgroundColor: '{colors.board-black}'
    textColor: '{colors.led-amber}'
    typography: '{typography.board-title}'
    rounded: '{rounded.board}'
    padding: '3.1cqw 2.6cqw 2.4cqw'
---

# Design System: 고민 상담소

## Overview

**Creative North Star: "비 오는 밤의 정류장 (The Rainy-Night Bus Stop)"**

화면 전체가 비에 젖은 서울 밤거리의 버스 정류장입니다. 사용자는 고민을 쪽지로 붙여 두고 기다리고, 두 상담사는 버스처럼 도착합니다. 정류장 그림(지붕, 유리와 빗물 반사, 레일과 벤치)은 배경으로 깔리는 장식이 아니라 내용과 함께 늘어나고 함께 스크롤되는 장소입니다. 읽을 내용은 모두 그 정류장 안의 스스로 빛나는 라이트박스 면 위에 놓입니다.

빛은 세 종류뿐입니다. 위쪽의 주황 LED 도착 안내기는 서비스 이름, 실제 경과 시간, 상담사별 상태를 보여 줍니다. 가운데의 흰 라이트박스는 읽기용 면입니다. 그 위에서 상담사 A(파란 우산의 카피바라, 간선버스 파랑)와 B(초록 우산의 수달, 지선버스 초록)가 연한 색 패널로 나뉩니다. 밀도는 휴대폰 한 손 읽기에 맞춰 차분하고, 모든 치수는 기둥 너비 기준(cqw)으로 움직이며 글자에는 px 하한이 있습니다.

이 세계는 흰 카드를 쌓은 채팅 앱 기본값을 거부합니다. 승패 표시, 점수판, 대결 연출도 쓰지 않습니다. 끝은 언제나 두 상담사가 함께 건네는 "다음 한 걸음"입니다.

**Key Characteristics:**

- 장면 그림과 기둥이 시안 비율 그대로 한 몸으로 늘어나고 스크롤됨
- 주황 점 격자 LED 안내기가 이름, 경과 시간, 상태를 담당
- 라이트박스 위의 A 파랑 / B 초록 패널, 테이프 쪽지, 노선도 진행선
- 모든 치수는 cqw, 글자는 px 하한
- 주요 행동은 주황 버튼 하나

## Colors

어두운 밤 위에 빛나는 세 면(주황 LED, 흰 라이트박스, 버스 색 패널)으로 이루어진 팔레트입니다.

### Primary

- **LED 주황 (Arrival Amber)** (led-amber / amber): 도착 안내기의 글자와 램프, 그리고 주요 행동 버튼 배경. 같은 값이지만 역할이 둘이라 토큰을 나눠 둡니다. 버튼 위 글자는 항상 잉크색입니다.
- **깊은 주황 (Deep Amber)** (amber-deep): 주요 버튼의 hover.
- **꺼진 램프 (Dim Lamp)** (led-dim): 아직 대기 중인 상담사의 램프.

### Secondary

- **노선 파랑 (Route Blue)** (route-blue): 진행선의 끝난 구간, 완료 정류장, 출처 표시 `[1]`, 포커스 링, 칩 hover.
- **흐린 노선 (Pending Route)** (route-blue-soft): 아직 가지 않은 점선 구간.

### Tertiary

- **간선 파랑 패널 (Trunk-Bus Panel A)** (panel-a / tag-a / stance-a): 상담사 A의 패널 바탕, 이름표, 관점 제목.
- **지선 초록 패널 (Branch-Bus Panel B)** (panel-b / tag-b / stance-b): 상담사 B의 같은 세 역할.
- **형광펜 노랑 (Fresh-Note Highlight)** (note-highlight / note-edge): 새로 도착해 아직 읽지 않은 조언 쪽지.
- **번호 노랑 (Numeral Yellow)** (numeral-yellow): 조언 쪽지의 번호 원.

### Neutral

- **밤 (Night)** (night): 페이지 바탕과 장면 뒤 여백.
- **안내기 검정 (Board Black / Board Row)** (board-black, board-row): LED 안내기 몸체와 줄.
- **라이트박스 면 (Lightbox Face)** (lightbox-face): 읽기 면 전체와 출처 패널 바탕.
- **잉크 / 연한 잉크 (Ink / Soft Ink)** (ink, ink-soft): 본문과 보조 글.
- **쪽지 종이 / 테이프 (Slip Paper / Tape)** (slip-paper, tape): 고민 쪽지와 그 위 테이프.
- **경고 빨강 (Alert)** (alert): 오류 안내 테두리와 제목에만.

### Named Rules

**The Two Buses Rule.** A는 언제나 파랑, B는 언제나 초록입니다. 그림의 우산, 이름표, 패널, 관점 제목, 마무리의 "건네는 말"까지 같은 쌍을 지킵니다. 두 색은 대립이 아니라 노선의 차이입니다.

**The One Amber Action Rule.** 주황 바탕은 LED와 주요 행동 버튼에만 씁니다. 화면에 주황 버튼은 한 번에 하나입니다.

## Typography

**Display Font:** Do Hyeon (Gothic A1 대체) — LED 안내기 전용
**Body Font:** Gothic A1 (Apple SD Gothic Neo, sans-serif 대체), 400 / 700 / 800

**Character:** Do Hyeon은 점 격자 마스크와 주황 번짐을 입어 정류장 안내기가 되고, Gothic A1은 라이트박스 위에서 담백한 한국어 본문을 맡습니다. 숫자는 모두 tabular-nums입니다.

### Hierarchy

- **Board Title** (Do Hyeon 400, 8cqw, 1): 안내기의 "고민 상담소"와 경과 시간.
- **Board Row** (Do Hyeon 400, 6.9cqw, 1): "상담사 A / 조언 도착" 같은 상태 줄.
- **Headline** (800, max(24px, 6.6cqw), 1.3, -0.02em): 첫 화면 제목과 "다음 한 걸음".
- **Title** (800, max(17px, 4.7cqw), 1.38, -0.03em): 상담사의 관점(stance) 제목, A/B 색.
- **Slip** (400, max(16px, 5.1cqw), 1.4): 붙여 둔 고민 쪽지.
- **Body Lead** (max(15px, 4.1cqw), 1.5): 조언 쪽지의 요점.
- **Reading** (400, max(15px, 3.9cqw), 1.7): 흰 안내 상자와 "다음 한 걸음" 카드의 본문.
- **Body** (400, max(14px, 3.4cqw), 1.65): 근거 설명과 보조 본문.
- **Label** (700, max(13px, 3.1cqw)): 섹션 안의 작은 소제목("먼저 생각해볼 제안")과 안내 문구.

### Named Rules

**The Legibility Floor Rule.** 글자 크기는 `max(Npx, Ncqw)`로 씁니다. 본문 14px, 라벨 13px, 입력 16px 아래로 내려가지 않습니다. 기둥이 좁아져도 글자는 지켜집니다.

**The LED Is Only for the Board Rule.** Do Hyeon과 점 격자 마스크는 도착 안내기(와 같은 재질의 출처 패널 머리)에서만 씁니다. 본문 제목에 쓰지 않습니다.

## Layout

정류장은 하나의 늘어나는 장면입니다. 기둥 너비는 장면 너비의 57.13%이고(`min(720px, max(57.13vw, min(100vw - 24px, 560px)))`), 장면 너비는 `max(100vw, 기둥 / 0.5713)`입니다. LED 안내기는 장면 위에서 장면 너비의 12.5% 지점에서 시작하고, 기둥은 넓은 화면에서 시안처럼 장면의 왼쪽 쪽으로 약간 비켜 앉습니다(여유가 없으면 가운데).

장면 그림은 세 조각입니다. 지붕(위 0.9W)은 한 번, 유리와 빗물 반사 조각은 세로로 이어 붙여 반복, 레일과 벤치 조각은 페이지 맨 아래에서 끝납니다. 내용이 길어지면 정류장이 늘어납니다.

기둥은 `container-type: inline-size`이며 안쪽 치수는 모두 cqw입니다. 라이트박스 안의 패널들은 좌우 3.9cqw로 들어앉고, 상담사 패널 사이 4.8cqw, 큰 구역 사이 6cqw의 리듬을 씁니다. 조언 쪽지는 패널 너비를 가득 채우고 패널 안에서 가로로 넘겨 읽습니다(스냅, 쪽지 사이 5cqw). 출처 패널은 휴대폰에서 아래에서 올라오는 시트(80dvh), 넓은 화면(lg)에서 오른쪽 440px 시트입니다.

## Elevation & Depth

깊이는 그림자보다 빛으로 표현합니다. 장면 그림이 가장 뒤, 그 위에 스스로 빛나는 두 면(LED 안내기, 라이트박스)이 떠 있고, 라이트박스 안쪽은 거의 평평하며 색면으로 층을 나눕니다. 그림자는 종이(쪽지)와 빛나는 기구에만 씁니다.

### Shadow Vocabulary

- **라이트박스 틀과 빛 번짐** (`0 0 0 clamp(6px,1.8cqw,12px) #191c20, 0 0 0 calc(… + 1px) #2c3036, 0 30px 80px -20px rgb(255 236 190 / 0.25)`): 검은 금속 틀과 아래로 새는 따뜻한 빛.
- **안내기 몸체** (`0 0 0 2px #1d2024, 0 18px 40px -12px rgb(0 0 0 / 0.7)`): LED 안내기의 테두리와 그늘.
- **LED 번짐** (`text-shadow: 0 0 0.35em rgb(255 160 0 / 0.55)`): 켜진 글자와 램프의 빛.
- **종이 쪽지** (`0 1px 0 rgb(0 0 0 / 0.04), 0 10px 24px -14px rgb(0 0 0 / 0.35)`): 테이프로 붙인 고민 쪽지.
- **쪽지 테두리선** (`0 0 0 1px rgb(20 20 20 / 0.08)`; 새 쪽지는 `0 0 0 2px` note-edge): 조언 쪽지의 얇은 윤곽.

### Named Rules

**The Things That Glow Rule.** 그림자는 빛나는 기구(안내기, 라이트박스)와 종이(쪽지)에만 있습니다. 패널과 버튼은 평평한 색면입니다.

## Shapes

기구는 각지고, 읽을 면은 부드럽습니다. 안내기와 쪽지는 거의 직각(3px), 라이트박스는 4px. 라이트박스 안의 상담사 패널은 3cqw, 조언 쪽지와 입력칸은 2.4cqw, 버튼은 2.6cqw로 둥글고, 이름표와 제안 칩은 알약 모양입니다. 진행 정류장과 번호, 램프는 원입니다. 상담사 그림은 패널 위쪽 가장자리를 살짝 넘어 걸쳐 앉습니다.

## Components

### In Code

토큰은 `app/app.css`의 `@theme`에 있고, Tailwind 유틸리티로 씁니다. 새 화면에서는 임의값(`text-[max(...)]`, `mx-[3.9cqw]`) 대신 이 이름을 먼저 쓰세요.

- **글자 크기:** `text-label`, `text-body`, `text-reading`, `text-body-lead`, `text-button`. 크기만 정하므로 줄 간격은 `leading-*`로 따로 줍니다.
- **간격·모서리:** `mx-inset`(라이트박스 안쪽 여백), `rounded-panel`, `rounded-note`, `rounded-button`.
- **상담사 색:** 요소나 조상에 `data-side="A" | "B"`를 두고 `bg-side-panel`, `bg-side-tag`, `text-side-tag`, `text-side-stance`를 씁니다. A/B 색 쌍은 `app.css`의 `[data-side]` 규칙 한 곳에서만 정해집니다.

공용 컴포넌트는 `app/components/ui/`에 있습니다.

- **`PrimaryButton`:** 주황 주요 행동 버튼. 너비와 바깥 여백만 `className`으로 줍니다.
- **`Panel`:** 라이트박스 안의 흰 안내 상자. `as`로 `div | section | p`를 고르고, `tone="alert"`는 오류 상자입니다.
- **`Icon`:** 선 아이콘(`arrow`, `chevron`, `close`, `external`, `check`). 기본 선 굵기 2.4, 필요하면 `strokeWidth`로 바꿉니다.

### Buttons

- **Shape:** 부드러운 모서리 (2.6cqw), 기둥 너비 가득, 최소 높이 52px.
- **Primary:** 주황 바탕, 잉크 글자, 800 굵기, 오른쪽 화살표 SVG("두 사람에게 털어놓기", "다른 고민 나누기").
- **Hover / Focus:** 깊은 주황으로 색만 바뀜. 포커스는 전역 노선 파랑 3px 링(offset 3px).
- **Disabled:** 불투명도 50%.

### Chips

- **Style:** 흰 바탕, 옅은 검정 테두리, 알약 모양, 최소 높이 44px.
- **State:** hover에서 테두리와 글자가 노선 파랑으로. 누르면 예시 고민이 입력칸에 채워집니다.

### Counselor Panels

- **Corner Style:** 3cqw.
- **Background:** A는 panel-a, B는 panel-b. 그림자 없음.
- **Structure:** 왼쪽 36.6cqw 칸에 우산 쓴 상담사 그림(가장자리에 걸침), 오른쪽에 이름표, 관점 제목(stance 색), 공감 한 줄. 도착 전에는 점 세 개가 깜빡이는 "생각하는 중" 상태와 실제 진행 기록.

### Advice Notes (Signature)

패널 너비를 가득 채운 쪽지가 가로로 넘어갑니다. 왼쪽에 노란 번호 원, 오른쪽에 요점(body-lead)과 근거(body). 새로 도착한 쪽지는 형광펜 노랑 바탕과 2px 노란 테두리로 켜져 있다가, 화면에 75% 이상 2.4초 머물면 900ms에 걸쳐 흰 쪽지로 꺼집니다. 마지막 장은 상담사의 마무리 말입니다.

### Inputs / Fields

- **Style:** 흰 바탕, 옅은 검정 테두리, 2.4cqw 모서리, 16px 이상 글자, 세로 크기 조절.
- **Focus:** 테두리가 노선 파랑으로.
- **Error:** 오류는 alert 2px 테두리의 흰 상자로 라이트박스 안에 표시하고, 이미 도착한 조언은 그대로 둡니다.

### LED Arrival Board (Signature)

검은 몸체 위 5px 점 격자, 4px 점 마스크를 씌운 주황 글자. 첫 줄은 버스 아이콘, "고민 상담소", 실제 경과 시간(`--:--`부터). 아래 두 줄은 상담사별 램프와 상태: 기다리는 중(꺼진 램프), 준비 중 / 생각하는 중(1.6초 깜빡임), 조언 도착(켜진 램프), 잠시 멈춤.

### Taped Slip

상담이 시작되면 입력한 고민은 위쪽 가운데에 테이프(너비 17%)가 붙은 종이 쪽지가 되어 라이트박스 맨 위에 남습니다.

### Route Line

고민 → 근거 → 조언 → 정리, 네 정류장. 끝난 구간은 노선 파랑 실선과 체크 원, 진행 중은 파란 테두리 원 안의 맥박 점, 남은 구간은 흐린 점선. 선 굵기 0.45cqw.

### Next Step Card

두 상담사 그림이 함께 위에 걸친 흰 카드, 주황 2px 윤곽. "다음 한 걸음" 제목, 먼저 생각해볼 방향, 다른 조언에서 기억할 점, 상담사 A/B가 건네는 말(각자의 색), 더 알아갈 점을 얇은 구분선으로 나눕니다. 승자 표현은 없습니다.

### Citation Panel

조언 옆 `[숫자]`(노선 파랑, 밑줄)를 누르면 열리는 시트. 머리는 LED 안내기 재질, 본문은 라이트박스 면, 발췌는 테이프 쪽지, 원문 링크는 주황 버튼입니다.

## Do's and Don'ts

### Do:

- **Do** 새 화면도 정류장 장면 위 기둥 안, 라이트박스 면 위에 놓으세요. 장면은 내용과 함께 늘어나고 스크롤됩니다.
- **Do** 기둥 안 치수는 cqw로, 글자는 `max(px, cqw)` 하한으로 쓰세요.
- **Do** A는 파랑, B는 초록 쌍을 모든 표면에서 지키세요.
- **Do** 진행 상태는 LED 안내기의 실제 상태와 실제 경과 시간, 노선도의 실선/점선으로만 보여 주세요.
- **Do** 새로 도착한 내용은 읽을 때까지 형광펜 노랑으로 켜 두세요.
- **Do** 터치 대상은 44px 이상, 움직임은 `prefers-reduced-motion`에서 모두 끄세요.

### Don't:

- **Don't** 흰 카드를 세로로 쌓은 채팅 앱 화면으로 돌아가지 마세요.
- **Don't** 승패, 점수, 판정, 대결 연출을 그리지 마세요. 끝은 두 상담사가 함께 건네는 "다음 한 걸음"입니다.
- **Don't** 퍼센트 진행률이나 가짜 진행 막대를 쓰지 마세요.
- **Don't** 주황 바탕을 LED와 주요 버튼 밖에서 쓰지 마세요.
- **Don't** Do Hyeon과 점 격자 효과를 안내기 밖 본문 제목에 쓰지 마세요.

# 화면 번역 지시

원본은 `app/i18n/messages/ko.ts`다. `en`, `ja`, `zh-Hant`, `zh-Hans`를 각각 한국어 원본에서 번역한다. 이 지시로 만든 AI 번역이며 원어민 검수는 범위에 없다.

- ko: 따뜻한 해요체.
- en: warm conversational English with contractions, suggesting rather than directing. US 철자를 쓰고 상담·진단 용어는 쓰지 않는다.
- ja: やわらかい です・ます調. あなた는 되도록 생략하고 필요하면 「ご自身」을 쓴다. 尊敬語·謙譲語는 자연스러운 정도만 쓴다.
- zh-Hant: 你를 쓰는 다정한 대만식 번체 중국어. 喔·呢·吧, 대만 어휘와 「」를 쓴다.
- zh-Hans: 你를 쓰는 다정한 대륙식 간체 중국어. 哦·呢·吧, 대륙 어휘와 “”를 쓴다.
- 중국어 두 로캘은 각각 ko에서 번역한다. 번체·간체 글자만 변환하지 않는다.
- LED 상담사 이름과 상태 문구는 전각 6자 이하로 쓴다. Latin은 실제 칸 너비에 맞게 짧게 쓰고 화면에서 확인한다. 흐르는 서비스명은 길이를 제한하지 않는다.
- ICU 인자 이름과 형식을 보존한다. 수량은 `plural`, 숫자는 `number`로 쓴다. 마크업 문장은 하나의 메시지로 쓰고 `<Trans components>`로 렌더링한다.
- 사용자가 쓴 고민, AI 응답, 출처 제목·발췌는 UI 번역 대상이 아니다. 원문을 보존한다.

| ko           | en                     | ja               | zh-Hant          | zh-Hans          |
| ------------ | ---------------------- | ---------------- | ---------------- | ---------------- |
| 고민 상담소  | Worry Stop             | お悩み相談所     | 煩惱諮詢站       | 烦恼咨询站       |
| 고민         | worry                  | 悩み             | 煩惱             | 烦恼             |
| 상담사       | advisor                | 相談員           | 諮詢員           | 咨询员           |
| 조언         | advice                 | アドバイス       | 建議             | 建议             |
| 다음 한 걸음 | next small step        | 次の一歩         | 下一小步         | 下一小步         |
| 함께 정리    | Putting it together    | いっしょに整理   | 一起整理         | 一起整理         |
| 금지 표현    | winner, loser, verdict | 勝ち・負け・判定 | 輸贏・勝負・判定 | 输赢・胜负・判定 |

키는 `translation` 네임스페이스에서 화면 영역별 영어 camelCase로 유지한다. 다른 로캘은 `satisfies Messages`를 유지하고 `pnpm typecheck`와 `node --test tests/i18n-messages.test.mjs`로 키·ICU 인자를 검사한다.

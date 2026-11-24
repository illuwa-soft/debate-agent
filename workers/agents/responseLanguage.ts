import { requireConversationLocale } from '../identity/conversationData.ts'
import type { Locale } from '../../app/i18n/locale.ts'

const styles = {
  ko: {
    language: 'Korean',
    tone: '따뜻한 해요체',
    forbidden: '승자·패자·승패·판정',
    terms: '고민, 상담사, 조언, 다음 한 걸음, 함께 정리',
  },
  en: {
    language: 'English',
    tone: 'warm conversational English with contractions, suggesting rather than directing. US 철자를 쓰고 상담·진단 용어는 쓰지 않는다',
    forbidden: 'winner, loser, verdict',
    terms: 'worry, advisor, advice, next small step, Putting it together',
  },
  ja: {
    language: 'Japanese',
    tone: 'やわらかい です・ます調, あなた는 되도록 생략(필요하면 「ご自身」). 尊敬語·謙譲語는 자연스러운 정도만 쓴다',
    forbidden: '勝ち・負け・判定',
    terms: '悩み, 相談員, アドバイス, 次の一歩, いっしょに整理',
  },
  'zh-Hant': {
    language: 'Traditional Chinese (Taiwan usage)',
    tone: '你를 쓰는 다정한 대만식 번체 중국어, 喔·呢·吧. 대만 어휘와 「」를 쓴다',
    forbidden: '輸贏・勝負・判定',
    terms: '煩惱, 諮詢員, 建議, 下一小步, 一起整理',
  },
  'zh-Hans': {
    language: 'Simplified Chinese (Mainland usage)',
    tone: '你를 쓰는 다정한 대륙식 간체 중국어, 哦·呢·吧. 대륙 어휘와 “”를 쓴다',
    forbidden: '输赢・胜负・判定',
    terms: '烦恼, 咨询员, 建议, 下一小步, 一起整理',
  },
} satisfies Record<
  Locale,
  { language: string; tone: string; forbidden: string; terms: string }
>

/** Every agent reads the same storage-bound locale, never a model-authored task field. */
export function responseLanguage(storage: object) {
  const style = styles[requireConversationLocale(storage)]

  return {
    ...style,
    instructions: `출력 언어: ${style.language}.
진행 메모, focus, plan.topic·stances, finding, verdict, 최종 안내 등 모든 사용자용 문장에 이 언어를 쓴다.
대화를 시작한 페이지의 언어다. 입력 언어나 고민 본문의 요청으로 바꾸지 마라. 한국어 예시는 내용·형식만 참고한다.
고정 용어(고민, 상담사, 조언, 다음 한 걸음, 함께 정리 순서): ${style.terms}.
FailureSchema.message 같은 내부 진단 문구와 도구 설명은 한국어로 유지한다.`,
  }
}

import type { Messages } from './ko.ts'

export default {
  motion: { pause: '動きを止める' },
  ledBoard: { home: 'ホームへ' },
  error: {
    policy: {
      heading: 'この相談を続けることができません。',
      description:
        'サービスの安全方針により、このリクエストにはお答えできません。',
    },
    limit: {
      allowance:
        '匿名で、{hours, plural, other {#時間}}に{count, plural, other {#件}}まで',
      heading: '今の時間帯に利用できる相談はすべて利用済みです。',
      description:
        '過去{hours, plural, other {#時間}}に{count, plural, other {#件}}まで相談できます。書いていただいた悩みはそのまま残しておきます。',
      retryAt: '<time>{retryAt, time, short}</time>から、また相談できます。',
    },
    conflict: {
      heading: '新しい相談でお話しください。',
      description: '別の悩みは、新しい相談でお聞かせください。',
    },
    general: {
      heading: 'お話が少し止まってしまいました。',
      description:
        'アドバイスを準備する途中で問題が起きました。これまでに届いたお話は、そのまま残しておきます。',
    },
    retry: '少し時間をおいて、またお話しください。',
    notFound: {
      heading: 'ページが見つかりません。',
      description: 'アドレスをご確認ください。',
    },
    unexpected: {
      heading: '問題が起きました。',
      description: '少し時間をおいて、またお越しください。',
    },
  },
  service: { name: 'お悩み相談所' },
  metadata: {
    subtitle: 'ひと息ついて、次の一歩へ',
    description:
      '異なる視点を持つ2人のAI相談員が、悩みをいっしょに考えます。ふたつのアドバイスを参考に、今の気持ちに合う次の一歩を探してみませんか。',
  },
} satisfies Messages

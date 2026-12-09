import type { Messages } from './ko.ts'

export default {
  announcements: {
    advice:
      '{advisor}のアドバイスが届きました。路線図から「{stop}」の停留所を開くと読めます。',
    takeaway:
      '二人の相談員がいっしょに整理した次の一歩が届きました。路線図から「一歩」の停留所を開くと読めます。',
    heartbeat:
      '引き続き考えています。{minutes, plural, other {#分}}経ちました。',
    summary:
      '{phase}。{advice, select, A {{advisorA}のアドバイスが届いています。} B {{advisorB}のアドバイスが届いています。} AB {二人の相談員のアドバイスが届いています。} other {アドバイスを待っています。}}{step, select, true {次の一歩も届いています。} other {}}',
  },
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
  topicForm: {
    advisors: '二人の相談員',
    waiting: 'お話を待っています',
    title: '書き留めた悩み',
    question: 'どんな悩みが心に残っていますか？',
    placeholder:
      '例：最近、転職を考えています。\n新しい仕事に挑戦したいけれど、今の安定を手放すのが怖いです。',
    submit: '二人に話してみる',
    examplesTitle: 'こんな悩みも大丈夫です',
    examples: {
      jobChange: {
        label: '転職の悩み',
        text: '転職したいのですが、安定した仕事を辞めるのが怖いです。',
      },
      friendship: {
        label: '寂しい気持ち',
        text: '友人に傷ついた気持ちを正直に伝えてもいいでしょうか。気まずくならないか心配です。',
      },
      rest: {
        label: '少し休みたい',
        text: '休みたいのに、周りから取り残されそうで焦っています。少し休んでも大丈夫でしょうか。',
      },
    },
  },
  counselor: {
    capybara: 'カピバラ先生',
    otter: 'カワウソ先生',
    capybaraAlt: '青い傘を差したカピバラ先生',
    otterAlt: '緑の傘を差したカワウソ先生',
    waiting: 'お話をお待ちしています',
    adviceCount: '{name}からのアドバイス{n, plural, other {#件}}',
    progress: '{name}の進み具合',
    thinking: '{name}がアドバイスを考えています',
    focus: 'ここに注目しています：<focus>{focus}</focus>',
    questions: 'こんな問いを考えてみます',
    history: 'アドバイスを考えた過程',
    steps: {
      received: '私の視点',
      reviewing: '考えていること',
      submitted: 'お伝えしたいアドバイス',
    },
  },
  maintenance: {
    heading: '停留所はただいま整備中です',
    description:
      '二人の相談員がもっと落ち着いて話を聞けるよう、手入れをしています。今は新しい悩みを受け付けられません。',
    reopen: '再開したら、このアドレスでお待ちしています。',
  },
  board: {
    home: '最初に戻る',
    advisors: '二人の相談員の状況',
    paused: '一時お休み',
    arrived: '届きました',
    thinking: '考え中',
    preparing: '準備中',
    waiting: '待機中',
    resting: '休憩中',
  },
  arena: {
    restart: '別の悩みを話す',
    waiting:
      '二人のアドバイスがそろったら、この停留所で次の一歩をいっしょに整理します。',
    nextStop: '次の停留所',
    advice: '二人の相談員からのアドバイス',
    stops: '停留所',
    arrived: '{name}、到着しました',
    topic: '悩み',
    capybara: 'カピバラ',
    otter: 'カワウソ',
    step: '一歩',
    skip: '悩みの入力へ移動',
    skipAdvice: '相談内容へ移動',
    footer:
      '二人のAI相談員が、異なる視点から参考になるアドバイスをお届けします。ご自身に合う部分を選んでみてください。参考資料は、アドバイスの横にある<citation>[1]</citation>のような印から確認できます。',
  },
  argument: {
    heading: 'アドバイス{n, number}：',
    fresh: '新しいアドバイスが届きました',
  },
  sources: {
    title: '参考資料',
    count: '参考資料{n, plural, other {#件}}',
    citedCount: '参考資料{n, plural, other {#件}} <citations></citations>',
    open: '出典{n, number}「{title}」を見る',
    note: '[{n, number}] 資料ノート',
    close: '出典パネルを閉じる',
    excerpt: '検索した資料からの抜粋',
    question: 'どんな問いで探しましたか？',
    context:
      'アドバイスの参考にした資料です。原文の文脈もあわせてご覧ください。',
    original: '原文を読む',
    others: 'ほかの出典を見る',
    openNumber: '出典{n, number}を見る',
  },
  moderator: {
    questions: 'いっしょに考える問い',
    notes: '相談の参考メモ',
    title: 'いっしょに考える時間',
  },
  phase: {
    idle: {
      label: 'お話を待っています',
      message:
        'うまくまとまらない悩みでも大丈夫です。いっしょに考えてみましょう。',
    },
    planning: {
      label: '悩みを読んでいます',
      message: '今の気持ちや迷っている選択肢を、ゆっくり見つめてみます。',
    },
    search: {
      label: '参考資料を見ています',
      message: 'アドバイスに役立ちそうな事例や資料を、いっしょに見てみます。',
    },
    research: {
      label: '二人の相談員が考えています',
      message: '異なる視点から、今の支えになりそうな言葉を探しています。',
    },
    judging: {
      label: '二人のアドバイスを読んでいます',
      message:
        '二人のアドバイスから、今の状況に合う部分をいっしょに見つけてみます。',
    },
    validation: {
      label: 'いっしょに整理',
      message: '無理なく考えられる次の一歩を整理しています。',
    },
    complete: {
      label: 'アドバイスが届きました',
      message:
        '二人の話がそろいました。今、心に響くところから読んでみてください。',
    },
    error: {
      label: '相談が一時停止しています',
      message:
        'お話が少し止まっています。ここまでの意見は引き続きご覧いただけます。',
    },
  },
  progress: {
    paused: {
      label: '一時お休み',
      message:
        '今はお話を続けるのが難しいようです。整理した意見はここに残しておきますね。',
    },
    complete: {
      label: 'アドバイスがまとまりました',
      message:
        '今の気持ちに合う部分を選んでみてください。すべて取り入れなくても大丈夫です。',
    },
    submitted: {
      label: 'アドバイスをお届けしました',
      message:
        '私はこんなふうに考えてみました。もう一人の相談員のアドバイスとあわせて、ゆっくり読んでみてください。',
    },
    reviewing: {
      label: 'アドバイスを考えています',
      message: 'この視点が今の悩みにどう役立つか、もう少し考えてみます。',
    },
    received: {
      label: '資料を見ています',
      message:
        '聞かせていただいたお話の中で、大切にしたいところから見ていきます。',
    },
    search: {
      label: '参考資料を待っています',
      message:
        '参考になりそうな話をもう少し探して、今の状況とあわせて考えてみます。',
    },
    planned: {
      label: '悩みについて考えています',
      message:
        '私は少し違う視点からお話ししてみます。見落としがちな気持ちにも目を向けてみますね。',
    },
    waiting: {
      label: '視点を準備中',
      message: 'お話を聞かせていただけたら、私なりの視点で考えてみます。',
    },
  },
  takeaway: {
    title: '次の一歩',
    introduction: '二人の相談員から、まず考えてみてほしい方向をお届けします。',
    suggestion: 'まず考えてみる提案',
    quote: '「{point}」',
    other: '心に留めておきたい別のアドバイス',
    together: 'いっしょに整理',
    from: '{name}からの言葉',
    limitations: 'もう少し知っておきたいこと',
  },
  searchReport: {
    unavailable: '資料の確認に少し時間がかかっています。',
    empty: 'この問いに答えられそうな資料は、まだ見つかっていません。',
    unauthorized:
      '今は資料にアクセスしづらく、確認できる根拠が限られています。',
    failed: '資料の取得中に一時的な問題が起きました。',
    found: '参考になりそうな資料が{n, plural, other {#件}}見つかりました。',
    reviewing: 'この問いに関連する内容を見ています。',
  },
  elapsed: {
    before: '相談前',
    seconds: '経過時間 {seconds, plural, other {#秒}}',
    minutes:
      '経過時間 {minutes, plural, other {#分}} {seconds, plural, other {#秒}}',
  },
  metadata: {
    subtitle: 'ひと息ついて、次の一歩へ',
    description:
      '異なる視点を持つ2人のAI相談員が、悩みをいっしょに考えます。ふたつのアドバイスを参考に、今の気持ちに合う次の一歩を探してみませんか。',
  },
} satisfies Messages

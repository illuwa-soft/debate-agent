import type { Messages } from './ko.ts'

export default {
  announcements: {
    advice: '{advisor}的建議送來囉。在路線圖上開啟「{stop}」站，就能閱讀喔。',
    takeaway:
      '兩位諮詢員一起整理的下一小步送來囉。在路線圖上開啟「一小步」站，就能閱讀喔。',
    heartbeat: '我們還在仔細想想喔。已經過了{minutes, plural, other {#分鐘}}。',
    summary:
      '{phase}。{advice, select, A {{advisorA}的建議已經送來囉。} B {{advisorB}的建議已經送來囉。} AB {兩位諮詢員的建議都送來囉。} other {還在等候建議喔。}}{step, select, true {下一小步也送來囉。} other {}}',
  },
  motion: { pause: '暫停動態效果' },
  ledBoard: { home: '回首頁' },
  error: {
    policy: {
      heading: '這次沒辦法繼續聊下去了。',
      description: '依照服務安全政策，我們無法回覆這個請求。',
    },
    limit: {
      allowance:
        '匿名諮詢，每{hours, plural, other {#小時}}最多{count, plural, other {#次}}',
      heading: '這段時間的諮詢次數已經用完囉。',
      description:
        '過去{hours, plural, other {#小時}}內最多可以諮詢{count, plural, other {#次}}。你寫下的煩惱會先幫你保留喔。',
      retryAt: '<time>{retryAt, time, short}</time>起就可以再來聊聊囉。',
    },
    conflict: {
      heading: '換個新諮詢聊聊吧。',
      description: '如果是不同的煩惱，請開啟新的諮詢再告訴我們喔。',
    },
    general: {
      heading: '我們的對話暫時停下來了。',
      description: '準備建議時出了點狀況。目前已經收到的內容都會保留喔。',
    },
    retry: '等一下再來聊聊吧。',
    notFound: {
      heading: '找不到這個頁面。',
      description: '請確認一下網址有沒有打錯喔。',
    },
    unexpected: {
      heading: '出了點狀況。',
      description: '等一下再回來看看吧。',
    },
  },
  service: { name: '煩惱諮詢站' },
  topicForm: {
    advisors: '兩位諮詢員',
    waiting: '等你說說心事',
    title: '我寫下的煩惱',
    question: '有什麼煩惱一直放在心上呢？',
    placeholder:
      '例如：最近在考慮換工作。\n想試試新的挑戰，卻又捨不得現在的安定。',
    submit: '和兩位聊聊',
    examplesTitle: '這些煩惱也可以聊喔',
    examples: {
      jobChange: {
        label: '換工作的煩惱',
        text: '我想換工作，卻不敢離開目前這份穩定的工作。',
      },
      friendship: {
        label: '心裡有些委屈',
        text: '可以坦白跟朋友說，我覺得受傷了嗎？有點擔心之後相處會尷尬。',
      },
      rest: {
        label: '想休息一下',
        text: '我很想休息，卻又怕跟不上別人，心裡很著急。暫時停下來也沒關係嗎？',
      },
    },
  },
  counselor: {
    capybara: '水豚老師',
    otter: '水獺老師',
    capybaraAlt: '撐著藍色雨傘的水豚老師',
    otterAlt: '撐著綠色雨傘的水獺老師',
    waiting: '我們在這裡，等你說說心事',
    adviceCount: '{name}的{n, plural, other {# 則}}建議',
    progress: '{name}的進度',
    thinking: '{name}正在琢磨建議',
    focus: '我正在留意這個部分：<focus>{focus}</focus>',
    questions: '我們會看看這些問題',
    history: '建議是怎麼整理出來的',
    steps: {
      received: '我的觀點',
      reviewing: '正在想的問題',
      submitted: '想和你分享的建議',
    },
  },
  maintenance: {
    heading: '車站正在維護中',
    description:
      '我們正在調整，讓兩位諮詢師能更從容地傾聽。目前暫時無法接收新的煩惱。',
    reopen: '重新開放後，我們會在這個網址等你。',
  },
  board: {
    home: '回到起點',
    advisors: '兩位諮詢員的狀態',
    paused: '暫停一下',
    arrived: '建議到了',
    thinking: '想一想',
    preparing: '準備中',
    waiting: '等你來聊',
    resting: '休息中',
  },
  arena: {
    restart: '聊聊另一個煩惱',
    waiting: '等兩位諮詢員的建議都到了，我們就在這一站一起整理下一小步。',
    nextStop: '下一站',
    advice: '兩位諮詢員的建議',
    stops: '站點',
    arrived: '{name}，已抵達',
    topic: '煩惱',
    capybara: '水豚',
    otter: '水獺',
    step: '一小步',
    skip: '跳到煩惱輸入欄',
    skipAdvice: '跳到諮詢內容',
    footer:
      '兩位 AI 諮詢員會從不同角度提供建議，讓你作為參考。可以挑選適合自己的部分喔。點選建議旁像 <citation>[1]</citation> 這樣的標記，就能查看參考資料。',
  },
  argument: { heading: '第 {n, number} 則建議：', fresh: '新建議到了' },
  sources: {
    title: '參考資料',
    count: '{n, plural, other {# 筆}}參考資料',
    citedCount: '{n, plural, other {# 筆}}參考資料 <citations></citations>',
    open: '查看來源 {n, number}：{title}',
    note: '[{n, number}] 資料筆記',
    close: '關閉來源面板',
    excerpt: '搜尋資料摘錄',
    question: '是用什麼問題找到的呢？',
    context: '這是整理建議時參考的資料，也可以看看原文的前後脈絡喔。',
    original: '閱讀原文',
    others: '查看其他來源',
    openNumber: '查看來源 {n, number}',
  },
  moderator: {
    questions: '一起探討的問題',
    notes: '諮詢參考筆記',
    title: '一起想一想',
  },
  phase: {
    idle: {
      label: '等你說說心事',
      message: '煩惱還沒整理好也沒關係，我們一起想想吧。',
    },
    planning: {
      label: '正在讀你的煩惱',
      message: '我們會慢慢了解你現在的心情，以及讓你猶豫的選擇。',
    },
    search: {
      label: '正在查看參考資料',
      message: '我們一起看看有哪些例子和資料，能讓建議更有幫助。',
    },
    research: {
      label: '兩位諮詢員正在思考',
      message: '我們正從不同角度，想想什麼話能對現在的你有幫助。',
    },
    judging: {
      label: '一起讀兩份建議',
      message: '我們一起看看兩份建議裡，哪些部分適合現在的你。',
    },
    validation: {
      label: '一起整理',
      message: '正在整理一個不必勉強自己、可以慢慢考慮的下一小步。',
    },
    complete: {
      label: '建議到了',
      message: '兩份想法都到了，可以從最有共鳴的地方開始讀喔。',
    },
    error: {
      label: '諮詢暫時停下來了',
      message: '對話暫時停下來了，目前整理好的想法還是可以一起看看喔。',
    },
  },
  progress: {
    paused: {
      label: '暫時停一下',
      message: '現在暫時沒辦法繼續聊，已經整理好的想法會留在這裡喔。',
    },
    complete: {
      label: '建議整理好了',
      message: '可以選擇現在最有共鳴的部分，不用每一項都照著做喔。',
    },
    submitted: {
      label: '建議送到了',
      message: '我是這樣想的，你可以搭配另一位諮詢員的建議，慢慢讀。',
    },
    reviewing: {
      label: '正在琢磨建議',
      message: '我再想想，這個角度能怎麼幫助你面對現在的煩惱。',
    },
    received: {
      label: '正在看資料',
      message: '我會從你分享的故事裡，那些不想忽略的地方開始看。',
    },
    search: {
      label: '等待參考資料',
      message: '我們再找一些可以參考的內容，和你的情況一起想想。',
    },
    planned: {
      label: '想著你的煩惱',
      message: '我會從另一個角度和你聊聊，也一起留意容易被忽略的心情。',
    },
    waiting: {
      label: '準備想法中',
      message: '等你說說心事，我會用自己的角度陪你想想。',
    },
  },
  takeaway: {
    title: '下一小步',
    introduction: '這是兩位諮詢員一起提出的方向，你可以先想想看。',
    suggestion: '可以先考慮的提議',
    quote: '「{point}」',
    other: '也值得放在心上的其他建議',
    together: '一起整理',
    from: '{name}想說的話',
    limitations: '還可以多了解的部分',
  },
  searchReport: {
    unavailable: '查看資料時遇到了一點困難。',
    empty: '目前還沒找到能回應這個問題的資料。',
    unauthorized: '現在不太能存取資料，可以確認的依據比較有限。',
    failed: '取得資料時暫時出了點問題。',
    found: '找到了{n, plural, other {# 筆}}可能有幫助的資料。',
    reviewing: '正在查看和這個問題相關的內容。',
  },
  elapsed: {
    before: '尚未開始',
    seconds: '已過 {seconds, plural, other {# 秒}}',
    minutes:
      '已過 {minutes, plural, other {# 分}} {seconds, plural, other {# 秒}}',
  },
  metadata: {
    subtitle: '停一下，找找下一小步',
    description:
      '兩位AI諮詢員會從不同角度，陪你聊聊心裡的煩惱。參考兩份建議，一起找找現在適合你的下一小步吧。',
  },
} satisfies Messages

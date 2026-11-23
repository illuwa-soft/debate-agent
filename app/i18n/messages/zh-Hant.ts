import type { Messages } from './ko.ts'

export default {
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
  metadata: {
    subtitle: '停一下，找找下一小步',
    description:
      '兩位AI諮詢員會從不同角度，陪你聊聊心裡的煩惱。參考兩份建議，一起找找現在適合你的下一小步吧。',
  },
} satisfies Messages

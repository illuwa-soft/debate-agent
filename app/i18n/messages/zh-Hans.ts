import type { Messages } from './ko.ts'

export default {
  motion: { pause: '暂停动态效果' },
  ledBoard: { home: '回到首页' },
  error: {
    policy: {
      heading: '这次暂时没办法继续聊了。',
      description: '根据服务安全政策，我们无法回应这个请求。',
    },
    limit: {
      allowance:
        '匿名咨询，每{hours, plural, other {#小时}}最多{count, plural, other {#次}}',
      heading: '这段时间的咨询次数已经用完了。',
      description:
        '过去{hours, plural, other {#小时}}内最多可以咨询{count, plural, other {#次}}。你写下的烦恼会保留着哦。',
      retryAt: '到了<time>{retryAt, time, short}</time>，就能再来聊聊啦。',
    },
    conflict: {
      heading: '我们换个新咨询聊聊吧。',
      description: '如果想聊另一件烦恼，可以开启新咨询再告诉我们哦。',
    },
    general: {
      heading: '聊天暂时停了一下。',
      description: '准备建议时出了点问题。已经收到的内容都会保留哦。',
    },
    retry: '过一会儿再来聊聊吧。',
    notFound: {
      heading: '找不到这个页面。',
      description: '看看网址有没有输错吧。',
    },
    unexpected: {
      heading: '出了点问题。',
      description: '过一会儿再回来看看吧。',
    },
  },
  service: { name: '烦恼咨询站' },
  metadata: {
    subtitle: '歇一歇，想想下一小步',
    description:
      '两位AI咨询员会从不同角度，陪你梳理心里的烦恼。不妨听听两份建议，一起想想眼下适合你的下一小步吧。',
  },
} satisfies Messages

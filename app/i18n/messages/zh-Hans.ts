import type { Messages } from './ko.ts'

export default {
  announcements: {
    advice: '{advisor}的建议到了。打开路线图上的“{stop}”站，就可以看看哦。',
    takeaway:
      '两位咨询员一起整理的下一小步到了。打开路线图上的“一小步”站，就可以看看哦。',
    heartbeat: '我们还在认真想呢。已经过去{minutes, plural, other {#分钟}}了。',
    summary:
      '{phase}。{advice, select, A {{advisorA}的建议已经到了。} B {{advisorB}的建议已经到了。} AB {两位咨询员的建议都到了。} other {还在等待建议呢。}}{step, select, true {下一小步也准备好啦。} other {}}',
  },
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
  topicForm: {
    advisors: '两位咨询员',
    waiting: '等你聊聊心事',
    title: '我写下的烦恼',
    question: '最近有什么烦恼放不下呢？',
    placeholder:
      '比如：最近想换一份工作。\n想尝试新的方向，但又担心失去现在的稳定。',
    submit: '向两位说说心里话',
    examplesTitle: '这些烦恼也可以说哦',
    examples: {
      jobChange: {
        label: '换工作的纠结',
        text: '我想换工作，可又害怕离开现在这份稳定的工作。',
      },
      friendship: {
        label: '有点委屈',
        text: '能不能坦诚告诉朋友，我有些难过？担心说完以后，两个人相处会变得尴尬。',
      },
      rest: {
        label: '想歇一歇',
        text: '想休息一阵子，又怕落后于别人，心里很着急。暂时歇一歇也可以吗？',
      },
    },
  },
  counselor: {
    capybara: '水豚老师',
    otter: '水獭老师',
    capybaraAlt: '撑着蓝色雨伞的水豚老师',
    otterAlt: '撑着绿色雨伞的水獭老师',
    waiting: '我们准备好听你说说了',
    adviceCount: '{name}的{n, plural, other {# 条}}建议',
    progress: '{name}的进度',
    thinking: '{name}正在斟酌建议',
    focus: '我正在关注这一点：<focus>{focus}</focus>',
    questions: '我们会了解这些问题',
    history: '这些建议的思考过程',
    steps: {
      received: '我的看法',
      reviewing: '正在考虑的问题',
      submitted: '想分享给你的建议',
    },
  },
  maintenance: {
    heading: '车站正在维护中',
    description:
      '我们正在调整，让两位咨询师能更从容地倾听。目前暂时无法接收新的烦恼。',
    reopen: '重新开放后，我们会在这个地址等你。',
  },
  board: {
    home: '回到起点',
    advisors: '两位咨询员的状态',
    paused: '暂停一下',
    arrived: '建议已到',
    thinking: '思考中',
    preparing: '准备中',
    waiting: '等你来聊',
    resting: '休息中',
  },
  arena: {
    restart: '聊聊别的烦恼',
    waiting: '等两位咨询员都给出建议，我们就在这一站一起整理下一小步。',
    nextStop: '下一站',
    advice: '两位咨询员的建议',
    stops: '站点',
    arrived: '{name}，已到达',
    topic: '烦恼',
    capybara: '水豚',
    otter: '水獭',
    step: '一小步',
    skip: '跳到烦恼输入框',
    skipAdvice: '跳到咨询内容',
    footer:
      '两位 AI 咨询员会从不同角度给出建议，供你参考。不妨选出适合自己的部分。点击建议旁类似 <citation>[1]</citation> 的标记，就能查看参考资料。',
  },
  argument: { heading: '第 {n, number} 条建议：', fresh: '新建议到了' },
  sources: {
    title: '参考资料',
    count: '{n, plural, other {# 条}}参考资料',
    citedCount: '{n, plural, other {# 条}}参考资料 <citations></citations>',
    open: '查看来源 {n, number}：{title}',
    note: '[{n, number}] 资料笔记',
    close: '关闭来源面板',
    excerpt: '搜索资料摘录',
    question: '通过什么问题找到的呢？',
    context: '这是提供建议时参考的资料，不妨结合原文的上下文看看。',
    original: '查看原文',
    others: '查看其他来源',
    openNumber: '查看来源 {n, number}',
  },
  moderator: {
    questions: '一起了解的问题',
    notes: '咨询参考笔记',
    title: '一起想一想',
  },
  phase: {
    idle: {
      label: '等你聊聊心事',
      message: '烦恼还没想清楚也没关系，我们一起理一理吧。',
    },
    planning: {
      label: '正在读你的烦恼',
      message: '我们会慢慢了解你现在的感受，以及正在犹豫的选择。',
    },
    search: {
      label: '正在查阅参考资料',
      message: '我们一起看看哪些事例和资料，可能让建议更有帮助。',
    },
    research: {
      label: '两位咨询员正在思考',
      message: '我们正从不同角度想一想，什么话能对现在的你有所帮助。',
    },
    judging: {
      label: '一起看看两份建议',
      message: '我们一起找找两份建议里，哪些部分适合你目前的情况。',
    },
    validation: {
      label: '一起整理',
      message: '正在整理下一小步，你可以慢慢考虑，不必给自己压力。',
    },
    complete: {
      label: '建议到了',
      message: '两份想法都在这里了，可以先读读此刻最有共鸣的部分哦。',
    },
    error: {
      label: '咨询暂时停下了',
      message: '对话暂时停下了，已经整理出来的想法仍然可以查看。',
    },
  },
  progress: {
    paused: {
      label: '暂时停一下',
      message: '目前还没法继续聊，整理好的想法会留在这里哦。',
    },
    complete: {
      label: '建议整理好了',
      message: '不妨挑选眼下最贴近你心情的部分，不需要把每条建议都做到。',
    },
    submitted: {
      label: '建议已送达',
      message: '这是我的一些想法，你可以和另一位咨询员的建议放在一起慢慢看。',
    },
    reviewing: {
      label: '正在斟酌建议',
      message: '我再仔细想想，这个角度能为你现在的烦恼提供什么帮助。',
    },
    received: {
      label: '正在查看资料',
      message: '我会先看看你说的这些事里，有哪些值得认真留意的地方。',
    },
    search: {
      label: '等待参考资料',
      message: '我们再找找可供参考的内容，结合你的处境一起想想。',
    },
    planned: {
      label: '在想你的烦恼',
      message: '我会从稍有不同的角度聊一聊，也留意那些容易被忽略的感受。',
    },
    waiting: {
      label: '准备想法中',
      message: '等你说出心里的问题，我会从自己的角度帮你看看。',
    },
  },
  takeaway: {
    title: '下一小步',
    introduction: '这是两位咨询员一起提出的方向，你可以先考虑看看。',
    suggestion: '可以先考虑的提议',
    quote: '“{point}”',
    other: '也值得记住的其他建议',
    together: '一起整理',
    from: '{name}想对你说的话',
    limitations: '还可以进一步了解的地方',
  },
  searchReport: {
    unavailable: '查看资料时遇到了一点困难。',
    empty: '暂时还没有找到能回答这个问题的资料。',
    unauthorized: '目前无法访问资料，能核实的依据比较有限。',
    failed: '获取资料时暂时出了点问题。',
    found: '找到了{n, plural, other {# 条}}可能有用的资料。',
    reviewing: '正在了解与这个问题相关的内容。',
  },
  elapsed: {
    before: '尚未开始',
    seconds: '已过 {seconds, plural, other {# 秒}}',
    minutes:
      '已过 {minutes, plural, other {# 分钟}} {seconds, plural, other {# 秒}}',
  },
  metadata: {
    subtitle: '歇一歇，想想下一小步',
    description:
      '两位AI咨询员会从不同角度，陪你梳理心里的烦恼。不妨听听两份建议，一起想想眼下适合你的下一小步吧。',
  },
} satisfies Messages

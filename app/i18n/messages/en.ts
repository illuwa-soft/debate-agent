import type { Messages } from './ko.ts'

export default {
  announcements: {
    advice:
      "{advisor}'s advice is here. You can read it by opening the {stop} stop on the route map.",
    takeaway:
      'The next small step from both advisors is here. You can read it by opening the Small step stop on the route map.',
    heartbeat:
      "We're still looking into it. It's been {minutes, plural, one {# minute} other {# minutes}}.",
    summary:
      '{phase}. {advice, select, A {{advisorA}’s advice is here.} B {{advisorB}’s advice is here.} AB {Both advisors’ advice is here.} other {We’re waiting for advice.}} {step, select, true {The next small step is here too.} other {}}',
  },
  motion: { pause: 'Pause motion' },
  ledBoard: { home: 'Home' },
  error: {
    policy: {
      heading: "We can't continue with this worry.",
      description:
        "We can't respond to this request under our service safety policy.",
    },
    limit: {
      allowance:
        'Anonymous, up to {count, plural, one {# chat} other {# chats}} every {hours, plural, one {# hour} other {# hours}}',
      heading: "You've used your available chats for now.",
      description:
        "You can start up to {count, plural, one {# chat} other {# chats}} in {hours, plural, one {the past # hour} other {the past # hours}}. We'll keep the worry you've written.",
      retryAt: 'You can chat again from <time>{retryAt, time, short}</time>.',
    },
    conflict: {
      heading: "Let's start a new chat for this worry.",
      description: 'You can share a different worry in a new chat.',
    },
    general: {
      heading: 'Our conversation has paused for a moment.',
      description:
        "Something went wrong while we were preparing your advice. We'll keep everything that's arrived so far.",
    },
    retry: 'You could try chatting again in a little while.',
    notFound: {
      heading: "We couldn't find that page.",
      description: 'Could you check the address?',
    },
    unexpected: {
      heading: 'Something went wrong.',
      description: 'You could try coming back in a little while.',
    },
  },
  service: { name: 'Worry Stop' },
  topicForm: {
    advisors: 'Two advisors',
    waiting: 'Ready to listen',
    title: 'The worry I shared',
    question: 'What’s been on your mind?',
    placeholder:
      'For example: I’ve been thinking about changing jobs.\nI’d love to try something new, but I’m afraid of losing the stability I have.',
    submit: 'Share with both advisors',
    examplesTitle: 'These worries are welcome, too',
    examples: {
      jobChange: {
        label: 'Changing jobs',
        text: 'I’d like to change jobs, but I’m afraid to leave a stable position.',
      },
      friendship: {
        label: 'Feeling hurt',
        text: 'Could I tell a friend honestly that I’m hurt? I’m worried things might feel awkward afterward.',
      },
      rest: {
        label: 'Taking a break',
        text: 'I’d like to rest, but I’m anxious about falling behind. Would it be okay to take a break?',
      },
    },
  },
  counselor: {
    capybara: 'Capybara',
    otter: 'Otter',
    capybaraAlt: 'Capybara, an advisor holding a blue umbrella',
    otterAlt: 'Otter, an advisor holding a green umbrella',
    waiting: 'We’re ready to hear your story',
    adviceCount:
      '{n, plural, one {# piece of advice} other {# pieces of advice}} from {name}',
    progress: '{name}’s progress',
    thinking: '{name} is thinking through some advice',
    focus: 'Here’s what I’m looking at: <focus>{focus}</focus>',
    questions: 'Here are some questions we’ll explore',
    history: 'How this advice took shape',
    steps: {
      received: 'My perspective',
      reviewing: 'What I’m looking into',
      submitted: 'Advice I’d like to share',
    },
  },
  maintenance: {
    heading: 'The stop is closed for maintenance',
    description:
      "We are tuning things so both counselors can listen more calmly. New worries can't be taken right now.",
    reopen: "When we reopen, we'll be waiting at this same address.",
  },
  board: {
    home: 'Back to the start',
    advisors: 'Advisor status',
    paused: 'Paused',
    arrived: 'Ready',
    thinking: 'Thinking',
    preparing: 'Starting',
    waiting: 'Waiting',
    resting: 'Resting',
  },
  arena: {
    restart: 'Share another worry',
    waiting:
      'Once both advisors have shared their advice, we’ll put together a next small step here.',
    nextStop: 'Next stop',
    advice: 'Advice from both advisors',
    stops: 'Stops',
    arrived: '{name}, arrived',
    topic: 'Worry',
    capybara: 'Capybara',
    otter: 'Otter',
    step: 'Small step',
    skip: 'Skip to your worry',
    skipAdvice: 'Skip to advice',
    footer:
      'Two AI advisors offer advice from different perspectives, just as a starting point. You might find some parts fit better than others. You can explore the sources by selecting a mark like <citation>[1]</citation> beside the advice.',
  },
  argument: {
    heading: 'Advice {n, number}: ',
    fresh: 'New advice has arrived',
  },
  sources: {
    title: 'Sources',
    count: '{n, plural, one {# source} other {# sources}}',
    citedCount:
      '{n, plural, one {# source} other {# sources}} <citations></citations>',
    open: 'View source {n, number}: {title}',
    note: '[{n, number}] Source note',
    close: 'Close sources',
    excerpt: 'Excerpt from the source',
    question: 'What question led us here?',
    context:
      'This source helped inform the advice. You might like to read it in its original context.',
    original: 'Read the original',
    others: 'View other sources',
    openNumber: 'View source {n, number}',
  },
  moderator: {
    questions: 'Questions we’re exploring together',
    notes: 'Notes to inform the advice',
    title: 'Thinking it through together',
  },
  phase: {
    idle: {
      label: 'Ready to listen',
      message:
        'Your worry doesn’t have to be neatly put into words. We’ll think it through together.',
    },
    planning: {
      label: 'Reading your worry',
      message:
        'We’re taking a little time to understand how you’re feeling and the choices you’re considering.',
    },
    search: {
      label: 'Looking through sources',
      message:
        'We’re exploring examples and sources that might help inform the advice.',
    },
    research: {
      label: 'Both advisors are thinking',
      message:
        'We’re looking at things from different angles to find what might be helpful right now.',
    },
    judging: {
      label: 'Reading both pieces of advice',
      message:
        'We’ll look together at which parts of the advice might fit your situation.',
    },
    validation: {
      label: 'Putting it together',
      message:
        'We’re putting together a next small step you can consider at your own pace.',
    },
    complete: {
      label: 'Your advice has arrived',
      message:
        'Both perspectives are here. You might start with whatever speaks to you right now.',
    },
    error: {
      label: 'We’ve paused for a moment',
      message:
        'Things have paused for a moment. You can still explore the advice shared so far.',
    },
  },
  progress: {
    paused: {
      label: 'Paused',
      message:
        'We’re unable to keep going right now. The advice we’ve put together will stay here.',
    },
    complete: {
      label: 'Advice is ready',
      message:
        'You might choose the parts that feel right for you. There’s no need to follow every suggestion.',
    },
    submitted: {
      label: 'Advice shared',
      message:
        'Here’s how I’ve been thinking about it. You can take your time reading it alongside the other advisor’s advice.',
    },
    reviewing: {
      label: 'Thinking through the advice',
      message:
        'I’m looking a little more closely at how this perspective might help with your worry.',
    },
    received: {
      label: 'Exploring the sources',
      message:
        'I’ll start with the parts of your story I don’t want to overlook.',
    },
    search: {
      label: 'Waiting for sources',
      message:
        'We’ll look for a few more useful sources and consider them alongside your situation.',
    },
    planned: {
      label: 'Thinking about your worry',
      message:
        'I’ll offer a slightly different perspective, keeping an eye on feelings that might be easy to miss.',
    },
    waiting: {
      label: 'Getting ready',
      message:
        'When you’re ready to share, I’ll look at it from my perspective.',
    },
  },
  takeaway: {
    title: 'Next small step',
    introduction:
      'Here’s a direction both advisors suggest you might consider first.',
    suggestion: 'A suggestion to consider first',
    quote: '“{point}”',
    other: 'Other advice worth keeping in mind',
    together: 'Putting it together',
    from: 'A word from {name}',
    limitations: 'What might be worth exploring further',
  },
  searchReport: {
    unavailable: 'We’re having a little trouble looking through the sources.',
    empty: 'We haven’t found sources that address this question yet.',
    unauthorized:
      'We can’t access the sources right now, so there’s less evidence we can check.',
    failed: 'There’s been a temporary problem fetching the sources.',
    found:
      'We found {n, plural, one {# potentially useful source} other {# potentially useful sources}}.',
    reviewing: 'We’re looking into material related to this question.',
  },
  elapsed: {
    before: 'Not started',
    seconds: 'Elapsed {seconds, plural, one {# second} other {# seconds}}',
    minutes:
      'Elapsed {minutes, plural, one {# minute} other {# minutes}} {seconds, plural, one {# second} other {# seconds}}',
  },
  metadata: {
    subtitle: 'A pause for your next small step',
    description:
      "Two AI advisors explore your worry from different perspectives. Their advice can help you find a next small step that feels right for you. Let's take a moment together.",
  },
} satisfies Messages

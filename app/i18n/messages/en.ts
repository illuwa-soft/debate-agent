import type { Messages } from './ko.ts'

export default {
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
  metadata: {
    subtitle: 'A pause for your next small step',
    description:
      "Two AI advisors explore your worry from different perspectives. Their advice can help you find a next small step that feels right for you. Let's take a moment together.",
  },
} satisfies Messages

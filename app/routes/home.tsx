import { useFlueAgent } from '@flue/react'
import { useState } from 'react'

import type { Route } from './+types/home'

export function meta() {
  return [
    { title: 'Hello World Agent' },
    {
      name: 'description',
      content: 'Flue Hello World agent using illuwa/mix.',
    },
  ]
}

export function loader() {
  return { conversationId: crypto.randomUUID() }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const [input, setInput] = useState('')
  const [sendError, setSendError] = useState<string>()
  const agent = useFlueAgent({
    url: `/agents/hello/${loaderData.conversationId}`,
  })
  const busy = agent.status === 'submitted' || agent.status === 'streaming'
  const error = sendError ?? agent.error?.message

  async function sendMessage() {
    const message = input.trim()

    if (!message || busy) return

    setSendError(undefined)
    try {
      await agent.sendMessage(message)
      setInput('')
    } catch (cause) {
      if (cause instanceof Error) {
        setSendError(cause.message)

        return
      }

      setSendError('메시지 전송에 실패했습니다.')
    }
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Hello World</h1>
      <p>illuwa/mix · {agent.status}</p>
      <div aria-live="polite" className="space-y-3">
        {agent.messages.map((message) => (
          <p key={message.id} className="whitespace-pre-wrap">
            <strong>{message.role}: </strong>
            {message.parts
              .filter((part) => part.type === 'text')
              .map((part) => part.text)
              .join('')}
          </p>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <form action={sendMessage} className="flex gap-2">
        <input
          aria-label="메시지"
          placeholder="인사를 건네 보세요"
          value={input}
          onChange={(changeEvent) => setInput(changeEvent.target.value)}
          disabled={busy}
          className="min-w-0 flex-1 rounded border p-2"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded border px-3 disabled:opacity-50"
        >
          전송
        </button>
      </form>
    </main>
  )
}

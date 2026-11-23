import { useFlueAgent } from '@flue/react'
import { createFlueClient } from '@flue/sdk'
import { useTranslation } from 'react-i18next'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createDebateStore } from './debate-store'
import { deriveDebateView } from './debate-view'
import { DebateContext, useDebateStore } from './debate-context'

/** Flue는 원본을 소유하고 스토어에는 화면 투영만 전달합니다. / Bridges canonical Flue state into the UI store. */
function AgentBridge({ conversationId }: { conversationId: string }) {
  const { i18n } = useTranslation()
  const locale = i18n.language
  const url = `/agents/debate/${conversationId}`
  const client = useMemo(() => {
    if (typeof window === 'undefined') return undefined

    return createFlueClient({
      url,
      async fetch(input, init) {
        const request = new Request(input, init)

        if (request.method !== 'POST' || new URL(request.url).pathname !== url)
          return fetch(request)
        const body = await request.json()

        if (!body || typeof body !== 'object')
          throw new Error('Invalid message body.')

        if (!('uid' in body) || typeof body.uid !== 'string')
          Object.assign(body, { locale })

        return fetch(new Request(request, { body: JSON.stringify(body) }))
      },
    })
  }, [url, locale])
  const agent = useFlueAgent({ url, client })
  const connect = useDebateStore((state) => state.connect)
  const sync = useDebateStore((state) => state.sync)
  const view = useMemo(
    () => deriveDebateView(agent.messages, agent.settlements),
    [agent.messages, agent.settlements],
  )
  useEffect(() => connect(agent.sendMessage), [connect, agent.sendMessage])
  useEffect(() => {
    sync({
      conversationId,
      view,
      status: agent.status,
      error: agent.error?.message,
    })
  }, [conversationId, view, agent.status, agent.error?.message, sync])

  return null
}

/** 대화 변경 시 연결만 교체합니다. / Remounts the stream bridge when the conversation changes. */
function Connection() {
  const conversationId = useDebateStore((state) => state.conversationId)

  return <AgentBridge key={conversationId} conversationId={conversationId} />
}

/** 라우트에 하나의 독립된 스토어를 제공합니다. / Provides an isolated store for the route instance. */
export function DebateProvider({
  conversationId,
  children,
}: {
  conversationId: string
  children: ReactNode
}) {
  const [store] = useState(() => createDebateStore(conversationId))

  return (
    <DebateContext.Provider value={store}>
      <Connection />
      {children}
    </DebateContext.Provider>
  )
}

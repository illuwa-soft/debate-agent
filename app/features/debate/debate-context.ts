import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { createDebateStore, DebateStore } from './debate-store'

// Keep context identity separate from refreshable React components.
export const DebateContext = createContext<ReturnType<
  typeof createDebateStore
> | null>(null)

/** 필요한 값만 구독하며 HMR 중에도 같은 Context를 사용합니다. / Selects state through a stable context boundary. */
export function useDebateStore<Value>(selector: (state: DebateStore) => Value) {
  const store = useContext(DebateContext)

  if (!store) throw new Error('DebateProvider is required.')

  return useStore(store, selector)
}

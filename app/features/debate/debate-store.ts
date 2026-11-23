import { createStore } from 'zustand/vanilla'
import { deriveDebateView, type ArenaView } from './debate-view.ts'
import { consultationRetryAt } from './consultation-error.ts'

type Sender = (message: string) => Promise<unknown>
type LiveSnapshot = {
  conversationId: string
  view: ArenaView
  status: string
  error?: string
  announcementConnecting?: boolean
  announcementConnectionId?: number
}
type LocalState = {
  conversationId: string
  input: string
  topic: string
  startedAt?: number
  selection?: { runId: string; sourceId: string }
  pending: boolean
  submitError?: string
  quotaRetryAt?: string
  transportError?: string
  status: string
  view: ArenaView
  board: ArenaView
  busy: boolean
  error?: string
  sender?: Sender
  announcementConnecting?: boolean
  announcementConnectionId?: number
}
export type DebateStore = LocalState & {
  setInput: (input: string) => void
  openSource: (sourceId: string) => void
  closeSource: () => void
  connect: (sender: Sender) => () => void
  sync: (snapshot: LiveSnapshot) => void
  submit: () => Promise<void>
  restart: () => void
}

/** 대화의 초기 상태를 만듭니다. / Creates isolated state for one conversation. */
function initialState(conversationId: string): LocalState {
  const view = deriveDebateView([], [])

  return {
    conversationId,
    input: '',
    topic: '',
    pending: false,
    status: 'idle',
    view,
    board: view,
    busy: false,
  }
}

/** 전송과 화면 상태를 한 번에 맞춥니다. / Reconciles transport and presentation in a single store update. */
function reconcile(
  state: DebateStore,
  patch: Partial<LocalState>,
): DebateStore {
  const next = { ...state, ...patch }
  next.error = next.submitError ?? next.view.failure

  if (next.status === 'error') next.error ??= next.transportError
  const terminal = ['complete', 'error'].includes(next.view.phase)
  next.busy =
    next.pending ||
    ['submitted', 'streaming'].includes(next.status) ||
    Boolean(next.startedAt && !terminal && !next.error)
  next.board = next.view

  if (next.busy && next.view.phase === 'idle')
    next.board = { ...next.view, phase: 'planning' }

  if (next.error) next.board = { ...next.view, phase: 'error' }

  return next
}

/** SSR 요청마다 독립적인 스토어를 만듭니다. / Creates a per-provider store; no server-global user state. */
export function createDebateStore(conversationId: string) {
  return createStore<DebateStore>()((set, get) => ({
    ...initialState(conversationId),
    /** 입력만 갱신합니다. / Changes only the topic draft. */
    setInput(input) {
      set({ input })
    },
    /** 선택 출처를 현재 실행에 묶습니다. / Scopes the selected source to the current run. */
    openSource(sourceId) {
      const runId = get().view.runId

      if (!runId) return
      set({ selection: { runId, sourceId } })
    },
    /** 출처 패널을 닫습니다. / Closes the source panel. */
    closeSource() {
      set({ selection: undefined })
    },
    /** Flue의 전송 함수만 연결합니다. / Connects the transport without owning its stream. */
    connect(sender) {
      set({ sender })

      return () => {
        if (get().sender === sender) set({ sender: undefined })
      }
    },
    /** 이전 대화에서 늦게 온 스냅샷을 거부합니다. / Rejects late snapshots from a previous conversation. */
    sync(snapshot) {
      if (snapshot.conversationId !== get().conversationId) return
      set((state) =>
        reconcile(state, {
          view: snapshot.view,
          status: snapshot.status,
          transportError: snapshot.error,
          announcementConnecting: snapshot.announcementConnecting,
          announcementConnectionId: snapshot.announcementConnectionId,
        }),
      )
    },
    /** 실행 중인 서버 작업을 취소한 것처럼 초기화하지 않습니다. / Starts fresh only after the current run has stopped. */
    restart() {
      if (get().busy) return
      set({
        ...initialState(crypto.randomUUID()),
        selection: undefined,
        startedAt: undefined,
        sender: undefined,
        error: undefined,
        submitError: undefined,
        quotaRetryAt: undefined,
        transportError: undefined,
        announcementConnecting: undefined,
        announcementConnectionId: undefined,
      })
    },
    /** 중복 제출을 막고 실패 시 입력을 보존합니다. / Prevents duplicate submissions and keeps the draft on failure. */
    async submit() {
      const current = get()

      if (current.busy) return

      if (current.startedAt) {
        current.restart()

        return
      }
      const topic = current.input.trim()

      if (!topic || topic.length > 2000 || !current.sender) return
      set((state) =>
        reconcile(state, {
          topic,
          startedAt: Date.now(),
          selection: undefined,
          submitError: undefined,
          quotaRetryAt: undefined,
          pending: true,
        }),
      )
      try {
        await current.sender(topic)
        set((state) => reconcile(state, { pending: false }))
      } catch (cause) {
        const quotaRetryAt = consultationRetryAt(cause)
        const message = submissionError(cause)
        const patch: Partial<LocalState> = {
          pending: false,
          submitError: message,
          quotaRetryAt,
        }

        if (quotaRetryAt) patch.startedAt = undefined
        set((state) => reconcile(state, patch))
      }
    },
  }))
}

/** 접수 코드를 보존하고 나머지는 실패 표식으로 남깁니다. / Preserves admission codes; diagnostics never become UI copy. */
function submissionError(cause: unknown) {
  const code = submissionErrorCode(cause)

  if (code) return code

  if (cause instanceof Error) return cause.message

  return '이야기를 전달하지 못했어요. 잠시 후 다시 나눠주세요.'
}

function submissionErrorCode(cause: unknown) {
  if (!cause || typeof cause !== 'object' || !('body' in cause)) return
  const body = cause.body

  if (!body || typeof body !== 'object' || !('error' in body)) return
  const error = body.error

  if (!error || typeof error !== 'object' || !('code' in error)) return

  if (
    error.code === 'consultation_limit' ||
    error.code === 'consultation_conflict' ||
    error.code === 'service_policy_blocked'
  )
    return error.code
}

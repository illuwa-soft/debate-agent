import * as v from 'valibot'
import {
  createProgressReporter,
  ProgressEventSchema,
  type ProgressAdapter,
  type ProgressContext,
} from '../workers/agents/ProgressReporter.ts'

const EventSchema = v.object({
  ...ProgressEventSchema.entries,
  actor: v.literal('deployer'),
  artifactId: v.string(),
})
type Failure = { kind: 'failed'; reason: string }
const adapter = {
  eventSchema: EventSchema,
  resolveProgress: (meta) => meta,
  toFailure: (error): Failure => ({ kind: 'failed', reason: String(error) }),
} satisfies ProgressAdapter<typeof EventSchema, Failure>

// @ts-expect-error An adapter must implement toFailure.
const missingHandler: ProgressAdapter<typeof EventSchema, Failure> = {
  eventSchema: EventSchema,
  resolveProgress: (meta) => meta,
}

const invalidFailure: ProgressAdapter<typeof EventSchema, Failure> = {
  ...adapter,
  // @ts-expect-error Failure output must follow the adapter's declared failure type.
  toFailure: () => 'not a Failure',
}
const invalidProgress: ProgressAdapter<typeof EventSchema, Failure> = {
  ...adapter,
  // @ts-expect-error Resolved actor must satisfy the domain event schema.
  resolveProgress: (meta) => ({ ...meta, actor: 'other' }),
}

// @ts-expect-error Schema-only construction cannot bypass the required adapter.
createProgressReporter({ eventSchema: EventSchema, publish() {} })

declare const ctx: ProgressContext
const reporter = createProgressReporter({
  adapter,
  publish(progressEvent) {
    const actor: 'deployer' = progressEvent.actor
    const artifactId: string = progressEvent.artifactId
    void [actor, artifactId]
  },
})
const record = await reporter.recordResult(
  ctx,
  {
    runId: 'run',
    stage: 'upload',
    actor: 'deployer',
    status: 'completed',
    tool: 'upload',
    artifactId: 'artifact',
  },
  () => ({ artifact: 'ok' }),
)
const output: { artifact: string } | Failure = record.output
// @ts-expect-error The computed output cannot erase the adapter's failure branch.
const successOnly: { artifact: string } = record.output
const pending = reporter.recordResult(
  ctx,
  {
    runId: 'run',
    stage: 'upload',
    actor: 'deployer',
    status: 'completed',
    tool: 'upload',
    artifactId: 'artifact',
  },
  async () => ({ artifact: 'async' }),
)
// @ts-expect-error A record must be awaited before its output can be accessed.
void pending.output
const asyncOutput: { artifact: string } | Failure = (await pending).output
declare const thenable: PromiseLike<{ artifact: string }>
const thenableRecord = await reporter.recordResult(
  ctx,
  {
    runId: 'run',
    stage: 'upload',
    actor: 'deployer',
    status: 'completed',
    tool: 'upload',
    artifactId: 'artifact',
  },
  () => thenable,
)
const thenableOutput: { artifact: string } | Failure = thenableRecord.output
reporter.recordResult(
  ctx,
  {
    runId: 'run',
    stage: 'upload',
    // @ts-expect-error Reporter metadata must obey the configured domain actor type.
    actor: 'other',
    status: 'completed',
    tool: 'upload',
    artifactId: 'artifact',
  },
  () => 'ok',
)

void [
  missingHandler,
  invalidFailure,
  invalidProgress,
  output,
  successOnly,
  asyncOutput,
  thenableOutput,
]

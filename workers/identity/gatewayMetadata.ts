import * as v from 'valibot'

export const GatewayMetadataSchema = v.strictObject({
  anonymous_id: v.pipe(v.string(), v.uuid()),
  network_id: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/)),
})
export type GatewayMetadata = v.InferOutput<typeof GatewayMetadataSchema>

// Rehydrated from Flue initialData on every root render, never from model text.
// Key by the DO's storage capability, not a shared "current user" variable.
const metadataByStorage = new WeakMap<object, GatewayMetadata>()

export function bindGatewayMetadata(storage: object, value: unknown) {
  metadataByStorage.set(
    storage,
    Object.freeze(v.parse(GatewayMetadataSchema, value)),
  )
}

export function requireGatewayMetadata(storage: object): GatewayMetadata {
  const metadata = metadataByStorage.get(storage)

  if (!metadata)
    throw new Error(
      'Gateway identity is unavailable. Start a new conversation.',
    )

  return metadata
}

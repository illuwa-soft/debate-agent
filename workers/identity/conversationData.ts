import * as v from 'valibot'
import { locales, type Locale } from '../../app/i18n/locale.ts'
import {
  bindGatewayMetadata,
  GatewayMetadataSchema,
} from './gatewayMetadata.ts'

export const ConversationDataSchema = v.strictObject({
  ...GatewayMetadataSchema.entries,
  locale: v.optional(v.picklist(locales), 'ko'),
})

const localeByStorage = new WeakMap<object, Locale>()

/** Restore trusted creation data on every root render, including old Korean conversations. */
export function bindConversationData(storage: object, value: unknown) {
  const { locale, ...identity } = v.parse(ConversationDataSchema, value)
  bindGatewayMetadata(storage, identity)
  localeByStorage.set(storage, locale)
}

export function requireConversationLocale(storage: object): Locale {
  const locale = localeByStorage.get(storage)

  if (!locale) throw new Error('Conversation locale is unavailable.')

  return locale
}

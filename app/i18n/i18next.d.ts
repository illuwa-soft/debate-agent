import 'i18next'
import type { Messages } from './messages/ko'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: Messages }
    strictKeyChecks: true
  }
}

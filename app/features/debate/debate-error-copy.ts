import type { TFunction } from 'i18next'
import { isGatewayPolicyBlock } from '../../../workers/providers/gatewayPolicy.ts'
import {
  CONSULTATION_LIMIT,
  CONSULTATION_WINDOW_MS,
} from '../../consultation.ts'

/** 원본 오류 대신 확인된 사유별 안내만 노출합니다. / Maps failures to safe UI copy without leaking provider details. */
export function debateErrorCopy(
  error: string,
  t: TFunction,
  quotaRetryAt?: string,
) {
  if (quotaRetryAt || error === 'consultation_limit')
    return {
      heading: t('error.limit.heading'),
      description: t('error.limit.description', {
        hours: CONSULTATION_WINDOW_MS / (60 * 60 * 1000),
        count: CONSULTATION_LIMIT,
      }),
      retry: true,
    }

  if (isGatewayPolicyBlock(error))
    return {
      heading: t('error.policy.heading'),
      description: t('error.policy.description'),
      retry: false,
    }

  if (error === 'consultation_conflict')
    return {
      heading: t('error.conflict.heading'),
      description: t('error.conflict.description'),
      retry: false,
    }

  return {
    heading: t('error.general.heading'),
    description: t('error.general.description'),
    retry: true,
  }
}

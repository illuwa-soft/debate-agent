import {
  isGatewayPolicyBlock,
  SERVICE_POLICY_MESSAGE,
} from '../../../workers/providers/gatewayPolicy.ts'

/** 원본 오류 대신 확인된 사유별 안내만 노출합니다. / Maps failures to safe UI copy without leaking provider details. */
export function debateErrorCopy(error: string, quotaRetryAt?: string) {
  if (quotaRetryAt)
    return {
      heading: '이번 시간의 상담을 모두 이용했어요.',
      description:
        '최근 1시간 동안 상담 2건까지 이용할 수 있어요. 작성한 고민은 그대로 남겨둘게요.',
      retry: true,
    }

  if (isGatewayPolicyBlock(error))
    return {
      heading: '상담을 진행할 수 없어요.',
      description: SERVICE_POLICY_MESSAGE,
      retry: false,
    }

  return {
    heading: '이야기가 잠시 멈췄어요.',
    description:
      '조언을 준비하는 중 문제가 생겼어요. 지금까지 도착한 이야기는 그대로 남겨둘게요.',
    retry: true,
  }
}

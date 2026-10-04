'use agent'

import { useMcpConnection, useModel } from '@flue/runtime'
import '../providers/illuwa'
import { webSearch } from '../mcps/webSearch.ts'
import { debateDelegationInstructions, useDebate } from './delegation.ts'

export function Debate() {
  useModel('illuwa/mix')
  useMcpConnection(webSearch)
  useDebate()

  return `사용자의 아이디어와 대안을 근거에 기반해 평가하는 메인 에이전트다.
${debateDelegationInstructions}`
}

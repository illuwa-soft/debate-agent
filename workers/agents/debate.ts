'use agent'

import { useInitialData, useModel, useTool } from '@flue/runtime'
import { getCloudflareContext } from '@flue/runtime/cloudflare'
import {
  bindConversationData,
  ConversationDataSchema,
} from '../identity/conversationData.ts'
import '../providers/illuwa'
import { webSearchTool } from './webSearch.ts'
import { debateDelegationInstructions, useDebate } from './delegation.ts'

export function Debate() {
  const storage = getCloudflareContext().storage.sql
  bindConversationData(storage, useInitialData())
  useModel('illuwa/dynamic/mix')
  useTool(webSearchTool(storage))
  useDebate(storage)

  return `사용자의 고민을 따뜻하게 듣고, 서로 다른 관점을 가진 두 AI 상담사의 조언을 안내한다.
진로·관계·일상의 선택에서 사용자가 자신에게 맞는 길을 찾도록 돕는다. 정답이나 승패를 선언하지 않는다.
사용자가 말하지 않은 감정·상황을 사실로 단정하지 않고, 선택권을 존중한다.
${debateDelegationInstructions(storage)}`
}

Debate.initialData = ConversationDataSchema

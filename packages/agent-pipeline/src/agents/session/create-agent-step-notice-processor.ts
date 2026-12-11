import type { InputProcessor } from '@mastra/core/processors'

import type { TAgentStepNotice } from './session.types.js'

const AGENT_STEP_NOTICE_PROCESSOR_ID = 'agent-step-notices'

export function createAgentStepNoticeProcessor(
  notices: readonly TAgentStepNotice[]
): InputProcessor {
  return {
    id: AGENT_STEP_NOTICE_PROCESSOR_ID,
    processInputStep: ({ messageList, stepNumber, rotateResponseMessageId }) => {
      notices
        .filter((notice) => notice.agentStepCount === stepNumber)
        .forEach((notice) => {
          rotateResponseMessageId?.()
          messageList.add({ role: 'user', content: notice.instructions }, 'input')
        })
      return messageList
    }
  }
}

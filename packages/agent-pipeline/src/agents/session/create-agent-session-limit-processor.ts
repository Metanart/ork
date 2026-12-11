import type { InputProcessor } from '@mastra/core/processors'

import { selectAgentStepNotices, shouldEndAgentSession } from './agent-session-limits.js'
import { readAgentStepsOfStepResults } from './read-agent-steps.js'
import type { TAgentStepPlan } from './session.types.js'

const AGENT_SESSION_LIMIT_PROCESSOR_ID = 'agent-session-limits'
const SESSION_END_REASON = 'The session is stopped and has used its reserved steps.'

export function createAgentSessionLimitProcessor(agentStepPlan: TAgentStepPlan): InputProcessor {
  return {
    id: AGENT_SESSION_LIMIT_PROCESSOR_ID,
    processInputStep: ({ messageList, steps, rotateResponseMessageId, abort }) => {
      const agentSteps = readAgentStepsOfStepResults(steps)
      if (shouldEndAgentSession(agentStepPlan, agentSteps)) {
        abort(SESSION_END_REASON)
      }
      selectAgentStepNotices(agentStepPlan, agentSteps).forEach((instructions) => {
        rotateResponseMessageId?.()
        messageList.add({ role: 'user', content: instructions }, 'input')
      })
      return messageList
    }
  }
}

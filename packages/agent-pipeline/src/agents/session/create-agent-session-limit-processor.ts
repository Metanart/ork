import type { InputProcessor } from '@mastra/core/processors'

import { selectAgentStepNotices, shouldEndAgentSession } from './agent-session-limits.js'
import { readAgentStepsOfStepResults } from './read-agent-steps.js'
import type { TAgentStepClock, TAgentStepPlan } from './session.types.js'

const AGENT_SESSION_LIMIT_PROCESSOR_ID = 'agent-session-limits'
const SESSION_END_REASON = 'The session is stopped and has used its reserved steps.'

export function createAgentSessionLimitProcessor(
  agentStepPlan: TAgentStepPlan,
  agentStepClock: TAgentStepClock
): InputProcessor {
  return {
    id: AGENT_SESSION_LIMIT_PROCESSOR_ID,
    processInputStep: ({ messageList, steps, rotateResponseMessageId, abort }) => {
      const agentSteps = readAgentStepsOfStepResults(steps)
      const agentStepFinishTimes = agentStepClock.recordFinishTimes(agentSteps.length)
      if (shouldEndAgentSession(agentStepPlan, agentSteps, agentStepFinishTimes)) {
        abort(SESSION_END_REASON)
      }
      selectAgentStepNotices(agentStepPlan, agentSteps, agentStepFinishTimes).forEach(
        (instructions) => {
          rotateResponseMessageId?.()
          messageList.add({ role: 'user', content: instructions }, 'input')
        }
      )
      return messageList
    }
  }
}

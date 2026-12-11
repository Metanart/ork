import type { TAgentStepNotice, TAgentStepPlan, TSessionPreset } from './session.types.js'

const NO_AGENT_STEP_LIMIT = Number.MAX_SAFE_INTEGER

function findWarningNotices({ notices }: TSessionPreset): readonly TAgentStepNotice[] {
  const warning = notices['warn-before-stop']
  const agentStepCount = warning?.thresholdBySessionLimit['agent-step-count']
  const instructions = warning?.instructionsBySessionLimit['agent-step-count']
  return typeof agentStepCount === 'number' && typeof instructions === 'string'
    ? [{ agentStepCount, instructions }]
    : []
}

export function planAgentSteps(session: TSessionPreset): TAgentStepPlan {
  const agentStepLimit = session.limits['agent-step-count']?.maximum
  if (agentStepLimit === undefined) {
    return {
      agentStepLimit: NO_AGENT_STEP_LIMIT,
      agentStepAllowance: NO_AGENT_STEP_LIMIT,
      notices: []
    }
  }
  const warningNotices = findWarningNotices(session)
  const stopNotice = session.notices['write-handover']
  if (stopNotice === null || stopNotice.instructions === null) {
    return { agentStepLimit, agentStepAllowance: agentStepLimit, notices: warningNotices }
  }
  return {
    agentStepLimit,
    agentStepAllowance: agentStepLimit + stopNotice.reservedAgentStepCount,
    notices: [
      ...warningNotices,
      { agentStepCount: agentStepLimit, instructions: stopNotice.instructions }
    ]
  }
}

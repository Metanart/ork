import type {
  TAgentSessionAllowances,
  TAgentSessionLimit,
  TAgentSessionLimitWarning,
  TAgentSessionStopNotice,
  TAgentStepPlan,
  TSessionPreset
} from './session.types.js'

const NO_LIMIT = Number.MAX_SAFE_INTEGER

function findLimitWarning(
  { notices }: TSessionPreset,
  limit: TAgentSessionLimit
): TAgentSessionLimitWarning | undefined {
  const warning = notices['warn-before-stop']
  const threshold = warning?.thresholdBySessionLimit[limit]
  const instructions = warning?.instructionsBySessionLimit[limit]
  return typeof threshold === 'number' && typeof instructions === 'string'
    ? { threshold, instructions }
    : undefined
}

function findStopNotice({ notices }: TSessionPreset): TAgentSessionStopNotice | undefined {
  const stopNotice = notices['write-handover']
  if (stopNotice === null || stopNotice.instructions === null) {
    return undefined
  }
  return {
    instructions: stopNotice.instructions,
    reservedAgentStepCount: stopNotice.reservedAgentStepCount
  }
}

export function planAgentSteps(
  session: TSessionPreset,
  { tokenAllowance = NO_LIMIT, deadline = NO_LIMIT }: TAgentSessionAllowances
): TAgentStepPlan {
  const agentStepLimit = session.limits['agent-step-count']?.maximum ?? NO_LIMIT
  const stopNotice = findStopNotice(session)
  return {
    agentStepLimit,
    agentStepAllowance:
      agentStepLimit === NO_LIMIT
        ? NO_LIMIT
        : agentStepLimit + (stopNotice?.reservedAgentStepCount ?? 0),
    repeatedAgentStepLimit: session.limits['repeated-agent-step-count']?.maximum ?? NO_LIMIT,
    agentStepWarning: findLimitWarning(session, 'agent-step-count'),
    repeatedAgentStepWarning: findLimitWarning(session, 'repeated-agent-step-count'),
    stopNotice,
    tokenAllowance,
    deadline
  }
}

import { isDeepStrictEqual } from 'node:util'

import type { TAgentSessionStop, TAgentStep, TAgentStepPlan } from './session.types.js'

function hasToolCalls(agentStep: TAgentStep | undefined): boolean {
  return agentStep !== undefined && agentStep.toolCalls.length > 0
}

function countRepeatedAgentSteps(agentSteps: readonly TAgentStep[]): number {
  const lastStep = agentSteps.at(-1)
  if (lastStep === undefined || !hasToolCalls(lastStep)) {
    return 0
  }
  const differentStepIndex = agentSteps
    .slice(0, -1)
    .reverse()
    .findIndex((agentStep) => !isDeepStrictEqual(agentStep.toolCalls, lastStep.toolCalls))
  return differentStepIndex === -1 ? agentSteps.length : differentStepIndex + 1
}

function findAgentStepLimitStop(
  { agentStepLimit }: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): TAgentSessionStop | undefined {
  return agentSteps.length >= agentStepLimit && hasToolCalls(agentSteps[agentStepLimit - 1])
    ? { endReason: 'agent-step-limit', agentStepCount: agentStepLimit }
    : undefined
}

function findRepeatedAgentStepStop(
  { repeatedAgentStepLimit }: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): TAgentSessionStop | undefined {
  const stopAgentStepCount = [...agentSteps.keys()]
    .map((index) => index + 1)
    .find(
      (agentStepCount) =>
        countRepeatedAgentSteps(agentSteps.slice(0, agentStepCount)) >= repeatedAgentStepLimit
    )
  return stopAgentStepCount === undefined
    ? undefined
    : { endReason: 'repeated-agent-step-limit', agentStepCount: stopAgentStepCount }
}

export function findAgentSessionStop(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): TAgentSessionStop | undefined {
  const agentStepLimitStop = findAgentStepLimitStop(agentStepPlan, agentSteps)
  const repeatedAgentStepStop = findRepeatedAgentStepStop(agentStepPlan, agentSteps)
  if (repeatedAgentStepStop === undefined) {
    return agentStepLimitStop
  }
  if (agentStepLimitStop === undefined) {
    return repeatedAgentStepStop
  }
  return repeatedAgentStepStop.agentStepCount < agentStepLimitStop.agentStepCount
    ? repeatedAgentStepStop
    : agentStepLimitStop
}

export function selectAgentStepNotices(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): readonly string[] {
  const agentStepCount = agentSteps.length
  const sessionStop = findAgentSessionStop(agentStepPlan, agentSteps)
  if (sessionStop !== undefined && sessionStop.agentStepCount < agentStepCount) {
    return []
  }
  const { agentStepWarning, repeatedAgentStepWarning, stopNotice } = agentStepPlan
  return [
    agentStepWarning?.threshold === agentStepCount ? agentStepWarning.instructions : undefined,
    repeatedAgentStepWarning?.threshold === countRepeatedAgentSteps(agentSteps)
      ? repeatedAgentStepWarning.instructions
      : undefined,
    sessionStop?.agentStepCount === agentStepCount ? stopNotice?.instructions : undefined
  ].filter((instructions) => instructions !== undefined)
}

export function shouldEndAgentSession(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): boolean {
  const sessionStop = findAgentSessionStop(agentStepPlan, agentSteps)
  return (
    sessionStop !== undefined &&
    agentSteps.length >=
      sessionStop.agentStepCount + (agentStepPlan.stopNotice?.reservedAgentStepCount ?? 0)
  )
}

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

function countReservedAgentSteps({ stopNotice }: TAgentStepPlan): number {
  return stopNotice?.reservedAgentStepCount ?? 0
}

function findAgentStepLimitStop(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): TAgentSessionStop | undefined {
  const { agentStepLimit } = agentStepPlan
  return agentSteps.length >= agentStepLimit && hasToolCalls(agentSteps[agentStepLimit - 1])
    ? {
        endReason: 'agent-step-limit',
        agentStepCount: agentStepLimit,
        reservedAgentStepCount: countReservedAgentSteps(agentStepPlan)
      }
    : undefined
}

function findRepeatedAgentStepStop(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): TAgentSessionStop | undefined {
  const { repeatedAgentStepLimit } = agentStepPlan
  const stopAgentStepCount = [...agentSteps.keys()]
    .map((index) => index + 1)
    .find(
      (agentStepCount) =>
        countRepeatedAgentSteps(agentSteps.slice(0, agentStepCount)) >= repeatedAgentStepLimit
    )
  return stopAgentStepCount === undefined
    ? undefined
    : {
        endReason: 'repeated-agent-step-limit',
        agentStepCount: stopAgentStepCount,
        reservedAgentStepCount: countReservedAgentSteps(agentStepPlan)
      }
}

function countSpentTokensByAgentStep(agentSteps: readonly TAgentStep[]): number[] {
  return agentSteps.reduce<number[]>(
    (spentTokenCounts, { totalTokenCount }) => [
      ...spentTokenCounts,
      (spentTokenCounts.at(-1) ?? 0) + totalTokenCount
    ],
    []
  )
}

function findTokenAllowanceStop(
  { tokenAllowance }: TAgentStepPlan,
  agentSteps: readonly TAgentStep[]
): TAgentSessionStop | undefined {
  const stopIndex = countSpentTokensByAgentStep(agentSteps).findIndex(
    (spentTokenCount) => spentTokenCount >= tokenAllowance
  )
  return stopIndex !== -1 && hasToolCalls(agentSteps[stopIndex])
    ? { endReason: 'token-allowance', agentStepCount: stopIndex + 1, reservedAgentStepCount: 0 }
    : undefined
}

function findDeadlineStop(
  { deadline }: TAgentStepPlan,
  agentSteps: readonly TAgentStep[],
  agentStepFinishTimes: readonly number[]
): TAgentSessionStop | undefined {
  const stopIndex = agentStepFinishTimes.findIndex((finishTime) => finishTime >= deadline)
  return stopIndex !== -1 && hasToolCalls(agentSteps[stopIndex])
    ? { endReason: 'deadline', agentStepCount: stopIndex + 1, reservedAgentStepCount: 0 }
    : undefined
}

function countAgentStepsToSessionEnd({
  agentStepCount,
  reservedAgentStepCount
}: TAgentSessionStop): number {
  return agentStepCount + reservedAgentStepCount
}

function findAgentSessionStop(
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

export function findAgentSessionEnd(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[],
  agentStepFinishTimes: readonly number[]
): TAgentSessionStop | undefined {
  return [
    findAgentSessionStop(agentStepPlan, agentSteps),
    findDeadlineStop(agentStepPlan, agentSteps, agentStepFinishTimes),
    findTokenAllowanceStop(agentStepPlan, agentSteps)
  ].reduce<TAgentSessionStop | undefined>(
    (sessionEnd, sessionStop) =>
      sessionStop !== undefined &&
      (sessionEnd === undefined ||
        countAgentStepsToSessionEnd(sessionStop) < countAgentStepsToSessionEnd(sessionEnd))
        ? sessionStop
        : sessionEnd,
    undefined
  )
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
  agentSteps: readonly TAgentStep[],
  agentStepFinishTimes: readonly number[]
): boolean {
  const sessionEnd = findAgentSessionEnd(agentStepPlan, agentSteps, agentStepFinishTimes)
  return sessionEnd !== undefined && agentSteps.length >= countAgentStepsToSessionEnd(sessionEnd)
}

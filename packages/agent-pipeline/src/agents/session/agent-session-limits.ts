import { isDeepStrictEqual } from 'node:util'

import type {
  TAgentSessionLimitWarning,
  TAgentSessionStop,
  TAgentSessionUsageLimit,
  TAgentStep,
  TAgentStepPlan
} from './session.types.js'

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

function sumByAgentStep(countsOfAgentSteps: readonly number[]): number[] {
  return countsOfAgentSteps.reduce<number[]>(
    (sums, count) => [...sums, (sums.at(-1) ?? 0) + count],
    []
  )
}

function countAgentStepsByAgentStep(agentSteps: readonly TAgentStep[]): number[] {
  return agentSteps.map((unusedAgentStep, index) => index + 1)
}

function countRepeatedAgentStepsByAgentStep(agentSteps: readonly TAgentStep[]): number[] {
  return agentSteps.map((unusedAgentStep, index) =>
    countRepeatedAgentSteps(agentSteps.slice(0, index + 1))
  )
}

function countSpentTokensByAgentStep(agentSteps: readonly TAgentStep[]): number[] {
  return sumByAgentStep(agentSteps.map(({ totalTokenCount }) => totalTokenCount))
}

function countToolCallsByAgentStep(agentSteps: readonly TAgentStep[]): number[] {
  return sumByAgentStep(agentSteps.map(({ toolCalls }) => toolCalls.length))
}

function findUsageStop(
  { endReason, usageByAgentStep, maximum }: TAgentSessionUsageLimit,
  agentSteps: readonly TAgentStep[],
  reservedAgentStepCount: number
): TAgentSessionStop | undefined {
  const stopIndex = usageByAgentStep.findIndex((usage) => usage >= maximum)
  return stopIndex !== -1 && hasToolCalls(agentSteps[stopIndex])
    ? { endReason, agentStepCount: stopIndex + 1, reservedAgentStepCount }
    : undefined
}

function countAgentStepsToSessionEnd({
  agentStepCount,
  reservedAgentStepCount
}: TAgentSessionStop): number {
  return agentStepCount + reservedAgentStepCount
}

function selectEarliestStop(
  sessionStops: readonly (TAgentSessionStop | undefined)[]
): TAgentSessionStop | undefined {
  return sessionStops.reduce<TAgentSessionStop | undefined>(
    (earliestStop, sessionStop) =>
      sessionStop !== undefined &&
      (earliestStop === undefined ||
        countAgentStepsToSessionEnd(sessionStop) < countAgentStepsToSessionEnd(earliestStop))
        ? sessionStop
        : earliestStop,
    undefined
  )
}

function findAgentSessionStop(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[],
  agentStepFinishTimes: readonly number[]
): TAgentSessionStop | undefined {
  const sessionLimits: readonly TAgentSessionUsageLimit[] = [
    {
      endReason: 'agent-step-limit',
      usageByAgentStep: countAgentStepsByAgentStep(agentSteps),
      maximum: agentStepPlan.agentStepLimit
    },
    {
      endReason: 'repeated-agent-step-limit',
      usageByAgentStep: countRepeatedAgentStepsByAgentStep(agentSteps),
      maximum: agentStepPlan.repeatedAgentStepLimit
    },
    {
      endReason: 'duration-limit',
      usageByAgentStep: agentStepFinishTimes,
      maximum: agentStepPlan.durationLimitEnd
    },
    {
      endReason: 'token-limit',
      usageByAgentStep: countSpentTokensByAgentStep(agentSteps),
      maximum: agentStepPlan.tokenLimit
    },
    {
      endReason: 'tool-call-limit',
      usageByAgentStep: countToolCallsByAgentStep(agentSteps),
      maximum: agentStepPlan.toolCallLimit
    }
  ]
  const reservedAgentStepCount = countReservedAgentSteps(agentStepPlan)
  return selectEarliestStop(
    sessionLimits.map((sessionLimit) =>
      findUsageStop(sessionLimit, agentSteps, reservedAgentStepCount)
    )
  )
}

export function findAgentSessionEnd(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[],
  agentStepFinishTimes: readonly number[]
): TAgentSessionStop | undefined {
  return selectEarliestStop([
    findAgentSessionStop(agentStepPlan, agentSteps, agentStepFinishTimes),
    findUsageStop(
      {
        endReason: 'deadline',
        usageByAgentStep: agentStepFinishTimes,
        maximum: agentStepPlan.deadline
      },
      agentSteps,
      0
    ),
    findUsageStop(
      {
        endReason: 'token-allowance',
        usageByAgentStep: countSpentTokensByAgentStep(agentSteps),
        maximum: agentStepPlan.tokenAllowance
      },
      agentSteps,
      0
    )
  ])
}

function selectUsageWarning(
  warning: TAgentSessionLimitWarning | undefined,
  usageByAgentStep: readonly number[]
): string | undefined {
  if (warning === undefined) {
    return undefined
  }
  const warningIndex = usageByAgentStep.findIndex((usage) => usage >= warning.threshold)
  return warningIndex !== -1 && warningIndex === usageByAgentStep.length - 1
    ? warning.instructions
    : undefined
}

export function selectAgentStepNotices(
  agentStepPlan: TAgentStepPlan,
  agentSteps: readonly TAgentStep[],
  agentStepFinishTimes: readonly number[]
): readonly string[] {
  const agentStepCount = agentSteps.length
  const sessionStop = findAgentSessionStop(agentStepPlan, agentSteps, agentStepFinishTimes)
  if (sessionStop !== undefined && sessionStop.agentStepCount < agentStepCount) {
    return []
  }
  const {
    agentStepWarning,
    repeatedAgentStepWarning,
    durationWarning,
    tokenWarning,
    toolCallWarning,
    stopNotice
  } = agentStepPlan
  return [
    agentStepWarning?.threshold === agentStepCount ? agentStepWarning.instructions : undefined,
    repeatedAgentStepWarning?.threshold === countRepeatedAgentSteps(agentSteps)
      ? repeatedAgentStepWarning.instructions
      : undefined,
    selectUsageWarning(durationWarning, agentStepFinishTimes),
    selectUsageWarning(tokenWarning, countSpentTokensByAgentStep(agentSteps)),
    selectUsageWarning(toolCallWarning, countToolCallsByAgentStep(agentSteps)),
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

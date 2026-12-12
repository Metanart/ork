import type {
  TPipelineStepKind,
  TPipelineStepPreset,
  TStopHandlerTrigger
} from '@metanart/agent-pipeline-builder'

import { addPipelineRound } from './add-pipeline-round.js'
import { isPipelineStepFinished } from './is-pipeline-step-finished.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import type {
  TPipelineSession,
  TPipelineStepProgress,
  TPipelineStepRun,
  TPipelineStop,
  TRunPipelineStepOptions
} from './pipeline-run.types.js'
import {
  AGENT_ENDED_SESSION_END_REASON,
  DEADLINE_SESSION_END_REASON,
  TOKEN_ALLOWANCE_SESSION_END_REASON
} from './pipeline-run-ends.js'
import { runPipelineStepSession } from './run-pipeline-step-session.js'
import { selectPipelineStepRepeat } from './select-pipeline-step-repeat.js'
import { stopPipelineRunAtLimits } from './stop-pipeline-run-at-limits.js'

const PIPELINE_STOP_END_REASONS: readonly TPipelineSession['endReason'][] = [
  TOKEN_ALLOWANCE_SESSION_END_REASON,
  DEADLINE_SESSION_END_REASON
]

function findStopHandlerTrigger(
  stepKind: TPipelineStepKind,
  stepPreset: TPipelineStepPreset,
  session: TPipelineSession
): TStopHandlerTrigger | undefined {
  if (PIPELINE_STOP_END_REASONS.includes(session.endReason)) {
    return undefined
  }
  if (session.endReason !== AGENT_ENDED_SESSION_END_REASON) {
    return 'after-stop'
  }
  return isPipelineStepFinished(stepKind, stepPreset, session) ? undefined : 'after-incomplete-end'
}

function stopPipelineStep(
  {
    pipelineRun,
    cyclePreset,
    stepKind,
    currentRoundSessions,
    pipelineLimits
  }: TRunPipelineStepOptions,
  stepSessions: readonly TPipelineSession[]
): TPipelineStop | undefined {
  const sessionCountLimit = cyclePreset.round.steps[stepKind].limits['agent-session-count']
  if (sessionCountLimit !== null && stepSessions.length >= sessionCountLimit.maximum) {
    return {
      scope: 'pipeline-step',
      cycleName: cyclePreset.name,
      stepKind,
      limit: 'agent-session-count'
    }
  }
  const roundRun = addPipelineRound({
    pipelineRun,
    cycleName: cyclePreset.name,
    round: {
      outcome: NOT_FINISHED_ROUND_OUTCOME,
      sessions: [...currentRoundSessions, ...stepSessions]
    }
  })
  return stopPipelineRunAtLimits({
    pipelineRun: roundRun,
    pipelineLimits,
    startingScope: 'agent-session',
    currentTime: Date.now()
  })?.stop
}

async function continuePipelineStep(
  options: TRunPipelineStepOptions,
  { sessions, repeats, handoverSession }: TPipelineStepProgress
): Promise<TPipelineStepRun> {
  const { stepKind, cyclePreset, currentRoundSessions } = options
  const stepPreset = cyclePreset.round.steps[stepKind]
  const session = await runPipelineStepSession({
    ...options,
    currentRoundSessions: [...currentRoundSessions, ...sessions],
    handoverSession
  })
  const stepSessions = [...sessions, session]
  const trigger = findStopHandlerTrigger(stepKind, stepPreset, session)
  if (trigger === undefined) {
    return { sessions: stepSessions }
  }
  const repeat = selectPipelineStepRepeat(
    stepPreset.stopHandlers[trigger],
    (handlerIndex) =>
      repeats.filter(
        (stepRepeat) => stepRepeat.trigger === trigger && stepRepeat.handlerIndex === handlerIndex
      ).length
  )
  if (repeat === undefined) {
    return { sessions: stepSessions }
  }
  const stop = stopPipelineStep(options, stepSessions)
  if (stop !== undefined) {
    return { sessions: stepSessions, stop }
  }
  return continuePipelineStep(options, {
    sessions: stepSessions,
    repeats: [...repeats, { trigger, handlerIndex: repeat.handlerIndex }],
    handoverSession: repeat.stopHandler.handler === 'start-next-from-handover' ? session : undefined
  })
}

export function runPipelineStep(options: TRunPipelineStepOptions): Promise<TPipelineStepRun> {
  return continuePipelineStep(options, { sessions: [], repeats: [], handoverSession: undefined })
}

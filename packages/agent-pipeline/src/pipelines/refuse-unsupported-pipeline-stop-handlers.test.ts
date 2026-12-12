import { describe, expect, it } from 'vitest'

import {
  buildPipelinePreset,
  type TPipelineCyclePresetDefinition,
  type TPipelinePresetDefinition,
  type TPipelineStepStopHandlerSettings
} from '@metanart/agent-pipeline-builder'

import {
  createScriptedPipelineAgents,
  DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION
} from '@/test-fixtures'

import { PipelineError } from './pipeline-error.js'
import { refuseUnsupportedPipelineStopHandlers } from './refuse-unsupported-pipeline-stop-handlers.js'

const { agentPresetByName } = createScriptedPipelineAgents()
const [DEVELOP_CYCLE_DEFINITION] = DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION.cycles

function changeDevelopCycle(
  cycleChanges: Partial<TPipelineCyclePresetDefinition>
): TPipelinePresetDefinition {
  return { cycles: [{ ...DEVELOP_CYCLE_DEFINITION, ...cycleChanges }] }
}

function setWorkStepStopHandlers(
  stopHandlers: Partial<TPipelineStepStopHandlerSettings>
): TPipelinePresetDefinition {
  return changeDevelopCycle({
    round: {
      steps: {
        ...DEVELOP_CYCLE_DEFINITION.round.steps,
        work: { ...DEVELOP_CYCLE_DEFINITION.round.steps.work, stopHandlers }
      }
    }
  })
}

function refuseStopHandlersOf(pipelinePresetDefinition: TPipelinePresetDefinition): () => void {
  const pipelinePreset = buildPipelinePreset(pipelinePresetDefinition, agentPresetByName)
  return () => {
    refuseUnsupportedPipelineStopHandlers(pipelinePreset)
  }
}

const RETRY_ONCE = [{ handler: 'retry', runCondition: 'always', maximumRepeatCount: 1 }] as const

describe('refuseUnsupportedPipelineStopHandlers', () => {
  it('accepts the default stop handlers', () => {
    expect(refuseStopHandlersOf(DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION)).not.toThrow()
  })

  it('accepts a step that retries its session or escalates after a stop or an incomplete end', () => {
    expect(
      refuseStopHandlersOf(
        setWorkStepStopHandlers({
          'after-stop': RETRY_ONCE,
          'after-incomplete-end': [
            { handler: 'retry', runCondition: 'repeats-remain', maximumRepeatCount: 2 },
            { handler: 'escalate', runCondition: 'repeats-exhausted' }
          ],
          'after-failure': []
        })
      )
    ).not.toThrow()
  })

  it('refuses an unsupported stop handler with an error of the pipelines module', () => {
    expect(
      refuseStopHandlersOf(changeDevelopCycle({ stopHandlers: { 'after-stop': RETRY_ONCE } }))
    ).toThrowError(PipelineError)
  })

  it.each([
    {
      handler: 'resume',
      trigger: 'after-stop',
      stopHandlers: {
        'after-stop': [{ handler: 'resume', runCondition: 'always', maximumRepeatCount: 1 }]
      }
    },
    {
      handler: 'resume-with-instruction',
      trigger: 'after-incomplete-end',
      stopHandlers: {
        'after-incomplete-end': [
          {
            handler: 'resume-with-instruction',
            runCondition: 'always',
            maximumRepeatCount: 1,
            instruction: 'Finish the report.'
          }
        ]
      }
    },
    {
      handler: 'keep-partial-result',
      trigger: 'after-stop',
      stopHandlers: {
        'after-stop': [
          { handler: 'keep-partial-result', runCondition: 'always' },
          { handler: 'escalate', runCondition: 'always' }
        ]
      }
    },
    { handler: 'retry', trigger: 'after-failure', stopHandlers: { 'after-failure': RETRY_ONCE } }
  ] as const)(
    'refuses the $handler handler of a step for the trigger $trigger',
    ({ handler, trigger, stopHandlers }) => {
      expect(refuseStopHandlersOf(setWorkStepStopHandlers(stopHandlers))).toThrowError(
        expect.objectContaining({
          code: 'PIPELINE_STOP_HANDLER_NOT_SUPPORTED',
          details: {
            scope: 'pipeline-step',
            cycleName: 'develop',
            stepKind: 'work',
            trigger,
            handler
          }
        })
      )
    }
  )

  it.each([
    {
      scopeDetails: { scope: 'pipeline' },
      pipelinePresetDefinition: {
        ...DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
        stopHandlers: { 'after-stop': RETRY_ONCE }
      }
    },
    {
      scopeDetails: { scope: 'cycle', cycleName: 'develop' },
      pipelinePresetDefinition: changeDevelopCycle({ stopHandlers: { 'after-stop': RETRY_ONCE } })
    },
    {
      scopeDetails: { scope: 'round', cycleName: 'develop' },
      pipelinePresetDefinition: changeDevelopCycle({
        round: { ...DEVELOP_CYCLE_DEFINITION.round, stopHandlers: { 'after-stop': RETRY_ONCE } }
      })
    }
  ] as const)(
    'refuses a retry of the $scopeDetails.scope',
    ({ scopeDetails, pipelinePresetDefinition }) => {
      expect(refuseStopHandlersOf(pipelinePresetDefinition)).toThrowError(
        expect.objectContaining({
          code: 'PIPELINE_STOP_HANDLER_NOT_SUPPORTED',
          details: { ...scopeDetails, trigger: 'after-stop', handler: 'retry' }
        })
      )
    }
  )
})

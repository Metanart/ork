import type { TAgentPreset } from '../../agent/presets/agent-presets.types.js'
import type { TAgentTool } from '../../agent/tools/agent-tools.types.js'
import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import {
  buildPipelineRoundGivenDocumentDescription,
  PIPELINE_TASK_GIVEN_DOCUMENT_DESCRIPTION
} from '../scopes/step/documents/pipeline-given-document-descriptions.js'
import type {
  TPipelineRoundGivenDocument,
  TPipelineRoundGivenDocumentDefinition
} from '../scopes/step/documents/pipeline-given-documents.types.js'
import { ROUND_GIVEN_DOCUMENTS_BY_PIPELINE_STEP_KIND } from '../scopes/step/documents/round-given-documents-by-pipeline-step-kind.js'
import { AGENT_TOOLS_BY_PIPELINE_STEP_KIND } from '../scopes/step/kinds/agent-tools-by-pipeline-step-kind.js'
import { DEFAULT_PIPELINE_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/pipeline-step-limit-instructions.js'
import { DEFAULT_PIPELINE_STEP_LIMIT_MAXIMUMS } from '../scopes/step/limits/pipeline-step-limit-maximums.js'
import { DEFAULT_PIPELINE_STEP_LIMIT_STOP_EFFECTS } from '../scopes/step/limits/pipeline-step-limit-stop-effects.js'
import { PIPELINE_STEP_LIMIT_UNIT_BY_LIMIT } from '../scopes/step/limits/pipeline-step-limit-unit-by-limit.js'
import { PIPELINE_STEP_LIMITS } from '../scopes/step/limits/pipeline-step-limits.js'
import type { TPipelineStepLimit } from '../scopes/step/limits/pipeline-step-limits.types.js'
import type { TPipelineStepStopEffect } from '../scopes/step/stops/pipeline-step-stop-effects.types.js'

import { buildPipelineStepSessionTask } from './build-pipeline-step-session-task.js'
import type {
  TPipelineStepPreset,
  TPipelineStepPresetBuildParameters
} from './pipeline-presets.types.js'
import { resolvePipelineScopeLimitInstructions } from './resolve-pipeline-scope-limit-instructions.js'

function findStepAgentPreset(parameters: TPipelineStepPresetBuildParameters): TAgentPreset {
  const { cycleName, stepKind, stepDefinition, agentPresetByName } = parameters
  const { agentPresetName } = stepDefinition
  const agentPreset = Object.hasOwn(agentPresetByName, agentPresetName)
    ? agentPresetByName[agentPresetName]
    : undefined

  if (agentPreset === undefined) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-agent-preset-not-found',
      message:
        'The step names an agent preset that is not built: name an agent preset of the config.',
      details: { cycleName, stepKind, agentPresetName }
    })
  }

  return agentPreset
}

function assertStepAgentTools(
  agentPreset: TAgentPreset,
  parameters: TPipelineStepPresetBuildParameters
): void {
  const { cycleName, stepKind, stepDefinition } = parameters
  const { agentPresetName } = stepDefinition
  const stepAgentTools: readonly TAgentTool[] = AGENT_TOOLS_BY_PIPELINE_STEP_KIND[stepKind]
  const agentToolNames = agentPreset.tools.map((toolPreset) => toolPreset.name)
  const missingAgentTool = stepAgentTools.find((agentTool) => !agentToolNames.includes(agentTool))

  if (missingAgentTool !== undefined) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-step-agent-without-tool',
      message:
        'The agent of the step does not have a tool that the kind of the step needs: give the agent the tool or name another agent preset.',
      details: { cycleName, stepKind, agentPresetName, agentTool: missingAgentTool }
    })
  }
}

function assertStepAgentResultDocument(
  agentPreset: TAgentPreset,
  parameters: TPipelineStepPresetBuildParameters
): void {
  const { cycleName, stepKind, stepDefinition, resultDocumentKindByStepKind } = parameters
  const { agentPresetName } = stepDefinition
  const resultDocumentKind = resultDocumentKindByStepKind[stepKind]

  if (!agentPreset.writtenDocumentKinds.includes(resultDocumentKind)) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-step-agent-without-result-document',
      message:
        'The agent of the step does not write the result document of the step: give the agent the document kind to write or name another agent preset.',
      details: { cycleName, stepKind, agentPresetName, documentKind: resultDocumentKind }
    })
  }
}

function buildRoundGivenDocuments(
  parameters: TPipelineStepPresetBuildParameters
): readonly TPipelineRoundGivenDocument[] {
  const roundGivenDocumentDefinitions: readonly TPipelineRoundGivenDocumentDefinition[] =
    ROUND_GIVEN_DOCUMENTS_BY_PIPELINE_STEP_KIND[parameters.stepKind]

  return roundGivenDocumentDefinitions.map(({ round, stepKind }): TPipelineRoundGivenDocument => {
    const documentKind = parameters.resultDocumentKindByStepKind[stepKind]

    return {
      source: 'round',
      round,
      stepKind,
      documentKind,
      description: buildPipelineRoundGivenDocumentDescription({ round, stepKind, documentKind })
    }
  })
}

export function buildPipelineStepPreset(
  parameters: TPipelineStepPresetBuildParameters
): TPipelineStepPreset {
  const agentPreset = findStepAgentPreset(parameters)

  assertStepAgentTools(agentPreset, parameters)
  assertStepAgentResultDocument(agentPreset, parameters)

  const limitSettings = buildLimitSettings<TPipelineStepLimit, TPipelineStepStopEffect>({
    limits: PIPELINE_STEP_LIMITS,
    unitByLimit: PIPELINE_STEP_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_PIPELINE_STEP_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_PIPELINE_STEP_LIMIT_STOP_EFFECTS,
    customMaximums: parameters.stepDefinition.limits ?? {},
    customStopEffects: parameters.stepDefinition.limitStopEffects ?? {}
  })

  return {
    agentPresetName: parameters.stepDefinition.agentPresetName,
    resultDocumentKind: parameters.resultDocumentKindByStepKind[parameters.stepKind],
    sessionTask: buildPipelineStepSessionTask(parameters),
    givenDocuments: [
      { source: 'task', description: PIPELINE_TASK_GIVEN_DOCUMENT_DESCRIPTION },
      ...parameters.cycleGivenDocuments,
      ...buildRoundGivenDocuments(parameters)
    ],
    limitInstructions: [
      ...parameters.upperScopeLimitInstructions,
      ...resolvePipelineScopeLimitInstructions<TPipelineStepLimit>({
        limits: PIPELINE_STEP_LIMITS,
        limitSettings,
        defaultInstructions: DEFAULT_PIPELINE_STEP_LIMIT_INSTRUCTIONS
      })
    ],
    limits: limitSettings
  }
}

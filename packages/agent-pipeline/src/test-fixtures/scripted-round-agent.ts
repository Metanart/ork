import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentPreset
} from '@metanart/agent-pipeline-builder'

import { createAgentFromPreset } from '@/agents'
import type { TPipelineAgent } from '@/pipelines'

import {
  createScriptedModel,
  type TScriptedAnswer,
  type TScriptedModel,
  type TScriptedUsage
} from './scripted-model.js'

const MODEL_NAME = 'test-provider/test-model'

export const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()

export type TScriptedRoundAgent = {
  readonly roundAgent: TPipelineAgent
  readonly scriptedModel: TScriptedModel
}

export type TScriptedRoundAgentOptions = {
  readonly usage?: TScriptedUsage
  readonly agentStepLimit?: number
  readonly agentStepDuration?: number
}

export function createScriptedRoundAgent(
  role: TAgentPreset['role'],
  answers: readonly TScriptedAnswer[],
  { usage, agentStepLimit, agentStepDuration }: TScriptedRoundAgentOptions = {}
): TScriptedRoundAgent {
  const scriptedModel = createScriptedModel(answers, usage, agentStepDuration)
  const agentPreset = buildAgentPreset(
    {
      role,
      ...(agentStepLimit === undefined
        ? {}
        : {
            session: {
              limits: { 'agent-step-count': agentStepLimit },
              notices: { 'warn-before-stop': null }
            }
          })
    },
    { modelNameByTier: { balanced: MODEL_NAME, strong: MODEL_NAME } }
  )
  return {
    scriptedModel,
    roundAgent: {
      agent: createAgentFromPreset({
        agentPresetName: role,
        agentPreset,
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
        resolveModel: () => scriptedModel.model
      }),
      agentPreset
    }
  }
}

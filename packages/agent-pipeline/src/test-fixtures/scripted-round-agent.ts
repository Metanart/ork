import { buildAgentPreset, buildDocumentKindPresets } from '@metanart/agent-pipeline-builder'

import { createAgentFromPreset } from '@/agents'
import type { TRoundAgent, TRoundRole } from '@/rounds'

import {
  createScriptedModel,
  type TScriptedAnswer,
  type TScriptedModel,
  type TScriptedUsage
} from './scripted-model.js'

const MODEL_NAME = 'test-provider/test-model'

export const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()

export type TScriptedRoundAgent = {
  readonly roundAgent: TRoundAgent
  readonly scriptedModel: TScriptedModel
}

export type TScriptedRoundAgentOptions = {
  readonly usage?: TScriptedUsage
  readonly agentStepLimit?: number
}

export function createScriptedRoundAgent(
  role: TRoundRole,
  answers: readonly TScriptedAnswer[],
  { usage, agentStepLimit }: TScriptedRoundAgentOptions = {}
): TScriptedRoundAgent {
  const scriptedModel = createScriptedModel(answers, usage)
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

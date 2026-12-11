import type { TAgentPresetByName } from '@metanart/agent-pipeline-builder'

import type { TAgentByName } from '@/agents'

import type { TScriptedAnswer, TScriptedModel } from './scripted-model.js'
import { createScriptedRoundAgent } from './scripted-round-agent.js'

type TScriptedAgentPresetName = 'architect' | 'developer' | 'reviewer'

export type TScriptedAnswersByAgentPresetName = Partial<
  Readonly<Record<TScriptedAgentPresetName, readonly TScriptedAnswer[]>>
>

export type TScriptedPipelineAgents = {
  readonly agentByName: TAgentByName
  readonly agentPresetByName: TAgentPresetByName
  readonly scriptedModelByName: Readonly<Record<TScriptedAgentPresetName, TScriptedModel>>
}

export function createScriptedPipelineAgents(
  answersByAgentPresetName: TScriptedAnswersByAgentPresetName = {}
): TScriptedPipelineAgents {
  const architect = createScriptedRoundAgent('architect', answersByAgentPresetName.architect ?? [])
  const developer = createScriptedRoundAgent('developer', answersByAgentPresetName.developer ?? [])
  const reviewer = createScriptedRoundAgent('reviewer', answersByAgentPresetName.reviewer ?? [])
  return {
    agentByName: {
      architect: architect.roundAgent.agent,
      developer: developer.roundAgent.agent,
      reviewer: reviewer.roundAgent.agent
    },
    agentPresetByName: {
      architect: architect.roundAgent.agentPreset,
      developer: developer.roundAgent.agentPreset,
      reviewer: reviewer.roundAgent.agentPreset
    },
    scriptedModelByName: {
      architect: architect.scriptedModel,
      developer: developer.scriptedModel,
      reviewer: reviewer.scriptedModel
    }
  }
}

import type { TAgentPresetByName } from '@metanart/agent-pipeline-builder'

import type { TAgentByName } from '@/agents'

import type { TScriptedAnswer, TScriptedModel } from './scripted-model.js'
import {
  createScriptedRoundAgent,
  type TScriptedRoundAgentOptions
} from './scripted-round-agent.js'

type TScriptedAgentPresetName = 'architect' | 'developer' | 'reviewer'

export type TScriptedAnswersByAgentPresetName = Partial<
  Readonly<Record<TScriptedAgentPresetName, readonly TScriptedAnswer[]>>
>

export type TScriptedPipelineAgentsOptions = Pick<TScriptedRoundAgentOptions, 'agentStepDuration'>

export type TScriptedPipelineAgents = {
  readonly agentByName: TAgentByName
  readonly agentPresetByName: TAgentPresetByName
  readonly scriptedModelByName: Readonly<Record<TScriptedAgentPresetName, TScriptedModel>>
}

export function createScriptedPipelineAgents(
  answersByAgentPresetName: TScriptedAnswersByAgentPresetName = {},
  scriptedAgentOptions: TScriptedPipelineAgentsOptions = {}
): TScriptedPipelineAgents {
  const architect = createScriptedRoundAgent(
    'architect',
    answersByAgentPresetName.architect ?? [],
    scriptedAgentOptions
  )
  const developer = createScriptedRoundAgent(
    'developer',
    answersByAgentPresetName.developer ?? [],
    scriptedAgentOptions
  )
  const reviewer = createScriptedRoundAgent(
    'reviewer',
    answersByAgentPresetName.reviewer ?? [],
    scriptedAgentOptions
  )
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

import type { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'

import type { TAgentSpecialty } from '@/shared'

import type { TAnthropicModelPath } from './agent-model.types.js'

export type TAgentRole = 'developer' | 'reviewer'

export type TAgentId = `${TAgentSpecialty}-${TAgentRole}-agent`

export type TAgentMatrix<GValueByRole extends Readonly<Record<TAgentRole, unknown>>> = {
  readonly [GRole in TAgentRole]: Readonly<Record<TAgentSpecialty, GValueByRole[GRole]>>
}

export type TAgentLimits = {
  readonly maxSteps: number
  readonly reminderReserveSteps: number
  readonly maxTokenCount: number
  readonly reminderReserveTokenCount: number
  readonly maxOutputTokenCount: number
  readonly maxDurationMilliseconds: number
  readonly reminderReserveMilliseconds: number
}

export type TAgentEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export type TAgentDefinition = {
  readonly name: string
  readonly description: string
  readonly model: TAnthropicModelPath
  readonly effort: TAgentEffort
  readonly specialtyInstructions: string
  readonly limits: TAgentLimits
}

export type TAgentDefinitionMatrix = TAgentMatrix<Readonly<Record<TAgentRole, TAgentDefinition>>>

export type TAgentsMatrix = TAgentMatrix<Readonly<Record<TAgentRole, Agent>>>

export type TAgents = {
  readonly byRole: TAgentsMatrix
  readonly byId: Readonly<Record<string, Agent>>
}

export type TAgentOptions = Omit<TAgentDefinition, 'model'> & {
  readonly id: TAgentId
  readonly model: MastraModelConfig
}

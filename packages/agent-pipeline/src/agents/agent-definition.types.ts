import type { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'

import type { TAgentSpecialty } from '@/shared'

import type { TAnthropicModelPath } from './agent-model.types.js'

export type TAgentRole = 'developer' | 'reviewer'

export type TAgentId = `${TAgentSpecialty}-${TAgentRole}-agent`

export type TAgentMatrix<GValueByRole extends Readonly<Record<TAgentRole, unknown>>> = {
  readonly [GRole in TAgentRole]: Readonly<Record<TAgentSpecialty, GValueByRole[GRole]>>
}

export type TDeveloperAgentLimits = {
  readonly maxSteps: number
  readonly handoverReserveSteps: number
  readonly maxTokenCount: number
  readonly handoverReserveTokenCount: number
}

export type TReviewerAgentLimits = {
  readonly maxSteps: number
}

export type TAgentLimitsByRole = {
  readonly developer: TDeveloperAgentLimits
  readonly reviewer: TReviewerAgentLimits
}

export type TAgentLimitsMatrix = TAgentMatrix<TAgentLimitsByRole>

export type TAgentDefinition = {
  readonly name: string
  readonly description: string
  readonly model: TAnthropicModelPath
  readonly specialtyInstructions: string
}

export type TAgentDefinitionMatrix = TAgentMatrix<Readonly<Record<TAgentRole, TAgentDefinition>>>

export type TAgentsMatrix = TAgentMatrix<Readonly<Record<TAgentRole, Agent>>>

export type TAgents = {
  readonly byRole: TAgentsMatrix
  readonly byId: Readonly<Record<string, Agent>>
}

export type TRoleAgentOptions<GRole extends TAgentRole> = Omit<TAgentDefinition, 'model'> & {
  readonly id: TAgentId
  readonly model: MastraModelConfig
  readonly limits: TAgentLimitsByRole[GRole]
}

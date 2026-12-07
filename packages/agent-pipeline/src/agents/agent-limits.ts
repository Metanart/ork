import type {
  TAgentLimitsMatrix,
  TDeveloperAgentLimits,
  TReviewerAgentLimits
} from './agent-definition.types.js'

const DEVELOPER_LIMITS: TDeveloperAgentLimits = {
  maxSteps: 30,
  handoverReserveSteps: 6,
  maxTokenCount: 600_000,
  handoverReserveTokenCount: 150_000
}

const REVIEWER_LIMITS: TReviewerAgentLimits = { maxSteps: 15 }

export const AGENT_LIMITS: TAgentLimitsMatrix = {
  developer: { logic: DEVELOPER_LIMITS, ui: DEVELOPER_LIMITS, database: DEVELOPER_LIMITS },
  reviewer: { logic: REVIEWER_LIMITS, ui: REVIEWER_LIMITS, database: REVIEWER_LIMITS }
}

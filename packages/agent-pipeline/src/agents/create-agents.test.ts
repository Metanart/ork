import { describe, expect, it } from 'vitest'

import type {
  TAgentDefinition,
  TAgentDefinitionMatrix,
  TAgentLimitsMatrix
} from './agent-definition.types.js'
import type { TAnthropicModelPath } from './agent-model.types.js'
import { createAgents } from './create-agents.js'

function createDefinition(name: string, model: TAnthropicModelPath): TAgentDefinition {
  return {
    name,
    description: `${name} description`,
    model,
    specialtyInstructions: `${name} instructions`
  }
}

function createDeveloperLimits(maxSteps: number) {
  return {
    maxSteps,
    handoverReserveSteps: 1,
    maxTokenCount: 10_000,
    handoverReserveTokenCount: 1_000
  }
}

const DEFINITIONS: TAgentDefinitionMatrix = {
  developer: {
    logic: createDefinition('Logic developer', 'anthropic/claude-opus-5-5'),
    ui: createDefinition('UI developer', 'anthropic/claude-sonnet-5-5'),
    database: createDefinition('Database developer', 'anthropic/claude-opus-5')
  },
  reviewer: {
    logic: createDefinition('Logic reviewer', 'anthropic/claude-haiku-5-5'),
    ui: createDefinition('UI reviewer', 'anthropic/claude-sonnet-5'),
    database: createDefinition('Database reviewer', 'anthropic/claude-haiku-4-5')
  }
}

const LIMITS: TAgentLimitsMatrix = {
  developer: {
    logic: createDeveloperLimits(30),
    ui: createDeveloperLimits(20),
    database: createDeveloperLimits(10)
  },
  reviewer: {
    logic: { maxSteps: 15 },
    ui: { maxSteps: 12 },
    database: { maxSteps: 9 }
  }
}

describe('createAgents', () => {
  it('creates an agent for every role and specialty under an id of both', () => {
    const { byRole } = createAgents(DEFINITIONS, LIMITS)

    expect({
      developer: {
        logic: byRole.developer.logic.id,
        ui: byRole.developer.ui.id,
        database: byRole.developer.database.id
      },
      reviewer: {
        logic: byRole.reviewer.logic.id,
        ui: byRole.reviewer.ui.id,
        database: byRole.reviewer.database.id
      }
    }).toEqual({
      developer: {
        logic: 'logic-developer-agent',
        ui: 'ui-developer-agent',
        database: 'database-developer-agent'
      },
      reviewer: {
        logic: 'logic-reviewer-agent',
        ui: 'ui-reviewer-agent',
        database: 'database-reviewer-agent'
      }
    })
  })

  it('lists every agent under its id', () => {
    const { byRole, byId } = createAgents(DEFINITIONS, LIMITS)

    expect(byId).toEqual({
      'logic-developer-agent': byRole.developer.logic,
      'ui-developer-agent': byRole.developer.ui,
      'database-developer-agent': byRole.developer.database,
      'logic-reviewer-agent': byRole.reviewer.logic,
      'ui-reviewer-agent': byRole.reviewer.ui,
      'database-reviewer-agent': byRole.reviewer.database
    })
  })

  it('gives an agent the name, the description and the model of its definition', async () => {
    const { byRole } = createAgents(DEFINITIONS, LIMITS)
    const agent = byRole.reviewer.ui

    const model = await agent.getModel()

    expect({
      name: agent.name,
      description: agent.getDescription(),
      provider: model.provider,
      modelId: model.modelId
    }).toEqual({
      name: 'UI reviewer',
      description: 'UI reviewer description',
      provider: 'anthropic',
      modelId: 'claude-sonnet-5'
    })
  })

  it('gives an agent the instructions of its specialty', async () => {
    const { byRole } = createAgents(DEFINITIONS, LIMITS)

    const instructions = await byRole.developer.database.getInstructions()

    expect(instructions).toContain('Database developer instructions')
  })

  it('builds an agent by its role', async () => {
    const { byRole } = createAgents(DEFINITIONS, LIMITS)

    const developerInstructions = await byRole.developer.ui.getInstructions()
    const reviewerInstructions = await byRole.reviewer.ui.getInstructions()

    expect(developerInstructions).toMatch(/^You are a developer/)
    expect(reviewerInstructions).toMatch(/^You are a reviewer/)
  })

  it('gives an agent the step limit of its role and specialty', async () => {
    const { byRole } = createAgents(DEFINITIONS, LIMITS)

    const developerOptions = await byRole.developer.ui.getDefaultOptions()
    const reviewerOptions = await byRole.reviewer.database.getDefaultOptions()

    expect(developerOptions.maxSteps).toBe(20)
    expect(reviewerOptions.maxSteps).toBe(9)
  })
})

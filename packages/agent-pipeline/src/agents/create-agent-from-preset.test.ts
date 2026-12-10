import { describe, expect, it } from 'vitest'
import type { MastraModelConfig } from '@mastra/core/llm'

import { buildAgentPreset, type TAgentPreset } from '@metanart/agent-pipeline-builder'

import { AgentAdapterError } from './agent-adapter-error.js'
import { createAgentFromPreset } from './create-agent-from-preset.js'

const MODEL_NAME = 'test-provider/test-model'
const MODEL_ANSWER = 'The work is done.'
const MESSAGE = 'Name your documents.'
const USAGE = { inputTokens: 12, outputTokens: 5, totalTokens: 17 }

function buildDeveloperPreset(modelName: string | null = MODEL_NAME): TAgentPreset {
  return buildAgentPreset(
    { role: 'developer' },
    modelName === null ? {} : { modelNameByTier: { balanced: modelName } }
  )
}

function createAnsweringModel(modelPrompts: unknown[][] = []): MastraModelConfig {
  return {
    specificationVersion: 'v2',
    provider: 'test-provider',
    modelId: 'test-model',
    supportedUrls: {},
    doGenerate: async ({ prompt }) => {
      modelPrompts.push([...prompt])
      return {
        content: [{ type: 'text', text: MODEL_ANSWER }],
        finishReason: 'stop',
        usage: USAGE,
        warnings: []
      }
    },
    doStream: async ({ prompt }) => {
      modelPrompts.push([...prompt])
      return {
        stream: new ReadableStream({
          start(controller) {
            controller.enqueue({ type: 'stream-start', warnings: [] })
            controller.enqueue({ type: 'text-start', id: 'answer' })
            controller.enqueue({ type: 'text-delta', id: 'answer', delta: MODEL_ANSWER })
            controller.enqueue({ type: 'text-end', id: 'answer' })
            controller.enqueue({ type: 'finish', finishReason: 'stop', usage: USAGE })
            controller.close()
          }
        })
      }
    }
  }
}

describe('createAgentFromPreset', () => {
  it('gives the instructions of the preset to the model as they are', async () => {
    const agentPreset = buildDeveloperPreset()
    const modelPrompts: unknown[][] = []
    const agent = createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset,
      resolveModel: () => createAnsweringModel(modelPrompts)
    })

    await agent.generate(MESSAGE)

    expect(modelPrompts[0]?.[0]).toEqual({ role: 'system', content: agentPreset.instructions })
  })

  it('gives the message to the model after the instructions', async () => {
    const modelPrompts: unknown[][] = []
    const agent = createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset(),
      resolveModel: () => createAnsweringModel(modelPrompts)
    })

    await agent.generate(MESSAGE)

    expect(modelPrompts[0]?.slice(1)).toEqual([
      expect.objectContaining({
        role: 'user',
        content: [expect.objectContaining({ type: 'text', text: MESSAGE })]
      })
    ])
  })

  it('calls the model once for a message that needs no tool', async () => {
    const modelPrompts: unknown[][] = []
    const agent = createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset(),
      resolveModel: () => createAnsweringModel(modelPrompts)
    })

    await agent.generate(MESSAGE)

    expect(modelPrompts).toHaveLength(1)
  })

  it('returns the answer of the model', async () => {
    const agent = createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset(),
      resolveModel: () => createAnsweringModel()
    })

    const answer = await agent.generate(MESSAGE)

    expect(answer.text).toBe(MODEL_ANSWER)
  })

  it('asks for the model that the preset names', () => {
    const requestedModelNames: string[] = []

    createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset('test-provider/another-model'),
      resolveModel: (modelName) => {
        requestedModelNames.push(modelName)
        return createAnsweringModel()
      }
    })

    expect(requestedModelNames).toEqual(['test-provider/another-model'])
  })

  it('gives the model name of the preset to Mastra when no model resolver is given', async () => {
    const agent = createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset('anthropic/claude-sonnet-5-5')
    })

    const model = await agent.getModel()

    expect({ provider: model.provider, modelId: model.modelId }).toEqual({
      provider: 'anthropic',
      modelId: 'claude-sonnet-5-5'
    })
  })

  it('names the agent by the name of its preset', () => {
    const agent = createAgentFromPreset({
      agentPresetName: 'backend-developer',
      agentPreset: buildDeveloperPreset(),
      resolveModel: () => createAnsweringModel()
    })

    expect({ id: agent.id, name: agent.name }).toEqual({
      id: 'backend-developer',
      name: 'backend-developer'
    })
  })

  it('refuses a preset that names no model', () => {
    const createAgent = (): unknown =>
      createAgentFromPreset({
        agentPresetName: 'developer',
        agentPreset: buildDeveloperPreset(null),
        resolveModel: () => createAnsweringModel()
      })

    expect(createAgent).toThrowError(AgentAdapterError)
    expect(createAgent).toThrowError(
      expect.objectContaining({
        code: 'MODEL_NAME_MISSING',
        details: { agentPresetName: 'developer' }
      })
    )
  })
})

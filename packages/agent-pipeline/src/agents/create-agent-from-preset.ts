import { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'
import type { InputProcessor } from '@mastra/core/processors'

import { createLimitReminderProcessor, createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { resolveSessionWorkspace } from '@/workspaces'

import { buildAgentInstructions } from './build-agent-instructions.js'
import { resolveAgentRuntime } from './resolve-agent-runtime.js'
import type { TAgentRuntime } from './resolve-agent-runtime.types.js'

import type { TAgentPreset } from './types/agent-preset.types.js'

function createInputProcessors({
  stopWarning,
  maxTokenCount
}: TAgentRuntime): readonly InputProcessor[] {
  return [
    ...(stopWarning === undefined
      ? []
      : [
          createLimitReminderProcessor({
            reminderStepNumber: stopWarning.stepNumber,
            reminderTokenCount: stopWarning.tokenCount,
            reminderElapsedMilliseconds: stopWarning.elapsedMilliseconds,
            reminder: stopWarning.text
          })
        ]),
    ...(maxTokenCount === undefined ? [] : [createTokenLimitProcessor({ maxTokenCount })])
  ]
}

function createDefaultOptions({
  maxStepCount,
  maxOutputTokenCount,
  maxDurationMilliseconds,
  anthropicOptions
}: TAgentRuntime) {
  return () => ({
    ...(maxStepCount === undefined ? {} : { maxSteps: maxStepCount }),
    ...(maxOutputTokenCount === undefined
      ? {}
      : { modelSettings: { maxOutputTokens: maxOutputTokenCount } }),
    ...(maxDurationMilliseconds === undefined
      ? {}
      : { abortSignal: AbortSignal.timeout(maxDurationMilliseconds) }),
    providerOptions: { anthropic: anthropicOptions }
  })
}

export function createAgentFromPreset(
  preset: TAgentPreset,
  model: MastraModelConfig = preset.modelPath
): Agent {
  const runtime = resolveAgentRuntime(preset)
  return new Agent({
    id: preset.id,
    name: preset.name,
    description: preset.description,
    instructions: withProjectRules(buildAgentInstructions(preset)),
    model,
    workspace: resolveSessionWorkspace(preset.workAccess),
    inputProcessors: [...createInputProcessors(runtime)],
    defaultOptions: createDefaultOptions(runtime)
  })
}

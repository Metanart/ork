import { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'
import type { InputProcessor } from '@mastra/core/processors'

import { createLimitReminderProcessor, createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { resolveSessionWorkspace } from '@/workspaces'

import { buildAgentInstructions } from './build-agent-instructions.js'
import { createFinishDocumentTool } from './finish-document-tool.js'
import { listWrittenDocumentKinds } from './list-written-document-kinds.js'
import { resolveAgentRuntime } from './resolve-agent-runtime.js'
import type { TAgentRuntime } from './resolve-agent-runtime.types.js'
import { createSubmitVerdictTool } from './submit-verdict-tool.js'

import type { TAgentPreset } from './types/agent-preset.types.js'
import type { TAgentPipelineToolName } from './types/base/agent-tool.types.js'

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

function createPipelineTools(preset: TAgentPreset, { pipelineToolNames }: TAgentRuntime) {
  const toolFactories = {
    'finish-document': () => createFinishDocumentTool(listWrittenDocumentKinds(preset)),
    'submit-verdict': createSubmitVerdictTool
  } as const satisfies Readonly<Record<TAgentPipelineToolName, () => unknown>>
  return Object.fromEntries(
    pipelineToolNames.map((toolName) => [toolName, toolFactories[toolName]()] as const)
  )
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
    tools: createPipelineTools(preset, runtime),
    inputProcessors: [...createInputProcessors(runtime)],
    defaultOptions: createDefaultOptions(runtime)
  })
}

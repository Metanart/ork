import { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'
import type { IMastraLogger } from '@mastra/core/logger'
import type { InputProcessor } from '@mastra/core/processors'
import type { RequestContext } from '@mastra/core/request-context'

import { createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { resolveSessionWorkspace } from '@/workspaces'

import { buildAgentInstructions } from './build-agent-instructions.js'
import { createCheckpointReminderProcessor } from './checkpoint-reminder-processor.js'
import { closeSession } from './close-session.js'
import { createFinishDocumentTool } from './finish-document-tool.js'
import { formatDocumentPath } from './format-document-path.js'
import { listWrittenDocumentKinds } from './list-written-document-kinds.js'
import { resolveAgentRuntime } from './resolve-agent-runtime.js'
import type { TAgentRuntime } from './resolve-agent-runtime.types.js'
import { createStopWarningProcessor } from './stop-warning-processor.js'
import { createSubmitVerdictTool } from './submit-verdict-tool.js'

import type { TAgentPreset } from './types/agent-preset.types.js'
import type { TAgentPipelineToolName } from './types/base/agent-tool.types.js'

function createInputProcessors(
  preset: TAgentPreset,
  { sessionLimitRules, sessionOngoingRules, maxTokenCount }: TAgentRuntime
): readonly InputProcessor[] {
  const isWarned = sessionLimitRules.some((rule) => rule.warning !== undefined)
  const checkpointRule = sessionOngoingRules.find((rule) => rule.handler === 'update-checkpoint')
  return [
    ...(isWarned
      ? [
          createStopWarningProcessor({
            limitRules: sessionLimitRules,
            writtenDocumentKinds: listWrittenDocumentKinds(preset)
          })
        ]
      : []),
    ...(checkpointRule === undefined ? [] : [createCheckpointReminderProcessor(checkpointRule)]),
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

type TSessionClosingOptions = {
  readonly documentPaths: readonly string[]
  readonly readLogger: () => IMastraLogger
}

function createDefaultOptions(
  { maxStepCount, maxOutputTokenCount, maxDurationMilliseconds, anthropicOptions }: TAgentRuntime,
  { documentPaths, readLogger }: TSessionClosingOptions
) {
  return ({ requestContext }: { requestContext: RequestContext }) => {
    const close = () => closeSession({ requestContext, documentPaths, logger: readLogger() })
    return {
      ...(maxStepCount === undefined ? {} : { maxSteps: maxStepCount }),
      ...(maxOutputTokenCount === undefined
        ? {}
        : { modelSettings: { maxOutputTokens: maxOutputTokenCount } }),
      ...(maxDurationMilliseconds === undefined
        ? {}
        : { abortSignal: AbortSignal.timeout(maxDurationMilliseconds) }),
      providerOptions: { anthropic: anthropicOptions },
      onFinish: close,
      onAbort: close,
      onError: close
    }
  }
}

export function createAgentFromPreset(
  preset: TAgentPreset,
  model: MastraModelConfig = preset.modelPath
): Agent {
  const runtime = resolveAgentRuntime(preset)
  const agent: Agent = new Agent({
    id: preset.id,
    name: preset.name,
    description: preset.description,
    instructions: withProjectRules(buildAgentInstructions(preset)),
    model,
    workspace: resolveSessionWorkspace(preset.workAccess),
    tools: createPipelineTools(preset, runtime),
    inputProcessors: [...createInputProcessors(preset, runtime)],
    defaultOptions: createDefaultOptions(runtime, {
      documentPaths: listWrittenDocumentKinds(preset).map(formatDocumentPath),
      readLogger: () => agent.__getLogger()
    })
  })
  return agent
}

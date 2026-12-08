import { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'
import type { IMastraLogger } from '@mastra/core/logger'
import type { InputProcessor } from '@mastra/core/processors'
import type { RequestContext } from '@mastra/core/request-context'

import { createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { resolveSessionWorkspace } from '@/workspaces'

import { formatDocumentPath } from './documents/format-document-path.js'
import { listWrittenDocumentKinds } from './documents/list-written-document-kinds.js'
import { buildAgentInstructions } from './instructions/build-agent-instructions.js'
import { resolveAgentRuntime } from './runtime/resolve-agent-runtime.js'
import type { TAgentRuntime } from './runtime/resolve-agent-runtime.types.js'
import { closeSession } from './session/close-session.js'
import { createCheckpointReminderProcessor } from './signals/checkpoint-reminder-processor.js'
import { createStopWarningProcessor } from './signals/stop-warning-processor.js'
import { createFinishDocumentTool } from './tools/finish-document/finish-document-tool.js'
import { createSubmitVerdictTool } from './tools/submit-verdict/submit-verdict-tool.js'

import type { TAgentPreset } from './types/agent-preset.types.js'
import type { TAgentPipelineToolName } from '../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'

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

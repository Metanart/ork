import { DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS } from '../../document/kinds/document-kind-unfinished-instructions.js'
import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import { resolveLimitInstructions } from '../../shared/limits/resolve-limit-instructions.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS } from '../scopes/session/limits/agent-session-limit-instructions.js'
import { AGENT_SESSION_LIMITS } from '../scopes/session/limits/agent-session-limits.js'
import type { TAgentSessionLimit } from '../scopes/session/limits/agent-session-limits.types.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-instructions.js'
import { AGENT_SESSION_STEP_LIMITS } from '../scopes/step/limits/agent-step-limits.js'
import type { TAgentSessionStepLimit } from '../scopes/step/limits/agent-step-limits.types.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS } from '../scopes/tool-call/limits/agent-tool-call-limit-instructions.js'
import { AGENT_TOOL_CALL_LIMITS } from '../scopes/tool-call/limits/agent-tool-call-limits.js'
import type { TAgentToolCallLimit } from '../scopes/tool-call/limits/agent-tool-call-limits.types.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'
import type { TAgentSpecialization } from '../specializations/agent-specializations.types.js'

import type { TAgentPreset, TAgentPresetBuildOptions } from './agent-presets.types.js'

const INSTRUCTIONS_SEPARATOR = '\n\n'

function resolveSpecializationInstructions(
  specialization: TAgentSpecialization | null,
  options: TAgentPresetBuildOptions
): string | null {
  if (specialization === null) {
    return null
  }

  return (
    options.specializationInstructions?.[specialization] ??
    DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS[specialization]
  )
}

function resolveDocumentKindUnfinishedInstructions(
  documentKind: TWrittenDocumentKind,
  options: TAgentPresetBuildOptions
): string | null {
  const customInstructions = options.documentKindUnfinishedInstructions?.[documentKind]

  if (customInstructions !== undefined) {
    return customInstructions
  }

  return DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS[documentKind]
}

export function buildAgentInstructions(
  agentPresetWithoutInstructions: Omit<TAgentPreset, 'instructions'>,
  options: TAgentPresetBuildOptions
): string {
  const { role, specialization, writtenDocumentKinds, session, step, toolCall } =
    agentPresetWithoutInstructions

  const instructionParts = [
    options.roleInstructions?.[role] ?? DEFAULT_AGENT_ROLE_INSTRUCTIONS[role],
    resolveSpecializationInstructions(specialization, options),
    ...writtenDocumentKinds.map((documentKind) =>
      resolveDocumentKindUnfinishedInstructions(documentKind, options)
    ),
    ...resolveLimitInstructions<TAgentSessionLimit>({
      limits: AGENT_SESSION_LIMITS,
      limitSettings: session.limits,
      defaultInstructions: DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS,
      customInstructions: options.sessionLimitInstructions ?? {}
    }),
    ...resolveLimitInstructions<TAgentSessionStepLimit>({
      limits: AGENT_SESSION_STEP_LIMITS,
      limitSettings: step.limits,
      defaultInstructions: DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS,
      customInstructions: options.stepLimitInstructions ?? {}
    }),
    ...resolveLimitInstructions<TAgentToolCallLimit>({
      limits: AGENT_TOOL_CALL_LIMITS,
      limitSettings: toolCall.limits,
      defaultInstructions: DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS,
      customInstructions: options.toolCallLimitInstructions ?? {}
    })
  ]

  return instructionParts
    .filter((instructionPart) => instructionPart !== null)
    .join(INSTRUCTIONS_SEPARATOR)
}

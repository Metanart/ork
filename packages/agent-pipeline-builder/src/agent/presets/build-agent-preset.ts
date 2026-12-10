import { DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS } from '../../document/kinds/document-kind-unfinished-instructions.js'
import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { resolveLimitInstructions } from '../../shared/limits/resolve-limit-instructions.js'
import { DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE } from '../documents/agent-written-document-kinds-by-role.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS } from '../scopes/session/limits/agent-session-limit-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_MAXIMUMS } from '../scopes/session/limits/agent-session-limit-maximums.js'
import { DEFAULT_AGENT_SESSION_LIMIT_STOP_EFFECTS } from '../scopes/session/limits/agent-session-limit-stop-effects.js'
import { AGENT_SESSION_LIMIT_UNIT_BY_LIMIT } from '../scopes/session/limits/agent-session-limit-unit-by-limit.js'
import { AGENT_SESSION_LIMITS } from '../scopes/session/limits/agent-session-limits.js'
import type {
  TAgentSessionLimit,
  TAgentSessionLimitSettings
} from '../scopes/session/limits/agent-session-limits.types.js'
import type { TAgentSessionStopEffect } from '../scopes/session/stops/agent-session-stop-effects.types.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_MAXIMUMS } from '../scopes/step/limits/agent-step-limit-maximums.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_STOP_EFFECTS } from '../scopes/step/limits/agent-step-limit-stop-effects.js'
import { AGENT_SESSION_STEP_LIMIT_UNIT_BY_LIMIT } from '../scopes/step/limits/agent-step-limit-unit-by-limit.js'
import { AGENT_SESSION_STEP_LIMITS } from '../scopes/step/limits/agent-step-limits.js'
import type {
  TAgentSessionStepLimit,
  TAgentSessionStepLimitSettings
} from '../scopes/step/limits/agent-step-limits.types.js'
import type { TAgentSessionStepStopEffect } from '../scopes/step/stops/agent-step-stop-effects.types.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS } from '../scopes/tool-call/limits/agent-tool-call-limit-instructions.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_MAXIMUMS } from '../scopes/tool-call/limits/agent-tool-call-limit-maximums.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_STOP_EFFECTS } from '../scopes/tool-call/limits/agent-tool-call-limit-stop-effects.js'
import { AGENT_TOOL_CALL_LIMIT_UNIT_BY_LIMIT } from '../scopes/tool-call/limits/agent-tool-call-limit-unit-by-limit.js'
import { AGENT_TOOL_CALL_LIMITS } from '../scopes/tool-call/limits/agent-tool-call-limits.js'
import type {
  TAgentToolCallLimit,
  TAgentToolCallLimitSettings
} from '../scopes/tool-call/limits/agent-tool-call-limits.types.js'
import type { TAgentToolCallStopEffect } from '../scopes/tool-call/stops/agent-tool-call-stop-effects.types.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'
import type { TAgentSpecialization } from '../specializations/agent-specializations.types.js'
import { DEFAULT_AGENT_TOOLS_BY_ROLE } from '../tools/agent-tools-by-role.js'

import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition,
  TAgentSessionPresetDefinition,
  TAgentStepPresetDefinition,
  TAgentToolCallPresetDefinition
} from './agent-presets.types.js'

const INSTRUCTIONS_SEPARATOR = '\n\n'

function resolveSpecializationInstructions(
  specialization: TAgentSpecialization | undefined,
  options: TAgentPresetBuildOptions
): string | null {
  if (specialization === undefined) {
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

function buildAgentSessionLimitSettings(
  sessionDefinition: TAgentSessionPresetDefinition
): TAgentSessionLimitSettings {
  return buildLimitSettings<TAgentSessionLimit, TAgentSessionStopEffect>({
    limits: AGENT_SESSION_LIMITS,
    unitByLimit: AGENT_SESSION_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_AGENT_SESSION_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_AGENT_SESSION_LIMIT_STOP_EFFECTS,
    customMaximums: sessionDefinition.limits ?? {},
    customStopEffects: sessionDefinition.limitStopEffects ?? {}
  })
}

function buildAgentStepLimitSettings(
  stepDefinition: TAgentStepPresetDefinition
): TAgentSessionStepLimitSettings {
  return buildLimitSettings<TAgentSessionStepLimit, TAgentSessionStepStopEffect>({
    limits: AGENT_SESSION_STEP_LIMITS,
    unitByLimit: AGENT_SESSION_STEP_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_AGENT_SESSION_STEP_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_AGENT_SESSION_STEP_LIMIT_STOP_EFFECTS,
    customMaximums: stepDefinition.limits ?? {},
    customStopEffects: stepDefinition.limitStopEffects ?? {}
  })
}

function buildAgentToolCallLimitSettings(
  toolCallDefinition: TAgentToolCallPresetDefinition
): TAgentToolCallLimitSettings {
  return buildLimitSettings<TAgentToolCallLimit, TAgentToolCallStopEffect>({
    limits: AGENT_TOOL_CALL_LIMITS,
    unitByLimit: AGENT_TOOL_CALL_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_AGENT_TOOL_CALL_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_AGENT_TOOL_CALL_LIMIT_STOP_EFFECTS,
    customMaximums: toolCallDefinition.limits ?? {},
    customStopEffects: toolCallDefinition.limitStopEffects ?? {}
  })
}

export function buildAgentPreset(
  definition: TAgentPresetDefinition,
  options: TAgentPresetBuildOptions = {}
): TAgentPreset {
  const { role, specialization } = definition
  const tools = definition.tools ?? DEFAULT_AGENT_TOOLS_BY_ROLE[role]
  const writtenDocumentKinds =
    definition.writtenDocumentKinds ?? DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE[role]
  const sessionLimitSettings = buildAgentSessionLimitSettings(definition.session ?? {})
  const stepLimitSettings = buildAgentStepLimitSettings(definition.step ?? {})
  const toolCallLimitSettings = buildAgentToolCallLimitSettings(definition.toolCall ?? {})

  const instructionParts = [
    options.roleInstructions?.[role] ?? DEFAULT_AGENT_ROLE_INSTRUCTIONS[role],
    resolveSpecializationInstructions(specialization, options),
    ...writtenDocumentKinds.map((documentKind) =>
      resolveDocumentKindUnfinishedInstructions(documentKind, options)
    ),
    ...resolveLimitInstructions<TAgentSessionLimit>({
      limits: AGENT_SESSION_LIMITS,
      limitSettings: sessionLimitSettings,
      defaultInstructions: DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS,
      customInstructions: options.sessionLimitInstructions ?? {}
    }),
    ...resolveLimitInstructions<TAgentSessionStepLimit>({
      limits: AGENT_SESSION_STEP_LIMITS,
      limitSettings: stepLimitSettings,
      defaultInstructions: DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS,
      customInstructions: options.stepLimitInstructions ?? {}
    }),
    ...resolveLimitInstructions<TAgentToolCallLimit>({
      limits: AGENT_TOOL_CALL_LIMITS,
      limitSettings: toolCallLimitSettings,
      defaultInstructions: DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS,
      customInstructions: options.toolCallLimitInstructions ?? {}
    })
  ]

  return {
    role,
    specialization: specialization ?? null,
    tools,
    writtenDocumentKinds,
    session: {
      limits: sessionLimitSettings
    },
    step: {
      limits: stepLimitSettings
    },
    toolCall: {
      limits: toolCallLimitSettings
    },
    instructions: instructionParts
      .filter((instructionPart) => instructionPart !== null)
      .join(INSTRUCTIONS_SEPARATOR)
  }
}

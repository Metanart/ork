import { DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS } from '../../document/kinds/document-kind-unfinished-instructions.js'
import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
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
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_MAXIMUMS } from '../scopes/step/limits/agent-step-limit-maximums.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_STOP_EFFECTS } from '../scopes/step/limits/agent-step-limit-stop-effects.js'
import { AGENT_SESSION_STEP_LIMIT_UNIT_BY_LIMIT } from '../scopes/step/limits/agent-step-limit-unit-by-limit.js'
import { AGENT_SESSION_STEP_LIMITS } from '../scopes/step/limits/agent-step-limits.js'
import type {
  TAgentSessionStepLimit,
  TAgentSessionStepLimitSettings
} from '../scopes/step/limits/agent-step-limits.types.js'
import type { TAgentSessionStepStopEffect } from '../scopes/step/stops/agent-step-stop-effects.types.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'
import type { TAgentSpecialization } from '../specializations/agent-specializations.types.js'
import { DEFAULT_AGENT_TOOLS_BY_ROLE } from '../tools/agent-tools-by-role.js'

import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition,
  TAgentSessionPresetDefinition,
  TAgentStepPresetDefinition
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

function resolveSessionLimitInstructions(
  limit: TAgentSessionLimit,
  sessionLimitSettings: TAgentSessionLimitSettings,
  options: TAgentPresetBuildOptions
): string | null {
  if (sessionLimitSettings[limit] === null) {
    return null
  }

  const customInstructions = options.sessionLimitInstructions?.[limit]

  if (customInstructions !== undefined) {
    return customInstructions
  }

  return DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS[limit]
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

  const instructionParts = [
    options.roleInstructions?.[role] ?? DEFAULT_AGENT_ROLE_INSTRUCTIONS[role],
    resolveSpecializationInstructions(specialization, options),
    ...writtenDocumentKinds.map((documentKind) =>
      resolveDocumentKindUnfinishedInstructions(documentKind, options)
    ),
    ...AGENT_SESSION_LIMITS.map((limit) =>
      resolveSessionLimitInstructions(limit, sessionLimitSettings, options)
    )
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
      limits: buildAgentStepLimitSettings(definition.step ?? {})
    },
    instructions: instructionParts
      .filter((instructionPart) => instructionPart !== null)
      .join(INSTRUCTIONS_SEPARATOR)
  }
}

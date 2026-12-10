import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { buildRecordFromKeys } from '../../shared/records/build-record-from-keys.js'
import { DEFAULT_AGENT_SESSION_LIMIT_MAXIMUMS } from '../scopes/session/limits/agent-session-limit-maximums.js'
import { DEFAULT_AGENT_SESSION_LIMIT_STOP_EFFECTS } from '../scopes/session/limits/agent-session-limit-stop-effects.js'
import { AGENT_SESSION_LIMIT_UNIT_BY_LIMIT } from '../scopes/session/limits/agent-session-limit-unit-by-limit.js'
import { AGENT_SESSION_LIMITS } from '../scopes/session/limits/agent-session-limits.js'
import type {
  TAgentSessionLimit,
  TAgentSessionLimitSettings
} from '../scopes/session/limits/agent-session-limits.types.js'
import { DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS } from '../scopes/session/notices/agent-session-notice-instructions.js'
import { AGENT_SESSION_NOTICE_TRIGGER_BY_NOTICE } from '../scopes/session/notices/agent-session-notice-trigger-by-notice.js'
import type {
  TAgentSessionNoticeWithOwnInstructions,
  TAgentSessionUpdateCheckpointNoticeSetting,
  TAgentSessionWarnBeforeStopNoticeSetting,
  TAgentSessionWriteHandoverNoticeSetting
} from '../scopes/session/notices/agent-session-notices.types.js'
import { DEFAULT_AGENT_SESSION_WARN_BEFORE_STOP_THRESHOLD_RATIO } from '../scopes/session/notices/agent-session-warn-before-stop-threshold-ratio.js'
import { DEFAULT_AGENT_SESSION_WRITE_HANDOVER_RESERVED_AGENT_STEP_COUNT } from '../scopes/session/notices/agent-session-write-handover-reserved-agent-step-count.js'
import { DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS } from '../scopes/session/stops/agent-session-stop-effect-instructions.js'
import type { TAgentSessionStopEffect } from '../scopes/session/stops/agent-session-stop-effects.types.js'

import type {
  TAgentPresetBuildOptions,
  TAgentSessionPreset,
  TAgentSessionPresetDefinition
} from './agent-presets.types.js'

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

function resolveSessionLimitWarningInstructions(
  limit: TAgentSessionLimit,
  sessionLimitSettings: TAgentSessionLimitSettings,
  options: TAgentPresetBuildOptions
): string | null {
  const limitSetting = sessionLimitSettings[limit]

  if (limitSetting === null) {
    return null
  }

  const customInstructions = options.sessionStopEffectInstructions?.[limitSetting.stopEffect]

  if (customInstructions !== undefined) {
    return customInstructions
  }

  return DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS[limitSetting.stopEffect]
}

function buildAgentSessionWarnBeforeStopNoticeSetting(
  sessionDefinition: TAgentSessionPresetDefinition,
  sessionLimitSettings: TAgentSessionLimitSettings,
  options: TAgentPresetBuildOptions
): TAgentSessionWarnBeforeStopNoticeSetting | null {
  const noticeDefinition = sessionDefinition.notices?.['warn-before-stop']

  if (noticeDefinition === null) {
    return null
  }

  return {
    trigger: AGENT_SESSION_NOTICE_TRIGGER_BY_NOTICE['warn-before-stop'],
    thresholdRatio:
      noticeDefinition?.thresholdRatio ?? DEFAULT_AGENT_SESSION_WARN_BEFORE_STOP_THRESHOLD_RATIO,
    instructionsByLimit: buildRecordFromKeys<TAgentSessionLimit, string | null>(
      AGENT_SESSION_LIMITS,
      (limit) => resolveSessionLimitWarningInstructions(limit, sessionLimitSettings, options)
    )
  }
}

function resolveSessionNoticeInstructions(
  notice: TAgentSessionNoticeWithOwnInstructions,
  options: TAgentPresetBuildOptions
): string | null {
  const customInstructions = options.sessionNoticeInstructions?.[notice]

  if (customInstructions !== undefined) {
    return customInstructions
  }

  return DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS[notice]
}

function buildAgentSessionUpdateCheckpointNoticeSetting(
  sessionDefinition: TAgentSessionPresetDefinition,
  options: TAgentPresetBuildOptions
): TAgentSessionUpdateCheckpointNoticeSetting | null {
  const noticeDefinition = sessionDefinition.notices?.['update-checkpoint']

  if (noticeDefinition === undefined || noticeDefinition === null) {
    return null
  }

  return {
    trigger: AGENT_SESSION_NOTICE_TRIGGER_BY_NOTICE['update-checkpoint'],
    intervalByLimit: buildRecordFromKeys<TAgentSessionLimit, number | null>(
      AGENT_SESSION_LIMITS,
      (limit) => noticeDefinition.intervalByLimit[limit] ?? null
    ),
    instructions: resolveSessionNoticeInstructions('update-checkpoint', options)
  }
}

function buildAgentSessionWriteHandoverNoticeSetting(
  sessionDefinition: TAgentSessionPresetDefinition,
  writtenDocumentKinds: readonly TWrittenDocumentKind[],
  options: TAgentPresetBuildOptions
): TAgentSessionWriteHandoverNoticeSetting | null {
  const noticeDefinition = sessionDefinition.notices?.['write-handover']

  if (noticeDefinition === null) {
    return null
  }

  if (noticeDefinition === undefined && !writtenDocumentKinds.includes('handover')) {
    return null
  }

  return {
    trigger: AGENT_SESSION_NOTICE_TRIGGER_BY_NOTICE['write-handover'],
    reservedAgentStepCount:
      noticeDefinition?.reservedAgentStepCount ??
      DEFAULT_AGENT_SESSION_WRITE_HANDOVER_RESERVED_AGENT_STEP_COUNT,
    instructions: resolveSessionNoticeInstructions('write-handover', options)
  }
}

export function buildAgentSessionPreset(
  sessionDefinition: TAgentSessionPresetDefinition,
  writtenDocumentKinds: readonly TWrittenDocumentKind[],
  options: TAgentPresetBuildOptions
): TAgentSessionPreset {
  const sessionLimitSettings = buildAgentSessionLimitSettings(sessionDefinition)

  return {
    limits: sessionLimitSettings,
    notices: {
      'warn-before-stop': buildAgentSessionWarnBeforeStopNoticeSetting(
        sessionDefinition,
        sessionLimitSettings,
        options
      ),
      'update-checkpoint': buildAgentSessionUpdateCheckpointNoticeSetting(
        sessionDefinition,
        options
      ),
      'write-handover': buildAgentSessionWriteHandoverNoticeSetting(
        sessionDefinition,
        writtenDocumentKinds,
        options
      )
    }
  }
}

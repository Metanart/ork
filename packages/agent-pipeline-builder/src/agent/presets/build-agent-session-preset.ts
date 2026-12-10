import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { multiplyAndRoundDown } from '../../shared/numbers/multiply-and-round-down.js'
import { buildRecordFromKeys } from '../../shared/records/build-record-from-keys.js'
import type { TAgentSessionCompactionSetting } from '../scopes/session/compaction/agent-session-compaction.types.js'
import { DEFAULT_AGENT_SESSION_COMPACTION_INSTRUCTIONS } from '../scopes/session/compaction/agent-session-compaction-instructions.js'
import { DEFAULT_AGENT_SESSION_COMPACTION_THRESHOLD_RATIO } from '../scopes/session/compaction/agent-session-compaction-threshold-ratio.js'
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
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-warning-before-compaction-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-warning-instructions.js'
import type {
  TAgentSessionStepLimitSettings,
  TAgentSessionStepLimitWithWarning
} from '../scopes/step/limits/agent-step-limits.types.js'
import { AGENT_SESSION_STEP_LIMITS_WITH_WARNING } from '../scopes/step/limits/agent-step-limits-with-warning.js'

import type {
  TAgentPresetBuildOptions,
  TAgentSessionPreset,
  TAgentSessionPresetBuildParameters,
  TAgentSessionPresetDefinition
} from './agent-presets.types.js'

const DOCUMENT_LIST_PREFIX = ' Your documents: '
const DOCUMENT_LIST_SEPARATOR = ', '
const DOCUMENT_LIST_SUFFIX = '.'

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

function appendDocumentList(
  instructions: string | null,
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
): string | null {
  if (instructions === null || writtenDocumentKinds.length === 0) {
    return instructions
  }

  const documentNames = writtenDocumentKinds
    .map((documentKind) => JSON.stringify(documentKind))
    .join(DOCUMENT_LIST_SEPARATOR)

  return instructions + DOCUMENT_LIST_PREFIX + documentNames + DOCUMENT_LIST_SUFFIX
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

function resolveStepLimitWarningInstructions(
  limit: TAgentSessionStepLimitWithWarning,
  stepLimitSettings: TAgentSessionStepLimitSettings,
  compactionSetting: TAgentSessionCompactionSetting | null,
  options: TAgentPresetBuildOptions
): string | null {
  if (stepLimitSettings[limit] === null) {
    return null
  }

  const customInstructions = options.stepLimitWarningInstructions?.[limit]

  if (customInstructions !== undefined) {
    return customInstructions
  }

  if (compactionSetting === null) {
    return DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_INSTRUCTIONS[limit]
  }

  return DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS[limit]
}

function resolveStepLimitWarningThreshold(
  limit: TAgentSessionStepLimitWithWarning,
  stepLimitSettings: TAgentSessionStepLimitSettings,
  compactionSetting: TAgentSessionCompactionSetting | null,
  warningThresholdRatio: number
): number | null {
  const limitSetting = stepLimitSettings[limit]

  if (limitSetting === null) {
    return null
  }

  const warnedEventThreshold = compactionSetting?.threshold ?? limitSetting.maximum

  return multiplyAndRoundDown(warnedEventThreshold, warningThresholdRatio)
}

function resolveSessionLimitWarningThreshold(
  limit: TAgentSessionLimit,
  sessionLimitSettings: TAgentSessionLimitSettings,
  warningThresholdRatio: number
): number | null {
  const limitSetting = sessionLimitSettings[limit]

  if (limitSetting === null) {
    return null
  }

  return multiplyAndRoundDown(limitSetting.maximum, warningThresholdRatio)
}

function buildAgentSessionWarnBeforeStopNoticeSetting(
  parameters: TAgentSessionPresetBuildParameters,
  sessionLimitSettings: TAgentSessionLimitSettings,
  compactionSetting: TAgentSessionCompactionSetting | null,
  options: TAgentPresetBuildOptions
): TAgentSessionWarnBeforeStopNoticeSetting | null {
  const noticeDefinition = parameters.sessionDefinition.notices?.['warn-before-stop']

  if (noticeDefinition === null) {
    return null
  }

  const thresholdRatio =
    noticeDefinition?.thresholdRatio ?? DEFAULT_AGENT_SESSION_WARN_BEFORE_STOP_THRESHOLD_RATIO

  return {
    trigger: AGENT_SESSION_NOTICE_TRIGGER_BY_NOTICE['warn-before-stop'],
    thresholdBySessionLimit: buildRecordFromKeys<TAgentSessionLimit, number | null>(
      AGENT_SESSION_LIMITS,
      (limit) => resolveSessionLimitWarningThreshold(limit, sessionLimitSettings, thresholdRatio)
    ),
    thresholdByStepLimit: buildRecordFromKeys<TAgentSessionStepLimitWithWarning, number | null>(
      AGENT_SESSION_STEP_LIMITS_WITH_WARNING,
      (limit) =>
        resolveStepLimitWarningThreshold(
          limit,
          parameters.stepLimitSettings,
          compactionSetting,
          thresholdRatio
        )
    ),
    instructionsBySessionLimit: buildRecordFromKeys<TAgentSessionLimit, string | null>(
      AGENT_SESSION_LIMITS,
      (limit) =>
        appendDocumentList(
          resolveSessionLimitWarningInstructions(limit, sessionLimitSettings, options),
          parameters.writtenDocumentKinds
        )
    ),
    instructionsByStepLimit: buildRecordFromKeys<TAgentSessionStepLimitWithWarning, string | null>(
      AGENT_SESSION_STEP_LIMITS_WITH_WARNING,
      (limit) =>
        resolveStepLimitWarningInstructions(
          limit,
          parameters.stepLimitSettings,
          compactionSetting,
          options
        )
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
    instructions: appendDocumentList(
      resolveSessionNoticeInstructions('write-handover', options),
      writtenDocumentKinds
    )
  }
}

function resolveSessionCompactionInstructions(options: TAgentPresetBuildOptions): string | null {
  if (options.sessionCompactionInstructions !== undefined) {
    return options.sessionCompactionInstructions
  }

  return DEFAULT_AGENT_SESSION_COMPACTION_INSTRUCTIONS
}

function buildAgentSessionCompactionSetting(
  parameters: TAgentSessionPresetBuildParameters,
  options: TAgentPresetBuildOptions
): TAgentSessionCompactionSetting | null {
  const compactionDefinition = parameters.sessionDefinition.compaction

  if (compactionDefinition === null) {
    return null
  }

  const conversationSizeLimitSetting = parameters.stepLimitSettings['input-token-count']

  if (conversationSizeLimitSetting === null) {
    return null
  }

  return {
    threshold: multiplyAndRoundDown(
      conversationSizeLimitSetting.maximum,
      compactionDefinition?.thresholdRatio ?? DEFAULT_AGENT_SESSION_COMPACTION_THRESHOLD_RATIO
    ),
    instructions: resolveSessionCompactionInstructions(options)
  }
}

export function buildAgentSessionPreset(
  parameters: TAgentSessionPresetBuildParameters,
  options: TAgentPresetBuildOptions
): TAgentSessionPreset {
  const { sessionDefinition, writtenDocumentKinds } = parameters
  const sessionLimitSettings = buildAgentSessionLimitSettings(sessionDefinition)
  const compactionSetting = buildAgentSessionCompactionSetting(parameters, options)

  return {
    limits: sessionLimitSettings,
    notices: {
      'warn-before-stop': buildAgentSessionWarnBeforeStopNoticeSetting(
        parameters,
        sessionLimitSettings,
        compactionSetting,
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
    },
    compaction: compactionSetting
  }
}

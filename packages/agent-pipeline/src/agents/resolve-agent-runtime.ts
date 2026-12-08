import { AgentPresetError } from './agent-preset-error.js'
import { listWrittenDocumentKinds } from './list-written-document-kinds.js'
import type {
  TAgentAnthropicOptions,
  TAgentCacheTimeToLive,
  TAgentRuntime,
  TAgentStopWarning
} from './resolve-agent-runtime.types.js'

import type { TAgentPreset, TAgentPresetScope } from './types/agent-preset.types.js'
import type { TAgentDocumentKind } from './types/base/agent-document-kind.types.js'
import type { TAgentLimit } from './types/base/agent-limit.types.js'
import type { TAgentSettings } from './types/base/agent-settings.types.js'
import type { TAgentStopEffect } from './types/base/agent-stop-effect.types.js'
import type { TAgentStopHandler } from './types/base/agent-stop-handler.types.js'
import { AGENT_PIPELINE_TOOL_NAMES } from './types/base/agent-tool.js'
import type { TAgentPipelineToolName, TAgentToolName } from './types/base/agent-tool.types.js'
import type { TAgentLimitRule } from './types/parts/agent-limit-rule.types.js'
import { AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER } from './types/relations/agent-document-kind-by-stop-handler.js'
import { AGENT_SETTING_NAMES_BY_SCOPE } from './types/relations/agent-setting-name-by-scope.js'

type TRuntimeLimitField =
  'maxStepCount' | 'maxTokenCount' | 'maxDurationMilliseconds' | 'maxOutputTokenCount'

type TStopWarningField = 'stepNumber' | 'tokenCount' | 'elapsedMilliseconds'

type TLimitMechanism = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly effect: TAgentStopEffect
  readonly limitField: TRuntimeLimitField
  readonly warningField?: TStopWarningField
}

type TScopedLimitRule = {
  readonly scope: TAgentPresetScope
  readonly rule: TAgentLimitRule<TAgentPresetScope>
  readonly handlers: readonly TAgentStopHandler[]
}

type TPromptCacheLifetimeMinutes = NonNullable<TAgentSettings['promptCacheLifetimeMinutes']>

const PRESET_SCOPES = ['session', 'step', 'tool'] as const satisfies readonly TAgentPresetScope[]

const LIMIT_MECHANISMS: readonly TLimitMechanism[] = [
  {
    scope: 'session',
    limit: 'nested-scope-count',
    effect: 'end-after-current',
    limitField: 'maxStepCount',
    warningField: 'stepNumber'
  },
  {
    scope: 'session',
    limit: 'token-count',
    effect: 'end-after-current',
    limitField: 'maxTokenCount',
    warningField: 'tokenCount'
  },
  {
    scope: 'session',
    limit: 'duration',
    effect: 'interrupt-current',
    limitField: 'maxDurationMilliseconds',
    warningField: 'elapsedMilliseconds'
  },
  {
    scope: 'step',
    limit: 'output-token-count',
    effect: 'truncate-current',
    limitField: 'maxOutputTokenCount'
  }
]

const SUPPORTED_SESSION_SETTING_NAMES: readonly (keyof TAgentSettings)[] = [
  'effort',
  'promptCacheLifetimeMinutes'
]

const CACHE_TIME_TO_LIVE_BY_MINUTES = {
  5: '5m',
  60: '1h'
} as const satisfies Readonly<Record<TPromptCacheLifetimeMinutes, TAgentCacheTimeToLive>>

const WARN_BEFORE_STOP: TAgentStopHandler = 'warn-before-stop'

function isPipelineToolName(toolName: TAgentToolName): toolName is TAgentPipelineToolName {
  return AGENT_PIPELINE_TOOL_NAMES.some((pipelineToolName) => pipelineToolName === toolName)
}

function resolvePipelineToolNames(preset: TAgentPreset): readonly TAgentPipelineToolName[] {
  const toolNames = preset.toolNames ?? []
  const workspaceToolNames = toolNames.filter((toolName) => !isPipelineToolName(toolName))
  if (workspaceToolNames.length > 0) {
    throw new AgentPresetError(
      'UNSUPPORTED_TOOL_NAMES',
      `The preset ${preset.id} selects workspace tools, but the runtime gives an agent every tool of its workspace: ${workspaceToolNames.join(', ')}`,
      { presetId: preset.id, toolNames: workspaceToolNames }
    )
  }
  return toolNames.filter(isPipelineToolName)
}

function checkExternalStopRules(preset: TAgentPreset): void {
  for (const scope of PRESET_SCOPES) {
    const externalStopRules = Object.values(preset.scopes[scope]?.externalStopRules ?? {})
    if (externalStopRules.some((rule) => rule !== undefined)) {
      throw new AgentPresetError(
        'UNSUPPORTED_EXTERNAL_STOP_RULE',
        `The preset ${preset.id} sets a rule for an external stop of the ${scope} scope, but the runtime runs none`,
        { presetId: preset.id, scope }
      )
    }
  }
}

function checkSettings(preset: TAgentPreset): void {
  const sessionSettings = preset.scopes.session?.settings ?? {}
  for (const settingName of AGENT_SETTING_NAMES_BY_SCOPE.session) {
    if (
      sessionSettings[settingName] !== undefined &&
      !SUPPORTED_SESSION_SETTING_NAMES.includes(settingName)
    ) {
      throw new AgentPresetError(
        'UNSUPPORTED_SETTING',
        `The preset ${preset.id} sets the session setting ${settingName}, but the runtime does not apply it`,
        { presetId: preset.id, scope: 'session', settingName }
      )
    }
  }
  const stepSettings = preset.scopes.step?.settings ?? {}
  for (const settingName of AGENT_SETTING_NAMES_BY_SCOPE.step) {
    if (stepSettings[settingName] !== undefined) {
      throw new AgentPresetError(
        'UNSUPPORTED_SETTING',
        `The preset ${preset.id} sets the step setting ${settingName}, but the runtime applies no step settings`,
        { presetId: preset.id, scope: 'step', settingName }
      )
    }
  }
}

function resolveAnthropicOptions(preset: TAgentPreset): TAgentAnthropicOptions {
  const { effort, promptCacheLifetimeMinutes } = preset.scopes.session?.settings ?? {}
  return {
    ...(effort === undefined ? {} : { effort }),
    ...(promptCacheLifetimeMinutes === undefined
      ? {}
      : {
          cacheControl: {
            type: 'ephemeral',
            ttl: CACHE_TIME_TO_LIVE_BY_MINUTES[promptCacheLifetimeMinutes]
          }
        })
  }
}

function toScopedLimitRules(
  scope: TAgentPresetScope,
  rules: readonly TAgentLimitRule<TAgentPresetScope>[] | undefined
): readonly TScopedLimitRule[] {
  return (rules ?? []).map((rule) => ({
    scope,
    rule,
    handlers: [
      ...(rule.handlers.execution ?? []),
      ...(rule.handlers.completion ?? []),
      ...(rule.handlers.closing ?? []),
      ...(rule.handlers.afterStop ?? [])
    ]
  }))
}

function listLimitRules(preset: TAgentPreset): readonly TScopedLimitRule[] {
  return [
    ...toScopedLimitRules('session', preset.scopes.session?.limitRules),
    ...toScopedLimitRules('step', preset.scopes.step?.limitRules),
    ...toScopedLimitRules('tool', preset.scopes.tool?.limitRules)
  ]
}

function findLimitMechanism({ scope, rule }: TScopedLimitRule): TLimitMechanism | undefined {
  if (rule.mode !== 'stop') {
    return undefined
  }
  return LIMIT_MECHANISMS.find(
    (mechanism) =>
      mechanism.scope === scope &&
      mechanism.limit === rule.limit &&
      mechanism.effect === rule.effect
  )
}

function checkStopHandlerDocuments(
  preset: TAgentPreset,
  limitRules: readonly TScopedLimitRule[]
): void {
  const writtenKinds = listWrittenDocumentKinds(preset)
  for (const { scope, rule, handlers } of limitRules) {
    for (const handler of handlers) {
      const requiredKinds: readonly TAgentDocumentKind[] =
        AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER[handler]
      if (requiredKinds.length > 0 && !requiredKinds.some((kind) => writtenKinds.includes(kind))) {
        throw new AgentPresetError(
          'STOP_HANDLER_DOCUMENT_NOT_WRITTEN',
          `The preset ${preset.id} runs the stop handler ${handler} for the ${rule.limit} limit of the ${scope} scope, but its agent writes none of the documents the handler requires: ${requiredKinds.join(', ')}`,
          { presetId: preset.id, scope, limit: rule.limit, handler }
        )
      }
    }
  }
}

function checkStopHandlers(
  presetId: string,
  { scope, rule, handlers }: TScopedLimitRule,
  mechanism: TLimitMechanism
): void {
  for (const handler of handlers) {
    if (handler !== WARN_BEFORE_STOP || mechanism.warningField === undefined) {
      throw new AgentPresetError(
        'UNSUPPORTED_STOP_HANDLER',
        `The preset ${presetId} runs the stop handler ${handler} for the ${rule.limit} limit of the ${scope} scope, but the runtime does not run it there`,
        { presetId, scope, limit: rule.limit, handler }
      )
    }
  }
}

function checkWarningThreshold(
  presetId: string,
  { scope, rule, handlers }: TScopedLimitRule
): void {
  const details = { presetId, scope, limit: rule.limit }
  const isWarned = handlers.includes(WARN_BEFORE_STOP)
  if (isWarned && rule.warningThreshold === undefined) {
    throw new AgentPresetError(
      'WARNING_THRESHOLD_MISSING',
      `The preset ${presetId} warns before the stop at the ${rule.limit} limit of the ${scope} scope, but sets no warning threshold`,
      details
    )
  }
  if (!isWarned && rule.warningThreshold !== undefined) {
    throw new AgentPresetError(
      'WARNING_HANDLER_MISSING',
      `The preset ${presetId} sets a warning threshold for the ${rule.limit} limit of the ${scope} scope, but does not warn before the stop`,
      details
    )
  }
  if (rule.warningThreshold !== undefined && rule.warningThreshold >= rule.maximum) {
    throw new AgentPresetError(
      'WARNING_THRESHOLD_NOT_BELOW_MAXIMUM',
      `The preset ${presetId} sets the warning threshold of the ${rule.limit} limit of the ${scope} scope at or above its maximum`,
      details
    )
  }
}

function isSameLimit(first: TScopedLimitRule, second: TScopedLimitRule): boolean {
  return first.scope === second.scope && first.rule.limit === second.rule.limit
}

export function resolveAgentRuntime(preset: TAgentPreset): TAgentRuntime {
  const pipelineToolNames = resolvePipelineToolNames(preset)
  checkExternalStopRules(preset)
  checkSettings(preset)
  const limitRules = listLimitRules(preset)
  checkStopHandlerDocuments(preset, limitRules)
  const limitValues: Partial<Record<TRuntimeLimitField, number>> = {}
  const warningValues: Partial<Record<TStopWarningField, number>> = {}
  const resolvedRules: TScopedLimitRule[] = []
  for (const scopedRule of limitRules) {
    const { scope, rule } = scopedRule
    const details = { presetId: preset.id, scope, limit: rule.limit }
    if (resolvedRules.some((resolvedRule) => isSameLimit(resolvedRule, scopedRule))) {
      throw new AgentPresetError(
        'DUPLICATE_LIMIT_RULE',
        `The preset ${preset.id} sets two rules for the ${rule.limit} limit of the ${scope} scope`,
        details
      )
    }
    const mechanism = findLimitMechanism(scopedRule)
    if (mechanism === undefined) {
      throw new AgentPresetError(
        'UNSUPPORTED_LIMIT_RULE',
        `The preset ${preset.id} sets a rule for the ${rule.limit} limit of the ${scope} scope that the runtime does not apply`,
        details
      )
    }
    checkStopHandlers(preset.id, scopedRule, mechanism)
    checkWarningThreshold(preset.id, scopedRule)
    limitValues[mechanism.limitField] = rule.maximum
    if (mechanism.warningField !== undefined && rule.warningThreshold !== undefined) {
      warningValues[mechanism.warningField] = rule.warningThreshold
    }
    resolvedRules.push(scopedRule)
  }
  return {
    ...limitValues,
    ...resolveStopWarning(preset, warningValues),
    anthropicOptions: resolveAnthropicOptions(preset),
    pipelineToolNames
  }
}

function resolveStopWarning(
  preset: TAgentPreset,
  warningValues: Partial<Record<TStopWarningField, number>>
): { readonly stopWarning?: TAgentStopWarning } {
  if (Object.keys(warningValues).length === 0) {
    return {}
  }
  if (preset.stopWarningText === undefined) {
    throw new AgentPresetError(
      'STOP_WARNING_TEXT_MISSING',
      `The preset ${preset.id} warns before a stop, but gives no text of the warning`,
      { presetId: preset.id }
    )
  }
  return { stopWarning: { ...warningValues, text: preset.stopWarningText } }
}

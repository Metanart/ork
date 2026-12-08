import { listWrittenDocumentKinds } from '../documents/list-written-document-kinds.js'
import type { TAgentPreset, TAgentPresetScope } from '../types/agent-preset.types.js'
import type { TAgentDocumentKind } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'
import type { TAgentLimit } from '../../../../agent-pipeline-builder/src/agent-limit/agent-limit.types.js'
import type { TAgentSettings } from '../../../../agent-pipeline-builder/src/agent/agent-settings.types.js'
import type { TAgentStopEffect } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop-effect.types.js'
import type { TAgentStopHandler } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'
import { AGENT_PIPELINE_TOOL_NAMES } from '../../../../agent-pipeline-builder/src/agent-tool/agent-tool.js'
import type {
  TAgentPipelineToolName,
  TAgentToolName
} from '../../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'
import type { TAgentLimitRule } from '../types/parts/agent-limit-rule.types.js'
import type { TAgentOngoingRule } from '../types/parts/agent-ongoing-rule.types.js'
import type {
  TAgentStopHandlerEntry,
  TAgentStopWarningOverride
} from '../types/parts/agent-stop-rule.types.js'
import { AGENT_DOCUMENT_KINDS_BY_ONGOING_HANDLER } from '../types/relations/agent-document-kind-by-ongoing-handler.js'
import { AGENT_DOCUMENT_KINDS_BY_PIPELINE_TOOL } from '../types/relations/agent-document-kind-by-pipeline-tool.js'
import { AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER } from '../types/relations/agent-document-kind-by-stop-handler.js'
import { AGENT_SETTING_NAMES_BY_SCOPE } from '../types/relations/agent-setting-name-by-scope.js'
import type { TAgentAfterStopHandler } from '../types/relations/agent-stop-handler-by-mode.types.js'

import { AgentPresetError } from './agent-preset-error.js'
import type {
  TAgentAnthropicOptions,
  TAgentCacheTimeToLive,
  TAgentRuntime,
  TAgentSessionLimitRule,
  TAgentSessionMeasure,
  TAgentSessionOngoingRule,
  TAgentStopWarning
} from './resolve-agent-runtime.types.js'

type TRuntimeLimitField =
  'maxStepCount' | 'maxTokenCount' | 'maxDurationMilliseconds' | 'maxOutputTokenCount'

type TLimitMechanism = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly effect: TAgentStopEffect
  readonly limitField: TRuntimeLimitField
  readonly measure?: TAgentSessionMeasure
}

type TScopedLimitRule = {
  readonly scope: TAgentPresetScope
  readonly rule: TAgentLimitRule<TAgentPresetScope>
  readonly phaseHandlers: readonly TAgentStopHandler[]
  readonly afterStop: readonly TAgentAfterStopHandler[]
  readonly warningText?: string
}

type TScopedOngoingRule = {
  readonly scope: TAgentPresetScope
  readonly rule: TAgentOngoingRule<TAgentPresetScope>
}

type TPromptCacheLifetimeMinutes = NonNullable<TAgentSettings['promptCacheLifetimeMinutes']>

const PRESET_SCOPES = ['session', 'step', 'tool'] as const satisfies readonly TAgentPresetScope[]

const LIMIT_MECHANISMS: readonly TLimitMechanism[] = [
  {
    scope: 'session',
    limit: 'nested-scope-count',
    effect: 'end-after-current',
    limitField: 'maxStepCount',
    measure: 'stepNumber'
  },
  {
    scope: 'session',
    limit: 'token-count',
    effect: 'end-after-current',
    limitField: 'maxTokenCount',
    measure: 'tokenCount'
  },
  {
    scope: 'session',
    limit: 'duration',
    effect: 'interrupt-current',
    limitField: 'maxDurationMilliseconds',
    measure: 'elapsedMilliseconds'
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

function isRequiredDocumentMissing(
  requiredKinds: readonly TAgentDocumentKind[],
  writtenKinds: readonly TAgentDocumentKind[]
): boolean {
  return requiredKinds.length > 0 && !requiredKinds.some((kind) => writtenKinds.includes(kind))
}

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

function checkPipelineToolDocuments(
  preset: TAgentPreset,
  pipelineToolNames: readonly TAgentPipelineToolName[]
): void {
  const writtenKinds = listWrittenDocumentKinds(preset)
  const toolNamesWithoutDocument = pipelineToolNames.filter((toolName) => {
    const requiredKinds: readonly TAgentDocumentKind[] =
      AGENT_DOCUMENT_KINDS_BY_PIPELINE_TOOL[toolName]
    return isRequiredDocumentMissing(requiredKinds, writtenKinds)
  })
  if (toolNamesWithoutDocument.length > 0) {
    throw new AgentPresetError(
      'PIPELINE_TOOL_DOCUMENT_NOT_WRITTEN',
      `The preset ${preset.id} selects pipeline tools whose documents its agent does not write: ${toolNamesWithoutDocument.join(', ')}`,
      { presetId: preset.id, toolNames: toolNamesWithoutDocument }
    )
  }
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

function isStopWarningOverride(
  entry: TAgentStopHandlerEntry<TAgentStopHandler>
): entry is TAgentStopWarningOverride {
  return typeof entry !== 'string'
}

function readHandlerName(entry: TAgentStopHandlerEntry<TAgentStopHandler>): TAgentStopHandler {
  return isStopWarningOverride(entry) ? entry.handler : entry
}

function toScopedLimitRule(
  scope: TAgentPresetScope,
  rule: TAgentLimitRule<TAgentPresetScope>
): TScopedLimitRule {
  const phaseEntries: readonly TAgentStopHandlerEntry<TAgentStopHandler>[] = [
    ...(rule.handlers.execution ?? []),
    ...(rule.handlers.completion ?? []),
    ...(rule.handlers.closing ?? [])
  ]
  const warningText = phaseEntries.find(isStopWarningOverride)?.text
  return {
    scope,
    rule,
    phaseHandlers: phaseEntries.map(readHandlerName),
    afterStop: rule.handlers.afterStop ?? [],
    ...(warningText === undefined ? {} : { warningText })
  }
}

function listLimitRules(preset: TAgentPreset): readonly TScopedLimitRule[] {
  return PRESET_SCOPES.flatMap((scope) =>
    (preset.scopes[scope]?.limitRules ?? []).map((rule) => toScopedLimitRule(scope, rule))
  )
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
  for (const { scope, rule, phaseHandlers, afterStop } of limitRules) {
    for (const handler of [...phaseHandlers, ...afterStop]) {
      const requiredKinds: readonly TAgentDocumentKind[] =
        AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER[handler]
      if (isRequiredDocumentMissing(requiredKinds, writtenKinds)) {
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
  { scope, rule, phaseHandlers, afterStop }: TScopedLimitRule,
  mechanism: TLimitMechanism
): void {
  const unsupportedHandler =
    mechanism.measure === undefined
      ? [...phaseHandlers, ...afterStop][0]
      : phaseHandlers.find((handler) => handler !== WARN_BEFORE_STOP)
  if (unsupportedHandler !== undefined) {
    throw new AgentPresetError(
      'UNSUPPORTED_STOP_HANDLER',
      `The preset ${presetId} runs the stop handler ${unsupportedHandler} for the ${rule.limit} limit of the ${scope} scope, but the runtime does not run it there`,
      { presetId, scope, limit: rule.limit, handler: unsupportedHandler }
    )
  }
}

function checkWarningThreshold(
  presetId: string,
  { scope, rule, phaseHandlers }: TScopedLimitRule
): void {
  const details = { presetId, scope, limit: rule.limit }
  const isWarned = phaseHandlers.includes(WARN_BEFORE_STOP)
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

function resolveStopWarning({ rule, warningText }: TScopedLimitRule): {
  readonly warning?: TAgentStopWarning
} {
  if (rule.warningThreshold === undefined) {
    return {}
  }
  return {
    warning: {
      threshold: rule.warningThreshold,
      ...(warningText === undefined ? {} : { text: warningText })
    }
  }
}

function toSessionLimitRule(
  measure: TAgentSessionMeasure,
  scopedRule: TScopedLimitRule
): TAgentSessionLimitRule {
  const { rule, afterStop } = scopedRule
  return {
    measure,
    maximum: rule.maximum,
    ...resolveStopWarning(scopedRule),
    mode: rule.mode,
    effect: rule.effect,
    afterStop
  }
}

function listOngoingRules(preset: TAgentPreset): readonly TScopedOngoingRule[] {
  return PRESET_SCOPES.flatMap((scope) =>
    (preset.scopes[scope]?.ongoingRules ?? []).map((rule) => ({ scope, rule }))
  )
}

function checkOngoingHandlerDocuments(
  preset: TAgentPreset,
  ongoingRules: readonly TScopedOngoingRule[]
): void {
  const writtenKinds = listWrittenDocumentKinds(preset)
  for (const { scope, rule } of ongoingRules) {
    const requiredKinds: readonly TAgentDocumentKind[] =
      AGENT_DOCUMENT_KINDS_BY_ONGOING_HANDLER[rule.handler]
    if (isRequiredDocumentMissing(requiredKinds, writtenKinds)) {
      throw new AgentPresetError(
        'ONGOING_HANDLER_DOCUMENT_NOT_WRITTEN',
        `The preset ${preset.id} runs the ongoing handler ${rule.handler} in the ${scope} scope, but its agent writes none of the documents the handler requires: ${requiredKinds.join(', ')}`,
        { presetId: preset.id, scope, limit: rule.every.limit, handler: rule.handler }
      )
    }
  }
}

function isSupportedOngoingRule({ scope, rule }: TScopedOngoingRule): boolean {
  return (
    scope === 'session' &&
    rule.every.limit === 'nested-scope-count' &&
    Number.isInteger(rule.every.amount) &&
    rule.every.amount > 0
  )
}

function resolveSessionOngoingRules(preset: TAgentPreset): readonly TAgentSessionOngoingRule[] {
  const ongoingRules = listOngoingRules(preset)
  checkOngoingHandlerDocuments(preset, ongoingRules)
  const resolvedRules: TScopedOngoingRule[] = []
  for (const scopedRule of ongoingRules) {
    const { scope, rule } = scopedRule
    if (
      resolvedRules.some(
        (resolvedRule) => resolvedRule.scope === scope && resolvedRule.rule.handler === rule.handler
      )
    ) {
      throw new AgentPresetError(
        'DUPLICATE_ONGOING_RULE',
        `The preset ${preset.id} sets two rules for the ongoing handler ${rule.handler} of the ${scope} scope`,
        { presetId: preset.id, scope, handler: rule.handler }
      )
    }
    if (!isSupportedOngoingRule(scopedRule)) {
      throw new AgentPresetError(
        'UNSUPPORTED_ONGOING_RULE',
        `The preset ${preset.id} runs the ongoing handler ${rule.handler} every ${String(rule.every.amount)} of the ${rule.every.limit} limit of the ${scope} scope, but the runtime runs it only every whole number of steps of a session`,
        { presetId: preset.id, scope, limit: rule.every.limit, handler: rule.handler }
      )
    }
    resolvedRules.push(scopedRule)
  }
  return resolvedRules.map(({ rule }) => ({
    handler: rule.handler,
    stepInterval: rule.every.amount
  }))
}

export function resolveAgentRuntime(preset: TAgentPreset): TAgentRuntime {
  const pipelineToolNames = resolvePipelineToolNames(preset)
  checkPipelineToolDocuments(preset, pipelineToolNames)
  checkExternalStopRules(preset)
  checkSettings(preset)
  const limitRules = listLimitRules(preset)
  checkStopHandlerDocuments(preset, limitRules)
  const limitValues: Partial<Record<TRuntimeLimitField, number>> = {}
  const sessionLimitRules: TAgentSessionLimitRule[] = []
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
    if (mechanism.measure !== undefined) {
      sessionLimitRules.push(toSessionLimitRule(mechanism.measure, scopedRule))
    }
    resolvedRules.push(scopedRule)
  }
  return {
    ...limitValues,
    sessionLimitRules,
    sessionOngoingRules: resolveSessionOngoingRules(preset),
    anthropicOptions: resolveAnthropicOptions(preset),
    pipelineToolNames
  }
}

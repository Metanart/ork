import { formatDocumentPath } from '../documents/format-document-path.js'
import type {
  TAgentSessionLimitRule,
  TAgentSessionMeasure
} from '../runtime/resolve-agent-runtime.types.js'
import { AGENT_DOCUMENT_KINDS } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'
import type {
  TAgentDocumentKind,
  TAgentDocumentKindDetails
} from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'
import { AGENT_SCOPE_NAMES } from '../../../../agent-pipeline-builder/src/agent-scope/agent-scope.js'
import { AGENT_STOP_MODE_WARNINGS } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop.js'
import { AGENT_STOP_EFFECT_WARNINGS } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop-effect.js'
import { AGENT_AFTER_STOP_HANDLER_WARNINGS } from '../types/relations/agent-after-stop-handler-warning.js'
import { AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER } from '../types/relations/agent-document-kind-by-stop-handler.js'

import { estimateStepsLeft } from './estimate-steps-left.js'
import type { TSessionUsage, TStopWarningSituation } from './stop-warning.types.js'

type TMeasuredRule = {
  readonly rule: TAgentSessionLimitRule
  readonly stepsLeft: number | undefined
}

const SCOPE_NAME = AGENT_SCOPE_NAMES.session

const MEASURE_NOUNS: Readonly<Record<TAgentSessionMeasure, string>> = {
  stepNumber: 'steps',
  tokenCount: 'tokens',
  elapsedMilliseconds: 'time'
}

function isWarningDue({ measure, warning }: TAgentSessionLimitRule, usage: TSessionUsage): boolean {
  return warning !== undefined && usage[measure] >= warning.threshold
}

function findNearest(measuredRules: readonly TMeasuredRule[]): TMeasuredRule | undefined {
  return measuredRules.reduce<TMeasuredRule | undefined>((nearest, measuredRule) => {
    if (nearest === undefined) {
      return measuredRule
    }
    const nearestStepsLeft = nearest.stepsLeft ?? Number.POSITIVE_INFINITY
    const stepsLeft = measuredRule.stepsLeft ?? Number.POSITIVE_INFINITY
    return stepsLeft < nearestStepsLeft ? measuredRule : nearest
  }, undefined)
}

function describeSituation({ rule, stepsLeft }: TMeasuredRule, usage: TSessionUsage): string {
  const usedPercent = Math.floor((100 * usage[rule.measure]) / rule.maximum)
  const usedShare = `and it has used ${String(usedPercent)}% of its ${MEASURE_NOUNS[rule.measure]}.`
  if (stepsLeft === undefined) {
    return `You are close to the limit of ${SCOPE_NAME}, ${usedShare}`
  }
  const stepsLeftPhrase = stepsLeft === 1 ? '1 step is' : `${String(stepsLeft)} steps are`
  return `About ${stepsLeftPhrase} left in ${SCOPE_NAME}, ${usedShare}`
}

function listRequestedDocumentKinds(
  { afterStop }: TAgentSessionLimitRule,
  writtenDocumentKinds: readonly TAgentDocumentKind[]
): readonly TAgentDocumentKind[] {
  const requiredKinds: readonly TAgentDocumentKind[] = afterStop.flatMap(
    (handler) => AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER[handler]
  )
  return writtenDocumentKinds.filter((kind) => requiredKinds.includes(kind))
}

function describeAfterStop(
  rule: TAgentSessionLimitRule,
  requestedKinds: readonly TAgentDocumentKind[],
  finishedDocumentPaths: readonly string[]
): string {
  const documentRequests = requestedKinds
    .filter((kind) => !finishedDocumentPaths.includes(formatDocumentPath(kind)))
    .map(
      (kind) =>
        `Complete the ${kind} at ${formatDocumentPath(kind)} and finish it with finish-document.`
    )
  return [
    `At the limit, ${SCOPE_NAME} ${AGENT_STOP_MODE_WARNINGS[rule.mode]}`,
    ...rule.afterStop.map((handler) => AGENT_AFTER_STOP_HANDLER_WARNINGS[handler]),
    ...documentRequests
  ].join(' ')
}

function describeUnfinishedDocuments(
  documentKinds: readonly TAgentDocumentKind[],
  unfinishedDocumentPaths: readonly string[]
): readonly string[] {
  const guidanceLines = documentKinds.flatMap((kind) => {
    const path = formatDocumentPath(kind)
    const { unfinishedGuidance }: TAgentDocumentKindDetails = AGENT_DOCUMENT_KINDS[kind]
    if (unfinishedGuidance === undefined || !unfinishedDocumentPaths.includes(path)) {
      return []
    }
    return [`- ${path}: ${unfinishedGuidance}`]
  })
  if (guidanceLines.length === 0) {
    return []
  }
  return [['Documents you have not finished:', ...guidanceLines].join('\n')]
}

export function composeStopWarning({
  limitRules,
  usage,
  writtenDocumentKinds,
  existingDocumentPaths,
  finishedDocumentPaths
}: TStopWarningSituation): string | undefined {
  const measuredRules = limitRules.map((rule) => ({
    rule,
    stepsLeft: estimateStepsLeft(rule, usage)
  }))
  const warnedRule = findNearest(measuredRules.filter(({ rule }) => isWarningDue(rule, usage)))
  if (warnedRule === undefined) {
    return undefined
  }
  const { rule } = warnedRule
  if (rule.warning?.text !== undefined) {
    return rule.warning.text
  }
  const nearestRule = findNearest([warnedRule, ...measuredRules]) ?? warnedRule
  const requestedKinds = listRequestedDocumentKinds(rule, writtenDocumentKinds)
  return [
    `${describeSituation(nearestRule, usage)} ${AGENT_STOP_EFFECT_WARNINGS[rule.effect]}`,
    describeAfterStop(rule, requestedKinds, finishedDocumentPaths),
    ...describeUnfinishedDocuments(
      writtenDocumentKinds.filter((kind) => !requestedKinds.includes(kind)),
      existingDocumentPaths.filter((path) => !finishedDocumentPaths.includes(path))
    )
  ].join('\n\n')
}

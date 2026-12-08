import { describe, expect, it } from 'vitest'

import type { TAgentSessionLimitRule } from '../runtime/resolve-agent-runtime.types.js'
import { AGENT_DOCUMENT_KINDS } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'
import { AGENT_STOP_MODE_WARNINGS } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop.js'
import { AGENT_STOP_EFFECT_WARNINGS } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop-effect.js'
import { AGENT_AFTER_STOP_HANDLER_WARNINGS } from '../types/relations/agent-after-stop-handler-warning.js'

import { composeStopWarning } from './compose-stop-warning.js'
import type { TStopWarningSituation } from './stop-warning.types.js'

const STEP_RULE: TAgentSessionLimitRule = {
  measure: 'stepNumber',
  maximum: 30,
  warning: { threshold: 24 },
  mode: 'stop',
  effect: 'end-after-current',
  afterStop: ['start-next-from-handover']
}

const UNWARNED_STEP_RULE: TAgentSessionLimitRule = {
  measure: 'stepNumber',
  maximum: 30,
  mode: 'stop',
  effect: 'end-after-current',
  afterStop: ['start-next-from-handover']
}

const TOKEN_RULE: TAgentSessionLimitRule = {
  ...STEP_RULE,
  measure: 'tokenCount',
  maximum: 600_000,
  warning: { threshold: 450_000 }
}

const DURATION_RULE: TAgentSessionLimitRule = {
  ...STEP_RULE,
  measure: 'elapsedMilliseconds',
  maximum: 1_800_000,
  warning: { threshold: 1_440_000 },
  effect: 'interrupt-current'
}

const SITUATION: TStopWarningSituation = {
  limitRules: [STEP_RULE, TOKEN_RULE, DURATION_RULE],
  usage: {
    stepNumber: 24,
    tokenCount: 300_000,
    lastStepTokenCount: 20_000,
    elapsedMilliseconds: 600_000
  },
  writtenDocumentKinds: ['report', 'handover'],
  existingDocumentPaths: ['/session/report.md'],
  finishedDocumentPaths: []
}

const HANDOVER_REQUEST =
  'Complete the handover at /session/handover.md and finish it with finish-document.'

function readParagraphs(warning: string | undefined): readonly string[] {
  return (warning ?? '').split('\n\n')
}

describe('composeStopWarning', () => {
  it('composes the situation, the stop, what follows it and the unfinished documents', () => {
    const warning = composeStopWarning(SITUATION)

    expect(warning).toBe(
      [
        `About 6 steps are left in this session, and it has used 80% of its steps. ${AGENT_STOP_EFFECT_WARNINGS['end-after-current']}`,
        `At the limit, this session ${AGENT_STOP_MODE_WARNINGS.stop} ${AGENT_AFTER_STOP_HANDLER_WARNINGS['start-next-from-handover']} ${HANDOVER_REQUEST}`,
        `Documents you have not finished:\n- /session/report.md: ${AGENT_DOCUMENT_KINDS.report.unfinishedGuidance}`
      ].join('\n\n')
    )
  })

  it('gives no warning before a warning threshold is reached', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      usage: { ...SITUATION.usage, stepNumber: 23 }
    })

    expect(warning).toBeUndefined()
  })

  it('gives no warning by a rule without a warning', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [UNWARNED_STEP_RULE]
    })

    expect(warning).toBeUndefined()
  })

  it('estimates the steps left by the tokens of the last step', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      usage: { ...SITUATION.usage, stepNumber: 10, tokenCount: 450_000, lastStepTokenCount: 50_000 }
    })

    expect(readParagraphs(warning)[0]).toBe(
      `About 3 steps are left in this session, and it has used 75% of its tokens. ${AGENT_STOP_EFFECT_WARNINGS['end-after-current']}`
    )
  })

  it('estimates the steps left by the average step so far', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      usage: { ...SITUATION.usage, stepNumber: 12, elapsedMilliseconds: 1_440_000 }
    })

    expect(readParagraphs(warning)[0]).toBe(
      `About 3 steps are left in this session, and it has used 80% of its time. ${AGENT_STOP_EFFECT_WARNINGS['interrupt-current']}`
    )
  })

  it('names the nearest limit, though another one reached its threshold', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [UNWARNED_STEP_RULE, TOKEN_RULE],
      usage: { ...SITUATION.usage, stepNumber: 28, tokenCount: 450_000, lastStepTokenCount: 30_000 }
    })

    expect(readParagraphs(warning)[0]).toContain(
      'About 2 steps are left in this session, and it has used 93% of its steps.'
    )
  })

  it('gives the effect of the nearest limit among those that reached their thresholds', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      usage: { ...SITUATION.usage, stepNumber: 28, elapsedMilliseconds: 1_500_000 }
    })

    expect(readParagraphs(warning)[0]).toBe(
      `About 2 steps are left in this session, and it has used 93% of its steps. ${AGENT_STOP_EFFECT_WARNINGS['end-after-current']}`
    )
  })

  it('says one step is left in the singular', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      usage: { ...SITUATION.usage, stepNumber: 29 }
    })

    expect(readParagraphs(warning)[0]).toContain('About 1 step is left in this session')
  })

  it('gives the share of the limit used when no limit gives an estimate', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [TOKEN_RULE],
      usage: { ...SITUATION.usage, tokenCount: 450_000, lastStepTokenCount: 0 }
    })

    expect(readParagraphs(warning)[0]).toBe(
      `You are close to the limit of this session, and it has used 75% of its tokens. ${AGENT_STOP_EFFECT_WARNINGS['end-after-current']}`
    )
  })

  it('says what follows the stop without asking for a document when no handler needs one', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [{ ...STEP_RULE, afterStop: ['retry'] }]
    })

    expect(readParagraphs(warning)[1]).toBe(
      `At the limit, this session ${AGENT_STOP_MODE_WARNINGS.stop} ${AGENT_AFTER_STOP_HANDLER_WARNINGS.retry}`
    )
  })

  it('asks for the document of a handler that the agent writes', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [{ ...STEP_RULE, afterStop: ['escalate'] }],
      writtenDocumentKinds: ['findings']
    })

    expect(readParagraphs(warning)[1]).toBe(
      `At the limit, this session ${AGENT_STOP_MODE_WARNINGS.stop} ${AGENT_AFTER_STOP_HANDLER_WARNINGS.escalate} Complete the findings at /session/findings.md and finish it with finish-document.`
    )
  })

  it('does not ask again for a document that is finished', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      finishedDocumentPaths: ['/session/handover.md']
    })

    expect(warning).not.toContain(HANDOVER_REQUEST)
  })

  it('lists the guidance of every unfinished document the agent writes, and of no finished one', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      writtenDocumentKinds: ['report', 'handover', 'diagnosis', 'analysis'],
      existingDocumentPaths: [
        '/session/report.md',
        '/session/diagnosis.md',
        '/session/analysis.md'
      ],
      finishedDocumentPaths: ['/session/diagnosis.md']
    })

    expect(readParagraphs(warning)[2]).toBe(
      [
        'Documents you have not finished:',
        `- /session/report.md: ${AGENT_DOCUMENT_KINDS.report.unfinishedGuidance}`,
        `- /session/analysis.md: ${AGENT_DOCUMENT_KINDS.analysis.unfinishedGuidance}`
      ].join('\n')
    )
  })

  it('leaves out the guidance of a document that a handler asks for', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [{ ...STEP_RULE, afterStop: ['escalate'] }],
      writtenDocumentKinds: ['findings'],
      existingDocumentPaths: ['/session/findings.md']
    })

    expect(readParagraphs(warning)).toHaveLength(2)
  })

  it('leaves out the guidance of a document the agent has not started', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      writtenDocumentKinds: ['report', 'handover', 'diagnosis', 'analysis'],
      existingDocumentPaths: ['/session/analysis.md']
    })

    expect(readParagraphs(warning)[2]).toBe(
      [
        'Documents you have not finished:',
        `- /session/analysis.md: ${AGENT_DOCUMENT_KINDS.analysis.unfinishedGuidance}`
      ].join('\n')
    )
  })

  it('leaves out the list when the agent has started no document', () => {
    const warning = composeStopWarning({ ...SITUATION, existingDocumentPaths: [] })

    expect(readParagraphs(warning)).toHaveLength(2)
  })

  it('leaves out the list when every document is finished', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      finishedDocumentPaths: ['/session/report.md']
    })

    expect(readParagraphs(warning)).toHaveLength(2)
  })

  it('gives the text of the rule in place of the composed warning', () => {
    const warning = composeStopWarning({
      ...SITUATION,
      limitRules: [
        { ...STEP_RULE, warning: { threshold: 24, text: 'Commit the migration first.' } }
      ]
    })

    expect(warning).toBe('Commit the migration first.')
  })
})

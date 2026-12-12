import { describe, expect, it } from 'vitest'

import { DEFAULT_AGENT_SESSION_COMPACTION_INSTRUCTIONS } from '../scopes/session/compaction/agent-session-compaction-instructions.js'
import { DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS } from '../scopes/session/notices/agent-session-notice-instructions.js'
import { DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS } from '../scopes/session/stops/agent-session-stop-effect-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-warning-before-compaction-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-warning-instructions.js'

import { buildAgentPreset } from './build-agent-preset.js'

const DEVELOPER_DOCUMENT_LIST = ' Your documents: "report", "handover".'

describe('buildAgentPreset', () => {
  it.each([
    { role: 'developer', documentList: ' Your documents: "report", "handover".' },
    { role: 'reviewer', documentList: ' Your documents: "findings", "handover".' },
    { role: 'architect', documentList: ' Your documents: "design", "findings", "handover".' },
    { role: 'manager', documentList: ' Your documents: "task", "plan", "design".' }
  ] as const)(
    'names the documents of the $role after the warning of a session limit',
    ({ role, documentList }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(
        agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit[
          'agent-step-count'
        ]
      ).toBe(DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'] + documentList)
    }
  )

  it('names no documents after the warning of a session limit for an agent that writes none', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', tools: [], writtenDocumentKinds: [] })

    expect(
      agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit[
        'agent-step-count'
      ]
    ).toBe(DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'])
  })

  it('names the documents of the agent after the instructions of the handover notice', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    expect(agentPreset.session.notices['write-handover']?.instructions).toBe(
      DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover'] +
        ' Your documents: "findings", "handover".'
    )
  })

  it.each(['reviewer', 'architect', 'manager'] as const)(
    'tells the %s nothing about a report, which it does not write',
    (role) => {
      const agentPreset = buildAgentPreset({
        role,
        session: { limits: { duration: 1_800_000 }, notices: { 'write-handover': {} } }
      })

      expect(JSON.stringify(agentPreset)).not.toContain('your report')
    }
  )

  it('builds the setting of every session limit from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: {
        limits: {
          duration: 1_800_000,
          'token-count': 2_000_000,
          cost: 5_000_000,
          'agent-step-count': 60,
          'tool-call-count': 200,
          'repeated-agent-step-count': 5,
          'subagent-depth': 2
        }
      }
    })

    expect(agentPreset.session.limits).toStrictEqual({
      duration: { maximum: 1_800_000, unit: 'millisecond', stopEffect: 'end-after-agent-step' },
      'token-count': { maximum: 2_000_000, unit: 'token', stopEffect: 'end-after-agent-step' },
      cost: { maximum: 5_000_000, unit: 'microdollar', stopEffect: 'end-after-agent-step' },
      'agent-step-count': { maximum: 60, unit: 'count', stopEffect: 'end-after-agent-step' },
      'tool-call-count': { maximum: 200, unit: 'count', stopEffect: 'end-after-agent-step' },
      'repeated-agent-step-count': {
        maximum: 5,
        unit: 'count',
        stopEffect: 'end-after-agent-step'
      },
      'subagent-depth': { maximum: 2, unit: 'count', stopEffect: 'end-after-agent-step' }
    })
  })

  it('keeps the default maximum of a session limit that the definition does not set', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'agent-step-count': 60 } }
    })

    expect(agentPreset.session.limits['repeated-agent-step-count']).toStrictEqual({
      maximum: 3,
      unit: 'count',
      stopEffect: 'end-after-agent-step'
    })
  })

  it('keeps a session limit without a default maximum switched off when the definition does not set it', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'agent-step-count': 60 } }
    })

    expect(agentPreset.session.limits.duration).toBeNull()
  })

  it('switches off a default session limit that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'repeated-agent-step-count': null } }
    })

    expect(agentPreset.session.limits['repeated-agent-step-count']).toBeNull()
  })

  it('uses the stop effect that the definition gives a session limit instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { duration: 1_800_000 }, limitStopEffects: { duration: 'interrupt' } }
    })

    expect(agentPreset.session.limits.duration).toStrictEqual({
      maximum: 1_800_000,
      unit: 'millisecond',
      stopEffect: 'interrupt'
    })
  })

  it('keeps the default stop effect of a session limit that the definition gives no stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { duration: 1_800_000 }, limitStopEffects: { duration: 'interrupt' } }
    })

    expect(agentPreset.session.limits['agent-step-count']).toStrictEqual({
      maximum: 100,
      unit: 'count',
      stopEffect: 'end-after-agent-step'
    })
  })

  it('keeps a session limit switched off when the definition gives it only a stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limitStopEffects: { duration: 'interrupt' } }
    })

    expect(agentPreset.session.limits.duration).toBeNull()
  })

  it('warns of a session limit at the default threshold ratio of its maximum', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'agent-step-count': 50 } }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.thresholdBySessionLimit['agent-step-count']
    ).toBe(40)
  })

  it('uses the threshold ratio that the definition gives the warning before a stop instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'warn-before-stop': { thresholdRatio: 0.9 } } }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.thresholdBySessionLimit['agent-step-count']
    ).toBe(90)
  })

  it('keeps the default threshold ratio of the warning before a stop when the definition gives none', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'warn-before-stop': {} } }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.thresholdBySessionLimit['agent-step-count']
    ).toBe(80)
  })

  it('gives the warning before a stop no threshold of a switched off session limit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'agent-step-count': null } }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.thresholdBySessionLimit['agent-step-count']
    ).toBeNull()
  })

  it('rounds the threshold of the warning of a session limit down to a whole unit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'repeated-agent-step-count': 3 } }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.thresholdBySessionLimit[
        'repeated-agent-step-count'
      ]
    ).toBe(2)
  })

  it('counts the threshold of a warning without the rounding error of the multiplication', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: {
        limits: { 'agent-step-count': 100 },
        notices: { 'warn-before-stop': { thresholdRatio: 0.57 } }
      }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.thresholdBySessionLimit['agent-step-count']
    ).toBe(57)
  })

  it('switches off the warning before a stop that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'warn-before-stop': null } }
    })

    expect(agentPreset.session.notices['warn-before-stop']).toBeNull()
  })

  it('gives the warning of a session limit the instructions of the stop effect of the limit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { duration: 1_800_000 }, limitStopEffects: { duration: 'interrupt' } }
    })

    expect(
      agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit.duration
    ).toBe(DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS.interrupt + DEVELOPER_DOCUMENT_LIST)
  })

  it('uses the custom instructions of a session stop effect in the warning instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      {
        sessionStopEffectInstructions: {
          'end-after-agent-step': 'Custom end after step instructions.'
        }
      }
    )

    expect(
      agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit[
        'agent-step-count'
      ]
    ).toBe('Custom end after step instructions.' + DEVELOPER_DOCUMENT_LIST)
  })

  it('keeps the default instructions of a session stop effect that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionStopEffectInstructions: { interrupt: 'Custom interrupt instructions.' } }
    )

    expect(
      agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit[
        'agent-step-count'
      ]
    ).toBe(
      DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'] +
        DEVELOPER_DOCUMENT_LIST
    )
  })

  it('gives a switched on session limit no warning instructions when the instructions of its stop effect are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionStopEffectInstructions: { 'end-after-agent-step': null } }
    )

    expect(
      agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit
    ).toStrictEqual({
      duration: null,
      'token-count': null,
      cost: null,
      'agent-step-count': null,
      'tool-call-count': null,
      'repeated-agent-step-count': null,
      'subagent-depth': null
    })
  })

  it('builds the checkpoint reminder from the intervals of the definition', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: {
        notices: {
          'update-checkpoint': { intervalByLimit: { 'agent-step-count': 10, duration: 600_000 } }
        }
      }
    })

    expect(agentPreset.session.notices['update-checkpoint']).toStrictEqual({
      trigger: 'interval',
      intervalByLimit: {
        duration: 600_000,
        'token-count': null,
        cost: null,
        'agent-step-count': 10,
        'tool-call-count': null,
        'repeated-agent-step-count': null,
        'subagent-depth': null
      },
      instructions: DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['update-checkpoint']
    })
  })

  it('keeps the checkpoint reminder switched off when the definition sets it to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'update-checkpoint': null } }
    })

    expect(agentPreset.session.notices['update-checkpoint']).toBeNull()
  })

  it('keeps the handover notice switched off by default for an agent that writes no handover', () => {
    const agentPreset = buildAgentPreset({ role: 'manager' })

    expect(agentPreset.session.notices['write-handover']).toBeNull()
  })

  it('switches on the handover notice by default for an agent whose definition lists the handover among its documents', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      writtenDocumentKinds: ['design', 'handover']
    })

    expect(agentPreset.session.notices['write-handover']).toStrictEqual({
      trigger: 'stop',
      reservedAgentStepCount: 3,
      instructions:
        DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover'] +
        ' Your documents: "design", "handover".'
    })
  })

  it('uses the reserved step count that the definition gives the handover notice instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'write-handover': { reservedAgentStepCount: 5 } } }
    })

    expect(agentPreset.session.notices['write-handover']?.reservedAgentStepCount).toBe(5)
  })

  it('switches on the handover notice that the definition gives an agent that writes no handover', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      session: { notices: { 'write-handover': {} } }
    })

    expect(agentPreset.session.notices['write-handover']?.reservedAgentStepCount).toBe(3)
  })

  it('switches off the handover notice that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'write-handover': null } }
    })

    expect(agentPreset.session.notices['write-handover']).toBeNull()
  })

  it('uses the custom instructions of the checkpoint reminder instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        session: {
          notices: { 'update-checkpoint': { intervalByLimit: { 'agent-step-count': 10 } } }
        }
      },
      { sessionNoticeInstructions: { 'update-checkpoint': 'Custom checkpoint instructions.' } }
    )

    expect(agentPreset.session.notices['update-checkpoint']?.instructions).toBe(
      'Custom checkpoint instructions.'
    )
  })

  it('uses the custom instructions of the handover notice instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionNoticeInstructions: { 'write-handover': 'Custom handover notice instructions.' } }
    )

    expect(agentPreset.session.notices['write-handover']?.instructions).toBe(
      'Custom handover notice instructions.' + DEVELOPER_DOCUMENT_LIST
    )
  })

  it('keeps the default instructions of a session notice that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionNoticeInstructions: { 'update-checkpoint': 'Custom checkpoint instructions.' } }
    )

    expect(agentPreset.session.notices['write-handover']?.instructions).toBe(
      DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover'] + DEVELOPER_DOCUMENT_LIST
    )
  })

  it('gives a switched on session notice no instructions when they are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionNoticeInstructions: { 'write-handover': null } }
    )

    expect(agentPreset.session.notices['write-handover']).toStrictEqual({
      trigger: 'stop',
      reservedAgentStepCount: 3,
      instructions: null
    })
  })

  it('warns of the compaction of the conversation near its size limit when the compaction is switched on', () => {
    const agentPreset = buildAgentPreset({ role: 'developer' })

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByStepLimit).toStrictEqual({
      'input-token-count':
        DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS['input-token-count']
    })
  })

  it('warns of the stop of the step near the conversation size limit when the compaction is switched off', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', session: { compaction: null } })

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByStepLimit).toStrictEqual({
      'input-token-count':
        DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_INSTRUCTIONS['input-token-count']
    })
  })

  it('uses the custom warning instructions of a step limit when the compaction is switched off', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', session: { compaction: null } },
      {
        stepLimitWarningInstructions: {
          'input-token-count': 'Custom conversation size warning instructions.'
        }
      }
    )

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByStepLimit).toStrictEqual({
      'input-token-count': 'Custom conversation size warning instructions.'
    })
  })

  it('gives the warning before a stop no warning instructions of a switched off conversation size limit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'input-token-count': null } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByStepLimit).toStrictEqual({
      'input-token-count': null
    })
  })

  it('uses the custom warning instructions of a step limit instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      {
        stepLimitWarningInstructions: {
          'input-token-count': 'Custom conversation size warning instructions.'
        }
      }
    )

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByStepLimit).toStrictEqual({
      'input-token-count': 'Custom conversation size warning instructions.'
    })
  })

  it('gives a switched on step limit no warning instructions when they are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { stepLimitWarningInstructions: { 'input-token-count': null } }
    )

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByStepLimit).toStrictEqual({
      'input-token-count': null
    })
  })

  it('switches on the compaction of the conversation by default', () => {
    const agentPreset = buildAgentPreset({ role: 'developer' })

    expect(agentPreset.session.compaction).toStrictEqual({
      threshold: 144_000,
      instructions: DEFAULT_AGENT_SESSION_COMPACTION_INSTRUCTIONS
    })
  })

  it('uses the threshold ratio that the definition gives the compaction instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { compaction: { thresholdRatio: 0.85 } }
    })

    expect(agentPreset.session.compaction?.threshold).toBe(136_000)
  })

  it('rounds the threshold of the compaction down to a whole token', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'input-token-count': 100_001 } }
    })

    expect(agentPreset.session.compaction?.threshold).toBe(90_000)
  })

  it('switches off the compaction that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', session: { compaction: null } })

    expect(agentPreset.session.compaction).toBeNull()
  })

  it('switches off the compaction when the conversation size limit is switched off', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'input-token-count': null } }
    })

    expect(agentPreset.session.compaction).toBeNull()
  })

  it('keeps the compaction of the definition switched off when the conversation size limit is switched off', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { compaction: { thresholdRatio: 0.85 } },
      step: { limits: { 'input-token-count': null } }
    })

    expect(agentPreset.session.compaction).toBeNull()
  })

  it('uses the custom instructions of the compaction instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionCompactionInstructions: 'Custom compaction instructions.' }
    )

    expect(agentPreset.session.compaction?.instructions).toBe('Custom compaction instructions.')
  })

  it('gives the compaction no instructions when they are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionCompactionInstructions: null }
    )

    expect(agentPreset.session.compaction).toStrictEqual({
      threshold: 144_000,
      instructions: null
    })
  })

  it('warns of the conversation size at the threshold ratio of the way to the compaction', () => {
    const agentPreset = buildAgentPreset({ role: 'developer' })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdByStepLimit).toStrictEqual({
      'input-token-count': 115_200
    })
  })

  it('moves the warning of the conversation size with the threshold ratio of the compaction', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { compaction: { thresholdRatio: 0.7 } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdByStepLimit).toStrictEqual({
      'input-token-count': 89_600
    })
  })

  it('applies the threshold ratio that the definition gives the warning to the way to the compaction', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'warn-before-stop': { thresholdRatio: 0.5 } } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdByStepLimit).toStrictEqual({
      'input-token-count': 72_000
    })
  })

  it('warns of the conversation size at the threshold ratio of its limit when the compaction is switched off', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', session: { compaction: null } })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdByStepLimit).toStrictEqual({
      'input-token-count': 128_000
    })
  })

  it('gives the warning no threshold of a switched off conversation size limit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'input-token-count': null } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdByStepLimit).toStrictEqual({
      'input-token-count': null
    })
  })

  it('rounds the threshold of the warning of the conversation size down to a whole token', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { compaction: null },
      step: { limits: { 'input-token-count': 100_002 } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdByStepLimit).toStrictEqual({
      'input-token-count': 80_001
    })
  })
})

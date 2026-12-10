import { describe, expect, it } from 'vitest'

import { DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS } from '../../document/kinds/document-kind-unfinished-instructions.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS } from '../scopes/session/limits/agent-session-limit-instructions.js'
import { DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS } from '../scopes/session/notices/agent-session-notice-instructions.js'
import { DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS } from '../scopes/session/stops/agent-session-stop-effect-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-instructions.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS } from '../scopes/tool-call/limits/agent-tool-call-limit-instructions.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'

import { buildAgentPreset } from './build-agent-preset.js'

const SESSION_WITHOUT_LIMITS = {
  limits: { 'agent-step-count': null, 'repeated-agent-step-count': null }
} as const

const TOOL_CALL_WITHOUT_LIMITS = {
  limits: { duration: null, 'tool-result-token-count': null }
} as const

describe('buildAgentPreset', () => {
  it('builds the whole preset of a role from its defaults', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    expect(agentPreset).toStrictEqual({
      role: 'reviewer',
      specialization: null,
      model: { name: null, fallbackNames: [], effort: null, temperature: null },
      tools: ['finish-document', 'submit-verdict'],
      writtenDocumentKinds: ['findings', 'handover'],
      session: {
        limits: {
          duration: null,
          'token-count': null,
          cost: null,
          'agent-step-count': { maximum: 100, unit: 'count', stopEffect: 'end-after-agent-step' },
          'tool-call-count': null,
          'repeated-agent-step-count': {
            maximum: 3,
            unit: 'count',
            stopEffect: 'end-after-agent-step'
          },
          'subagent-depth': null
        },
        notices: {
          'warn-before-stop': {
            trigger: 'threshold',
            thresholdRatio: 0.8,
            instructionsByLimit: {
              duration: null,
              'token-count': null,
              cost: null,
              'agent-step-count':
                DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'],
              'tool-call-count': null,
              'repeated-agent-step-count':
                DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'],
              'subagent-depth': null
            }
          },
          'update-checkpoint': null,
          'write-handover': {
            trigger: 'stop',
            reservedAgentStepCount: 3,
            instructions: DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover']
          }
        }
      },
      step: {
        limits: {
          duration: null,
          'token-count': null,
          cost: null,
          'tool-call-count': null,
          'input-token-count': null,
          'output-token-count': null
        }
      },
      toolCall: {
        limits: {
          duration: { maximum: 600_000, unit: 'millisecond', stopEffect: 'interrupt' },
          'token-count': null,
          cost: null,
          'tool-result-token-count': {
            maximum: 20_000,
            unit: 'token',
            stopEffect: 'truncate-tool-result'
          }
        }
      },
      instructions: [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.reviewer,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.findings,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count'],
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS.duration,
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS['tool-result-token-count']
      ].join('\n\n')
    })
  })

  it('builds a preset without a specialization that stays the same after JSON serialization', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    const restoredAgentPreset: unknown = JSON.parse(JSON.stringify(agentPreset))

    expect(restoredAgentPreset).toStrictEqual(agentPreset)
  })

  it('puts the default specialization instructions after the role instructions, separated by an empty line', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      specialization: 'backend',
      writtenDocumentKinds: [],
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend}`
    )
  })

  it('keeps the specialization of the definition in the preset', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', specialization: 'backend' })

    expect(agentPreset.specialization).toBe('backend')
  })

  it('uses the custom instructions of the role instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { roleInstructions: { developer: 'Custom developer instructions.' } }
    )

    expect(agentPreset.instructions).toBe('Custom developer instructions.')
  })

  it('keeps the default instructions of a role that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'architect',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { roleInstructions: { developer: 'Custom developer instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.architect)
  })

  it('uses the custom instructions of the specialization instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        specialization: 'frontend',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { specializationInstructions: { frontend: 'Custom frontend instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom frontend instructions.`
    )
  })

  it('keeps the default instructions of a specialization that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        specialization: 'database',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { specializationInstructions: { frontend: 'Custom frontend instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.database}`
    )
  })

  it.each([
    { role: 'developer', expectedTools: ['finish-document'] },
    { role: 'architect', expectedTools: ['finish-document'] },
    { role: 'manager', expectedTools: ['finish-document'] },
    { role: 'reviewer', expectedTools: ['finish-document', 'submit-verdict'] }
  ] as const)('gives the $role its default tools', ({ role, expectedTools }) => {
    const agentPreset = buildAgentPreset({ role })

    expect(agentPreset.tools).toStrictEqual(expectedTools)
  })

  it('uses the tools of the definition instead of the default tools of the role', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer', tools: ['submit-verdict'] })

    expect(agentPreset.tools).toStrictEqual(['submit-verdict'])
  })

  it('builds a preset without tools when the definition gives an empty list of tools', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', tools: [] })

    expect(agentPreset.tools).toStrictEqual([])
  })

  it.each([
    { role: 'developer', expectedWrittenDocumentKinds: ['report', 'handover'] },
    { role: 'reviewer', expectedWrittenDocumentKinds: ['findings', 'handover'] },
    { role: 'architect', expectedWrittenDocumentKinds: ['design', 'findings'] },
    { role: 'manager', expectedWrittenDocumentKinds: ['task', 'plan', 'design'] }
  ] as const)(
    'gives the $role the document kinds it writes by default',
    ({ role, expectedWrittenDocumentKinds }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(agentPreset.writtenDocumentKinds).toStrictEqual(expectedWrittenDocumentKinds)
    }
  )

  it('uses the written document kinds of the definition instead of the default ones of the role', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      writtenDocumentKinds: ['analysis', 'handover']
    })

    expect(agentPreset.writtenDocumentKinds).toStrictEqual(['analysis', 'handover'])
  })

  it('builds a preset that writes no documents when the definition gives an empty list of document kinds', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', writtenDocumentKinds: [] })

    expect(agentPreset.writtenDocumentKinds).toStrictEqual([])
  })

  it('puts the unfinished instructions of the written document kinds after the specialization instructions, in the order of the list', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      specialization: 'backend',
      writtenDocumentKinds: ['report', 'plan'],
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.report,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.plan
      ].join('\n\n')
    )
  })

  it('puts the unfinished instructions of the default document kinds of the role after the role instructions', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.architect,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.design,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.findings
      ].join('\n\n')
    )
  })

  it('adds nothing for a written document kind that has no unfinished instructions', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: ['handover'],
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('uses the custom unfinished instructions of a document kind instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['report'],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindUnfinishedInstructions: { report: 'Custom report instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom report instructions.`
    )
  })

  it('keeps the default unfinished instructions of a document kind that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['report'],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindUnfinishedInstructions: { plan: 'Custom plan instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.report}`
    )
  })

  it('adds the custom unfinished instructions of a document kind that has no default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['handover'],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindUnfinishedInstructions: { handover: 'Custom handover instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom handover instructions.`
    )
  })

  it('adds nothing for a document kind whose unfinished instructions are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['report'],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindUnfinishedInstructions: { report: null } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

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

  it('builds the setting of every step limit from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: {
        limits: {
          duration: 600_000,
          'token-count': 250_000,
          cost: 1_000_000,
          'tool-call-count': 20,
          'input-token-count': 200_000,
          'output-token-count': 16_000
        }
      }
    })

    expect(agentPreset.step.limits).toStrictEqual({
      duration: { maximum: 600_000, unit: 'millisecond', stopEffect: 'interrupt' },
      'token-count': { maximum: 250_000, unit: 'token', stopEffect: 'truncate-answer' },
      cost: { maximum: 1_000_000, unit: 'microdollar', stopEffect: 'end-after-tool-call' },
      'tool-call-count': { maximum: 20, unit: 'count', stopEffect: 'end-after-tool-call' },
      'input-token-count': { maximum: 200_000, unit: 'token', stopEffect: 'interrupt' },
      'output-token-count': { maximum: 16_000, unit: 'token', stopEffect: 'truncate-answer' }
    })
  })

  it('keeps a step limit switched off when the definition does not set it', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'output-token-count': 16_000 } }
    })

    expect(agentPreset.step.limits.duration).toBeNull()
  })

  it('uses the stop effect that the definition gives a step limit instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: {
        limits: { 'tool-call-count': 20 },
        limitStopEffects: { 'tool-call-count': 'skip-tool-call' }
      }
    })

    expect(agentPreset.step.limits['tool-call-count']).toStrictEqual({
      maximum: 20,
      unit: 'count',
      stopEffect: 'skip-tool-call'
    })
  })

  it('keeps a step limit switched off when the definition gives it only a stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limitStopEffects: { duration: 'end-after-tool-call' } }
    })

    expect(agentPreset.step.limits.duration).toBeNull()
  })

  it('puts the instructions of every switched on session limit after the unfinished instructions of the documents, in the order of the limits', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: ['report'],
      toolCall: TOOL_CALL_WITHOUT_LIMITS,
      session: {
        limits: {
          'subagent-depth': 2,
          'repeated-agent-step-count': 5,
          'tool-call-count': 200,
          'agent-step-count': 60,
          cost: 5_000_000,
          'token-count': 2_000_000,
          duration: 1_800_000
        }
      }
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.report,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS.duration,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['token-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS.cost,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['tool-call-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['subagent-depth']
      ].join('\n\n')
    )
  })

  it('puts the instructions of the default session limits after the role instructions', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: [],
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count']
      ].join('\n\n')
    )
  })

  it('uses the custom instructions of a session limit instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: { limits: { 'repeated-agent-step-count': null } },
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { sessionLimitInstructions: { 'agent-step-count': 'Custom step count instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom step count instructions.`
    )
  })

  it('keeps the default instructions of a session limit that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: { limits: { 'repeated-agent-step-count': null } },
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { sessionLimitInstructions: { duration: 'Custom duration instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count']}`
    )
  })

  it('adds nothing for a switched on session limit whose instructions are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: { limits: { 'repeated-agent-step-count': null } },
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { sessionLimitInstructions: { 'agent-step-count': null } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('adds nothing for a switched off session limit that has custom instructions', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { sessionLimitInstructions: { duration: 'Custom duration instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('puts the instructions of every switched on step limit after the instructions of the session limits, in the order of the limits', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: [],
      toolCall: TOOL_CALL_WITHOUT_LIMITS,
      step: {
        limits: {
          'output-token-count': 16_000,
          'input-token-count': 200_000,
          'tool-call-count': 20,
          cost: 1_000_000,
          'token-count': 250_000,
          duration: 600_000
        }
      }
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count'],
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS.duration,
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['token-count'],
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS.cost,
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['tool-call-count'],
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['input-token-count'],
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['output-token-count']
      ].join('\n\n')
    )
  })

  it('uses the custom instructions of a step limit instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS,
        step: { limits: { 'output-token-count': 16_000 } }
      },
      { stepLimitInstructions: { 'output-token-count': 'Custom output size instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom output size instructions.`
    )
  })

  it('keeps the default instructions of a step limit that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS,
        step: { limits: { 'output-token-count': 16_000 } }
      },
      { stepLimitInstructions: { duration: 'Custom duration instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['output-token-count']}`
    )
  })

  it('adds nothing for a switched on step limit whose instructions are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS,
        step: { limits: { 'output-token-count': 16_000 } }
      },
      { stepLimitInstructions: { 'output-token-count': null } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('builds the setting of every tool call limit from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: {
        limits: {
          duration: 300_000,
          'token-count': 500_000,
          cost: 2_000_000,
          'tool-result-token-count': 10_000
        }
      }
    })

    expect(agentPreset.toolCall.limits).toStrictEqual({
      duration: { maximum: 300_000, unit: 'millisecond', stopEffect: 'interrupt' },
      'token-count': { maximum: 500_000, unit: 'token', stopEffect: 'interrupt' },
      cost: { maximum: 2_000_000, unit: 'microdollar', stopEffect: 'interrupt' },
      'tool-result-token-count': {
        maximum: 10_000,
        unit: 'token',
        stopEffect: 'truncate-tool-result'
      }
    })
  })

  it('keeps the default maximum of a tool call limit that the definition does not set', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limits: { duration: 300_000 } }
    })

    expect(agentPreset.toolCall.limits['tool-result-token-count']).toStrictEqual({
      maximum: 20_000,
      unit: 'token',
      stopEffect: 'truncate-tool-result'
    })
  })

  it('switches off a default tool call limit that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limits: { duration: null } }
    })

    expect(agentPreset.toolCall.limits.duration).toBeNull()
  })

  it('uses the stop effect that the definition gives a tool call limit instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limitStopEffects: { 'tool-result-token-count': 'interrupt' } }
    })

    expect(agentPreset.toolCall.limits['tool-result-token-count']).toStrictEqual({
      maximum: 20_000,
      unit: 'token',
      stopEffect: 'interrupt'
    })
  })

  it('puts the instructions of every switched on tool call limit after the instructions of the step limits, in the order of the limits', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: [],
      session: SESSION_WITHOUT_LIMITS,
      step: { limits: { 'output-token-count': 16_000 } },
      toolCall: {
        limits: {
          'tool-result-token-count': 10_000,
          cost: 2_000_000,
          'token-count': 500_000,
          duration: 300_000
        }
      }
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['output-token-count'],
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS.duration,
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS['token-count'],
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS.cost,
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS['tool-result-token-count']
      ].join('\n\n')
    )
  })

  it('puts the instructions of the default tool call limits after the role instructions', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: [],
      session: SESSION_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS.duration,
        DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS['tool-result-token-count']
      ].join('\n\n')
    )
  })

  it('uses the custom instructions of a tool call limit instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: { limits: { 'tool-result-token-count': null } }
      },
      { toolCallLimitInstructions: { duration: 'Custom tool call duration instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom tool call duration instructions.`
    )
  })

  it('keeps the default instructions of a tool call limit that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: { limits: { 'tool-result-token-count': null } }
      },
      { toolCallLimitInstructions: { cost: 'Custom tool call cost instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS.duration}`
    )
  })

  it('adds nothing for a switched on tool call limit whose instructions are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: { limits: { 'tool-result-token-count': null } }
      },
      { toolCallLimitInstructions: { duration: null } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('adds nothing for a switched off tool call limit that has custom instructions', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { toolCallLimitInstructions: { cost: 'Custom tool call cost instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('adds nothing for a switched off step limit that has custom instructions', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { stepLimitInstructions: { duration: 'Custom duration instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('uses the threshold ratio that the definition gives the warning before a stop instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'warn-before-stop': { thresholdRatio: 0.9 } } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdRatio).toBe(0.9)
  })

  it('keeps the default threshold ratio of the warning before a stop when the definition gives none', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { notices: { 'warn-before-stop': {} } }
    })

    expect(agentPreset.session.notices['warn-before-stop']?.thresholdRatio).toBe(0.8)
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

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByLimit.duration).toBe(
      DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS.interrupt
    )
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
      agentPreset.session.notices['warn-before-stop']?.instructionsByLimit['agent-step-count']
    ).toBe('Custom end after step instructions.')
  })

  it('keeps the default instructions of a session stop effect that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionStopEffectInstructions: { interrupt: 'Custom interrupt instructions.' } }
    )

    expect(
      agentPreset.session.notices['warn-before-stop']?.instructionsByLimit['agent-step-count']
    ).toBe(DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'])
  })

  it('gives a switched on session limit no warning instructions when the instructions of its stop effect are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionStopEffectInstructions: { 'end-after-agent-step': null } }
    )

    expect(agentPreset.session.notices['warn-before-stop']?.instructionsByLimit).toStrictEqual({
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
    const agentPreset = buildAgentPreset({ role: 'architect' })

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
      instructions: DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover']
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
      'Custom handover notice instructions.'
    )
  })

  it('keeps the default instructions of a session notice that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { sessionNoticeInstructions: { 'update-checkpoint': 'Custom checkpoint instructions.' } }
    )

    expect(agentPreset.session.notices['write-handover']?.instructions).toBe(
      DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover']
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

  it('builds the whole model from the definition', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      model: {
        name: 'main-model',
        fallbackNames: ['first-fallback-model', 'second-fallback-model'],
        effort: 'high',
        temperature: 0.2
      }
    })

    expect(agentPreset.model).toStrictEqual({
      name: 'main-model',
      fallbackNames: ['first-fallback-model', 'second-fallback-model'],
      effort: 'high',
      temperature: 0.2
    })
  })

  it('fills the model fields that the definition leaves out with their defaults', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { name: 'main-model' } })

    expect(agentPreset.model).toStrictEqual({
      name: 'main-model',
      fallbackNames: [],
      effort: null,
      temperature: null
    })
  })

  it('builds a model without a name when the definition gives only the effort', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { effort: 'low' } })

    expect(agentPreset.model).toStrictEqual({
      name: null,
      fallbackNames: [],
      effort: 'low',
      temperature: null
    })
  })

  it('keeps a model temperature of zero', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { temperature: 0 } })

    expect(agentPreset.model.temperature).toBe(0)
  })
})

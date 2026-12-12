import { describe, expect, it } from 'vitest'

import { buildDocumentKindInstructions } from '../../document/presets/build-document-kind-instructions.js'
import { buildDocumentKindPreset } from '../../document/presets/build-document-kind-preset.js'
import { DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS } from '../../document/presets/written-document-instructions.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS } from '../scopes/session/limits/agent-session-limit-instructions.js'
import { DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS } from '../scopes/session/notices/agent-session-stop-announcement-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-instructions.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS } from '../scopes/tool-call/limits/agent-tool-call-limit-instructions.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'

import { buildAgentPreset } from './build-agent-preset.js'

const SESSION_WITHOUT_LIMITS = {
  limits: { 'agent-step-count': null, 'repeated-agent-step-count': null }
} as const

const STEP_WITHOUT_LIMITS = {
  limits: { 'input-token-count': null }
} as const

const TOOL_CALL_WITHOUT_LIMITS = {
  limits: { duration: null, 'tool-result-token-count': null }
} as const

const CUSTOM_REPORT_FORM = {
  purpose: 'A custom purpose.',
  sections: [{ heading: 'Summary', isRequired: true, instructions: 'The short version.' }]
} as const

describe('buildAgentPreset', () => {
  it('puts the default specialization instructions after the role instructions, separated by an empty line', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      specialization: 'backend',
      tools: [],
      writtenDocumentKinds: [],
      step: STEP_WITHOUT_LIMITS,
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend}`
    )
  })

  it('uses the custom instructions of the role instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { specializationInstructions: { frontend: 'Custom frontend instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.database}`
    )
  })

  it('puts the instructions of the written document kinds after the specialization instructions, in the order of the list', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      specialization: 'backend',
      writtenDocumentKinds: ['report', 'plan'],
      step: STEP_WITHOUT_LIMITS,
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend,
        buildDocumentKindInstructions(buildDocumentKindPreset('report')),
        buildDocumentKindInstructions(buildDocumentKindPreset('plan')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS
      ].join('\n\n')
    )
  })

  it('puts the instructions of the default document kinds of the role after the role instructions', () => {
    const agentPreset = buildAgentPreset({
      role: 'manager',
      step: STEP_WITHOUT_LIMITS,
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.manager,
        buildDocumentKindInstructions(buildDocumentKindPreset('task')),
        buildDocumentKindInstructions(buildDocumentKindPreset('plan')),
        buildDocumentKindInstructions(buildDocumentKindPreset('design')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS
      ].join('\n\n')
    )
  })

  it('describes a written document kind by the form that the options give for the kind', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['report'],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindForms: { report: CUSTOM_REPORT_FORM } }
    )

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        'Document "report". A custom purpose. Sections:\n- "Summary": The short version.',
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS
      ].join('\n\n')
    )
  })

  it('keeps the default form of a written document kind that the options give no form', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['handover'],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindForms: { report: CUSTOM_REPORT_FORM } }
    )

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        buildDocumentKindInstructions(buildDocumentKindPreset('handover')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS
      ].join('\n\n')
    )
  })

  it('adds nothing for a document kind that the agent does not write and the options give a form', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { documentKindForms: { report: CUSTOM_REPORT_FORM } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('puts the instructions of every switched on session limit after the instructions of the documents, in the order of the limits', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: ['report'],
      step: STEP_WITHOUT_LIMITS,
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
        buildDocumentKindInstructions(buildDocumentKindPreset('report')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS,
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
      tools: [],
      writtenDocumentKinds: [],
      step: STEP_WITHOUT_LIMITS,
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

  it('announces the stop of the session after the instructions of the session limits to an agent with the handover notice', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: ['handover'],
      step: STEP_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        buildDocumentKindInstructions(buildDocumentKindPreset('handover')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count'],
        DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS
      ].join('\n\n')
    )
  })

  it('announces the stop of the session to an agent whose definition switches the handover notice on', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      session: { notices: { 'write-handover': {} } }
    })

    expect(agentPreset.instructions).toContain(DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS)
  })

  it('announces no stop of the session to an agent without the handover notice', () => {
    const agentPreset = buildAgentPreset({ role: 'manager' })

    expect(agentPreset.instructions).not.toContain(
      DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS
    )
  })

  it('announces no stop of the session when no session limit is switched on', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', session: SESSION_WITHOUT_LIMITS })

    expect(agentPreset.instructions).not.toContain(
      DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS
    )
  })

  it('uses the custom announcement of the stop of the session instead of the default one', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        tools: [],
        writtenDocumentKinds: [],
        session: { notices: { 'write-handover': {} } },
        step: STEP_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { sessionStopAnnouncementInstructions: 'A custom announcement.' }
    )

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count'],
        'A custom announcement.'
      ].join('\n\n')
    )
  })

  it('adds no announcement of the stop of the session when it is switched off with null', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        tools: [],
        writtenDocumentKinds: [],
        session: { notices: { 'write-handover': {} } },
        step: STEP_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { sessionStopAnnouncementInstructions: null }
    )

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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
      tools: [],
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
        tools: [],
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS,
        step: { limits: { 'input-token-count': null, 'output-token-count': 16_000 } }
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
        tools: [],
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS,
        step: { limits: { 'input-token-count': null, 'output-token-count': 16_000 } }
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
        tools: [],
        writtenDocumentKinds: [],
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS,
        step: { limits: { 'input-token-count': null, 'output-token-count': 16_000 } }
      },
      { stepLimitInstructions: { 'output-token-count': null } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('puts the instructions of every switched on tool call limit after the instructions of the step limits, in the order of the limits', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      tools: [],
      writtenDocumentKinds: [],
      session: SESSION_WITHOUT_LIMITS,
      step: { limits: { 'input-token-count': null, 'output-token-count': 16_000 } },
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
      tools: [],
      writtenDocumentKinds: [],
      step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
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
        tools: [],
        writtenDocumentKinds: [],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { stepLimitInstructions: { duration: 'Custom duration instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('tells an agent that writes documents how to write and finish them, after the instructions of its documents', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      writtenDocumentKinds: ['report'],
      step: STEP_WITHOUT_LIMITS,
      session: SESSION_WITHOUT_LIMITS,
      toolCall: TOOL_CALL_WITHOUT_LIMITS
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        buildDocumentKindInstructions(buildDocumentKindPreset('report')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS
      ].join('\n\n')
    )
  })

  it('uses the custom instructions about writing documents instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['report'],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { writtenDocumentInstructions: 'Write your documents with care.' }
    )

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        buildDocumentKindInstructions(buildDocumentKindPreset('report')),
        'Write your documents with care.'
      ].join('\n\n')
    )
  })

  it('adds no instructions about writing documents when they are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        writtenDocumentKinds: ['report'],
        step: STEP_WITHOUT_LIMITS,
        session: SESSION_WITHOUT_LIMITS,
        toolCall: TOOL_CALL_WITHOUT_LIMITS
      },
      { writtenDocumentInstructions: null }
    )

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        buildDocumentKindInstructions(buildDocumentKindPreset('report'))
      ].join('\n\n')
    )
  })
})

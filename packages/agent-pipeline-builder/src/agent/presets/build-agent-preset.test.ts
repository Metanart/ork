import { describe, expect, it } from 'vitest'

import { buildDocumentKindInstructions } from '../../document/presets/build-document-kind-instructions.js'
import { buildDocumentKindPreset } from '../../document/presets/build-document-kind-preset.js'
import { DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS } from '../../document/presets/written-document-instructions.js'
import { DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS } from '../capabilities/agent-capability-instructions.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SESSION_COMPACTION_INSTRUCTIONS } from '../scopes/session/compaction/agent-session-compaction-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS } from '../scopes/session/limits/agent-session-limit-instructions.js'
import { DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS } from '../scopes/session/notices/agent-session-notice-instructions.js'
import { DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS } from '../scopes/session/notices/agent-session-stop-announcement-instructions.js'
import { DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS } from '../scopes/session/stops/agent-session-stop-effect-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-instructions.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS } from '../scopes/step/limits/agent-step-limit-warning-before-compaction-instructions.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS } from '../scopes/tool-call/limits/agent-tool-call-limit-instructions.js'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('builds the whole preset of a role from its defaults', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    expect(agentPreset).toStrictEqual({
      role: 'reviewer',
      specialization: null,
      model: { name: null, tier: 'strong', fallbackNames: [], effort: 'high', temperature: null },
      tools: [
        expect.objectContaining({ name: 'finish-document' }),
        expect.objectContaining({ name: 'submit-verdict' })
      ],
      capabilities: ['read-files', 'run-commands'],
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
            thresholdBySessionLimit: {
              duration: null,
              'token-count': null,
              cost: null,
              'agent-step-count': 80,
              'tool-call-count': null,
              'repeated-agent-step-count': 2,
              'subagent-depth': null
            },
            instructionsBySessionLimit: {
              duration: null,
              'token-count': null,
              cost: null,
              'agent-step-count':
                DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'] +
                ' Your documents: "findings", "handover".',
              'tool-call-count': null,
              'repeated-agent-step-count':
                DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS['end-after-agent-step'] +
                ' Your documents: "findings", "handover".',
              'subagent-depth': null
            },
            instructionsByStepLimit: {
              'input-token-count':
                DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS[
                  'input-token-count'
                ]
            },
            thresholdByStepLimit: { 'input-token-count': 86_400 }
          },
          'update-checkpoint': null,
          'write-handover': {
            trigger: 'stop',
            reservedAgentStepCount: 3,
            instructions:
              DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS['write-handover'] +
              ' Your documents: "findings", "handover".'
          }
        },
        compaction: {
          threshold: 108_000,
          instructions: DEFAULT_AGENT_SESSION_COMPACTION_INSTRUCTIONS
        }
      },
      step: {
        limits: {
          duration: null,
          'token-count': null,
          cost: null,
          'tool-call-count': null,
          'input-token-count': { maximum: 120_000, unit: 'token', stopEffect: 'interrupt' },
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
      workFolderInstructions:
        DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['read-files'] +
        ' ' +
        DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['run-commands'],
      instructions: [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.reviewer,
        buildDocumentKindInstructions(buildDocumentKindPreset('findings')),
        buildDocumentKindInstructions(buildDocumentKindPreset('handover')),
        DEFAULT_WRITTEN_DOCUMENT_INSTRUCTIONS,
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['agent-step-count'],
        DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS['repeated-agent-step-count'],
        DEFAULT_AGENT_SESSION_STOP_ANNOUNCEMENT_INSTRUCTIONS,
        DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS['input-token-count'],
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

  it('keeps the specialization of the definition in the preset', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', specialization: 'backend' })

    expect(agentPreset.specialization).toBe('backend')
  })

  it.each([
    { role: 'developer', expectedTools: ['finish-document'] },
    { role: 'architect', expectedTools: ['finish-document'] },
    { role: 'manager', expectedTools: ['finish-document'] },
    { role: 'reviewer', expectedTools: ['finish-document', 'submit-verdict'] }
  ] as const)('gives the $role its default tools', ({ role, expectedTools }) => {
    const agentPreset = buildAgentPreset({ role })

    expect(agentPreset.tools.map((toolPreset) => toolPreset.name)).toStrictEqual(expectedTools)
  })

  it('uses the tools of the definition instead of the default tools of the role', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer', tools: ['submit-verdict'] })

    expect(agentPreset.tools.map((toolPreset) => toolPreset.name)).toStrictEqual(['submit-verdict'])
  })

  it('builds a preset without tools when the definition gives an empty list of tools', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', tools: [] })

    expect(agentPreset.tools).toStrictEqual([])
  })

  it.each([
    { role: 'developer', expectedCapabilities: ['read-files', 'write-files', 'run-commands'] },
    { role: 'reviewer', expectedCapabilities: ['read-files', 'run-commands'] },
    { role: 'architect', expectedCapabilities: ['read-files'] },
    { role: 'manager', expectedCapabilities: ['read-files'] }
  ] as const)(
    'gives the $role its default capabilities in the working directory',
    ({ role, expectedCapabilities }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(agentPreset.capabilities).toStrictEqual(expectedCapabilities)
    }
  )

  it('uses the capabilities of the definition instead of the default ones of the role', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', capabilities: ['run-commands'] })

    expect(agentPreset.capabilities).toStrictEqual(['run-commands'])
  })

  it('builds a preset without capabilities when the definition gives an empty list of them', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', capabilities: [] })

    expect(agentPreset.capabilities).toStrictEqual([])
  })

  it.each([
    { role: 'developer', expectedWrittenDocumentKinds: ['report', 'handover'] },
    { role: 'reviewer', expectedWrittenDocumentKinds: ['findings', 'handover'] },
    { role: 'architect', expectedWrittenDocumentKinds: ['design', 'findings', 'handover'] },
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
    const agentPreset = buildAgentPreset({
      role: 'developer',
      tools: [],
      writtenDocumentKinds: []
    })

    expect(agentPreset.writtenDocumentKinds).toStrictEqual([])
  })

  it('tells an agent that reads the files of the work folder and does not write them that it cannot change them', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', capabilities: ['read-files'] })

    expect(agentPreset.workFolderInstructions).toBe(
      DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['read-files']
    )
  })

  it('tells an agent that writes the files of the work folder that it can change them, and not that it cannot', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      capabilities: ['read-files', 'write-files']
    })

    expect(agentPreset.workFolderInstructions).toBe(
      DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['write-files']
    )
  })

  it('tells an agent what it can do with commands after what it can do with the files', () => {
    const agentPreset = buildAgentPreset({
      role: 'reviewer',
      capabilities: ['run-commands', 'read-files']
    })

    expect(agentPreset.workFolderInstructions).toBe(
      DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['read-files'] +
        ' ' +
        DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['run-commands']
    )
  })

  it('gives no instructions about the work folder to an agent without capabilities', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', capabilities: [] })

    expect(agentPreset.workFolderInstructions).toBeNull()
  })

  it('uses the custom instructions of a capability instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'reviewer', capabilities: ['read-files', 'run-commands'] },
      { capabilityInstructions: { 'run-commands': 'Run only the tests.' } }
    )

    expect(agentPreset.workFolderInstructions).toBe(
      DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS['read-files'] + ' Run only the tests.'
    )
  })
})

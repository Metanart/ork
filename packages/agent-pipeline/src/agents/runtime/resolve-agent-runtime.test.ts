import { describe, expect, it } from 'vitest'

import type { TAgentPreset } from '../types/agent-preset.types.js'
import type { TAgentLimitRule } from '../types/parts/agent-limit-rule.types.js'
import type { TAgentOngoingRule } from '../types/parts/agent-ongoing-rule.types.js'

import { AgentPresetError } from './agent-preset-error.js'
import { resolveAgentRuntime } from './resolve-agent-runtime.js'

const PRESET: TAgentPreset = {
  id: 'developer-agent',
  name: 'Developer',
  description: 'Writes code.',
  profile: { role: 'developer' },
  modelPath: 'anthropic/claude-opus-5-5',
  workAccess: 'read-write',
  scopes: {}
}

const STEP_COUNT_RULE: TAgentLimitRule<'session'> = {
  limit: 'nested-scope-count',
  maximum: 30,
  mode: 'stop',
  effect: 'end-after-current',
  handlers: {}
}

const WARNED_STEP_COUNT_RULE: TAgentLimitRule<'session'> = {
  ...STEP_COUNT_RULE,
  warningThreshold: 24,
  handlers: { execution: ['warn-before-stop'] }
}

function withSessionRules(...limitRules: readonly TAgentLimitRule<'session'>[]): TAgentPreset {
  return { ...PRESET, scopes: { session: { limitRules } } }
}

function catchPresetError(preset: TAgentPreset): AgentPresetError {
  try {
    resolveAgentRuntime(preset)
  } catch (error) {
    if (error instanceof AgentPresetError) {
      return error
    }
    throw error
  }
  throw new Error('The preset was resolved without an error')
}

describe('resolveAgentRuntime', () => {
  it('ends the session after the step that reaches the step count limit', () => {
    const runtime = resolveAgentRuntime(withSessionRules(STEP_COUNT_RULE))

    expect(runtime.maxStepCount).toBe(30)
  })

  it('ends the session after the step that reaches the token count limit', () => {
    const runtime = resolveAgentRuntime(
      withSessionRules({ ...STEP_COUNT_RULE, limit: 'token-count', maximum: 600_000 })
    )

    expect(runtime.maxTokenCount).toBe(600_000)
  })

  it('interrupts the session that reaches the duration limit', () => {
    const runtime = resolveAgentRuntime(
      withSessionRules({
        ...STEP_COUNT_RULE,
        limit: 'duration',
        maximum: 1_800_000,
        effect: 'interrupt-current'
      })
    )

    expect(runtime.maxDurationMilliseconds).toBe(1_800_000)
  })

  it('truncates the output of a step at the output token count limit', () => {
    const runtime = resolveAgentRuntime({
      ...PRESET,
      scopes: {
        step: {
          limitRules: [
            {
              limit: 'output-token-count',
              maximum: 32_000,
              mode: 'stop',
              effect: 'truncate-current',
              handlers: {}
            }
          ]
        }
      }
    })

    expect(runtime.maxOutputTokenCount).toBe(32_000)
  })

  it('warns before the stop at the warning thresholds of the rules', () => {
    const runtime = resolveAgentRuntime(
      withSessionRules(
        WARNED_STEP_COUNT_RULE,
        {
          ...WARNED_STEP_COUNT_RULE,
          limit: 'token-count',
          maximum: 600_000,
          warningThreshold: 450_000
        },
        {
          ...WARNED_STEP_COUNT_RULE,
          limit: 'duration',
          maximum: 1_800_000,
          warningThreshold: 1_440_000,
          effect: 'interrupt-current'
        }
      )
    )

    expect(runtime.sessionLimitRules).toEqual([
      {
        measure: 'stepNumber',
        maximum: 30,
        warning: { threshold: 24 },
        mode: 'stop',
        effect: 'end-after-current',
        afterStop: []
      },
      {
        measure: 'tokenCount',
        maximum: 600_000,
        warning: { threshold: 450_000 },
        mode: 'stop',
        effect: 'end-after-current',
        afterStop: []
      },
      {
        measure: 'elapsedMilliseconds',
        maximum: 1_800_000,
        warning: { threshold: 1_440_000 },
        mode: 'stop',
        effect: 'interrupt-current',
        afterStop: []
      }
    ])
  })

  it('gives no warning to a rule that does not warn before the stop', () => {
    const runtime = resolveAgentRuntime(withSessionRules(STEP_COUNT_RULE))

    expect(runtime.sessionLimitRules).toEqual([
      {
        measure: 'stepNumber',
        maximum: 30,
        mode: 'stop',
        effect: 'end-after-current',
        afterStop: []
      }
    ])
  })

  it('carries the text that replaces the composed warning', () => {
    const runtime = resolveAgentRuntime(
      withSessionRules({
        ...WARNED_STEP_COUNT_RULE,
        handlers: {
          execution: [{ handler: 'warn-before-stop', text: 'Commit the migration first.' }]
        }
      })
    )

    expect(runtime.sessionLimitRules[0]?.warning).toEqual({
      threshold: 24,
      text: 'Commit the migration first.'
    })
  })

  it('keeps a limit of a step out of the session limit rules', () => {
    const runtime = resolveAgentRuntime({
      ...PRESET,
      scopes: {
        step: {
          limitRules: [
            {
              limit: 'output-token-count',
              maximum: 32_000,
              mode: 'stop',
              effect: 'truncate-current',
              handlers: {}
            }
          ]
        }
      }
    })

    expect(runtime.sessionLimitRules).toEqual([])
  })

  it('asks the model for the effort of the session', () => {
    const runtime = resolveAgentRuntime({
      ...PRESET,
      scopes: { session: { settings: { effort: 'xhigh' } } }
    })

    expect(runtime.anthropicOptions).toEqual({ effort: 'xhigh' })
  })

  it.each([
    [5, '5m'],
    [60, '1h']
  ] as const)(
    'caches the prompt for %i minutes after its last use',
    (promptCacheLifetimeMinutes, ttl) => {
      const runtime = resolveAgentRuntime({
        ...PRESET,
        scopes: { session: { settings: { promptCacheLifetimeMinutes } } }
      })

      expect(runtime.anthropicOptions).toEqual({ cacheControl: { type: 'ephemeral', ttl } })
    }
  )

  it('rejects a selection of workspace tools', () => {
    const error = catchPresetError({
      ...PRESET,
      toolNames: ['finish-document', 'mastra_workspace_read_file']
    })

    expect(error.code).toBe('UNSUPPORTED_TOOL_NAMES')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      toolNames: ['mastra_workspace_read_file']
    })
  })

  it('gives the agent the pipeline tools the preset selects', () => {
    const runtime = resolveAgentRuntime({ ...PRESET, toolNames: ['finish-document'] })

    expect(runtime.pipelineToolNames).toEqual(['finish-document'])
  })

  it('rejects a pipeline tool that requires a document the role does not write', () => {
    const error = catchPresetError({ ...PRESET, toolNames: ['finish-document', 'submit-verdict'] })

    expect(error.code).toBe('PIPELINE_TOOL_DOCUMENT_NOT_WRITTEN')
    expect(error.details).toEqual({ presetId: 'developer-agent', toolNames: ['submit-verdict'] })
  })

  it('rejects a pipeline tool that requires a document the preset narrows away', () => {
    const error = catchPresetError({
      ...PRESET,
      profile: { role: 'reviewer', documents: { writes: [] } },
      toolNames: ['submit-verdict']
    })

    expect(error.code).toBe('PIPELINE_TOOL_DOCUMENT_NOT_WRITTEN')
    expect(error.details).toEqual({ presetId: 'developer-agent', toolNames: ['submit-verdict'] })
  })

  it('gives the agent a pipeline tool whose document the role writes', () => {
    const runtime = resolveAgentRuntime({
      ...PRESET,
      profile: { role: 'reviewer' },
      toolNames: ['finish-document', 'submit-verdict']
    })

    expect(runtime.pipelineToolNames).toEqual(['finish-document', 'submit-verdict'])
  })

  it('gives the agent no pipeline tools when the preset selects none', () => {
    const runtime = resolveAgentRuntime(PRESET)

    expect(runtime.pipelineToolNames).toEqual([])
  })

  it('rejects a session setting that the runtime does not apply', () => {
    const error = catchPresetError({
      ...PRESET,
      scopes: { session: { settings: { thinkingDisplay: 'summarized' } } }
    })

    expect(error.code).toBe('UNSUPPORTED_SETTING')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      settingName: 'thinkingDisplay'
    })
  })

  it('rejects a step setting', () => {
    const error = catchPresetError({
      ...PRESET,
      scopes: { step: { settings: { effort: 'low' } } }
    })

    expect(error.code).toBe('UNSUPPORTED_SETTING')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'step',
      settingName: 'effort'
    })
  })

  it('rejects a rule for an external stop', () => {
    const error = catchPresetError({
      ...PRESET,
      scopes: {
        session: {
          externalStopRules: {
            user: { mode: 'stop', effect: 'interrupt-current', handlers: {} }
          }
        }
      }
    })

    expect(error.code).toBe('UNSUPPORTED_EXTERNAL_STOP_RULE')
    expect(error.details).toEqual({ presetId: 'developer-agent', scope: 'session' })
  })

  it('rejects a limit that the runtime does not measure', () => {
    const error = catchPresetError(
      withSessionRules({ ...STEP_COUNT_RULE, limit: 'cost', maximum: 1_000_000 })
    )

    expect(error.code).toBe('UNSUPPORTED_LIMIT_RULE')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'cost'
    })
  })

  it('rejects an effect that the runtime does not apply to the limit', () => {
    const error = catchPresetError(
      withSessionRules({ ...STEP_COUNT_RULE, limit: 'duration', maximum: 60_000 })
    )

    expect(error.code).toBe('UNSUPPORTED_LIMIT_RULE')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'duration'
    })
  })

  it('rejects a pause', () => {
    const error = catchPresetError(
      withSessionRules({
        limit: 'nested-scope-count',
        maximum: 30,
        mode: 'pause',
        effect: 'end-after-current',
        handlers: {}
      })
    )

    expect(error.code).toBe('UNSUPPORTED_LIMIT_RULE')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count'
    })
  })

  it('rejects two rules for one limit of a scope', () => {
    const error = catchPresetError(withSessionRules(STEP_COUNT_RULE, STEP_COUNT_RULE))

    expect(error.code).toBe('DUPLICATE_LIMIT_RULE')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count'
    })
  })

  it.each([
    {
      handlers: { execution: ['let-running-action-finish'] },
      handler: 'let-running-action-finish'
    },
    { handlers: { completion: ['write-handover'] }, handler: 'write-handover' },
    { handlers: { closing: ['record-stop'] }, handler: 'record-stop' }
  ] as const)(
    'rejects the stop handler $handler that the runtime does not run',
    ({ handlers, handler }) => {
      const error = catchPresetError(withSessionRules({ ...STEP_COUNT_RULE, handlers }))

      expect(error.code).toBe('UNSUPPORTED_STOP_HANDLER')
      expect(error.details).toEqual({
        presetId: 'developer-agent',
        scope: 'session',
        limit: 'nested-scope-count',
        handler
      })
    }
  )

  it('rejects a stop handler that requires a document the role does not write', () => {
    const error = catchPresetError({
      ...withSessionRules({
        ...STEP_COUNT_RULE,
        handlers: { afterStop: ['start-next-from-handover'] }
      }),
      profile: { role: 'reviewer' }
    })

    expect(error.code).toBe('STOP_HANDLER_DOCUMENT_NOT_WRITTEN')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count',
      handler: 'start-next-from-handover'
    })
  })

  it('rejects a stop handler that requires a document the preset narrows away', () => {
    const error = catchPresetError({
      ...withSessionRules({
        ...STEP_COUNT_RULE,
        handlers: { afterStop: ['start-next-from-handover'] }
      }),
      profile: { role: 'developer', documents: { writes: ['report'] } }
    })

    expect(error.code).toBe('STOP_HANDLER_DOCUMENT_NOT_WRITTEN')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count',
      handler: 'start-next-from-handover'
    })
  })

  it('carries a handler after the stop whose document the role writes', () => {
    const runtime = resolveAgentRuntime(
      withSessionRules({
        ...STEP_COUNT_RULE,
        handlers: { afterStop: ['start-next-from-handover'] }
      })
    )

    expect(runtime.sessionLimitRules[0]?.afterStop).toEqual(['start-next-from-handover'])
  })

  it('carries a handler after the stop when the role writes one of the documents it requires', () => {
    const runtime = resolveAgentRuntime({
      ...withSessionRules({ ...STEP_COUNT_RULE, handlers: { afterStop: ['escalate'] } }),
      profile: { role: 'reviewer' }
    })

    expect(runtime.sessionLimitRules[0]?.afterStop).toEqual(['escalate'])
  })

  it('rejects a handler after the stop of a step', () => {
    const error = catchPresetError({
      ...PRESET,
      scopes: {
        step: {
          limitRules: [
            {
              limit: 'output-token-count',
              maximum: 32_000,
              mode: 'stop',
              effect: 'truncate-current',
              handlers: { afterStop: ['retry'] }
            }
          ]
        }
      }
    })

    expect(error.code).toBe('UNSUPPORTED_STOP_HANDLER')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'step',
      limit: 'output-token-count',
      handler: 'retry'
    })
  })

  it('rejects a warning before the stop of a step', () => {
    const error = catchPresetError({
      ...PRESET,
      scopes: {
        step: {
          limitRules: [
            {
              limit: 'output-token-count',
              maximum: 32_000,
              warningThreshold: 30_000,
              mode: 'stop',
              effect: 'truncate-current',
              handlers: { execution: ['warn-before-stop'] }
            }
          ]
        }
      }
    })

    expect(error.code).toBe('UNSUPPORTED_STOP_HANDLER')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'step',
      limit: 'output-token-count',
      handler: 'warn-before-stop'
    })
  })

  it('rejects a warning before the stop without a warning threshold', () => {
    const error = catchPresetError(
      withSessionRules({ ...STEP_COUNT_RULE, handlers: { execution: ['warn-before-stop'] } })
    )

    expect(error.code).toBe('WARNING_THRESHOLD_MISSING')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count'
    })
  })

  it('rejects a warning threshold without a warning before the stop', () => {
    const error = catchPresetError(withSessionRules({ ...STEP_COUNT_RULE, warningThreshold: 24 }))

    expect(error.code).toBe('WARNING_HANDLER_MISSING')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count'
    })
  })

  it('rejects a warning threshold at the maximum of the limit', () => {
    const error = catchPresetError(
      withSessionRules({ ...WARNED_STEP_COUNT_RULE, warningThreshold: 30 })
    )

    expect(error.code).toBe('WARNING_THRESHOLD_NOT_BELOW_MAXIMUM')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count'
    })
  })
})

describe('ongoing rules', () => {
  const CHECKPOINT_RULE: TAgentOngoingRule<'session'> = {
    handler: 'update-checkpoint',
    every: { limit: 'nested-scope-count', amount: 8 }
  }

  function withSessionOngoingRules(
    ...ongoingRules: readonly TAgentOngoingRule<'session'>[]
  ): TAgentPreset {
    return { ...PRESET, scopes: { session: { ongoingRules } } }
  }

  it('updates the checkpoint every given number of steps of the session', () => {
    const runtime = resolveAgentRuntime(withSessionOngoingRules(CHECKPOINT_RULE))

    expect(runtime.sessionOngoingRules).toEqual([{ handler: 'update-checkpoint', stepInterval: 8 }])
  })

  it('runs no ongoing handlers when the preset sets no ongoing rules', () => {
    const runtime = resolveAgentRuntime(PRESET)

    expect(runtime.sessionOngoingRules).toEqual([])
  })

  it('rejects a checkpoint update for a role that does not write the handover', () => {
    const error = catchPresetError({
      ...withSessionOngoingRules(CHECKPOINT_RULE),
      profile: { role: 'reviewer' }
    })

    expect(error.code).toBe('ONGOING_HANDLER_DOCUMENT_NOT_WRITTEN')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count',
      handler: 'update-checkpoint'
    })
  })

  it('rejects a checkpoint update when the preset narrows the handover away', () => {
    const error = catchPresetError({
      ...withSessionOngoingRules(CHECKPOINT_RULE),
      profile: { role: 'developer', documents: { writes: ['report'] } }
    })

    expect(error.code).toBe('ONGOING_HANDLER_DOCUMENT_NOT_WRITTEN')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      limit: 'nested-scope-count',
      handler: 'update-checkpoint'
    })
  })

  it.each([
    { limit: 'token-count', amount: 100_000 },
    { limit: 'nested-scope-count', amount: 0 },
    { limit: 'nested-scope-count', amount: -8 },
    { limit: 'nested-scope-count', amount: 2.5 }
  ] as const)(
    'rejects a checkpoint update every $amount of the $limit limit of the session',
    (every) => {
      const error = catchPresetError(withSessionOngoingRules({ ...CHECKPOINT_RULE, every }))

      expect(error.code).toBe('UNSUPPORTED_ONGOING_RULE')
      expect(error.details).toEqual({
        presetId: 'developer-agent',
        scope: 'session',
        limit: every.limit,
        handler: 'update-checkpoint'
      })
    }
  )

  it('rejects a checkpoint update in a step', () => {
    const error = catchPresetError({
      ...PRESET,
      scopes: {
        step: {
          ongoingRules: [
            { handler: 'update-checkpoint', every: { limit: 'nested-scope-count', amount: 2 } }
          ]
        }
      }
    })

    expect(error.code).toBe('UNSUPPORTED_ONGOING_RULE')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'step',
      limit: 'nested-scope-count',
      handler: 'update-checkpoint'
    })
  })

  it('rejects two rules for one ongoing handler of a scope', () => {
    const error = catchPresetError(
      withSessionOngoingRules(CHECKPOINT_RULE, {
        ...CHECKPOINT_RULE,
        every: { limit: 'nested-scope-count', amount: 4 }
      })
    )

    expect(error.code).toBe('DUPLICATE_ONGOING_RULE')
    expect(error.details).toEqual({
      presetId: 'developer-agent',
      scope: 'session',
      handler: 'update-checkpoint'
    })
  })
})

import { describe, expect, it } from 'vitest'

import { mergeAgentPresetDefinitions } from './merge-agent-preset-definitions.js'

describe('mergeAgentPresetDefinitions', () => {
  it('keeps the model name of the role when the author gives none', () => {
    const definition = mergeAgentPresetDefinitions(
      { role: 'developer', model: { name: 'role-model', effort: 'medium' } },
      { role: 'developer', model: { effort: 'high' } }
    )

    expect(definition.model).toStrictEqual({ name: 'role-model', effort: 'high' })
  })

  it('uses the model name of the author instead of the model name of the role', () => {
    const definition = mergeAgentPresetDefinitions(
      { role: 'developer', model: { name: 'role-model' } },
      { role: 'developer', model: { name: 'author-model' } }
    )

    expect(definition.model).toStrictEqual({ name: 'author-model' })
  })

  it('replaces the fallback model names of the role with the ones of the author as a whole', () => {
    const definition = mergeAgentPresetDefinitions(
      { role: 'developer', model: { fallbackNames: ['first-role-model', 'second-role-model'] } },
      { role: 'developer', model: { fallbackNames: ['author-model'] } }
    )

    expect(definition.model).toStrictEqual({ fallbackNames: ['author-model'] })
  })

  it('merges the session limits of the role and of the author by limit', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        session: { limits: { 'token-count': 5_000_000, 'agent-step-count': 50, cost: 1_000_000 } }
      },
      { role: 'developer', session: { limits: { 'agent-step-count': 150, cost: null } } }
    )

    expect(definition.session?.limits).toStrictEqual({
      'token-count': 5_000_000,
      'agent-step-count': 150,
      cost: null
    })
  })

  it('merges the stop effects of the session limits of the role and of the author by limit', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        session: { limitStopEffects: { duration: 'interrupt', cost: 'interrupt' } }
      },
      { role: 'developer', session: { limitStopEffects: { cost: 'end-after-agent-step' } } }
    )

    expect(definition.session?.limitStopEffects).toStrictEqual({
      duration: 'interrupt',
      cost: 'end-after-agent-step'
    })
  })

  it('keeps the session notices of the role when the author gives only session limits', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        session: { notices: { 'warn-before-stop': { thresholdRatio: 0.9 } } }
      },
      { role: 'developer', session: { limits: { 'agent-step-count': 150 } } }
    )

    expect(definition.session?.notices).toStrictEqual({
      'warn-before-stop': { thresholdRatio: 0.9 }
    })
  })

  it('merges the step limits of the role and of the author by limit', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        step: { limits: { 'input-token-count': 160_000, 'output-token-count': 16_000 } }
      },
      { role: 'developer', step: { limits: { duration: 300_000, 'output-token-count': null } } }
    )

    expect(definition.step?.limits).toStrictEqual({
      'input-token-count': 160_000,
      'output-token-count': null,
      duration: 300_000
    })
  })

  it('merges the stop effects of the step limits of the role and of the author by limit', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        step: { limitStopEffects: { duration: 'interrupt', cost: 'interrupt' } }
      },
      { role: 'developer', step: { limitStopEffects: { cost: 'end-after-tool-call' } } }
    )

    expect(definition.step?.limitStopEffects).toStrictEqual({
      duration: 'interrupt',
      cost: 'end-after-tool-call'
    })
  })

  it('merges the tool call limits of the role and of the author by limit', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        toolCall: { limits: { duration: 1_200_000, 'tool-result-token-count': 10_000 } }
      },
      { role: 'developer', toolCall: { limits: { cost: 100_000, duration: null } } }
    )

    expect(definition.toolCall?.limits).toStrictEqual({
      duration: null,
      'tool-result-token-count': 10_000,
      cost: 100_000
    })
  })

  it('merges the stop effects of the tool call limits of the role and of the author by limit', () => {
    const definition = mergeAgentPresetDefinitions(
      {
        role: 'developer',
        toolCall: { limitStopEffects: { duration: 'interrupt', cost: 'interrupt' } }
      },
      {
        role: 'developer',
        toolCall: { limitStopEffects: { 'tool-result-token-count': 'truncate-tool-result' } }
      }
    )

    expect(definition.toolCall?.limitStopEffects).toStrictEqual({
      duration: 'interrupt',
      cost: 'interrupt',
      'tool-result-token-count': 'truncate-tool-result'
    })
  })
})

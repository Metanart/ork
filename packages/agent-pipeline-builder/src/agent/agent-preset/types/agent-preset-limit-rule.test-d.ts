import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentPresetLimitRuleDefinition } from './agent-preset-limit-rule.types.js'

describe('TAgentPresetLimitRuleDefinition', () => {
  it('accepts a limit, an effect and a mode that the scope allows', () => {
    expectTypeOf<{
      readonly scope: 'step'
      readonly limit: 'output-token-count'
      readonly value: number
      readonly effect: 'truncate-current'
      readonly mode: 'stop'
    }>().toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects a limit that the scope does not allow', () => {
    expectTypeOf<{
      readonly scope: 'tool'
      readonly limit: 'cost'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects an effect that the scope does not allow', () => {
    expectTypeOf<{
      readonly scope: 'session'
      readonly limit: 'duration'
      readonly value: number
      readonly effect: 'truncate-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects a mode that the scope does not allow', () => {
    expectTypeOf<{
      readonly scope: 'tool'
      readonly limit: 'duration'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'pause'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('accepts a pause where the running scope is left to finish', () => {
    expectTypeOf<{
      readonly scope: 'session'
      readonly limit: 'token-count'
      readonly value: number
      readonly effect: 'end-after-current'
      readonly mode: 'pause'
    }>().toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects an effect that the limit does not allow', () => {
    expectTypeOf<{
      readonly scope: 'session'
      readonly limit: 'nested-scope-count'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects a mode that the effect does not allow', () => {
    expectTypeOf<{
      readonly scope: 'session'
      readonly limit: 'duration'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'pause'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects a rule on the retry count', () => {
    expectTypeOf<{
      readonly scope: 'tool'
      readonly limit: 'retry-count'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects a combination that is listed as an exception', () => {
    expectTypeOf<{
      readonly scope: 'step'
      readonly limit: 'token-count'
      readonly value: number
      readonly effect: 'end-after-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
    expectTypeOf<{
      readonly scope: 'session'
      readonly limit: 'input-token-count'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })

  it('rejects a rule on a task', () => {
    expectTypeOf<{
      readonly scope: 'task'
      readonly limit: 'duration'
      readonly value: number
      readonly effect: 'interrupt-current'
      readonly mode: 'stop'
    }>().not.toExtend<TAgentPresetLimitRuleDefinition>()
  })
})

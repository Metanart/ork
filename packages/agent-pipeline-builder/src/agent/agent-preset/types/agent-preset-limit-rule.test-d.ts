import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentPresetLimitRuleDefinition } from './agent-preset-limit-rule.types.js'

describe('TAgentPresetLimitRuleDefinition', () => {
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

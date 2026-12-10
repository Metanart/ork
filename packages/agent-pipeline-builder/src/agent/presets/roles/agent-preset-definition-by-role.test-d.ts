import { assertType, describe, it } from 'vitest'

import type { TAgentPresetDefinitionByRole } from '../agent-presets.types.js'

describe('TAgentPresetDefinitionByRole', () => {
  it('rejects the definition of another role under the key of a role', () => {
    assertType<TAgentPresetDefinitionByRole>({
      // @ts-expect-error
      developer: { role: 'reviewer' },
      reviewer: { role: 'reviewer' },
      architect: { role: 'architect' },
      manager: { role: 'manager' }
    })
  })

  it('accepts model names in the definition of a role', () => {
    assertType<TAgentPresetDefinitionByRole>({
      developer: {
        role: 'developer',
        model: { name: 'main-model', fallbackNames: ['fallback-model'] }
      },
      reviewer: { role: 'reviewer' },
      architect: { role: 'architect' },
      manager: { role: 'manager' }
    })
  })
})

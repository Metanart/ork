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
})

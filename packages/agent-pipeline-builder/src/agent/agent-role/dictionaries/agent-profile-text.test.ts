import { describe, expect, it } from 'vitest'

import { AGENT_PROFILE_TEXTS } from './agent-profile-text.js'

describe('AGENT_PROFILE_TEXTS', () => {
  it('names the role with its description', () => {
    expect(
      AGENT_PROFILE_TEXTS.role({ role: 'developer', description: 'Writes and changes code.' })
    ).toBe('Role: developer. Writes and changes code.')
  })

  it('names the specialization with its description', () => {
    expect(
      AGENT_PROFILE_TEXTS.specialization({
        specialization: 'database',
        description: 'The data.'
      })
    ).toBe('Specialization: database. The data.')
  })
})

import { describe, expect, it } from 'vitest'

import { AGENT_UPDATE_CHECKPOINT_TEXTS } from './agent-update-checkpoint-text.js'

describe('AGENT_UPDATE_CHECKPOINT_TEXTS', () => {
  it('reminds to update the handover at its path', () => {
    expect(AGENT_UPDATE_CHECKPOINT_TEXTS.reminder({ handoverPath: '/work/handover.md' })).toMatch(
      /^Update your handover at \/work\/handover\.md now: /
    )
  })
})

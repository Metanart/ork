import { describe, it } from 'vitest'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('rejects the reference as a document kind that the agent writes', () => {
    // @ts-expect-error
    buildAgentPreset({ role: 'developer', writtenDocumentKinds: ['reference'] })
  })
})

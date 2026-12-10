import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'

import type { agentPipelineBuilderConfigSchema } from './agent-pipeline-builder-config.schemas.js'
import type { TAgentPipelineBuilderConfig } from './agent-pipeline-builder-config.types.js'

describe('agentPipelineBuilderConfigSchema', () => {
  it('accepts every config that the type of the config allows', () => {
    expectTypeOf<TAgentPipelineBuilderConfig>().toExtend<
      z.input<typeof agentPipelineBuilderConfigSchema>
    >()
  })

  it('accepts no config that the type of the config rejects', () => {
    expectTypeOf<
      z.output<typeof agentPipelineBuilderConfigSchema>
    >().toExtend<TAgentPipelineBuilderConfig>()
  })
})

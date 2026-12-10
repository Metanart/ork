import { defineAgentPipelineBuilderConfig } from '@metanart/agent-pipeline-builder'

export default defineAgentPipelineBuilderConfig({
  agentPresets: {
    developer: { role: 'developer' }
  },
  buildOptions: {
    modelNameByTier: {
      balanced: 'anthropic/claude-sonnet-5-5'
    }
  }
})

import { defineAgentPipelineBuilderConfig } from '@metanart/agent-pipeline-builder'

export default defineAgentPipelineBuilderConfig({
  agentPresets: {
    developer: { role: 'developer' },
    reviewer: { role: 'reviewer' }
  },
  buildOptions: {
    modelNameByTier: {
      balanced: 'anthropic/claude-sonnet-5-5',
      strong: 'anthropic/claude-opus-5-5'
    }
  }
})

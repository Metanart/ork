import {
  defineAgentPipelineBuilderConfig,
  type TPipelineCyclePresetDefinition
} from '@metanart/agent-pipeline-builder'

const DESIGN_CYCLE_DEFINITION = {
  name: 'design',
  round: {
    steps: {
      work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

const DEVELOP_CYCLE_DEFINITION = {
  name: 'develop',
  round: {
    steps: {
      work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

export default defineAgentPipelineBuilderConfig({
  agentPresets: {
    developer: { role: 'developer' },
    reviewer: { role: 'reviewer' },
    architect: { role: 'architect' }
  },
  buildOptions: {
    modelNameByTier: {
      balanced: 'anthropic/claude-sonnet-5-5',
      strong: 'anthropic/claude-opus-5-5'
    }
  },
  pipelinePresets: {
    'develop-and-review': { cycles: [DEVELOP_CYCLE_DEFINITION] },
    'design-and-review': { cycles: [DESIGN_CYCLE_DEFINITION] },
    'design-then-develop': {
      cycles: [
        DESIGN_CYCLE_DEFINITION,
        {
          ...DEVELOP_CYCLE_DEFINITION,
          givenDocuments: [{ cycleName: 'design', stepKind: 'work' }]
        }
      ]
    }
  }
})

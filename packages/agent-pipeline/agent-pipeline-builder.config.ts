import {
  defineAgentPipelineBuilderConfig,
  type TPipelineCyclePresetDefinition,
  type TPipelineStepSessionTask
} from '@metanart/agent-pipeline-builder'

const DESIGN_REVIEW_SESSION_TASK = {
  firstRound:
    'Read the given documents and review the design of this round against the task and the code of the work folder. Finish your findings and submit your verdict when the review is done.',
  laterRound:
    'Read the given documents and review the design of this round against the task and the code of the work folder. Check that each finding of the previous round is resolved. Finish your findings and submit your verdict when the review is done.'
} as const satisfies TPipelineStepSessionTask

const DESIGN_CYCLE_DEFINITION = {
  name: 'design',
  round: {
    steps: {
      work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
      review: { agentPresetName: 'reviewer', sessionTask: DESIGN_REVIEW_SESSION_TASK }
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

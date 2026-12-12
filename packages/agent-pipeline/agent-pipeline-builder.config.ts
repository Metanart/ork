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

const AGENT_SESSION_DEFINITION = {
  limits: { duration: 2_700_000, 'token-count': 5_000_000, 'tool-call-count': 300 }
} as const

const PIPELINE_STEP_LIMITS = { 'agent-session-count': 3 } as const

const PIPELINE_LIMITS = {
  duration: 10_800_000,
  'token-count': 40_000_000,
  'pipeline-step-count': 30,
  'agent-session-count': 40
} as const

const DESIGN_CYCLE_DEFINITION = {
  name: 'design',
  round: {
    steps: {
      work: {
        agentPresetName: 'architect',
        resultDocumentKind: 'design',
        limits: PIPELINE_STEP_LIMITS
      },
      review: {
        agentPresetName: 'reviewer',
        sessionTask: DESIGN_REVIEW_SESSION_TASK,
        limits: PIPELINE_STEP_LIMITS
      }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

const DEVELOP_CYCLE_DEFINITION = {
  name: 'develop',
  round: {
    steps: {
      work: {
        agentPresetName: 'developer',
        resultDocumentKind: 'report',
        limits: PIPELINE_STEP_LIMITS
      },
      review: { agentPresetName: 'reviewer', limits: PIPELINE_STEP_LIMITS }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

export default defineAgentPipelineBuilderConfig({
  agentPresets: {
    developer: { role: 'developer', session: AGENT_SESSION_DEFINITION },
    reviewer: { role: 'reviewer', session: AGENT_SESSION_DEFINITION },
    architect: { role: 'architect', session: AGENT_SESSION_DEFINITION }
  },
  buildOptions: {
    modelNameByTier: {
      balanced: 'anthropic/claude-sonnet-5-5',
      strong: 'anthropic/claude-opus-5-5'
    }
  },
  pipelinePresets: {
    'develop-and-review': { limits: PIPELINE_LIMITS, cycles: [DEVELOP_CYCLE_DEFINITION] },
    'design-and-review': { limits: PIPELINE_LIMITS, cycles: [DESIGN_CYCLE_DEFINITION] },
    'design-then-develop': {
      limits: PIPELINE_LIMITS,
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

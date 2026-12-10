import type { TPipelineWorkflowLimitInstructions } from './pipeline-workflow-limits.types.js'

export const DEFAULT_PIPELINE_WORKFLOW_LIMIT_INSTRUCTIONS = {
  duration:
    'The whole pipeline has a time limit, and your session is one part of it. Do only what your task asks, so that time is left for the steps after yours.',
  'token-count':
    'The whole pipeline has a limit on its tokens, and every session spends from it. Read and write only what your task needs.',
  cost: 'The whole pipeline has a limit on the money it spends, and every session spends from it. Do not repeat work that is already done and recorded.',
  'pipeline-step-count':
    'The pipeline has a limit on how many times its steps run, and every repeat of a step in a cycle counts. Leave nothing for a later round that you can finish now.',
  'agent-session-count':
    'The pipeline has a limit on its agent sessions, in all its steps together. Finish your part in this session and do not count on another one.'
} as const satisfies TPipelineWorkflowLimitInstructions

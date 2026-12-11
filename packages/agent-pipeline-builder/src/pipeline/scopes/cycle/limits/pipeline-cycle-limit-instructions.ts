import type { TPipelineCycleLimitInstructions } from './pipeline-cycle-limits.types.js'

export const DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS = {
  duration:
    'The cycle of the pipeline you work in has a time limit, for all its rounds together. Do only what your task asks, so that time is left for the steps after yours.',
  'token-count':
    'The cycle of the pipeline you work in has a limit on its tokens, for all its rounds together. Read and write only what your task needs.',
  cost: 'The cycle of the pipeline you work in has a limit on the money it spends, for all its rounds together. Do not repeat work that is already done and recorded.',
  'round-count':
    'The cycle of the pipeline you work in has a limit on its rounds, and the first round counts too. Leave nothing for a later round that you can finish in this one.'
} as const satisfies TPipelineCycleLimitInstructions

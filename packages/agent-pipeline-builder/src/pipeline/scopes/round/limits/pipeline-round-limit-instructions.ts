import type { TPipelineRoundLimitInstructions } from './pipeline-round-limits.types.js'

export const DEFAULT_PIPELINE_ROUND_LIMIT_INSTRUCTIONS = {
  duration:
    'The round of the cycle you work in has a time limit, for its work step and its review step together. Do the main part of the task first.',
  'token-count':
    'The round of the cycle you work in has a limit on its tokens, for its work step and its review step together. Read and write only what your task needs.',
  cost: 'The round of the cycle you work in has a limit on the money it spends, for its work step and its review step together. Do not repeat work that is already done and recorded.'
} as const satisfies TPipelineRoundLimitInstructions

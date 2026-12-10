import type { TPipelineStepLimitInstructions } from './pipeline-step-limits.types.js'

export const DEFAULT_PIPELINE_STEP_LIMIT_INSTRUCTIONS = {
  duration:
    'The step of the pipeline you work in has a time limit, for all its sessions together. Do the main part of the task first.',
  'token-count':
    'The step of the pipeline you work in has a limit on its tokens, for all its sessions together. Read and write only what your task needs.',
  cost: 'The step of the pipeline you work in has a limit on the money it spends, for all its sessions together. A session that starts over pays for the same work again, so leave your work in a state that the next session can go on from.',
  'agent-session-count':
    'The step of the pipeline you work in has a limit on its agent sessions, and retries and sessions that continue from a handover count too. Keep your handover up to date, so that the next session does not repeat your work.'
} as const satisfies TPipelineStepLimitInstructions

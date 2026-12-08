import type { TAgentLimit } from '../../../../../agent-pipeline-builder/src/agent-limit/agent-limit.types.js'
import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'

export const AGENT_LIMITS_BY_SCOPE = {
  task: [
    'duration',
    'token-count',
    'input-token-count',
    'output-token-count',
    'cost',
    'nested-scope-count',
    'repeated-scope-count'
  ],
  session: [
    'duration',
    'token-count',
    'input-token-count',
    'output-token-count',
    'cost',
    'nested-scope-count',
    'repeated-scope-count'
  ],
  step: [
    'duration',
    'token-count',
    'input-token-count',
    'output-token-count',
    'cost',
    'nested-scope-count',
    'retry-count'
  ],
  tool: ['duration', 'output-token-count', 'retry-count']
} as const satisfies Readonly<Record<TAgentScope, readonly TAgentLimit[]>>

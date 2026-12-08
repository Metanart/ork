import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'

export type TAgentPresetScope = Exclude<TAgentScope, 'task'>

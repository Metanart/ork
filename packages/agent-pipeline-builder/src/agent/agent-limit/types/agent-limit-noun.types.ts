import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentLimitByScope } from '../relations/agent-limit-by-scope.types.js'

export type TAgentLimitNouns = {
  readonly [GScope in TAgentScope]: Readonly<Record<TAgentLimitByScope[GScope], string>>
}

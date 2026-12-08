import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentStopCause } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop.types.js'
import type { TAgentSettingsByScope } from '../relations/agent-setting-name-by-scope.types.js'

import type { TAgentLimitRule } from './agent-limit-rule.types.js'
import type { TAgentOngoingRule } from './agent-ongoing-rule.types.js'
import type { TAgentStopRule } from './agent-stop-rule.types.js'

export type TAgentScopePreset<GScope extends TAgentScope> = {
  readonly settings?: TAgentSettingsByScope[GScope]
  readonly limitRules?: readonly TAgentLimitRule<GScope>[]
  readonly ongoingRules?: readonly TAgentOngoingRule<GScope>[]
  readonly externalStopRules?: {
    readonly [GCause in Exclude<TAgentStopCause, 'limit'>]?: TAgentStopRule<GScope>
  }
}

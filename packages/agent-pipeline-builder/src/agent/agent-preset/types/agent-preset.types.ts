import type { TAgentDocumentKind } from '../../agent-document/types/agent-document-kind.types.js'
import type { TAgentRole } from '../../agent-role/types/agent-role.types.js'
import type { TAgentSettingsByScope } from '../../agent-settings/relations/agent-setting-name-by-scope.types.js'
import type { TAgentModelPath } from '../../agent-settings/types/agent-settings.types.js'
import type { TAgentSpecialization } from '../../agent-specialization/types/agent-specialization.types.js'

import type {
  TAgentPresetFailureRule,
  TAgentPresetFailureRuleDefinition
} from './agent-preset-failure-rule.types.js'
import type {
  TAgentPresetLimitRule,
  TAgentPresetLimitRuleDefinition
} from './agent-preset-limit-rule.types.js'

export type TAgentPresetDefinition = {
  readonly name: string
  readonly role: TAgentRole
  readonly specializations: readonly TAgentSpecialization[]
  readonly model: TAgentModelPath
  readonly settings?: TAgentSettingsByScope['session']
  readonly limitRules?: readonly TAgentPresetLimitRuleDefinition[]
  readonly failureRules?: readonly TAgentPresetFailureRuleDefinition[]
}

export type TAgentPreset = {
  readonly name: string
  readonly role: TAgentRole
  readonly roleDescription: string
  readonly specializations: readonly {
    readonly specialization: TAgentSpecialization
    readonly description: string
  }[]
  readonly model: TAgentModelPath
  readonly settings: TAgentSettingsByScope['session']
  readonly limitRules: readonly TAgentPresetLimitRule[]
  readonly failureRules: readonly TAgentPresetFailureRule[]
  readonly documentKinds: {
    readonly reads: readonly TAgentDocumentKind[]
    readonly writes: readonly TAgentDocumentKind[]
  }
}

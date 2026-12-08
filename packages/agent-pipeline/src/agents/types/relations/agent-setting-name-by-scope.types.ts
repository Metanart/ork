import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentSettings } from '../../../../../agent-pipeline-builder/src/agent/agent-settings.types.js'

import type { AGENT_SETTING_NAMES_BY_SCOPE } from './agent-setting-name-by-scope.js'

export type TAgentSettingNameByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_SETTING_NAMES_BY_SCOPE)[GScope][number]
}

export type TAgentSettingsByScope = {
  readonly [GScope in TAgentScope]: Pick<TAgentSettings, TAgentSettingNameByScope[GScope]>
}

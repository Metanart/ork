import type { TAgentScope } from '../base/agent-scope.types.js'
import type { TAgentSettings } from '../base/agent-settings.types.js'

import type { AGENT_SETTING_NAMES_BY_SCOPE } from './agent-setting-name-by-scope.js'

export type TAgentSettingNameByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_SETTING_NAMES_BY_SCOPE)[GScope][number]
}

export type TAgentSettingsByScope = {
  readonly [GScope in TAgentScope]: Pick<TAgentSettings, TAgentSettingNameByScope[GScope]>
}

import type { TAgentRole } from '../../roles/agent-roles.types.js'
import type { TAgentPresetDefinitionModelName } from '../agent-presets.types.js'

import type { DEFAULT_AGENT_PRESET_DEFINITION_BY_ROLE } from './agent-preset-definition-by-role.js'

export type TDefaultAgentRoleModelName = TAgentPresetDefinitionModelName<
  (typeof DEFAULT_AGENT_PRESET_DEFINITION_BY_ROLE)[TAgentRole]
>

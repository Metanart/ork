import type { TAgentPresetDefinitionByRole } from '../agent-presets.types.js'

import { ARCHITECT_AGENT_PRESET_DEFINITION } from './architect-agent-preset-definition.js'
import { DEVELOPER_AGENT_PRESET_DEFINITION } from './developer-agent-preset-definition.js'
import { MANAGER_AGENT_PRESET_DEFINITION } from './manager-agent-preset-definition.js'
import { REVIEWER_AGENT_PRESET_DEFINITION } from './reviewer-agent-preset-definition.js'

export const DEFAULT_AGENT_PRESET_DEFINITION_BY_ROLE = {
  developer: DEVELOPER_AGENT_PRESET_DEFINITION,
  reviewer: REVIEWER_AGENT_PRESET_DEFINITION,
  architect: ARCHITECT_AGENT_PRESET_DEFINITION,
  manager: MANAGER_AGENT_PRESET_DEFINITION
} as const satisfies TAgentPresetDefinitionByRole

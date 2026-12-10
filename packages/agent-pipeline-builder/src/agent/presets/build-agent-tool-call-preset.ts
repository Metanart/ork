import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_MAXIMUMS } from '../scopes/tool-call/limits/agent-tool-call-limit-maximums.js'
import { DEFAULT_AGENT_TOOL_CALL_LIMIT_STOP_EFFECTS } from '../scopes/tool-call/limits/agent-tool-call-limit-stop-effects.js'
import { AGENT_TOOL_CALL_LIMIT_UNIT_BY_LIMIT } from '../scopes/tool-call/limits/agent-tool-call-limit-unit-by-limit.js'
import { AGENT_TOOL_CALL_LIMITS } from '../scopes/tool-call/limits/agent-tool-call-limits.js'
import type { TAgentToolCallLimit } from '../scopes/tool-call/limits/agent-tool-call-limits.types.js'
import type { TAgentToolCallStopEffect } from '../scopes/tool-call/stops/agent-tool-call-stop-effects.types.js'

import type { TAgentToolCallPreset, TAgentToolCallPresetDefinition } from './agent-presets.types.js'

export function buildAgentToolCallPreset(
  toolCallDefinition: TAgentToolCallPresetDefinition
): TAgentToolCallPreset {
  return {
    limits: buildLimitSettings<TAgentToolCallLimit, TAgentToolCallStopEffect>({
      limits: AGENT_TOOL_CALL_LIMITS,
      unitByLimit: AGENT_TOOL_CALL_LIMIT_UNIT_BY_LIMIT,
      defaultMaximums: DEFAULT_AGENT_TOOL_CALL_LIMIT_MAXIMUMS,
      defaultStopEffects: DEFAULT_AGENT_TOOL_CALL_LIMIT_STOP_EFFECTS,
      customMaximums: toolCallDefinition.limits ?? {},
      customStopEffects: toolCallDefinition.limitStopEffects ?? {}
    })
  }
}

import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_MAXIMUMS } from '../scopes/step/limits/agent-step-limit-maximums.js'
import { DEFAULT_AGENT_SESSION_STEP_LIMIT_STOP_EFFECTS } from '../scopes/step/limits/agent-step-limit-stop-effects.js'
import { AGENT_SESSION_STEP_LIMIT_UNIT_BY_LIMIT } from '../scopes/step/limits/agent-step-limit-unit-by-limit.js'
import { AGENT_SESSION_STEP_LIMITS } from '../scopes/step/limits/agent-step-limits.js'
import type { TAgentSessionStepLimit } from '../scopes/step/limits/agent-step-limits.types.js'
import type { TAgentSessionStepStopEffect } from '../scopes/step/stops/agent-step-stop-effects.types.js'

import type { TAgentStepPreset, TAgentStepPresetDefinition } from './agent-presets.types.js'

export function buildAgentStepPreset(stepDefinition: TAgentStepPresetDefinition): TAgentStepPreset {
  return {
    limits: buildLimitSettings<TAgentSessionStepLimit, TAgentSessionStepStopEffect>({
      limits: AGENT_SESSION_STEP_LIMITS,
      unitByLimit: AGENT_SESSION_STEP_LIMIT_UNIT_BY_LIMIT,
      defaultMaximums: DEFAULT_AGENT_SESSION_STEP_LIMIT_MAXIMUMS,
      defaultStopEffects: DEFAULT_AGENT_SESSION_STEP_LIMIT_STOP_EFFECTS,
      customMaximums: stepDefinition.limits ?? {},
      customStopEffects: stepDefinition.limitStopEffects ?? {}
    })
  }
}

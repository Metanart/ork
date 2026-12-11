import { z } from 'zod'

import { agentSessionStopEffectSchema } from '../../../../agent/scopes/session/stops/agent-session-stop-effects.schemas.js'

export const pipelineStepStopEffectSchema = z.enum([
  ...agentSessionStopEffectSchema.options,
  'end-after-agent-session'
])

import { z } from 'zod'

export const agentSessionStopEffectSchema = z.enum(['interrupt', 'end-after-agent-step'])

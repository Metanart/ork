import { z } from 'zod'

export const agentToolCallStopEffectSchema = z.enum(['interrupt', 'truncate-tool-result'])

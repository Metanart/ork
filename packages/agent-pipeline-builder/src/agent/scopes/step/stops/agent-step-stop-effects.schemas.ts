import { z } from 'zod'

export const agentSessionStepStopEffectSchema = z.enum([
  'interrupt',
  'end-after-tool-call',
  'skip-tool-call',
  'truncate-answer'
])

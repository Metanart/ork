import { z } from 'zod'

import { PIPELINE_STEP_KINDS } from './pipeline-step-kinds.js'

export const pipelineStepKindSchema = z.enum(PIPELINE_STEP_KINDS)

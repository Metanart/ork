import type { TAgentToolsByPipelineStepKind } from './pipeline-step-kinds.types.js'

export const AGENT_TOOLS_BY_PIPELINE_STEP_KIND = {
  work: ['finish-document'],
  review: ['finish-document', 'submit-verdict']
} as const satisfies TAgentToolsByPipelineStepKind

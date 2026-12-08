import type { TAgentDocumentKindUnfinishedGuidances } from '../types/agent-document-kind-unfinished-guidance.types.js'

export const AGENT_DOCUMENT_KIND_UNFINISHED_GUIDANCES = {
  task: undefined,
  plan: 'When the plan is not finished, say so and name the parts of the work it does not cover, in a section headed "Not covered".',
  analysis:
    'When the analysis is not finished, name the parts you did not trace, in a section headed "Not covered".',
  design:
    'When the design is not finished, name the parts you did not design, in a section headed "Not covered".',
  diagnosis:
    'When the diagnosis is not finished, say whether the cause is confirmed and name what you did not check, in a section headed "Not covered".',
  report:
    'When the work is not finished, list what is not done, in a section headed "Not covered".',
  handover: undefined,
  findings:
    'When the check is not finished, list what you did not check, in a section headed "Not covered", so that a short list of findings is not read as "nothing is wrong".',
  reference: undefined
} as const satisfies TAgentDocumentKindUnfinishedGuidances

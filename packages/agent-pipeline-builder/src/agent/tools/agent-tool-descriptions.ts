import type { TAgentToolDescriptions } from './agent-tools.types.js'

export const DEFAULT_AGENT_TOOL_DESCRIPTIONS = {
  'finish-document':
    'Finishes one of your documents: checks that it has every required section and closes it, so that it can no longer be changed. When the check fails, the document stays open and the result names what is missing.',
  'submit-verdict':
    'Submits your verdict on the work that your findings describe, so that it can no longer be changed. Finish your findings before you submit the verdict.'
} as const satisfies TAgentToolDescriptions

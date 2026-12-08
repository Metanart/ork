import type { TAgentUpdateCheckpointTexts } from '../types/agent-update-checkpoint-text.types.js'

export const AGENT_UPDATE_CHECKPOINT_TEXTS = {
  reminder: ({ handoverPath }) =>
    `Update your handover at ${handoverPath} now: what is done, what is in progress, the next steps and the open questions. Do not finish it with finish-document: a finished document can no longer be changed, and the session goes on.`
} as const satisfies TAgentUpdateCheckpointTexts
